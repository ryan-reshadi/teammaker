# Group gallery at `/explore`

**Status:** shipped in `aa310cb` · **Severity:** S2 · **Confidence:** confirmed · **Effort:** M

## Problem

There is no way to find a group you were not invited to. The group list is
exactly the groups you own or belong to (`listGroups` joins
`group_members`), and the client addresses only those. Public and transparent
groups exist as a setting after plan 01, but they are invisible.

## Desired behaviour

- `/explore` is a browsable gallery of **public** and **transparent** groups,
  newest activity first.
- A search box filters by group name, owner display name and tag label,
  case-insensitively, with the same result list updating as the query changes.
- Each card shows the group name, owner name, visibility as a plain chip
  ("Open to join" / "Open to view"), player count, member count, the group's tag
  labels and when it was last updated. No account emails, no member names, no
  invite tokens, no match data.
- Opening a card opens that group in the app read-only, exactly as a
  non-member read from plan 01: the roster, the balanced/custom/optimize
  builders and profiles all work; no edits, no Share, and a **Join group**
  action only for a public group.
- The address is shareable: `/explore` can be linked and the browser's Back
  button leaves the opened group and returns to the same query.

## Approach

1. **`GET /api/gallery`** — registered before the group guards (it is not under
   `/api/groups`), unauthenticated, and rate-limited per host address like
   `/api/health` (the existing `allowRequest` / `clientKey` / `hostPlatform`
   helpers), 60 requests per minute.

   Query: `?q=` (optional, ≤ 40 characters, trimmed, internal whitespace
   collapsed, `%`, `_` and `\` escaped for `LIKE`) and `?offset=` (0–500, page
   size 24).

   ```sql
   SELECT g.id, g.name, g.visibility, g.owner_name, g.updated_at,
          (SELECT COUNT(*) FROM players p
            WHERE p.group_id = g.id AND p.deleted_at IS NULL) AS player_count,
          (SELECT COUNT(*) FROM group_members m
            WHERE m.group_id = g.id) + 1 AS member_count,
          COALESCE((SELECT json_group_array(t.label) FROM group_tags t WHERE t.group_id = g.id), '[]') AS tag_labels
   FROM groups g
   WHERE g.deleted_at IS NULL AND g.visibility IN ('public', 'transparent')
     AND (? = '' OR g.name LIKE ? ESCAPE '\' OR g.owner_name LIKE ? ESCAPE '\'
          OR EXISTS (SELECT 1 FROM group_tags t WHERE t.group_id = g.id
                     AND t.label LIKE ? ESCAPE '\'))
   ORDER BY g.updated_at DESC, g.id ASC
   LIMIT 24 OFFSET ?
   ```

   `json_group_array` is available on D1 and libSQL; parse defensively (a
   malformed value becomes `[]`). Response:

   ```ts
   export type GalleryGroup = {
     id: string
     name: string
     ownerName: string
     visibility: 'public' | 'transparent'
     playerCount: number
     memberCount: number
     tags: string[]
     updatedAt: number
   }
   ```

   Never include `owner_email`, members, players, invites or `k_factor`.
   A deleted group disappears immediately because the query reads
   `deleted_at` each time; no cache.

2. **Client routing.** `App.tsx` already parses `window.location.pathname` for
   `/join/…` and `/player/…`. Add:

   ```ts
   const readGalleryRoute = () => /^\/explore\/?$/.test(window.location.pathname)
   ```

   plus a `browse` state and a `popstate` handler that updates it, so Back
   returns to Explore. `history.pushState` when opening a card and when
   returning, mirroring the profile route's pattern.

3. **Opening a card.** `App` gains `openedGroupId` (session-only, never
   written by `writeActiveGroupId`). Opening:
   - `GET /api/groups/:id`; on 401 show the sign-in prompt
     (`signInHref(session.mode, '/explore')`), on 404/403 a short "This group is
     no longer open." and stay in Explore;
   - on success set `group`, `openedGroupId`, and `activeId`; use
     `createGuestStore(id)` for the read-only store (plan 01);
   - the live poll, roster load, profile links and solver all use existing
     code paths with `activeId`;
   - `refreshGroups` and the initial group-pick effect must not replace the
     opened group while `openedGroupId` is set; leaving the group clears it and
     returns to `/explore`.
   - Local state keys (`readSitOuts`, `readCollapsed`, `readLocalRounds`) are
     keyed by group id and remain device-local; a visitor's sit-outs and saved
     rounds stay on their device, which is the existing rule.

4. **`src/client/components/Gallery.tsx`** — presentational plus fetch:

   - debounced (250 ms) search input labelled "Search groups", clear button;
   - a grid of cards: name, owner, visibility chip, `n players · m members`,
     tag chips, relative "updated" line, and an **Open** button ("Open to
     view"/"Open and join" label);
   - "Load more" appends the next offset; a new query resets to offset 0;
   - empty state distinguishes "No groups match …" from "No public groups yet";
   - errors render inline and keep the last results;
   - signed out: cards stay visible but **Open** becomes "Sign in to open"
     pointing at the current auth mode; the page explains the gallery is
     browsable without an account.
   - `aria-live` result count, keyboard-reachable cards, and the existing
     `dialog`/`card`/`chip` classes where they fit.

5. **Header.** A quiet **Explore** link/button beside the group switcher for
   signed-in users; signed-out visitors on `/explore` keep the same page. On
   narrow screens it collapses into the same action row as Share. Add no badge
   or notification.

6. **Docs.** README: a **Gallery** bullet under What it does, `/api/gallery` in
   the API table, a note that listing is owner-controlled and search is public,
   and the data-model line for `groups.visibility`.

## Changes

- `src/worker/app.ts` — `GET /api/gallery` and its rate limiter.
- `src/shared/types.ts` — `GalleryGroup`.
- `src/client/components/Gallery.tsx` (new).
- `src/client/App.tsx` — `/explore` route, opened-group state, header entry.
- `src/client/style.css` — gallery grid, search, chips, empty state.
- `tests/gallery.test.ts` (new, Miniflare):
  - only public and transparent groups are listed; private and deleted are not;
  - search matches name, owner name and tag label, case-insensitively, and
    escapes `%`/`_`;
  - pagination returns stable, non-overlapping pages and caps the offset;
  - the payload carries no email, member, player or invite field;
  - a signed-out request succeeds; the gallery is rate-limited.
- `tests/gallery-browser.test.tsx` (new) — search narrows the cards, opening a
  transparent group renders the read-only roster and hides Share/edit actions,
  opening a public group offers **Join group**.

## Risks and rollback

- **Public scraping.** Everything on a card is deliberately non-sensitive, but
  a listed group is enumerable. Default private, owner-only switching, a
  page-size cap and a per-instance rate limit keep that bounded. No member
  identities or emails are exposed.
- **Broken search on libSQL.** `ESCAPE '\'` and `json_group_array` should be
  verified in `tests/libsql.test.ts` against Bun SQLite before shipping; if a
  host rejects the escape clause, filter the 24-row page in the Worker instead
  (bounded work, same result shape).
- **Group id disclosure.** IDs are UUIDs and public/transparent groups are
  readable by anyone signed in, so exposing the id on a card grants nothing a
  search click would not. Private group ids never appear.
- **Stale gallery after a visibility change.** No cache and `updated_at` moves
  on the PATCH, so a group leaves or enters the list on the next request.
- **Rollback.** Hide the Explore entry and remove the route; the column stays
  and defaults to private, so nothing is exposed without it.

## Verification

- `bun test tests/gallery.test.ts tests/gallery-browser.test.tsx`.
- `bun test` and `bun run typecheck`.
- Manual: two accounts, one owning a public and one a transparent group; search
  both by name and tag from a third account; open the public one, join, confirm
  the roster becomes editable only where the role allows; Back returns to the
  query.
