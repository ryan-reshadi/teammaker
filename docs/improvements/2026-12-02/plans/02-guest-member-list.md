# A guest receives the member list

**Status:** implemented · **Severity:** S3 · **Confidence:** confirmed (traced) · **Effort:** S

## Problem

An invite-link guest holds no account and no membership. `GET /api/groups/:id`
still hands them every member's display name, role and join date, which the
README promises non-members never receive. `/members` refuses the same cookie,
so the two reads disagree about what a guest may see.

## Evidence

- `src/worker/app.ts:1666-1676` passes `visitor || guest ? 'viewer' : undefined`
  as the role override but passes only `visitor` as the visitor flag.
- `src/worker/groups.ts:296-320` builds the member list whenever `visitor` is
  false.
- `tests/groups.test.ts:1435-1489` asserts the guest's role but never that the
  list is empty.

## Desired behaviour

A guest reads the group with `members: []`, like a visitor; the count stays
truthful. A member's own read is unchanged.

## Approach

Pass `visitor || c.get('guest')` into `loadGroupDetail`. The role override
already treats both as viewers, so this is the missing half of the same idea.
Rejected: a guest-specific profile branch; the existing visitor flag is exactly
the distinction needed.

## Changes

- `src/worker/app.ts` — the detail route.
- `tests/groups.test.ts` — the guest test asserts an empty member list.

## Verification

`bun test tests/groups.test.ts`, then `bun test` and `bun run typecheck`.
