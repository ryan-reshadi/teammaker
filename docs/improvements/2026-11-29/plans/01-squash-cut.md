# A squash can delete almost the whole match log

**Status:** proposed · **Severity:** S1 · **Confidence:** confirmed · **Effort:** M

## Problem

When a group's log reaches the 1000-event cap, the next write compacts it: the
oldest half is folded into each player's replay anchor and deleted. If the
account holds any event written under the old v2/v3 rating formula anywhere
inside the newest 500 entries, the cut jumps forward to just after the *newest*
such event. With one v2 match at position 995 of 1000, the squash deletes 996
entries and keeps 4 — the entire visible match log disappears in one request,
and 496 entries go that the README promises are kept.

Ratings survive (the fold is exact and nothing rewrites `elo`), but the match
history a group reads, re-edits and rematches from is gone irreversibly. Every
account created before the flat-K change (formula 4) has v2 events, so this is
the normal path for existing groups, not a corner.

## Evidence

`src/worker/app.ts:869-875`:

```ts
let cut = events.length - keep
for (let index = events.length - 1; index >= cut; index -= 1) {
  const event = events[index]!
  if (event.kind === 'match' && usesProvisionalK(eventFormula(event.payload))) {
    cut = index + 1
    break
  }
}
```

The scan runs backwards over the kept suffix, so it finds the *newest* v2/v3
event and cuts past it; anything after that event is all that remains.

Reproduced against the real Worker and a Miniflare D1, seeding 1000 events with
the last-but-four carrying `formula: 2` (the helper is the suite's own
`seedLog`, which already accepts a `legacyAt` index):

```
REPRO 1 squash with a v2 event at position 995: removed=996 kept=4
   (documented behaviour: removed=500 kept=500)
REPRO 1 rows left in the log: 4
```

`tests/app.test.ts:1205` asserts the 500/500 case, but `seedLog` only ever
stamps `legacyAt` when a test asks for it and no test asks for an index inside
the kept window, so this path is untested.

The guard itself is justified — `src/shared/elo.ts:226` — because a v2 event's
per-player K depends on how many rated matches preceded it: keep one behind a
deleted prefix and its replay would use provisional K again. What is wrong is
the predicate: *most* v2 events are not actually provisional. Once every tracked
player in an event already has `PROVISIONAL_MATCHES` (5) rated matches behind
them, `provisionalK(k, count)` equals `k`, so the event replays identically
even with the counter reset.

## Desired behaviour

- A group at the cap that logs one more match keeps the newest 500 and loses the
  oldest 500, exactly as documented, in every case where that is safe.
- If a specific kept event genuinely cannot survive the cut (some player in it is
  still inside their first five rated matches), the cut moves only as far as
  needed to drop that event — never further.
- If dropping every unsafe event would empty the log, the squash does nothing
  and the write is refused with the message the match route already uses
  ("The log holds 1000 events. Delete one to add another."), instead of silently
  destroying history.

## Approach

Classify each event before choosing the cut:

1. Add a pure helper to `src/shared/elo.ts` so the rule lives with the engine:
   `priorMatchCounts(events): Map<string, Map<string, number>>` — the tracked
   match count each player had before every match event, in replay order.
2. An event is **unsafe** when it is a match, `usesProvisionalK(eventFormula(...))`
   is true, and any tracked player in it had fewer than `PROVISIONAL_MATCHES`
   before it *inside the kept window*. The counts are the ones a replay starting
   at the cut would read, so they are taken from `events.slice(cut)`, not from
   the whole log: a player whose five matches all sit in the deleted prefix is
   still inside the window at the cut and would be re-rated with doubled K.
3. `baseCut = events.length - keep`. Find the newest unsafe event at or after
   `cut`; if one exists, `cut = index + 1` and repeat, because a deeper cut can
   only shrink a later event's count; otherwise stop.
4. Guard: if `events.length - cut < Math.min(keep, PROVISIONAL_MATCHES)`, return
   `{ removed: 0, kept: events.length }` so the caller reports the cap.

For the reproduced case the players have 995 priors at position 995, so no event
in the suffix is unsafe and the cut stays at 500.

Rejected: *stamping each player's exact K into surviving legacy payloads*
(`payload.kByPlayer`) and letting `replay` prefer it. It removes the constraint
completely, but it rewrites stored event payloads and touches the replay engine,
and it only buys anything in the rare late-joiner case below — a much larger
change for the same observable result. Rejected: *scanning only the last N
events*; N would be arbitrary and would still be wrong for a true late joiner.

## Changes

1. `src/shared/elo.ts` — add `priorMatchCounts` (pure, no allocation per event
   beyond the counters; 1000 events × ≤10 players is trivial). Export it.
2. `src/worker/app.ts:861-880` — replace the cut loop with the predicate above;
   keep the existing early return for a log shorter than `keep` and the
   `cut >= events.length` refusal shape.
3. `README.md` — in "How the ratings work" and "Current limits", state that a cut
   moves forward only past an event that is genuinely still inside someone's
   provisional window, and that a full log with no safe cut refuses the write.
4. `tests/elo.test.ts` — unit-test `priorMatchCounts` on a mixed v1/v2/v4 log.
5. `tests/app.test.ts` — two cases beside the existing squash test:
   - `seedLog(user, 1000, 995)` → `compactLog` returns `{ removed: 500, kept: 500 }`
     (fails today with `{ removed: 996, kept: 4 }`).
   - A late joiner whose first two v2 matches are the two newest events → the cut
     stops above them and the kept log contains no provisional event; every
     player's `elo` is unchanged before and after.

No schema, migration or API-shape change: `compactLog`'s return type and
`group_squashes.removed` keep their meaning.

## Risks and rollback

- **Ratings must not move.** `compactLog` never writes `elo`; it writes
  `base_elo` from the prefix replay and deletes rows. Re-run the existing
  assertions in `tests/app.test.ts:1205` (ratings and `base_elo` identical) after
  the change; they are the guard.
- **A cut that lands in the middle of a provisional window changes future
  edits.** That is exactly what the predicate prevents; the late-joiner test must
  assert that no kept event is unsafe.
- **Refusal is new behaviour.** Callers must handle `removed: 0`; the match route
  already does (`app.ts:2210`), and plan 04 makes the two adjustment routes do
  the same. Ship the two together or accept that an adjustment can still push the
  log over the cap in that rare case.
- Rollback: revert the predicate; the only effect is which prefix is cut.

## Verification

```sh
bun run typecheck
bun test tests/elo.test.ts tests/app.test.ts
```

The new deep-v2 test fails before the change (`removed: 996, kept: 4`) and passes
after it (`removed: 500, kept: 500`); the existing 500/500 test and the
`base_elo`/`elo` assertions must stay green. Then a manual check on a seeded
1000-event group: log one more match, confirm 500 entries remain, the note says
500 were squashed, and no rating moved.

## Out of scope

- Windowing the match-log payload (the carried-over 2026-11-27 plan 03).
- Sit-out counts resetting at a cut — a consequence of the window, not of this
  predicate.
- Reconstructing history already deleted by an earlier over-cut.

## Open questions

- Floor for the refusal: recommend `PROVISIONAL_MATCHES` (5) entries, since below
  that the log cannot replay anything meaningful. The owner may prefer a larger
  floor (say 50) so a group is never left with a nearly empty log.
