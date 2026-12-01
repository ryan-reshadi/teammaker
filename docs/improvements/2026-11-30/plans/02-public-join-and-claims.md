# Public joining and representation requests

**Status:** shipped in `8e9fce9` · **Severity:** S1 · **Confidence:** confirmed · **Effort:** M

## Problem

Plan 01 lets a signed-in non-member read a public or transparent group, but
there is no way in: membership is only granted by accepting an invite link
(`POST /api/invites/:token/accept`), and a claim is only reachable from inside a
group the caller already belongs to. A public group is therefore readable but
not joinable, and a transparent visitor cannot ask to be connected to a player.

## Desired behaviour

- **Public group, signed-in non-member:** one click joins as a **viewer**.
  They may also create a player for themselves in the same step — name,
  optional username, a 1–10 band (which seeds elo at band × 100) and any of the
  group's tags — and that player is on the roster immediately. No approval.
  Claiming an existing player files a pending request instead.
- **Transparent group, signed-in non-member:** no joining by browsing. When the
  owner's **Let people ask to represent a player** toggle is on, the visitor
  may file a claim; filing it makes them a viewer at once, and the player
  connection waits for an editor. Toggle off: the claim route answers 403.
- **Private group:** unchanged. Access needs an invite, accepting it grants the
  link's role, and a claim filed afterwards behaves as today. The toggle only
  governs non-members.
- **Members** keep today's claim flow regardless of the toggle.
- Every self-service write is bounded and attributed: `players.owner_sub` is
  the account, the roster cap still applies, and a new player starts with the
  elo the joiner chose (no invented history).

## Approach

1. **Extract player creation.** `POST /api/groups/:groupId/players` currently
   validates drafts and builds insert statements inline. Move `readDrafts` /
   the insert statement builder into a new `src/worker/players.ts` exporting:

   ```ts
   readDraft(value, allowedTagIds): PlayerDraft | null
   readDrafts(body, allowedTagIds): PlayerDraft[] | null
   insertPlayers(db, groupId, sub, drafts, at): { players: Player[]; statements: Statement[] }
   ```

   The existing route becomes a thin caller, with the same roster-limit check
   (`ROSTER_LIMIT`, 200) and the same response shape. No behaviour change, and
   the new join route shares exactly the validation the roster uses.

2. **`POST /api/groups/:groupId/join`** (`sessionGuard` is not enough: the
   caller is not a member, so it sits behind `groupGuard` with an exception).
   The guard's write section gains:

   ```ts
   const joining = after === '/join' && c.req.method === 'POST'
   ```

   so a visitor viewer may reach the route. Everything else still refuses.

   Body (all optional):

   ```ts
   { player?: { name, username?, skill, tags? }, claim?: { kind: 'link', playerId } }
   ```

   - Guard: `visibility === 'public'`; otherwise 403 ("This group is open to
     view, not to join.") and 404 for private (no role, so the guard already
     answered).
   - Already a member: idempotent, return the current role and process nothing.
   - `MAX_MEMBERS` (100) check, then insert `group_members` with role `viewer`,
     `invite_id NULL`, display name/email from the account, in the same batch
     as the player rows and one `bumpRev`.
   - `player` present: `insertPlayers` with `sub = user.sub`, `base_elo = elo`.
     Attach the account email (or a supplied, validated one when the account
     has none) to `group_player_emails`, and write an **approved**
     `group_player_requests` row (`kind: 'create'`, `status: 'approved'`,
     `decided_by_sub = user.sub`) so the profile in plan 04 sees the
     representation without another table. Response: `{ group, role, player }`.
   - `claim` (existing player) present: reuse `filePlayerRequest` with
     `invite_id NULL`, `status pending`, response `{ group, request }`. No
     editor bypass: the account is not an editor of this group.
   - Validation errors use the same messages as the roster route; unknown tags
     are dropped/rejected exactly as `readDrafts` does today.

3. **Visitor claims on transparent groups.** In `groupGuard`, allow
   `POST /api/groups/:groupId/player-requests` when
   `visitor && visibility === 'transparent' && allowPlayerRequests`. The route
   distinguishes the two callers with `c.get('member')`:

   - member: today's behaviour, no membership write.
   - visitor: after `filePlayerRequest` succeeds, batch an
     `INSERT INTO group_members … role 'viewer' … ON CONFLICT DO NOTHING` with
     the pending request and `bumpRev`. The answer to the request is
     `{ request, role: 'viewer' }`; the client reloads the group, which now
     answers as a member viewer.
   - toggle off: 403 "This group is not accepting player requests."
     (members excluded from that check).

   `POST /api/groups/:groupId/player-requests/:requestId/approve` gains a
   defensive `INSERT INTO group_members … ON CONFLICT DO NOTHING` in its
   approval batch, so an approved claim materialises viewer access even if the
   request was filed before the membership write existed or was removed between
   filing and approval. Approving still requires editor or owner, and the
   existing self-approval rule (an editor needs the owner for their own claim)
   is unchanged.

4. **UI.**
   - `src/client/components/Groups.tsx`: new `JoinGroupDialog` for a public
     visitor, with two choices:
     - **Create my player** — name, optional username, the existing
       `SkillPicker` (1–10, defaults 5) and `RolePicker` over the group's tags;
       when the account has no email, an email field like the claim form's.
       Submit → `POST …/join` with `{ player }`.
     - **I'm already on the roster** — the existing `PlayerClaimForm`; submit →
       `POST …/join` with `{ claim }`.
     The dialog states that the player appears immediately, and that an
     existing-player claim waits for an editor.
   - Visitor banner in `App.tsx`: for `visibility === 'public'` a **Join
     group** button; for `transparent` with `allowPlayerRequests`, a
     **Request to represent a player** button opening a claim-only dialog
     (`PlayerClaimForm` → `POST /player-requests`). Both close on success,
     then `reloadGroup()` + workspace reload; the banner disappears because the
     caller is now a member viewer.
   - No Share, Members, Requests review, or edit controls for a visitor. The
     roster already derives disabled states from `canEdit` (`role !==
     'viewer'`), and the visitor's role is `viewer`.
   - `ConnectDialog` (member-only today) stays member-only; the transparent
     path is the claim-only dialog, which posts the same
     `GroupPlayerRequest` shape.

5. **Docs.** README: Public/transparent joining rules in the Groups and
   Permissions sections, `POST /api/groups/:id/join` in the API table, and the
   claim-grants-membership sentence in Player connections. Note that a public
   self-created player starts at the chosen band's elo, unlike an
   editor-approved new player (0 elo) from an invite claim.

## Changes

- `src/worker/players.ts` (new) — draft validation and the roster insert.
- `src/worker/app.ts` — thin `POST players`, new `POST /join`, visitor branch
  in `POST /player-requests`, membership insert in approve.
- `src/worker/guard.ts` — `/join` and visitor-claim exceptions.
- `src/worker/groups.ts` — export the limit constants the join route reuses.
- `src/client/components/Groups.tsx` — `JoinGroupDialog`, claim-only dialog,
  banner actions passed through.
- `src/client/App.tsx` — visitor join state, reload after joining.
- `src/client/style.css` — dialog and banner styles.
- `tests/visibility.test.ts` (extend) —
  - public join with no player → viewer row, `canEdit`-equivalent 403 on a
    roster write;
  - public join with a created player → roster contains it, tags filtered
    against the group, elo = band × 100, approved claim row exists;
  - public existing-player claim → pending row, no connection applied;
  - transparent join → 403; transparent visitor claim when toggle on → pending
    request plus viewer membership; toggle off → 403;
  - private group join/claim by a non-member → 404;
  - member claims unchanged by the toggle;
  - approve after a visitor claim does not duplicate membership, and a removed
    member becomes a viewer again on approval;
  - roster cap, member cap and invalid tags/elo refused.
- `tests/connections-browser.test.tsx` or a new
  `tests/visibility-browser.test.tsx` — the join dialog through the real
  Worker: create-player path, claim path, and the transparent request path.

## Risks and rollback

- **Impersonation through an existing-player claim.** Membership is immediate
  on a transparent group, so a claimant can read the roster as a viewer before
  an editor approves. That is already true of a viewer invite, and the
  connection is what grants **You** marker and email chips. Approving is still
  editor-only and a removed membership is not silently restored except through
  an explicit approval.
- **Self-service elo.** A joiner picks their own band, as public groups are
  meant to allow. Editors can correct it; the match log is the real record.
  No `rating_events` row is written, so the replay is untouched.
- **Spam joins.** A public group can accumulate up to `MAX_MEMBERS` (100)
  viewers. The gallery and join routes are rate-limited per instance; an owner
  can remove members, and switching to private stops new joins immediately.
- **Race on join.** Two join requests for the same account rely on the
  `(group_id, user_sub)` primary key with `ON CONFLICT DO NOTHING`; the second
  returns the existing role, not a duplicate.
- **Rollback.** Remove the join route and the guard exception; everything is
  additive and no existing membership shape changed.

## Verification

- `bun test tests/visibility.test.ts` and the connections browser suite.
- `bun run typecheck` and `bun test`.
- Manual: public group in one browser (join + create player), transparent group
  in another (request, approve from the owner, reload), toggle off and confirm
  the claim button disappears and the API refuses it.
