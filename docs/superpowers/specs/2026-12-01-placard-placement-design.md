# Placard placement: one card, two gestures

**Date:** 2026-12-01
**Status:** implemented

## Why

In custom mode a player is placed on a team by dragging them from the roster.
The only place a drag could start was a 24×24px grip, `aria-hidden` and easy to
miss, while the drop side was already generous — a whole team card. Someone
arranging several combinations in a row spent most of their effort finding the
grip, not choosing the team. The grip was small because the placard is densely
packed with controls: name button, collapse toggle, ten rating ticks, elo badge,
rating-history arrow, role chips, team menu, Edit, sit-out and remove.

That density is the whole problem: there is no large dead area to turn into a
tap target, and any design that asks someone to "tap anywhere that is not a
control" would mean aiming at 6–8px gaps between controls.

## Goals

- Placing a player is a large, obvious target, repeatable many times in a row.
- Two ways in, from the same surface: tap the player then tap a team, or drag.
- The profile stays one tap away, without competing with placement.
- Keyboard and screen-reader placement gets simpler, not harder.
- No new dependency.

## Non-goals

- No changes to the store, server, elo engine or `assignPlayer` semantics.
- Balanced and Optimize modes are untouched.
- No reordering within a team column; placement is the subject, not ordering.
- No press-and-hold gesture.

## Anti-goals

- A placement mode that makes editing impossible without an explanation.
- A hidden gesture that has to be learned (that is what press-and-hold would be).
- A target that only exists in the gaps between controls.

## Constraints

- React plus the single `src/client/style.css`; no new dependencies.
- Placement must stay on the existing `placeCustomPlayer` path, so the notice,
  the automatic rejoin of a sitting-out player and reconciliation are shared.
- The roster list scrolls inside its own capped panel, so a touch press that
  travels vertically must still scroll it.
- `prefers-reduced-motion` is honoured, as everywhere else in the client.

## Approaches

**A. Bigger grab area (rejected).** Grow the grip to a full-height strip and
start a drag from the row's padding too. Cheap, but it only widens the same
aiming problem, and on a phone the dock still appears mid-gesture.

**B. Whole placard becomes the placement surface (chosen).** In custom mode the
placard stops being an editing surface. It renders as a placement card: a grip,
one large body button carrying the name, rank, elo and current team, a profile
button and a sit-out toggle. One press reads as a tap when it does not travel
and as a drag when it does.

**C. Press-and-hold to lift (rejected).** Idiomatic on touch, but it adds latency
to every move — precisely what makes placing several combinations slow — and is
unidiomatic with a mouse.

**D. Tap a team first, then a player (rejected).** Teams are large targets, but
every roster row would then need a per-team button, which is more chrome than
approach B, and it inverts the thing that is actually being moved.

## The design

Custom mode only, in `src/client/components/Roster.tsx`:

```
⠿ │ #1  Ada Lovelace                  ○  ← availability
  │ @ada · 812 elo   Tap or drag      ◍  ← profile
  │ [Team 2]
```

- The body is one `<button id="placard-arm-…">`, about 260–330px wide and 44px
  tall: the largest target on the card, and the same target the drag starts from.
- The assigned team sits on its own third line, below the name and the elo, so
  it never crowds the name; a player on no team keeps the two-line card.
- The profile button replaces the name as the way to a profile in this mode. It
  is omitted in device-only groups, where no profile exists.
- Availability stays: marking a player unavailable removes them from a team, so
  it belongs to placement rather than editing. It is an icon button carrying the
  app's "Mark unavailable" wording as its accessible name and tooltip, because
  the full label is too long for the card's right column and would take the room
  the name line was built for.
- Rating ticks, the elo editor, the history panel, the tag editor, `Edit`, `×`
  and the assign `<select>` are not rendered in this mode. Leaving Custom brings
  every one of them back, and View full roster still shows every field.
- Folded/expanded state is ignored here, because the placement card is already
  the compact form. Cards drop from about 115px to about 48px, so more of the
  roster fits beside the columns.

### One press, two readings

`src/client/playerDrag.ts` keeps one gesture parser:

- Under 4px of travel then pointerup is a tap: the player is picked up.
- 4px or more becomes a drag, cancelling any pick that was armed.
- The press is abandoned on `pointercancel`, which is what a browser that took
  the gesture for a scroll reports, so scrolling never picks a player up.
- A touch press must travel sideways to become a drag; a vertical one is handed
  back to the list. The grip opts out of that rule — it is the one
  `touch-action: none` surface, so a deliberate drag from it can go any direction.
- A pointer click never arms, because the press already did; only a keyboard
  activation (`detail === 0`) reaches the click handler.

### Targets while armed

The pick lives in `App` as `armedId`, and every placement still runs through
`placeCustomPlayer`.

- Wide screens: each custom column renders a real `<button>` under its head,
  `Place Ada on Team 2`. The placement bar carries Bench and Cancel.
- Narrow screens: the dock becomes the placement bar the moment a player is
  picked up, with 44px chips for every team, plus Bench and Cancel. It no longer
  waits for a drag to travel before appearing.
- The armed card carries a ring and `Tap a team`; a second tap on it, Escape, or
  Cancel gives the player back, and placing returns focus to the card.

### Accessibility

- The body button's name changes with the mode: `Move Ada to a team`, then
  `Cancel moving Ada`.
- Targets are buttons, so the keyboard path is: focus the card, Enter to pick up,
  Tab to the team button, Enter to place. This replaces the `<select>` that used
  to sit in the footer.
- The existing `role="status"` live region announces the pick, the placement and
  the cancellation.

## Tradeoff

While the builder is in Custom the rail cannot rate or tag a player, and the name
opens placement instead of a profile. Both are the cost of the card being one
target; both are undone by leaving Custom, and the full roster view still has
every field.

## Decided by the user

- The whole card becomes the team-selection surface in custom generation mode.
- Tap-then-tap and drag-and-drop are both kept, on the same card.
- A separate profile button belongs where the drag icon used to be.

## My calls

- The grip survives as an explicit drag handle, because it is the only surface
  that can drag in any direction on touch.
- Availability stays on the placement card; it decides who can be placed at all.
- Availability is icon-only here, with its words as the accessible name, to keep
  the name line roomy.
- Edit and remove step out of the rail in this mode rather than shrinking to fit.
- No animation library: the armed ring, chip press and ghost are the Web
  Animations API and CSS tokens already used across the client.

## What's left to the builder

None; this is implemented. Verify with `npm run typecheck` and `bun test`, then
look at the placement card and the bar at desktop and narrow widths.
