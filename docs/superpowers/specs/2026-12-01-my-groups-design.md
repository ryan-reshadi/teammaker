# My groups: owned, shared and bookmarked — design

**Status:** approved and shipped · **Decided by the user:** 2026-12-01

## Intent

A player should be able to see, in one place, the groups they own, the groups
they were let into, and the groups they saved for later — and they should never
lose a group silently. Today the only view of "your groups" is one header
`<select>`, and there is no way to keep a group as a shortcut.

"Given access" already has a precise meaning in the data: accepting an invite
link and having a player request approved both write a `group_members` row (a
public join does too), and `role === 'owner'` marks the groups you created. So
the owned/shared split needs no new query — `/api/groups` already answers it.

## Goals

- One page listing **owned**, **shared with you** and **bookmarked** groups,
  reachable from the header, the account menu and its own address `/groups`.
- Bookmarking from wherever a group appears: Explore cards, the open group's
  header, and the cards on this page.
- When a bookmarked group stops being reachable, say so — in the app, once —
  and keep the bookmark so the person can see what went away.
- No new dependency, no new email infrastructure, no change to who may read
  what.

## Non-goals

- Email or push notification of any kind (the earlier group plans scope email
  out and there is no mail infrastructure).
- Blind bookmarking by id of a group you cannot read: saving is authorised
  exactly like reading.
- A "request pending" list, bookmark folders, manual ordering.
- Any change to device-only (signed-out, local preview) mode: bookmarks belong
  to an account, so the section is absent there.

## Approaches considered

1. **A dedicated `/groups` page (chosen).** Matches `/explore` and `/me`, which
   are already full-screen pages with their own URL, `popstate` handling and
   Back. Three lists, lost-access rows and empty states fit. Linkable.
2. **A dropdown panel from the header.** Cheaper, but three lists plus a lost
   block do not fit a header popup; it would scroll awkwardly and duplicate a
   page later anyway.
3. **Only `optgroup`s in the existing select.** Least work, but no tabs, no
   lost-access state, and `<option>` cannot hold a bookmark toggle.

The page also carries the two `optgroup`s into the header switcher, so the
owned/shared distinction is visible everywhere without a second component.

## Constraints

- A removed member, a group turned private and an archived group all answer
  404 from every `/api/groups/:id` route. Bookmarks must therefore live outside
  `groupGuard`, or a lost bookmark could neither be read nor cleared.
- D1 and libSQL share one schema; anything added must be a plain `CREATE TABLE
  IF NOT EXISTS` / `CREATE INDEX`, not a vendor extension.
- The app already owns a motion system (`--dur-*`, `--ease-*`, `rise`,
  `reveal`, one reduced-motion rule). Animation here uses only `transform` and
  `opacity`.

## Data

```sql
group_bookmarks(user_sub TEXT, group_id TEXT, created_at INTEGER,
                lost_at INTEGER, noticed_at INTEGER,
                PRIMARY KEY (user_sub, group_id))
CREATE INDEX group_bookmarks_user ON group_bookmarks(user_sub)
```

- `lost_at` is set the first time a read finds the group unreachable, and
  cleared (with `noticed_at`) when it becomes reachable again.
- `noticed_at` records that the person was told, so the notice appears once.
- The row holds no access of its own; `loadBookmarks` decides `accessible` from
  ownership, membership and visibility on every read.

## API

| Method | Path | Behaviour |
|---|---|---|
| GET | `/api/bookmarks` | this account's bookmarks with `accessible`, `lostAt`, `noticedAt`, role, visibility and counts |
| PUT | `/api/bookmarks/:groupId` | 201, or 200 when already saved; 404 for a missing/archived group or a private one the caller cannot read (no existence leak); 400 at 200 bookmarks |
| DELETE | `/api/bookmarks/:groupId` | always allowed, including without access — the only way to clear a lost row |
| POST | `/api/bookmarks/acknowledge` | marks this account's lost-but-unnoticed rows as noticed |

All four use `sessionGuard`, which enforces same-origin mutations, so no group
membership is consulted — deliberately, since the whole point is to survive its
loss. The response is already `Cache-Control: private, no-store` like the rest.

## Client

- **`MyGroups` page** (`src/client/components/MyGroups.tsx`) at `/groups`.
  Tabs Owned / Shared / Bookmarked with counts, real `tablist`/`tab`/`tabpanel`
  semantics, roving tabindex and ←/→/Home/End. Opening the page re-reads the
  bookmarks so a seat removed in another tab is reported there.
- **Header**: a "My groups" pill with a warning badge when bookmarks are lost,
  an account-menu item, two switcher `optgroup`s, and a Bookmark toggle while a
  group is open.
- **Explore**: each card becomes `<li>` + content button + sibling bookmark
  button, because a control inside a button is neither valid nor reachable.
- **Lost access**: the Bookmarked tab leads with a "No longer available" block —
  name, why, "ask an owner for a new invite", Remove. On load the app also
  shows its existing notice row for bookmarks that lost access and were not yet
  noticed: Review opens the Bookmarked tab; Got it acknowledges.
- **Optimistic toggle** with a `role="status"` announcement and a server re-read
  afterwards; a refusal restores the list and shows the error.

## Motion

The tab pill slides with `translateX(calc(var(--tab) * 100%))`; cards rise with
a capped `animation-delay` per index; the bookmark glyph pops once per
activation via a key counter. No layout is measured or animated, and the global
reduced-motion rule removes all three.

## Accessibility

`aria-pressed` on bookmark toggles with a stable name (`Bookmark “X”`) so they
read as toggles; ≥44px targets on coarse pointers; the lost state carries text
as well as colour; focus returns to the page's trigger when it closes.

## Verification

`tests/bookmarks.test.ts` covers the API promise (idempotency, no existence
leak, loss on removal/archive/privacy change, restoration, acknowledge scoping,
per-account isolation, 401/403). `tests/my-groups-browser.test.tsx` drives the
real app: the owned/shared split, keyboard tab movement, bookmarking from
Explore, the notice and lost row, and dismissal surviving a reload.

## Left to the builder

Exact copy, chip wording, and whether a future pass adds a "request pending"
section or a bookmark count in the header — none of which changes the design.
