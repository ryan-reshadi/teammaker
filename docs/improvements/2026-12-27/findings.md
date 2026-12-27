# Improvements — Teammaker — 2026-12-27

## What this project is

Teammaker turns an elo-rated shooter roster into balanced teams. Each group is
one shared roster with its own match log, rating replay and tags. It is a
single-page React app served by a Hono Worker, with D1 on Freebuff Sites,
libSQL/Turso on Vercel, a device-local mode with no account, a pure solver and
rating engine, a screenshot importer and a realtime presence room.

The critical paths for this pass were the player-request routes, group
membership caps and the match edit path.

## Checks run

| Command | Result |
|---|---|
| `bun run typecheck` | pass, exit 0 |
| `bun test tests/groups.test.ts` (before the fixes) | pass |
| `bun test tests/app.test.ts` (before the fixes) | pass |

The project graph was stale at the start of this pass: built from `f788927f`,
HEAD `734e8e7`. The worktree was clean. No source changed during the scan.

## Findings

| ID | Severity | Confidence | Area | Finding | Evidence |
|---|---|---|---|---|---|
| F1 | S3 | confirmed (traced) | player connections | `DELETE /api/groups/:id/player-requests/:requestId` deletes a request of any status. A late "Cancel request" or an editor's Dismiss that lands after an approval erases the approved request row. The email link stays on the player, but the member's connected flag turns false and the "You" marker disappears. A new claim on the same player then sees the email is already linked and files nothing, while the dialog says "Request sent", so the member can never reconnect. | `src/worker/app.ts:2723-2745` (no status filter; comment says "dismisses any pending request"), approved link leaves the email at `:607-628`; the shortcut at `:563` returns `{ request: null }`, and `src/client/components/Requests.tsx:367,386` still says "Request sent". Plan: [01](plans/01-approved-request-delete.md) |
| F2 | S4 | confirmed (traced) | caps | The 100-member cap counts only the new row plus the existing rows, not the owner. `group_members` holds non-owner members only, so the check allows 100 rows plus the owner: 101 people, while the README says "100 members per group" and `memberCount` counts the owner. | `src/worker/app.ts:2316` (invite accept) and `:2439` (public join); owner outside `group_members` at `src/worker/groups.ts:502-508` and the `+ 1` in `member_count` at `:306`. Plan: [02](plans/02-member-cap.md) |
| F3 | S4 | confirmed (traced) | rating versions | Editing a placement (v3) match keeps `formula: 3` but drops `places`, so the event silently replays with the winner term. Carried over from [2026-11-27 plan 06](../2026-11-27/plans/06-placement-edit.md); nothing writes v3 today, so it is latent. | `src/worker/app.ts:3253-3262`. Existing plan. |

## Plans written

- [F1 — A handled player request can be deleted](plans/01-approved-request-delete.md) — S3, small; refuses non-pending deletes and adds a test.
- [F2 — The member cap counts the owner](plans/02-member-cap.md) — S4, small; fixes both cap checks and adds a boundary test.
- [F3 — Preserve places when editing a placement event](../2026-11-27/plans/06-placement-edit.md) — carried over, implemented in this pass.

## Considered and rejected

- **Deleting an archived player's connection email when the request row is
  deleted** — no such path exists; archived emails are dropped with the player.
- **`PATCH /api/groups/:id` returning detail without the origin** — cosmetic,
  recorded in the 2026-12-02 pass and still unchanged.
- **Gallery offset clamped at 500 while `nextOffset` can exceed it** — recorded
  as rejected in the 2026-12-02 pass.
- **Deleting same-position events while paging older matches** — concurrent
  writes sharing a `position` can hide one event from a `before` page. Rare
  race, recorded here without a plan.

## Limits of this pass

- Read the Worker routes for groups, invites, members, requests, players and
  matches, the guard and session helpers, the realtime client, the pure client
  modules and the client request dialogs. Did not read the OCR layout geometry
  or the large solver internals again.
- F1 and F2 are traced through the source and the request handler; neither was
  reproduced in a live browser. F3 was verified against the stored payload.
- The browser suites were not run. No schema or dependency changed.

## Where I would start

1. **F1** — a lost player connection that the user cannot undo from the app.
2. **F2** — one-character boundary fix at two call sites.
3. **F3** — close the carried-over plan while the marker block is already open.
