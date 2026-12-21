# Reconcile the README limits and backup table

**Status:** proposed · **Severity:** S4 · **Confidence:** confirmed · **Effort:** S

## Problem

The README contradicts itself and the code on two points. The "Current limits"
section still describes the realtime feature as not existing, and the data model
omits the backup table the new Elo migration creates. A reader trusting the
limits section would think presence and the fast room poll were never shipped.

## Evidence

- `README.md:880-881`: "Live updates are revision-polled (~2.5 s while the tab is
  visible). There is no presence indicator, and simultaneous edits are
  last-write-wins."
- `README.md:346-367` describes the presence chip, the room, and the poll
  running every 15 s while the room is healthy, every 2.5 s otherwise, matching
  `src/client/App.tsx:872` and the chip at `src/client/App.tsx:1898-1905`.
- `README.md:456` names `elo_v7_backup`, and `scripts/migrate-elo.ts:200-203`
  creates it, but the data model block (`README.md:478-563`) does not list it.
- `docs/improvements/2026-11-27/plans/04-roster-history-render.md:3` still says
  **proposed** although `src/client/components/Roster.tsx:736-741` gates
  `playerHistory` on the open panel.

## Desired behaviour

- "Current limits" states the realtime behaviour as shipped: the room and its
  presence chip, the 15 s/2.5 s poll, and last-write-wins for simultaneous edits.
- The data model lists `elo_v7_backup` as a migration-only table holding private
  pre-migration history, with no runtime reads.
- The roster-history plan carries the implemented status.

## Approach

Edit the three passages in place. Keep the limits bullet short and point at the
Live updates section rather than repeating its protocol details.

## Changes

1. `README.md` — rewrite the live-updates bullet in "Current limits"; add
   `elo_v7_backup(group_id TEXT PRIMARY KEY, rev INTEGER, saved_at INTEGER,
   players TEXT, events TEXT, results TEXT)` after `group_squashes` in the data
   model block, with a one-line note that only `scripts/migrate-elo.ts` reads or
   writes it.
2. `docs/improvements/2026-11-27/plans/04-roster-history-render.md` — change the
   status line to implemented and name `Roster.tsx` as the location.

## Risks and rollback

Documentation only; no runtime effect.

## Verification

Read the changed README passages against `src/client/App.tsx:872,1898-1905` and
`scripts/migrate-elo.ts:198-203`. No test or build change is needed for a docs
edit; `bun test` is unaffected.

## Out of scope

- Rewriting the Live updates section itself.
- Documenting the hub's internal protocol beyond the existing reference.
