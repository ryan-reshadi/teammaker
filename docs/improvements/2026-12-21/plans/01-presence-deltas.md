# Presence deltas replace the whole online list

**Status:** proposed · **Severity:** S2 · **Confidence:** confirmed (traced) · **Effort:** S

## Problem

The live presence chip shows the wrong number of people online as soon as two
members are connected. The realtime hub sends a full `presence` snapshot when a
socket connects or closes, but sends a single-member `presence_update` delta
whenever a socket announces or changes its presence data. The app's client
handler stores the delta as if it were the full list, so every join, name
announcement or presence change collapses the chip to one member, and a leave
can clear it entirely.

## Evidence

- `freebuff-realtime/worker.js:470-480`: on a `presence` message from a socket,
  the hub broadcasts `{ type: 'presence_update', member: { connectionId, userId, data } }`
  to the room. The full snapshot is only sent by `#presence` (`:217-235`), on
  connect and close.
- `freebuff-realtime/browser.js:58-62`: the shipped helper keeps a `Map` keyed by
  `connectionId`, updating it from deltas and normalising the result into a
  `presence` snapshot.
- `src/client/realtime.ts:180-188`: the app's own client instead calls
  `onPresence(named([message.member]).map((label, index) => ({ connectionId: String(index), name: label })))`
  — a one-element list with a fake connection id, discarding every other member.
- `src/client/App.tsx:1898-1901`: the chip renders `presence.length` (and the
  joined names in its `title`), so it reads "1 online" while two or more are
  connected.
- `tests/realtime.test.ts` only covers the ticket route; no test drives the
  client socket handler.

## Desired behaviour

- The chip lists every connected member of the group, one entry per connection,
  including this tab.
- A member announcing a name, updating presence, joining or leaving updates only
  that connection; a full snapshot replaces the list.
- The count matches the hub's socket count for the room.

## Approach

Keep a `Map<string, PresenceMember>` inside `connectRealtime`, mirroring
`freebuff-realtime/browser.js`. Clear it on `ready`; replace it on a `presence`
snapshot; on `presence_update` set or delete the entry keyed by
`member.connectionId` (delete when the member has no usable name) and emit the
map's values. Close/retire clears the map and emits an empty list.

Rejected: importing `freebuff-realtime/browser.js` directly. It fetches its own
ticket and manages its own renewal timer, while this client owns the ticket
request, status reporting and abort handling; switching would replace working
lifecycle code for a small parsing fix. Rejected: synthesising a full list from
the delta in `App.tsx`. The wire parsing belongs with the socket.

## Changes

1. `src/client/realtime.ts` — add the member map; normalise `presence` and
   `presence_update` into snapshots; clear it in `retire` and on `ready`.
2. `tests/realtime.test.ts` (or a new `tests/client-realtime.test.ts`) — drive
   `connectRealtime` with a fake `fetch` and fake `WebSocket`: send `ready`,
   a two-member `presence` snapshot, then a `presence_update` for a third
   connection and one for an existing connection losing its name; assert the
   emitted lists and counts each time. The test fails on the current handler at
   the first delta.

## Risks and rollback

- Presence data stays ephemeral and untrusted (`name` sliced to 80 chars,
  filtered to non-empty strings). A delta without a name removes that
  connection, which matches the hub, since only sockets that sent presence have
  a name.
- No API or data change; revert is the single file edit.

## Verification

`bun run typecheck` and the new focused test:
`bun test tests/realtime.test.ts` (or the new file). Typecheck must pass; the
new assertion on the post-delta member list fails before the change and passes
after it.

## Out of scope

- Server-side hub changes or a different presence payload.
- Showing avatars or idle state in the chip.
