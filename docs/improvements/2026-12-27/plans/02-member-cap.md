# The member cap counts the owner

**Status:** implemented (`src/worker/app.ts`, both membership checks) · **Severity:** S4 · **Confidence:** confirmed (traced) · **Effort:** S

## Problem

A group can hold 101 people instead of the documented 100. `group_members`
stores non-owner members only; the owner is implicit in `groups.owner_sub`.
Both membership-granting paths check `rows + 1 > MAX_MEMBERS`, which allows 100
rows, and with the owner that is 101 people. The README says "100 members per
group" and the UI's `memberCount` counts the owner.

## Evidence

- `src/worker/app.ts:2316` (invite accept) and `:2439` (public join) both use
  `(members?.total ?? 0) + 1 > MAX_MEMBERS`.
- `src/worker/groups.ts:502-508` inserts a group without an owner membership
  row; `roleFor` treats the owner implicitly (`:246-258`), and
  `loadGroupDetail` / `listGroups` report member counts as `group_members` rows
  plus one (`:306`, `:370`).
- With 99 rows the check is `100 > 100` (false), so a 100th row is inserted and
  the group has 100 members plus its owner.

## Desired behaviour

- A group never holds more than 100 people, owner included.
- The 100th person can still join; the 101st is refused with "That group is
  full."

## Approach

Change both comparisons to `(members?.total ?? 0) + 1 >= MAX_MEMBERS` and note
that the owner counts toward the cap.

Rejected: storing the owner in `group_members`. It would rewrite roles,
queries and existing rows for a one-character boundary bug.

## Changes

1. `src/worker/app.ts` — the two cap checks.
2. `tests/groups.test.ts` — seed 98 member rows, accept one invite (200), then
   refuse a second accept and a public join with 400 and the group reports
   `memberCount: 100`.

## Risks and rollback

- Groups that already hold 101 people stay over the cap until somebody leaves;
  no existing seat is removed. Revert is the two comparisons.

## Verification

`bun run typecheck` and `bun test tests/groups.test.ts`. The second accept and
the join return 201 before the change and 400 after it.

## Out of scope

- Changing the documented cap or its UI wording.
- The 200-player roster cap, which is checked correctly.
