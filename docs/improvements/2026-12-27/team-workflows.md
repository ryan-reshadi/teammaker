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
All 11 Optimize and Optimize browser tests passed.

## Rating previews and attendance

Approved, unrated players used to count as 100 in both solvers and zero in
Custom. They now count as the rating engine's initial 500 everywhere,
including the bench tie-break. No stored rating or past result is rewritten.
Optimize still ranks raw placed Elo, but compares filled teams just as Custom
does. With three 500s split 2/1/0, saved spread goes from 1,000 to 537.5 and
the empty column has no odds. Odd default sizes use the remainder. Bench
suggestions are optional in Balanced and hidden in Custom and Optimize.
Renaming a player invalidates generated results before they can be saved.
The six targeted suites passed 106 tests. Rebuilding the tracked API also
picked up the request, member cap and placement fixes already in source at
baseline. The generated file had lagged those commits.

## Group isolation

Previously a failed read during a group switch could leave the last roster
or match log in view. The app clears group data on switch and ties reads,
write completions and revision counters to a single visit. A failed load
offers a retry. The integration test holds a completed add for North,
fails South's roster request, releases the old response and retries South.
All 12 live sync, visibility and My Groups browser tests passed.

## Match entry and history

The first team used to win by default. New manual matches and rematches
now require an explicit choice. Edits keep their recorded winner. A confirmed
write clears the form even if the next log read fails. The warning retries
only the read and blocks stale history edits. Deletion asks for confirmation.
Reordering now uses the rank in the whole log, including unloaded events
and manual adjustments. Previously moving the newest event earlier on a
100-row page out of 150 requested index 98 instead of 148.
The integration test uses a real Worker save, a simulated failed GET and a
simulated page total. It saw one POST, recovered the result and sent 148.
All 14 sync, rematch and screenshot-entry browser/unit tests passed.

## Device storage

Round writes previously swallowed storage failures and could mark an import
complete before it was saved. They now surface errors and preserve the original
data. An empty list stays empty after the last legacy round is removed.
Undo restores the latest deleted round without displacing another snapshot.
Tests cover quota failures, corrupt data, import retry, ordering and the cap.
All 15 store and bench tests passed.

## Reuse a lineup

The builder and saved rounds now share actions for copying a team list,
editing a lineup in Custom and starting a match. Copy uses names only and
offers selectable text if clipboard access fails. Match drafts use current
names by ID, check availability, sizes and duplicates, and never submit on
their own. Only shared group editors and owners get the result action.
Custom can skip missing players with confirmation. The saved snapshot stays
unchanged, as do the current availability flags.
All 11 targeted lineup, builder and rematch tests passed, plus typecheck.

## Layout and result clarity

The original sticky header measured 227 px on a 375 px phone viewport.
Generate also floated over the bottom of every screen, including match entry.
The compact header now offers four section shortcuts and a collapsible tool
menu. Controls stay in the builder. Team cards show headcounts, names can
wrap, and fractional Elo gaps remain visible. The selected winner and the
winner in a collapsed match stay visible on a narrow screen.
Edge measured a 103 px header at 320, 375 and 768 px, down 124 px at
375. The desktop header went from 149 to 98 px at 1440. No page overflow
was measured in the generated-results view at any of the four widths.
All 14 targeted presentation and component tests passed.

## Polling without a presence room

The local browser trace showed repeated 503 ticket requests because this
host has no room binding. The session now reports availability. An explicit
false goes directly to revision polling. A missing flag keeps compatibility
with earlier servers, and connected rooms still retry transient failures.

All 10 targeted live sync and presence tests passed. The next browser run
completed the result workflow with no ticket errors.

## Roster entry

A rejected add cleared the typed name, and a failed device write reported
success. Both new regression tests failed before the fix. Adds now retain
their drafts through a failure and block repeated submissions while pending.
Pastes flag names longer than 40 characters, more than 50 names, and batches
that exceed the 200-person roster. Device reads protect damaged lists from
replacement. A failed device edit or removal leaves the last saved row intact.
A failed shared edit followed by a failed roster refresh offers a retry.
All 21 roster, device store and live sync tests passed, plus typecheck.

## Rating controls

Clearing the numeric editor or simply leaving a new unrated player used to
convert the blank or zero to 100. Empty edits now cancel. Invalid numbers
leave the rating alone with an explanation. The zero badge includes the
500-point preview rule. The ten ticks share one Tab stop per player.
Use arrows or Home and End to explore, then Space or Enter to apply.
Viewers skip the disabled controls. Availability controls identify each player.
All 21 roster and connection browser tests passed.

## Results follow the current settings

A saved round kept warning that a player was unavailable even after they
returned. The next Edge run verified the message cleared and match entry
succeeded. Widening now offers the next supported slider step, such as
350 for a 338 gap. It hides stale and out-of-range actions and never asks
to widen past 2,000. All 15 presentation, lineup and builder tests passed.

## Custom draft recovery

Generating or clearing teams used to discard the draft immediately. One
session-only undo now restores player moves, a dropped column, a clear, a
replacement or a switch back to generated teams. Undo filters current
absences and removed players, with confirmation before skipping anyone.
All 18 Custom and live sync tests passed. In Edge, undo after generating and
after clearing restored the exact order of all nine players in three teams.

## Device roster import

The old importer sent a 51-player roster in one call and hit the 50-player
limit. It also turned 523 Elo into 500. The importer now sends batches of
up to 50 and the editor endpoint accepts an optional exact starting rating
when it is an integer from 100 to 1,000 in the declared skill band.
In the regression test the second request fails before reaching the Worker.
A retry sends just the remaining player. The group ended with 51 unique
names at 523, and the source roster stayed byte-for-byte unchanged.
The retry cursor lasts for the current group visit. All 61 targeted tests
passed. Rebuilt and reviewed the tracked API bundle.

## Startup and damaged data

A stored null instead of an attendance map threw on startup. A broken legacy
round list was treated as empty, which let a new save hide it. Both regression
tests failed first. Preferences now fall back safely, damaged player data
cannot seed a bogus tag migration, and invalid legacy lists or nonnumeric
round totals block writes to the affected group's history. Other groups
stay usable. All 24 device, bench and roster tests passed, plus typecheck.

## Integrated verification

Ran these checks serially on the final application code at `78621db`.

| Check | Observed result |
| --- | --- |
| `bun run typecheck` | Client, Worker and browser test projects passed |
| `bun test` | 386 passed across 41 files, 0 failed, 4,690 assertions |
| `bun run build` | Worker and client built successfully |
| `bun run build:vercel` | Client and API built successfully. The tracked API matched the rebuild |
| Headless Microsoft Edge | Both workflows below completed with no uncaught exceptions, console errors or HTTP errors |
| `git diff --check 74f21e5..HEAD` | No whitespace errors in the application changes |

The browser used a fresh profile, a loopback server and an in-memory database.
The device-only run simulated the signed-out session response. The two copy
paths used a clipboard stub. No clipboard permission was granted.

1. With nine players, generate three teams, page through results, copy names
   and save. Mark one unavailable and reload. Verify that match entry stops,
   bring the player back, then delete and undo the round. Open the snapshot in
   Custom. Undo a generation and a clear and compare the nine names in order.
   Open match entry with no winner selected, choose Team 2, add nine damage
   values, save and reload. Verify one match, the displayed winner and exactly
   zero net rating change. Rematch with blank damage and winner, then Optimize.
2. On this device, select 6 by keyboard, reject a 51-name paste, then add
   four more players for a total of five. Deny clipboard access and check the
   selectable fallback. Save, reload and check the five players, the 600 Elo
   rating and the saved round. Inject a damaged roster and null attendance
   list in the disposable profile. Confirm no overwrite. After restoring the
   original roster bytes, Retry loading group brings back all five players.

### Phone comparison

Both captures use 375 × 844 CSS pixels and the same synthetic roster. The
first capture predates the layout changes. The second shows all three teams
and the first two actions in the same space.

| Before | After |
| --- | --- |
| ![Before, with the third team obscured](results-before.png) | ![After, with all nine players visible](results-after.png) |

Also checked generated results at 320, 768 and 1,440 pixels. Enter opened the
menu, Escape closed it, and the Build shortcut focused the heading. A check
for visible unlabeled controls found none on the sampled screens. These checks use emulated widths and keyboard input.

## Scope and next passes

- Use a durable request identifier for writes and a group revision check for
  simultaneous editors. The confirmed-write tests cover a failed *read* after
  success. If the write response itself is lost, inspect the group before
  retrying. Import progress is held in memory for one visit. Other tabs remain independent.
- Decide how to score drawn matches before changing the single-winner event
  format or replay. Equal team strengths already work at zero tolerance.
- Test touch dragging on a physical phone and the rating toolbar with a screen
  reader. A real clipboard and authenticated production hosts were outside
  this run. No live data, deployments or remote changes were made.
- Vite warned about extensionless config imports under its future native
  loader and large optional OCR chunks. The main client script was under
  500 kB. OCR model execution was intentionally skipped. The browser tests
  use synthetic scan data.
- To roll back a feature, revert its local commit along with dependent
  changes in reverse order. Rebuild the tracked API after server changes
  and refresh Graphify. No database migration is needed.
