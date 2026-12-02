# Public joining bypasses the roster cap

**Status:** implemented · **Severity:** S4 · **Confidence:** confirmed (traced) · **Effort:** S

## Problem

A roster holds at most 200 players. The roster route and an approved create
claim both enforce it; a visitor joining a public group and creating their own
player does not, so the roster can grow past the documented cap through the one
self-service path.

## Evidence

- `src/worker/app.ts:2743` refuses a roster add above `ROSTER_LIMIT`.
- `src/worker/app.ts:657` refuses a create claim above it.
- `src/worker/app.ts:2284-2430`: the join route inserts with `playerStatements`
  and checks only the member count.

## Desired behaviour

Joining still works below the cap; at the cap the join is refused with the same
message the roster route uses, and membership is not granted as a side effect of
a failed player creation.

## Approach

Count the live roster before building the player, inside the same request, and
answer 400 when the new player would exceed 200. The check sits before the
`db.batch`, so a refusal writes nothing. Rejected: relying on the generic
`ROSTER_LIMIT` constant inside `playerStatements`; that helper is also used for
bulk adds that already validate their own total, and it has no database read.

## Changes

- `src/worker/app.ts` — the join route.
- `tests/visibility.test.ts` — a seeded full roster refuses the join.

## Verification

`bun test tests/visibility.test.ts`, then `bun test` and `bun run typecheck`.
