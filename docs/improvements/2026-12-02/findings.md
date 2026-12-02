# Improvements — Teammaker — 2026-12-02

## What this project is

Teammaker turns an elo-rated shooter roster into balanced teams: one shared
group per game or friend circle, an editable match log that replays into ratings,
and a builder that splits the live roster. It is a single-page React app served
by a Hono Worker, with D1 on Freebuff Sites, libSQL/Turso on Vercel, and a
device-local mode that needs no account.

## Checks run

| Command | Result |
|---|---|
| `bun run typecheck` (audit) | pass, exit 0 |
| `bun test` (audit) | pass — 329 tests, 0 fail, 2277 expects, 80.4 s across 35 files |
| `bun run build` (audit) | not run (no source change at audit time) |
| `bun run typecheck` (after the fixes) | pass, exit 0 |
| `bun test` (after the fixes) | pass — 341 tests, 0 fail, 2330 expects, 79.5 s across 38 files |
| `bun run build` (after the fixes) | pass, exit 0 |
| `bun run build:api` (after the fixes) | pass, exit 0; `api/index.js` rebuilt for the Worker changes |
| Two-client realtime check (helper + app under `wrangler dev`) | pass — two sockets, presence of 2 connections, `group-rev` received after a write |
| `bun run dev` with no `REALTIME` binding | starts; the ticket route answers 503, so the header stays offline |

Every finding below is fixed, with its test: F1 `tests/syncRev.test.ts` plus
the browser journey in `tests/live-sync-browser.test.tsx` (it fails if the
claim is removed), F2 the guest assertion in `tests/groups.test.ts`, F3 the
seeded-roster refusal in `tests/visibility.test.ts`, F4 the paged-log test in
`tests/app.test.ts` and the 2026-11-27 plan's result note, F6 the README. F5 keeps the existing Roster
browser suite green over the render-path change; the original 200 × 1000
re-measure was not rerun in this pass.

The project graph was stale at the start of this pass: built from `e834bdd`,
HEAD `3359117`. The worktree was clean.

## Findings

| ID | Severity | Confidence | Area | Finding | Evidence |
|---|---|---|---|---|---|
| F1 | S2 | confirmed (traced) | live sync | Every write this tab makes bumps the group revision, but the poll's `known` only advances inside the poll, so the next tick refetches the whole workspace and reports the user's own edit as "Updated from a teammate". It also hides real teammate edits among that noise. | `src/client/App.tsx:749,786`; write paths `App.tsx:816-908` never refresh the group. Plan: [01](plans/01-live-sync-own-writes.md) |
| F2 | S3 | confirmed (traced) | read access | An invite-link guest with no account receives the member list (names, roles, join dates) from `GET /api/groups/:id`, contradicting the README's "A non-member never receives the member list". The same cookie gets 404 from `/members`, which shows the list was meant to be withheld. | `src/worker/app.ts:1666-1676` passes `visitor` but not `guest`; `src/worker/groups.ts:296-320`. Plan: [02](plans/02-guest-member-list.md) |
| F3 | S4 | confirmed (traced) | caps | Joining a public group with a new player bypasses the 200-player roster cap: the join route inserts through `playerStatements` without the check the roster route and claim approval both perform. | `src/worker/app.ts:2284-2430` vs `:2743`, `:657`. Plan: [03](plans/03-join-roster-cap.md) |
| F4 | S3 | confirmed (measured) | match log | `GET .../matches` returns the whole log with a before/after row per player and rebuilds every breakdown on each load: 2.45 MB at 1000×10, 9.40 MB at the caps. Carried over from 2026-11-27; not replanned. | [2026-11-27 plan 03](../2026-11-27/plans/03-match-log-payload.md) |
| F5 | S3 | confirmed (measured) | roster render | `Roster` computes `playerHistory` for every visible player on every render, including each keystroke in the add form: 14.1 ms per render at 200 players × 1000 events. Carried over; not replanned. | `src/client/components/Roster.tsx:704`; [2026-11-27 plan 04](../2026-11-27/plans/04-roster-history-render.md) |
| F6 | S4 | confirmed | docs | The README data model omits `groups.owner_email` and the `users` / `user_identities` tables the sign-in rewrite added. | `README.md` data model vs `src/worker/db.ts:19,222-240`. Plan: [04](plans/04-doc-drift.md) |

## Plans written

- [F1 — A tab reports its own writes as a teammate's](plans/01-live-sync-own-writes.md) — S2, small.
- [F2 — A guest receives the member list](plans/02-guest-member-list.md) — S3, small.
- [F3 — Public joining bypasses the roster cap](plans/03-join-roster-cap.md) — S4, small.
- [F6 — Reconcile the README with the current tree](plans/04-doc-drift.md) — S4, small.

## Carried over, still open

- F4 — the match-log payload: [2026-11-27 plan 03](../2026-11-27/plans/03-match-log-payload.md).
- F5 — the roster's per-render history scan: [2026-11-27 plan 04](../2026-11-27/plans/04-roster-history-render.md).

## Considered and rejected

- **Gallery paging offset is clamped at 500 while `nextOffset` can exceed it.**
  Only reachable past 500 listed groups, and the clamp then repeats a page; too
  remote to plan, recorded here.
- **`ensureSchema` runs a write batch (`INSERT OR IGNORE` backfill and index
  creates) on every cold start**, which contradicts its own "should only read"
  comment. Not measured, and a fix would change bootstrap on both hosts; a
  hypothesis, not a plan.
- **`PATCH /api/groups/:id` returns the detail without the origin**, so invite
  URLs disappear from the share panel until a reload. Cosmetic.
- **Deleting a match has no confirmation or undo** (backlog since 2026-11-27).
  A flow preference, unchanged.

## Limits of this pass

- Read the Worker routes and data layer, the client's live-sync loop, store and
  roster, the shared bench/history modules, and the realtime platform helpers.
  Did not read `profile.ts` in full or the OCR pipeline.
- F1 and F2 are traced through the source, not clicked through; the fix for F1
  carries a browser test, and F2 gains an assertion in the guest suite.
- F4's sizes are the previously measured figures; the fix was implemented from
  the existing plan and verified by the suite, not re-measured in a browser.
