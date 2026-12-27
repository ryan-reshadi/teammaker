# Session planner

Open **Plan session** below Build. Choose 2–12 rounds, 2–8 teams and a
maximum of 1–10 players on each team. The planner starts from the roster
marked available. Use each round's attendance tab to mark late arrivals
absent or reserve a place. Clear **Equal sides only** to let an extra
player join a side. The preview shows the bench, absences, team totals,
size-adjusted gap and a playing-time table. No roster changes are made.

## How rotation works

1. Reserve required spots. Among flexible players, each accrues a share of
   that round's bench demand. Those owed the most rest sit first. Waiting
   longest, fewer prior sit-outs and roster order break ties. Absences and
   reserved players accrue no share. Impossible rounds report their number.
2. For the on-field players, try all near-even splits with nine or fewer
   players. Larger fields use 28 deterministic starts and bounded swaps.
   The closest found gap uses the builder's size adjustment and a 500 seed
   for unrated players. The extra Elo setting is a budget above that gap.
3. Within budget, minimize prior pair encounters in the same role. Two
   past teammate encounters cost two for pairing again. All other teams
   count as opponents. The displayed count marks each repeated pair once
   per round. Ties favor a smaller gap. The planner works round by round,
   with no guarantee of a global optimum. Single-round Build pair rules
   and tag preferences stay separate.

**Save rounds** writes one ordered batch of version 2 snapshots to the
current group's device history. It refuses to evict older entries. A live
roster change invalidates the preview. Individual rounds support the same
copy, Custom, removal and result-entry controls as other snapshots. Only
logging an actual result affects shared match ratings.

## Evidence and rollback

The session-plan and store suites passed 22 tests. Nine present players
each rested once across nine rounds. Four tied players each had three
different teammates over three rounds. A four-player fixture traded a
40 Elo gap for two fewer repeated teammates. Storage tests used a memory
double and checked ordering, collisions and capacity.

In a [real Edge preview](sessionWide.png), the second round held one player
out and reserved another. [At 320 px](session320.png) the playing-time
table fit in the dialog. Save and reload restored three rounds. Fresh
reads from the synthetic local server showed the same roster and no
matches. To undo a plan, delete its numbered snapshots. Reverting the
feature leaves ordinary snapshots readable by the previous client,
which ignores the optional session labels.
