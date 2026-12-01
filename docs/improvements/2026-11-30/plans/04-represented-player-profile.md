# Represented-player profile at `/me`

**Status:** shipped in `10ff1a3` · **Severity:** S3 · **Confidence:** confirmed · **Effort:** S

## Problem

A player connection already follows the account across devices (an approved
claim plus a linked email), and `/api/groups/:id/player-requests` returns
`playerIds` for the current group only. There is no place to see every player
you represent across groups, or which public groups you are part of.

## Desired behaviour

- Signed in, `/me` lists every **public or transparent** group where an
  approved claim still connects the account to a live player, and names that
  player (display name, username, current elo).
- Each row links to the player's existing profile at
  `/player/<groupId>/<playerId>`; groups you cannot currently read are not
  listed.
- Private groups are excluded, as decided. Owned and editor groups where you
  hold no player are not listed either.
- No public URL, no handle, no other account's data. Signed out, `/me` asks you
  to sign in and then returns there.
- Empty state explains that representing a player starts with a claim.

## Approach

1. **`GET /api/me/profile`** with `sessionGuard(authenticate)`, so it needs an
   account, a database and the schema but no group membership. Rate-limited
   with the existing replay-read limiter (120/min per account) because it joins
   the log-free tables only and is cheap, but it is still a per-account read.

   One query, mirroring the `playerIds` SQL already in
   `GET /api/groups/:groupId/player-requests`, which is the authority on "this
   account holds this player":

   ```sql
   SELECT g.id AS group_id, g.name AS group_name, g.visibility,
          p.id AS player_id, p.name, p.username, p.elo, p.tags,
          p.deleted_at, g.updated_at
   FROM group_player_requests r
   JOIN groups g
     ON g.id = r.group_id AND g.deleted_at IS NULL
    AND g.visibility IN ('public', 'transparent')
   JOIN players p
     ON p.group_id = r.group_id
    AND (p.id = r.player_id OR (r.player_id IS NULL AND p.owner_sub = r.requester_sub))
   JOIN group_player_emails e
     ON e.group_id = p.group_id AND e.player_id = p.id AND e.email = r.email
   WHERE r.requester_sub = ? AND r.status = 'approved'
     AND p.deleted_at IS NULL
   ORDER BY g.updated_at DESC, g.name ASC, p.name ASC
   ```

   The email join keeps the existing guarantee: disconnect the email and the
   representation disappears, because the connection is editorial data, not a
   permanent grant. `DISTINCT` handles a player reached by more than one
   approved row; one row per (group, player).

   Response:

   ```ts
   export type RepresentedPlayer = {
     group: { id: string; name: string; visibility: 'public' | 'transparent' }
     player: { id: string; name: string; username: string; elo: number; tags: string[] }
   }
   ```

   Tags are normalised against the group's tag list the same way
   `loadPlayers` does (one `loadTags` per distinct group, capped by the number
   of groups returned). If a group's tags cannot be loaded, return the player
   with `tags: []` rather than failing the page.

2. **Client.**
   - `src/client/components/MeProfile.tsx` (new): page header "Your players",
     one card per row with the group name, a "Open to join"/"Open to view"
     chip, the player name and username, elo badge and tags; the card is a link
     to `/player/<group>/<player>`; a footer line "Connected by an approved
     claim. An editor can disconnect you." Empty state with a short
     explanation and a link to Explore.
   - `App.tsx`: a `readMeRoute()` for `/me`, a `me` state driven by `popstate`,
     and a header entry on the account name (currently display-only) that is a
     real link/button to `/me`. The page renders above the group workspace like
     the full-screen profile does, and **Back**, Escape and the browser's back
     button return to the group that was open.
   - The profile is fetched on open, not polled: it changes only when a claim
     is approved or an email is disconnected, both of which require an action
     from another tab. A **Refresh** action is unnecessary; reopening refetches.
   - Signed out: render the same sign-in prompt pattern as `/explore` and the
     player route, with the return path `/me`.

3. **Docs.** README: a **Your players** bullet under What it does, the
   `/api/me/profile` row in the API table, and one line in Player connections
   that the profile collects approved claims across public groups. State the
   private-group exclusion explicitly.

## Changes

- `src/worker/app.ts` — `GET /api/me/profile`.
- `src/shared/types.ts` — `RepresentedPlayer`.
- `src/client/components/MeProfile.tsx` (new).
- `src/client/App.tsx` — `/me` route, account link, render branch.
- `src/client/style.css` — profile card list and empty state.
- `tests/me-profile.test.ts` (new, Miniflare):
  - an approved claim in a public group appears with the right player and elo;
  - a pending claim, a dismissed request and an approved claim whose email was
    disconnected are all absent;
  - a private group is excluded even when the claim is approved;
  - an archived player is excluded;
  - another account's claim is never returned;
  - two approved claims in two groups return two rows; a duplicate approved
    row for the same player returns one;
  - signed out → 401;
  - tags are filtered to the group's current tag list.
- The browser journeys live in `tests/visibility-browser.test.tsx` alongside
  the gallery and join flows: the page opens from the header, shows the row,
  opens its group, and a signed-out `/me` asks for a sign-in.

## Risks and rollback

- **Leaking a private group's name through a stale claim.** The visibility
  predicate is in the query, so a group switched to private disappears from
  `/me` immediately, even while the claim stays approved. Keep that test.
- **Email disconnect surprise.** Disconnecting an email removes the row here,
  which matches how the roster's **You** marker already behaves. The page says
  so instead of silently dropping it.
- **Duplicate rows.** A player can be reached by a create claim and a later
  link claim; `DISTINCT` (or a group/player unique key in the map) keeps one
  card.
- **Rollback.** Remove the route and the header link; no schema change, no
  existing query touched.

## Verification

- `bun test tests/me-profile.test.ts` and
  `bun test tests/visibility-browser.test.tsx`.
- `bun run typecheck`, then `bun test`.
- Manual: sign in as an account with an approved claim in a public group and
  one in a private group; `/me` shows only the public row, and opening it lands
  on that player's profile; disconnect the email and reload `/me`.
