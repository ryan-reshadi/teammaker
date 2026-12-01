# Visibility model and read access

**Status:** shipped in `0adf4d6` · **Severity:** S1 · **Confidence:** confirmed · **Effort:** M

## Problem

Every group is private today: `groupGuard` resolves a role only from
`groups.owner_sub` / `group_members`, so a signed-in non-member gets 404 even
when the owner wants the roster readable. There is no way to say "anyone may
look and build" or "anyone may look and join", and no record of that choice.

## Desired behaviour

- A group has a visibility of `public`, `transparent` or `private`
  (`groups.visibility`, default `private`).
- Private keeps every current behaviour, including the 404 for non-members and
  the invite-link guest seat.
- Transparent and public groups are readable by any signed-in account **and by
  a signed-out visitor** (decided while building): `GET /api/groups/:id`,
  `/players`, `/matches`, `/rev`, `/settings`, `/player-requests` (own rows
  only) and `/players/:pid/profile` answer without a `group_members` row. Every read the roster, solver and profile views need
  works; every write still answers 403.
- A non-member reader is marked in the response (`visitor: true`) and never
  appears in the member list, `memberCount`, or the share panel. The member
  list itself is not sent to a visitor at all — names and account emails are
  membership data.
- The owner alone changes visibility from **Group settings**.
- Existing groups stay private; deploying changes nobody's access.

## Approach

1. **Schema.** Add to the `groups` table in `src/worker/db.ts`:

   ```sql
   visibility TEXT NOT NULL DEFAULT 'private',
   allow_player_requests INTEGER NOT NULL DEFAULT 1
   ```

   Add both to the `CREATE TABLE` text, and add `hasColumn(db, 'groups', …)`
   guards in `ensureColumns` beside `OWNER_EMAIL_COLUMN`. Both statements are
   `ALTER TABLE groups ADD COLUMN …` with defaults, so they are safe on D1,
   libSQL and an existing local file. `allow_player_requests` defaults to 1
   (today's behaviour: members can always file a claim).

   Add a gallery index after the column guard, in `groupIndexes`:
   `CREATE INDEX IF NOT EXISTS groups_listed ON groups(visibility, updated_at DESC)`.

2. **Types.** In `src/shared/types.ts`:

   ```ts
   export type GroupVisibility = 'public' | 'transparent' | 'private'
   ```

   `GroupDetail` gains required `visibility`, `allowPlayerRequests` and
   `visitor: boolean`. `GroupSummary` stays as it is: the switcher does not need
   to badge what you already belong to, and adding it would churn every fixture.
   Fixtures that build a `GroupDetail` (notably the browser suites) get the
   three fields; keep the values explicit in tests.

3. **Access resolution.** Add `loadGroupAccess(db, groupId)` in
   `src/worker/groups.ts` returning `{ id, visibility, allowPlayerRequests,
   deleted, ownerSub }` in one query, and use it inside `groupGuard`:

   ```
   memberRole = owner_sub === sub ? 'owner' : member row
   role = memberRole ?? (visibility !== 'private' ? 'viewer' : null)
   visitor = !memberRole && role !== null
   ```

   The signed-out branch is unchanged: no account and no guest seat still
   answers 401, so public/transparent reads need a session. (The gallery itself
   is the only anonymous read; see plan 03.) Set `c.set('member', Boolean(memberRole))`
   so routes can tell a visitor viewer from a member viewer without re-querying.
   Keep `c.get('role')` a plain `GroupRole` so every existing
   owner/editor/viewer check keeps working.

   In the write block, a visitor viewer still hits the existing
   "You have view-only access to this group." 403. Plans 02 adds the only two
   exceptions (`/join` and a visitor's own claim).

4. **Detail.** `loadGroupDetail` selects `g.visibility` and
   `g.allow_player_requests`, returns them, and sets `visitor:
   roleOverride !== undefined ? true : false`-style from a new `visitor`
   argument the guard supplies. When visitor, skip the `group_members` query
   entirely and return `members: []`; `memberCount` may still report the count
   (a number, not a list) so the gallery and header read sensibly. Visitor
   sees `ownerName` and the tag list, nothing else.

5. **Write path.** `PATCH /api/groups/:groupId` accepts `visibility` and
   `allowPlayerRequests` but only for the owner:

   ```ts
   if (('visibility' in patch || 'allowPlayerRequests' in patch) && role !== 'owner')
     return c.json({ error: 'Only the group owner can change who can see it.' }, 403)
   ```

   Validate `visibility` against `GroupVisibility` and
   `allowPlayerRequests` as a boolean. `POST /api/groups` accepts an optional
   `visibility` for the new-group dialog (default private), owner-minted. An
   editor may still rename or set K.

6. **Client.**
   - `GroupSettingsDialog` (`src/client/components/Groups.tsx`) gets an
     owner-only **Who can see this group** section: three radio rows
     (Public / Open to view / Private) with the consequence spelled out, plus
     the **Let people ask to represent a player** toggle. Non-owners see the
     current setting as text, not a control.
   - `NewGroupDialog` gets the same three-way choice, default Private.
   - `GroupDetail.visitor` drives a small banner: "Public group — you are
     viewing it. Build teams with the roster; changes need an editor." The
     group switcher keeps showing the visitor group by name without pretending
     it is in the account's list.
   - `storeFor` in `App.tsx` uses `createGuestStore(id)` for a visiting
     non-member (as for an invite guest), because that store already refuses
     writes locally instead of issuing doomed requests. Membership still uses
     `createStore(true, id)`.

7. **Docs.** README: new **Visibility** subsection under Groups, the
   permissions table gains a "Non-member (public/transparent)" column note,
   API table gains the PATCH fields, data model gains the two columns. State
   that a visitor never sees member emails or the member list.

## Changes

- `src/worker/db.ts` — two columns, two guards, one index.
- `src/worker/groups.ts` — `GroupRow`, `loadGroupAccess`, `loadGroupDetail`.
- `src/worker/guard.ts` — visibility-aware role resolution, `member` variable.
- `src/worker/app.ts` — PATCH group fields, `POST /api/groups` visibility,
  detail call sites pass the visitor flag.
- `src/shared/types.ts` — `GroupVisibility`, `GroupDetail` fields.
- `src/client/App.tsx` — visitor banner, read-only store, group loading.
- `src/client/components/Groups.tsx` — settings and new-group controls.
- `src/client/style.css` — visibility banner and radio rows.
- `tests/visibility.test.ts` (new) — API level against Miniflare:
  - default group is private and 404s for a non-member;
  - transparent/public answer `GET /api/groups/:id` and `/players` with
    `visitor: true`, `members: []`, and no emails in the roster;
  - every mutation returns 403 for a visitor (PATCH/DELETE player, tags, K,
    matches, invites, members);
  - a private group still 404s for a signed-in non-member and for a
    signed-out caller all three answer 401;
  - only the owner can change visibility; an editor gets 403;
  - a deleted group 404s regardless of visibility.
- Browser fixtures and `tests/libsql.test.ts` header helpers as needed.

## Risks and rollback

- **Leak through a careless route.** Any new group route that reads the group
  id without the guard would bypass this. The guard covers
  `/api/groups/:groupId` and `/api/groups/:groupId/*`; plans 02–04 add routes
  behind the same mounts, and the test list above asserts the negative cases.
- **Member list exposure.** `loadGroupDetail` currently returns every member's
  display name to any member. A visitor is not a member, so the early return is
  the whole fix; keep the test that a visitor response contains no member
  names.
- **Visibility flips in use.** Switching a group from public to private must
  take effect on the next request, not on the next session: the guard reads
  the column each time, and the live poll already refetches detail, so a
  viewer sees the 404 on their next poll. No cache is involved.
- **Rollback.** Set every row back to `private` (default) or drop the columns;
  reads and writes return to today's behaviour. Default-private means the
  change is dormant until an owner opts in.

## Verification

- `bun test tests/visibility.test.ts` — fails before the schema/guard change,
  passes after.
- `bun test` — the existing groups, app, libsql and browser suites still pass.
- `bun run typecheck`.
- Manual, local dev: create a group, set it transparent, open it in a second
  browser profile signed in as another account, confirm the roster and builder
  load, that Share/Members are absent and every edit is refused.
