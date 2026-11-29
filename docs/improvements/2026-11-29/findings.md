# Improvements — Teammaker — 2026-11-29

## What this project is

Teammaker turns an elo-rated shooter roster into balanced teams: a single-page
React app served by a Hono Worker, with D1 on Freebuff Sites and libSQL/Turso on
Vercel, a device-local guest mode, a pure solver and rating engine, and a
screenshot importer that runs in the browser. It is used by a group of friends
(or a gaming circle) who keep one shared roster per game, log played matches so
ratings move, and build teams from the ratings before each session.

The critical paths are roster editing, team generation, match logging and rating
replay, guest persistence, screenshot import, and the two deploy paths. This pass
read those, the shared engine, the live-sync loop, and the schema bootstrap.

## Checks run

| Command | Result |
|---|---|
| `bun run typecheck` | pass (client, Worker and browser-test configs), exit 0 |
| `bun test` | pass — 242 tests, 0 fail, 1622 expects, 62.3 s across 25 files |
| `bun build server/vercel.ts --outfile .tmp-api/check.mjs` | pass; byte-identical to the committed `api/index.js` |
| `git diff 0646865..HEAD -- src server` | empty; the committed bundle matches the current server source |
| repro harness (`.tmp-api/repro.ts`, deleted after) | reproduced F1; traced F3's write order — see below |

The project graph is stale: `graphify-out/GRAPH_REPORT.md` was built from
`06468655`, and `HEAD` is `ceab347` (two documentation/graph commits later). No
source has changed since the graph was built, so its structure is still accurate.
It was not rebuilt in this pass because this pass adds only report files.

## Findings

| ID | Severity | Confidence | Area | Finding | Evidence |
|---|---|---|---|---|---|
| F1 | S1 | confirmed | rating log | When the log reaches its 1000-event cap and any pre-flat-K (v2/v3) event sits in the newest 500, the squash moves its cut forward past that event, deleting up to 996 of 1000 entries instead of the documented 500. Reproduced: `removed=996 kept=4`. | `src/worker/app.ts:869-875`; repro `seedLog('repro-squash', 1000, 995)` → `removed=996 kept=4` → [plan 01](plans/01-squash-cut.md) |
| F2 | S2 | confirmed | live sync | A reload that fails during the revision poll is still reported as "Updated from a teammate", and the revision is marked as seen first, so the tab keeps stale data and never retries that change. | `src/client/App.tsx:464-468` (`if (loaded.failure) return`), `App.tsx:512-515` (`known = body.rev` before the reload, `setLive` after it) → [plan 02](plans/02-live-reload-retry.md) |
| F3 | S2 | confirmed | rating edits | Editing a rated player's elo/skill bumps the group revision *before* the adjustment event is inserted and never bumps again, so a tab polling inside that window refetches a log without the adjustment and never sees it. | `src/worker/app.ts:2030-2034` (batch with `bumpRev`), `:2037-2059` (insert + `recompute`, no bump); contrast `:2173-2174`. SQL-order trace in the repro → [plan 03](plans/03-adjustment-rev.md) |
| F4 | S3 | confirmed (last pass) | match log | `GET .../matches` still returns the whole log with a before/after row per player and rebuilds every event's breakdown; the carried-over plan has the measured sizes (2.45 MB at 1000×10, 9.40 MB at the caps). | `src/worker/app.ts:945-1020`; [2026-11-27 plan 03](../2026-11-27/plans/03-match-log-payload.md) |
| F5 | S3 | confirmed (last pass) | roster rendering | `Roster` still computes `playerHistory` for every player on every render, including each keystroke in the add form; measured at 14.1 ms per render with 200 players and 1000 events. | `src/client/components/Roster.tsx:461`; [2026-11-27 plan 04](../2026-11-27/plans/04-roster-history-render.md) |
| F6 | S4 | confirmed | caps | Both adjustment routes ignore `makeRoom`'s `false`, so an adjustment on a full log appends a 1001st event and each later one grows the log past the documented 1000. The match route is the only one that honours it. | `src/worker/app.ts:2038`, `:2155` vs `:2210` → [plan 04](plans/04-adjustment-log-cap.md) |
| F7 | S4 | confirmed | docs | The README's test inventory omits `tests/sharing-browser.test.tsx`, and its `groups` schema block omits `owner_email`, which the code reads and writes. | `README.md:501-520`, `README.md:560-566` vs `src/worker/db.ts:16-28`, `src/worker/groups.ts:236-250` |

## Plans written

- [F1 — A squash can delete almost the whole match log](plans/01-squash-cut.md) — S1, medium; fixes the cut predicate, not the cut.
- [F2 — A failed live reload is reported as an update and never retried](plans/02-live-reload-retry.md) — S2, small.
- [F3 — An elo edit announces a revision before the adjustment exists](plans/03-adjustment-rev.md) — S2, small.
- [F4 — Adjustments bypass the 1000-event cap](plans/04-adjustment-log-cap.md) — S4, small; pairs with plan 01.

## Carried over, still open

The last pass wrote these and nothing has changed in the code they cover:

- F4 — the match-log payload: [2026-11-27 plan 03](../2026-11-27/plans/03-match-log-payload.md).
- F5 — the roster's per-render history scan: [2026-11-27 plan 04](../2026-11-27/plans/04-roster-history-render.md).

## Considered and rejected

- **The OCR weights (16.7 MB) break a Sites deploy's 10 MiB per-asset limit.**
  Documented in the README's limits as a known tradeoff, and the Vercel path
  works. Not a bug.
- **`nextPosition` reads `MAX(position) + 1` before inserting** (concurrent writes
  can share a position). Unchanged backlog item from the last pass; the id
  tiebreak makes replay deterministic, so it is cosmetic ordering, not corruption.
- **`Matches`'s `ordered.findIndex` inside the log render is O(n²).** Measured at
  1.4 ms per render for 1000 events last pass; the DOM dominates. Unchanged.
- **Sit-out counts reset when the log is squashed**, because `sitOutCounts` reads
  the kept window. This is the same windowing limit the profiles summary was built
  for, and fixing it needs the server-side aggregate already proposed in the
  carried-over payload plan; recorded here rather than planned twice.
- **Deleting a match has no confirmation or undo** (backlog B1 last pass). Still
  true, still a preference about flow rather than a defect.
- **`writeLocal` swallows quota errors**, so a guest can lose a save in private
  browsing. The comment documents that choice.
- **`ensureColumns` backfills `base_elo` only `WHERE elo = 0`** (backlog B5). Only
  reachable through a partially applied migration on a host whose batch is not
  transactional; both supported paths batch.
- **`draftFingerprint` is exported but unused** (backlog B3). Dead, harmless.

## Limits of this pass

- Read: `README.md`, `AGENTS.md`, the whole previous improvement pass, the graph
  report, `src/worker/*` (all eight files), `src/server/libsql.ts`,
  `src/shared/{elo,bench,history,security}`, `src/client/{App,store,localState,
  solverClient}`, and `Roster`, `Matches`, `Build`, `Groups` in part. Did not read
  `balance.ts` (491-line test suite covers it), `profile.ts` in full, the OCR
  client, `Requests.tsx`, `FullRoster.tsx`, `History.tsx`, or most test bodies.
- F1 is reproduced end to end against the real Worker, D1 and `compactLog`. F3 is
  traced through a wrapped `Database` that prints the write order; the missed
  update needs a fetch failure inside a sub-second window, so it is not
  reproduced as a race. F2 is traced through React state, not reproduced in a
  browser; F4/F5/F7 are carried over or documentary.
- Did not exercise the UI in a browser. Did not run `bun run build` this pass (no
  source changed since the last full build, and the server bundle was rebuilt and
  compared).
- No product code, dependencies, migrations or deploy configuration were changed.
  This report and its four plans are the only new files.

## Where I would start

1. **F1** — it destroys history automatically, on a routine write, and the fix is
   a predicate rather than an architecture change.
2. **F3** — small, and it decides whether teammates see an edit at all.
3. **F2** — small, and it is the difference between "syncing" and silently stale.
