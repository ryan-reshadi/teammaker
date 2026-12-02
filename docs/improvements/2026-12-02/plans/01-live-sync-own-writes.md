# A tab reports its own writes as a teammate's

**Status:** implemented · **Severity:** S2 · **Confidence:** confirmed (traced) · **Effort:** S

## Problem

Every roster, tag, match or K change bumps the group revision. The poll compares
the server's revision with one captured when the effect started, so the first
tick after any local write sees a difference, refetches the entire workspace —
including the whole match log — and tells the user "Updated from a teammate".
The notice is wrong at best; at worst a real teammate edit is indistinguishable
from the tab's own noise.

## Evidence

- `src/client/App.tsx:749` captures `known = group.rev` once per effect run.
- `App.tsx:786` advances `known` only after a successful poll reload.
- `App.tsx:816-908`: player and match writes update their own state and never
  refresh the group, so `group.rev` stays behind.
- Every mutating Worker route calls `bumpRev`, so the next poll always differs.

## Desired behaviour

An edit made in this tab is never announced as a teammate's. A write made in
another tab still reloads this one and still says so. No teammate change is
swallowed.

## Approach

Hold the applied revision in a ref shared by the poll and the write paths.

- `seenRev` — the newest revision whose data has landed.
- `ownWrites` — how many local writes have completed since `seenRev`.
- `writing` — writes in flight; the tick stands still while it is non-zero, so a
  revision produced mid-request is handled by the write path.

After a successful write, `markOwnWrite()` reads `GET .../rev`. If the revision
moved by no more than this tab's own completed writes, it is ours: advance
`seenRev`. A larger jump means a teammate wrote too, so nothing is advanced and
the poll reloads — the notice is then true. The extra call is one small read, not
a workspace reload.

Rejected: adding `rev` to every mutating response. It is more precise but
changes eight route shapes, the store interface and every call site for a
sub-second window. Rejected: suppressing the notice by time window only; it
would still refetch the whole log and could hide a concurrent edit's label.

## Changes

- `src/client/App.tsx` — the refs, `markOwnWrite`, `ownWrite`, the tick's
  comparison and standstill, and `seenRev` updates wherever a group detail lands.
- `tests/live-sync-browser.test.tsx` — own edit says nothing; a second identity's
  edit still says "Updated from a teammate".

## Risks and rollback

The only race is a teammate write landing between the local write's response and
`markOwnWrite`, which the `<= base + ownWrites` comparison detects and leaves for
the poll. Reverting the App change restores the old behaviour exactly.

## Verification

`bun test tests/live-sync-browser.test.tsx`, then `bun test` and
`bun run typecheck`.
