# Group visibility, gallery and user profiles — overview

**Status:** shipped · **Decided by the user:** 2026-11-30 · **Implemented:** 2026-12-01

This is one feature set in four plans. Read this page first; each plan carries
its own problem, approach, changes, risks and verification.

| # | Plan | Depends on | Effort |
|---|---|---|---|
| 01 | [Visibility model and read access](01-visibility-and-read-access.md) | — | M |
| 02 | [Public joining and representation requests](02-public-join-and-claims.md) | 01 | M |
| 03 | [Group gallery at `/explore`](03-group-gallery.md) | 01 | M |
| 04 | [Represented-player profile at `/me`](04-represented-player-profile.md) | 01, 02 | S |

## The three levels

The request names three levels, and the gallery's "public and unlisted" is the
same distinction as public and transparent: **public** groups are open to join,
**transparent** groups (shown as "Open to view" in Explore) are listed so anyone
can look and build but never join by browsing, and **private** groups are
reachable only through a link. Decided by the user on 2026-11-30.

| Capability | Public | Transparent | Private |
|---|---|---|---|
| Appears in `/explore` and its search | yes | yes | no |
| Signed-in non-member opens the group | yes | yes | gets 404 |
| Reads roster, tags, log, profiles, live rev | yes | yes | no |
| Uses balanced, custom and optimize builders | yes (client-side) | yes (client-side) | n/a |
| Joins from the group page | yes, one click, as viewer | no | no |
| Creates their own player | yes, immediately, at the rounded average elo (500 when empty) | only as a request | no |
| Files "connect me to a player" request | an existing player still needs editor approval | yes when the owner toggle is on; the request grants viewer access | only after an invite link is accepted; toggle applies |
| Edits roster, tags, matches, K | owner/editor only | owner/editor only | owner/editor only |
| Sees member list and account emails | members only | members only | members only |
| Counted in `memberCount` | members only | members only | members only |

"Transparent" is the stored value; the interface may say **Open to view**.
"Unlisted" in the original request means transparent, not a fourth level.

## Decisions taken (user answers, 2026-11-30)

1. **Three visibility levels.** Public, transparent and private. The gallery
   lists public and transparent groups.
2. **Public joining is immediate.** A signed-in visitor joins as a **viewer**
   (can build teams, use custom and optimize) and may create a player for
   themselves with a chosen 1–10 band and tags; that player appears on the
   roster at once with no editor approval. Claiming an *existing* player still
   needs an editor, so nobody can take over someone else's record.
3. **Claim requests grant membership.** A non-member filing a request on a
   transparent group becomes a viewer immediately; only the player connection
   waits for an editor. Private groups keep today's invite-then-claim flow.
4. **The profile is represented players only.** Signed in, at `/me`, listing
   the public and transparent groups where an approved claim holds a live
   player, plus which player. No owned-group list, no public URL.
5. **Two switches on a transparent group.** Owner decides separately whether
   visitors may request a new player and whether they may claim an existing
   one; both off leaves invite links as the only way in. A public group always
   allows both.
6. **A public self-created player uses the average.** Name, a required
   username and tags, at the rounded average of the group's live players (500
   when the roster is empty); editors still control the roster afterwards.

## Assumptions worth checking before implementation

- **Explore is browsable signed out; so is every listed group.** The gallery
  route is unauthenticated (names, counts, tags only, rate-limited), and a
  public or transparent group answers its reads for an anonymous visitor, as
  decided while building. Private groups still need a session or a guest seat.
- **Private means no existence leak.** A non-member of a private group still
  gets 404 from `/api/groups/:id`, exactly as today, whether or not a link
  exists.
- **Player emails stay editorial data.** A visitor (including a self-joined
  public viewer) is a viewer for email purposes: the roster carries no
  addresses and the member list is not sent to non-members.
- **Existing groups default to private.** The column is added with
  `DEFAULT 'private'`; nothing becomes discoverable on deploy.

## Non-goals

- No per-group handles or slugs; groups are addressed by their existing id.
- No email invitations, notifications or approval inbox beyond today's
  **Requests** panel.
- No server-side team solving: transparent visitors use the same in-browser
  workers members do.
- No public profile pages, follower lists or avatars.
- No change to device-local (signed-out) mode.

## Shared plumbing

- One new column pair on `groups` (`visibility`, `allow_player_requests`),
  added by the existing idempotent column guard in `src/worker/db.ts`.
- One extra `GroupDetail` field set (`visibility`, `allowPlayerRequests`,
  `visitor`), and one new gallery/user-profile response type in
  `src/shared/types.ts`.
- Access still resolves in `groupGuard` (`src/worker/guard.ts`) — no route
  reads visibility on its own.
- The README permissions table, API table, data model and guest-mode section
  are updated in plan 01, and extended by 02–04 where they add routes.
