# A failed live reload is reported as an update and never retried

**Status:** proposed · **Severity:** S2 · **Confidence:** confirmed (traced) · **Effort:** S

## Problem

Live sync works by polling the group's revision and reloading everything when it
changes. When a teammate's edit bumps the revision but the follow-up load fails
(a dropped connection, a 5xx, a timeout), the tab shows "Updated from a teammate"
anyway — and it has already recorded the new revision as seen. Nothing retries
that revision, so the roster, the match log and the bench counts stay stale until
somebody happens to write again. The user is told the opposite of what happened.

## Evidence

`src/client/App.tsx:464-470` — the reload gives up silently:

```ts
const reloadWorkspace = useCallback(async () => {
  if (!activeId) return
  const loaded = await loadWorkspace(createStore(remote, activeId))
  // Live sync stays all-or-nothing: never mix a new roster with an old log.
  if (loaded.failure) return
  if (loaded.players) setPlayers(loaded.players)
  ...
```

`src/client/App.tsx:505-518` — the poll marks the revision seen first, then
announces success without knowing whether anything was applied:

```ts
if (body.rev === known) return
known = body.rev
await reloadWorkspace()
if (!cancelled) {
  setLive('Updated from a teammate')
  window.setTimeout(() => setLive(''), 4000)
}
```

`known` is a closure variable for the lifetime of the effect, so once it is
advanced the same revision is never revisited. `loadWorkspace` already reports
the failure (`loaded.failure`); the poll simply never looks at it.

## Desired behaviour

- A revision is treated as seen only once the data for it has actually landed.
- A failed reload leaves the revision pending, tells the user the tab is behind
  and will retry, and retries on the next tick.
- A successful retry clears the notice and shows the normal "Updated" chip.

## Approach

1. Make `reloadWorkspace` return `boolean` (`false` when `loaded.failure` is set
   or the group reload throws), so callers can tell the difference.
2. In the poll, advance `known` only after a `true` result. On `false`, keep
   `known` unchanged and set a distinct notice (`Could not refresh — retrying`)
   instead of the success chip.
3. Add a `refreshing` ref so a slow reload is not started again by the next tick
   (two overlapping reloads can interleave and apply an older response last).
4. Keep the tick at 2.5 s and visibility-gated as today; no backoff needed for a
   loop that already only runs while the tab is visible.

Rejected: reloading only the section that failed. The bench counts and the
roster have to agree with the log, and `loadWorkspace`'s all-or-nothing rule
exists for that reason. Rejected: keeping the "Updated" chip and adding the error
underneath — a success message beside a failure is what confuses the user now.

## Changes

- `src/client/App.tsx` — `reloadWorkspace` returns `boolean`; the poll uses it,
  advances `known` on success only, and reports failure; add the `refreshing` ref.
  Callers that ignore the result (`connectEmail`, `approveRequest`,
  `disconnectEmail`) keep working unchanged.
- `tests/sharing-browser.test.tsx` — new test beside the existing live-update
  coverage: change the revision, fail the first `/players` fetch, assert the tab
  does not show "Updated from a teammate" and still shows the old roster; let the
  next tick succeed and assert the new roster appears.
- `README.md` — one sentence in "Live updates": a failed refresh is retried until
  it lands and says so while it is behind.

## Risks and rollback

- **Retry loop on a persistent failure.** A group the user has lost access to
  returns 404 from `/rev` and takes the existing `loseAccess` path, not this one;
  a 5xx on the data routes retries every 2.5 s while visible. Acceptable, but the
  notice must not be a modal or an alert.
- **Overlapping reloads.** The `refreshing` guard is the fix; without it, two
  responses can land out of order and the older one wins.
- No server or schema change. Rollback: revert the effect; `known` behaves as it
  does today.

## Verification

```sh
bun run typecheck
bun test tests/sharing-browser.test.tsx
```

The new test fails before the change (the success chip appears after a failed
reload and the roster stays stale past the next tick) and passes after it.

## Out of scope

- Replacing polling with realtime transport.
- Last-write-wins on simultaneous edits (documented).
