# Log explorer

Open **Search log** in Matches. Type words from the match label, a recorded
or current player name, or a rating adjustment reason. All words must match.
Choose a player to filter by their wins and losses. With all players selected,
choose the winning team instead. Placements and unknown outcomes have a
separate filter. Dates include both endpoints in the device’s local time.

The panel searches loaded entries only. **Load older entries** asks for another
retained page. **Show more results** reveals additional hits already loaded.
Positions are the original zero-based log positions and can have gaps.
**Open in log** returns to the original row by ID. Filters do not change the
group’s stored order, scores or ratings.

## Local export

Owners and editors can export. **Review export** counts all matching entries loaded, including hits beyond
the visible page. **Download JSON** creates one workbench file locally.
Player names, tracked roster IDs, team assignments, winners and damage are
included. Match labels require a separate opt-in since they may contain
personal notes. Protect these files. They exclude adjustments, event IDs,
dates, Elo, rating metadata and account fields. The review counts skipped
placements and invalid results.

Each file holds up to 100 matches or 2 MB. Download the numbered parts
individually and preview them in order, oldest first, under **Import matches**.
Review unknown player assignments and duplicate warnings. Confirming an
import appends new games under current rating settings. It cannot restore a
historical rating log.

## Checks and rollback

The explorer and workbench suites cover date boundaries, sparse positions,
renamed and absent players, private fields, placements and both file limits.
The local D1 placement test checks the additive read flag. Use the updated
API with this client because older servers omit the placement marker.

An isolated [320 px Edge run](log320.png) filtered four synthetic entries
to two wins. Both match and adjustment jumps focused their original rows.
The test captured the JSON blob in memory and passed it to Import matches,
which flagged both duplicates. The log was identical afterward. No OS
download, live account or network service was used. Revert this feature
commit to roll back. No schema changes or saved filters need removal.
