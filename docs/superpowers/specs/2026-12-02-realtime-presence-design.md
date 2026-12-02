# Live presence and instant refresh — design

**Status:** approved 2026-12-02 · **Decided by the user:** 2026-12-02

## Intent and why

A group is a shared roster that several people keep open at once. Today the only
sign another person is there is a 2.5-second revision poll and a notice that says
"Updated from a teammate" after the fact. This adds a realtime room per group so
a teammate's edit lands immediately and the header can say who is around.

The routing is unchanged: D1 remains the only authority. The room carries a
revision number and presence names, never ratings, rosters or permissions.

## Goals

- A roster, tag, K or match change made by one member reaches the others in
  under a second while their tab is open.
- The header shows how many members are connected to the open group, and their
  names on hover, to every member including viewers.
- Losing the socket is invisible in function: polling returns and the tab keeps
  working.

## Non-goals (v1)

- No curling, typing indicators, draft sharing or collaborative form editing.
- No presence for guests (invite-link readers) or visitors of a listed group.
- No realtime on the Vercel deployment, which has no Durable Object binding.
- No authoritative data in a broadcast; no client may publish.
- No change to sign-in, membership or the rating engine.

## Rooms and tickets

- **Room = group**, named `group:<sha256(groupId) first 40 hex>`. Hashing fits
  the platform's room alphabet for every id shape and keeps the room from naming
  the group.
- `POST /api/groups/:groupId/realtime-ticket` sits behind the existing
  `groupGuard`, so membership, archived groups, revoked seats and same-origin
  checks are the ones already enforced. Guests and visitors answer 403: presence
  is membership data, and the guest already receives no member list.
- The ticket names `userId` = the session `sub` (Google or Freebuff). The
  platform validates only shape and length, so no Freebuff identity is required;
  this was verified against `freebuff-realtime/server.js`.
- The server chooses capabilities: `publish: false` for everyone, `presence:
  true`. Clients have nothing to publish, so an untrusted broadcast cannot exist.
  The server publishes `group-rev` after a successful write.
- Tickets are single-use and expire in 30 s; the client renews shortly before
  expiry, and every renewal reauthorizes through the guard. Removing a member
  takes effect by the next ticket, at most the current socket's lifetime.

## Presence

- After `ready`, the client sends one presence payload `{ name }`, the member's
  display name for that group, cleaned and capped at 80 characters. It is resent
  on reconnect only; there is no heartbeat.
- The header renders "N online" (the reader included) with the names in a title.
  Names come from presence data, never from user ids.
- Presence is ephemeral by design. A stale name is corrected on the next
  reconnect; nothing is stored.

## Failure behaviour

- No `REALTIME` binding (Vercel, local dev without the helper): the ticket route
  answers 503, the client stays off, and the poll runs at its current 2.5 s.
- Connected: the poll slows to 15 s as a safety net.
- Socket closed or renewal refused: the hook backs off, the poll returns to
  2.5 s, and the header says "Live paused — polling". Every `ready` re-syncs the
  workspace, so a dropped connection cannot leave stale data behind.
- Publishing is best effort and never awaited on the write path; a failed
  publish costs one poll interval, not the write.

## Costs and limits

- One Durable Object room per open group, 32 connections per room and 128 per
  environment, shared with everything else the site does. Presence and
  broadcasts are free of D1 writes.
- Notifications are not retroactive: a member who is offline sees the change on
  their next poll or reconnect, as today.

## Decisions left to the builder

- The exact chip copy and the slow-poll interval (15 s chosen).
- Whether the poll keeps its current failure notice wording (it does).

## Implementation status (2026-12-02)

Built as described. `deploy.json` carries `realtime: true`;
`src/worker/realtime.ts` mints tickets and publishes; the ticket route lives in
`src/worker/app.ts`; `src/client/realtime.ts` owns connect/renew/backoff and
presence; `App.tsx` adds the Live chip, the 15 s/2.5 s poll switch and the
own-write revision claim (`src/client/syncRev.ts`).

Verification:

- `tests/realtime.test.ts` runs the Worker against a recording stand-in hub: a
  member and a viewer receive a ticket with `publish: false, presence: true`
  and `userId` = session sub; an anonymous caller gets 401 and a visitor 403; a
  foreign Origin gets 403; the route answers 503 with no binding; a successful
  write publishes `group-rev` with the new revision, and a read publishes
  nothing. `cache-control` is `private, no-store`.
- `tests/syncRev.test.ts` covers the own-write claim, including a teammate write
  racing one of ours (reloaded and announced) and a pre-load null base.
- The local two-client check passed: helper Worker on 127.0.0.1:8788 and the
  app under `wrangler dev` with `wrangler.realtime.jsonc`, both local. Two
  sockets minted tickets through the app route, saw each other's presence
  (`members.length === 2`), and received `group-rev` with a numeric revision
  after a write through the app's API. The helper logged both `101 Switching
  Protocols` upgrades.
- `bun run dev` cannot host the room: `@cloudflare/vite-plugin` runs the app in
  its own runtime, which cannot reach a helper Worker started by a separate
  `wrangler dev` (the ticket route correctly answers 503 and the app stays on
  polling). The everyday server therefore has no `REALTIME` binding; the room
  is exercised under Wrangler with `wrangler.realtime.jsonc`, as documented in
  its header and the README. Sites injects its own binding on deploy.
- The Live chip itself was not observed in a browser; it follows the client
  hook's status, which the local check did not drive through a browser.
