# Cleaner, more stylish dropdowns — design

**Status:** approved and shipped · **Decided by the user:** 2026-12-01

## Intent

The dropdowns were the one control family that never joined the app's design
language. Seventeen native `<select>`s across eight components, in three
inconsistent footprints (a 36px field, a borderless pill, a 27px assignment
control), and `style.css` never set `appearance` — so Chrome and Edge painted
their own grey select chrome on a page of cream paper and olive hairline. There
was no caret of the app's own and no hover, focus or press state.

The ask was "cleaner and more stylish", not "different behaviour".

## Goals

- One face and one caret across every dropdown, in the cream-paper language the
  chips, pills and inputs already share.
- Hover, focus and press feedback on the app's existing motion rhythm
  (`--dur-1`/`--dur-2`, `--ease-soft`/`--ease-out`), and enter motion for the one
  dropdown panel the app owns (the account menu).
- Keep every dropdown a real `<select>`: keyboard, typeahead, screen readers and
  a phone's own picker stay intact.
- No new dependency.

## Non-goals

- Styling the *open* list. A native select's popup is drawn by the OS and is not
  ours to paint.
- Any change to options, `optgroup`s, labels, values or handlers.
- Restyling non-select inputs, or changing dialog layouts.

## Approaches considered

1. **Restyle the native select (chosen).** The closed control becomes fully
   ours; the open list stays the OS popup. No dependency, accessibility and
   typeahead free, and the browser tests that read `.roster-sort-select.value`
   and `.builder-mode-select.value` keep passing because the element is still a
   `<select>`.
2. **A custom ARIA listbox.** Full control of the open list, but needs roving
   focus, Home/End, Escape, typeahead, `optgroup` support and popover
   positioning so panels in dialogs and card rows do not clip, plus rewriting
   those two tests. Roughly 500 lines for the riskiest thing to get subtly wrong
   for screen readers.
3. **A headless dependency (`@base-ui-components/react` Select).** A new
   dependency in a deliberately dependency-light project, and all seventeen call
   sites still need swapping.

Approach 1 fixes what actually read as basic. If the open list ever needs to be
styled, approach 2 becomes a one-file swap behind the new component.

## Constraints

- A native select's open state is not observable across browsers (`:open` is
  Chromium-only here), so the caret must not pretend to rotate on open. It
  nudges on hover and focus instead.
- The caret has to clear the text: every scattered rule that set `padding` on a
  select had to give that up, or `padding-right` would put the caret over a long
  option.
- The wrapper is the sized element, so the few flex call sites
  (`.share-create`, `.match-add`, `.rivals-row-fields`) had their growth moved
  onto it.

## What was decided, and by whom

**The user** picked approach 1 over the listbox and over the dependency.

**My calls**, all reversible:

- A thin `src/client/components/Select.tsx` wrapping `<span class="select">` →
  `<select class="select-input">` + `CaretDownIcon`; the wrapper carries the
  size class, the select keeps the call site's own classes so nothing that
  targets them had to change.
- `CaretDownIcon` joins `Icons.tsx` on the shared 16px / 1.4-stroke grid.
- Three footprints as CSS modifiers: `field` (36px, 12px radius), `compact`
  (28px, 8px radius, for team assignment inside roster cards), `pill`
  (borderless, for the builder's function menu inside its own pill frame).
- Hover warms the face and borders the control in the accent at 35%;
  `:focus-visible` keeps the app's global ring and adds an accent border; a
  press nudges 1px like every other control.
- The account menu's `▾` rotates from `aria-expanded`, and its popup enters on a
  180ms `select-pop` — the only dropdown panel the app draws itself.
- All of it sits under the existing global `prefers-reduced-motion` rule.

## What is left to the builder

Nothing. A custom listbox panel would be a new request, and would start from the
same `Select` boundary.
