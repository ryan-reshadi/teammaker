# A handled player request can be deleted

**Status:** implemented (`src/worker/app.ts`, delete handler) · **Severity:** S3 · **Confidence:** confirmed (traced) · **Effort:** S

## Problem

The delete route for a player request removes a request of any status, although
its comment says it dismisses a pending request. If a member clicks "Cancel
request" just as an editor approves it (or an editor dismisses a request whose
approval already committed), the approved row is deleted. The player keeps the
email link that the approval wrote, but the member's account is no longer
connected: the "You" marker disappears and the connect prompt returns. A new
claim on the same player finds the email already linked and files no request,
so the dialog still says "Request sent" while nothing ever happens.

## Evidence

- `src/worker/app.ts:2723-2745` reads the request without a status filter and
  deletes it by id.
- Approving a link request writes the email link in the same batch
  (`src/worker/app.ts:607-628`).
- `filePlayerRequest` returns `{ ok: true, request: null }` when the email is
  already linked (`src/worker/app.ts:563`). `POST /player-requests` then answers
  200, and `src/client/components/Requests.tsx:367,386` shows "Request sent".
- The pending-only cancel path is covered by `tests/groups.test.ts:850-875`
  and `tests/connections-browser.test.tsx:1299`.

## Desired behaviour

- Deleting a request works only while it is pending.
- A delete of an already handled request answers 409 with
  "That request was already handled." and leaves the request and the connection
  in place.

## Approach

Read `status` with `requester_sub` in the existing lookup; after the role check,
refuse when the status is not `pending`. Add the same predicate to the `DELETE`
so a concurrent approval cannot be erased between the check and the write.

Rejected: deleting the email link as well when an approved request is removed.
That would silently disconnect the member from their player, which is the
damage this plan prevents.

## Changes

1. `src/worker/app.ts` — select `requester_sub, status`, return 409 for a
   non-pending row, and add `AND status = 'pending'` to the delete.
2. `tests/groups.test.ts` — approve a link claim, then try to delete the request
   as the member and as the owner; both get 409, and the member's
   `player-requests` read still reports `connected: true` with the player id.

## Risks and rollback

- A stale UI that still shows a Cancel button after approval now gets a clear
  409 instead of a silent removal. Revert is the handler change.

## Verification

`bun run typecheck` and `bun test tests/groups.test.ts`. The new test fails
before the change: the member's delete returns 200 and `connected` becomes
false.

## Out of scope

- Approval races between two editors (the claim `UPDATE` already settles it).
- A "disconnect me" action for members.
