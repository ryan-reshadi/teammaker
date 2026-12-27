# Teammaker team and result workflows

The starting point was `74f21e5` on main, clean with nine local commits.
The three issues in the earlier [findings](findings.md) already had fixes.
The graph covered the last code commit, `a2dabfb`.

## Baseline and priorities

Groups own players, tags, a replayable rating log, and settings. The browser
keeps attendance choices and up to 60 round snapshots per group. Balanced
searches for close teams, Optimize maximizes placed Elo subject to tag goals,
and Custom lets the organizer place players directly. Editors log actual
matches separately. Changing a saved round must never change ratings.

The initial Bun run passed 116 tests across balance, optimize, customTeams,
elo, bench, presentation, optimize-browser, customTeams-browser and store.
These are the priorities from the initial review, in order.

1. Correct missed legal partitions, exact ties and Optimize ranking under a cap.
2. Protect shared results from incorrect page positions, stale group data and
   duplicate submissions after a successful write.
3. Make team summaries, attendance and the next action clear on small screens.
   Let an organizer use a lineup without retyping it.
4. Make local round storage honest and recoverable. Check keyboard and phone
   workflows, then run the integrated local checks.

All examples use synthetic players. Keep existing Elo formulas, saved formats
and single-winner match semantics compatible. No live data or deployments.

## Balance

With four 100-Elo players and a 220 tolerance the wider search returned six
of seven partitions. Keeping the first three together returned zero instead
of one. Counting the player currently being placed fixes both. A solo 820
against two 390s was rejected at zero tolerance by a 1.14e-13 rounding
residue. Counting and display now snap gaps within 1e-9 of an integer.
Three new tests failed before the fix, including 28 comparisons with an
independent enumeration of rosters of 3–9 players.
After the fix, 39 balance, custom and presentation tests passed.

## Optimize ranking

For six players with a required pair, two tag goals and four slots, a one-entry
candidate pool returned zero goals at 3,000 Elo. A larger pool found one at
the same Elo. The search now keeps the strongest candidate at each tag score
and explores placements before benching stronger players. The regression
compares capped and uncapped results at four allowances, including the 100
points needed to cover both goals.
