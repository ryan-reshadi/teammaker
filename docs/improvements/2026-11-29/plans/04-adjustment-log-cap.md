# Adjustments bypass the 1000-event cap

**Status:** proposed · **Severity:** S4 · **Confidence:** confirmed · **Effort:** S

## Problem

The match route refuses a write when the log is full and cannot be compacted.
Both routes that log a manual elo adjustment call the same `makeRoom` helper and
throw its answer away, so a full log simply grows: 1001 events, then 1002, and
so on. The documented cap of 1000 is not enforced on those two paths, and the
next match write then has to compact a log that is already over its bound.

The trigger is currently rare — `makeRoom` only returns `false` when
`compactLog` cannot cut anything, which today means the newest event carries the
old provisional formula — but plan 01 deliberately adds a second refusal case
(the cut would empty the log), so the hole becomes reachable by design.

## Evidence

`src/worker/app.ts:2037-2038` (player patch) and `:2155` (adjustment route):

```ts
await makeRoom(db, groupId)          // return value ignored
const position = await nextPosition(db, groupId)
```

against `src/worker/app.ts:2210-2214`, the only caller that checks:

```ts
if (!(await makeRoom(db, groupId)))
  return c.json(
    { error: `The log holds ${MAX_EVENTS} events. Delete one to add another.` },
    400,
  )
```

`makeRoom` (`app.ts:933-937`) returns `false` precisely when the log is at the
cap and nothing could be cut, so the ignore is the whole defect.

## Desired behaviour

- An adjustment on a full log either makes room or is refused with the same 400
  and message the match route uses.
- The event count never exceeds `MAX_EVENTS` through any route.

## Approach

Honour the boolean at both call sites and return the shared refusal. Extract the
existing message from the match route into one constant so the three routes
cannot drift.

Rejected: letting the adjustment through and compacting lazily on the next
match. It keeps the invariant broken and makes an unrelated request pay for it.
Rejected: dropping the adjustment's event and applying the elo directly when the
log is full — it would silently change what a replay produces.

## Changes

- `src/worker/app.ts` — `const LOG_FULL_ERROR = ...` near `MATCH_ERROR`; check
  `makeRoom` in the player-patch adjustment branch and in `POST .../elo`, and
  return 400 before any write. Note the player row has already been updated by
  then in the patch route, so check `makeRoom` *before* the update batch when
  `logAdjustment` is known to be true.
- `tests/app.test.ts` — seed a group at the cap whose prefix cannot be cut (a
  provisional-formula event as the newest entry), then assert both routes answer
  400 with that message and that `COUNT(*) FROM rating_events` is still 1000.
- `README.md` — "Current limits": the cap applies to every event, adjustments
  included.

## Risks and rollback

- A user at the cap can no longer nudge a rating without deleting a match. That
  is the documented contract, recoverable in one click, and better than an
  unbounded log.
- Checking `makeRoom` earlier in the patch route means a rename-plus-elo request
  can be refused as a whole; acceptable, and the message says why.
- Rollback: restore the ignored call; no data change either way.

## Verification

```sh
bun run typecheck
bun test tests/app.test.ts
```

The new assertion fails before the change (`1001` rows, 200 response) and passes
after it (400, `1000` rows).

## Out of scope

- Raising `MAX_EVENTS` or compacting more aggressively.
- The cut predicate itself — that is plan 01.
