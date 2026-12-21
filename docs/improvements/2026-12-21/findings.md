# Improvements — Teammaker — 2026-12-21

## What this project is

Teammaker turns an elo-rated shooter roster into balanced teams. Each group is
one shared roster with its own match log, rating replay and tags. It is a
single-page React app served by a Hono Worker, with D1 on Freebuff Sites,
libSQL/Turso on Vercel, a device-local mode with no account, a pure solver and
rating engine, a screenshot importer and a realtime presence room.

The critical paths for this pass were the realtime presence loop, the new Elo
v7 migration script, the paged match log and the README's stated limits.

## Checks run

| Command | Result |
|---|---|
| `bun run typecheck` | pass, exit 0 (client, Worker and browser-test configs) |
| `bun test` | pass — 356 tests, 0 fail, 4468 expects, 153.1 s across 39 files |

The project graph was stale at the start of this pass: built from `014954de`,
HEAD `2bf0ba6` (one commit later, which added `scripts/migrate-elo.ts` and
README changes). No source changed during the scan.

## Findings

| ID | Severity | Confidence | Area | Finding | Evidence |
|---|---|---|---|---|---|
| F1 | S2 | confirmed (traced) | live presence | The client treats the server's per-member `presence_update` delta as a full snapshot. Each update replaces the whole online list with one member, so the header chip shows "1 online" whenever two or more members are connected and drops everyone when a member leaves. | `src/client/realtime.ts:180-188`; server sends a delta at `freebuff-realtime/worker.js:470-480`, the shipped `freebuff-realtime/browser.js:58-62` normalises it into a map; chip reads `presence.length` at `src/client/App.tsx:1898-1901`. Plan: [01](plans/01-presence-deltas.md) |
| F2 | S4 | confirmed | docs | README "Current limits" says live updates are polled at ~2.5 s and "There is no presence indicator", contradicting the shipped presence chip, the 15 s healthy-room poll, and the README's own Live updates section. The README data model also omits `elo_v7_backup`, which the migration script creates. | `README.md:880-881` vs `README.md:346-367`, `src/client/App.tsx:872`, `src/client/App.tsx:1898-1901`; `README.md:456` vs `scripts/migrate-elo.ts:200-203`. Plan: [02](plans/02-doc-presence-limits.md) |

## Plans written

- [F1 — Presence deltas replace the whole online list](plans/01-presence-deltas.md) — S2, small; keeps a map of members keyed by connection id and adds a client test.
- [F2 — Reconcile the README limits and backup table](plans/02-doc-presence-limits.md) — S4, small; documentation only.

## Carried over, closed or still open

- [2026-11-27 plan 03 — Bound the match-log payload](../2026-11-27/plans/03-match-log-payload.md)
  is implemented and its status says so; nothing to re-plan.
- [2026-11-27 plan 04 — Stop recomputing every player's history](../2026-11-27/plans/04-roster-history-render.md)
  still says "proposed", but the current `Roster.tsx:736-741` already gates
  `playerHistory` on the open history panel. Only the plan status is stale;
  folded into F2's doc pass as an optional one-line update.

## Considered and rejected

- **`applyRevision` can overwrite a newer `seenRev` with the broadcast rev**
  (`src/client/App.tsx:894`, `reloadGroup` sets `seenRev.current` first). It
  needs a second write inside the reload window and only costs one extra poll
  fetch and notice. Too narrow to plan.
- **`migrate-elo.ts` replays events ordered by `(position, id)` while the
  preview query orders by `(position, created_at, id)`.** They can differ only
  when concurrent writes share a position, which is the already-recorded
  cosmetic ordering issue; the migration checks rows by event id and slot, so
  no row is misapplied.
- **Memory of the deleted-or-older match payload** — the paged route now slices
  the log; the earlier measured size problem is closed.
- **Presence updates fan out to the sender too.** That is the platform hub's
  documented behaviour and is safe for the fixed client.

## Limits of this pass

- Read the realtime client and server, the freebuff-realtime worker and browser
  helper, `scripts/migrate-elo.ts`, `src/shared/elo.ts`, `src/shared/bench.ts`,
  the match read/write routes and the live-sync section of `App.tsx`. Did not
  read the OCR pipeline, most client components or the RIVALS importer.
- F1 is traced through the client handler, the server fan-out and the shipped
  browser helper; it was not reproduced in a live browser. F2 is documentary.
- No browser session was run. No product code, dependencies or schema were
  changed. This report and its two plans are the only new files.

## Where I would start

1. **F1** — the presence feature currently reports the wrong count almost every
   time more than one person is online, and the fix is one small handler plus a
   test.
2. **F2** — a short README pass so the documented limits match the shipped
   realtime behaviour.
