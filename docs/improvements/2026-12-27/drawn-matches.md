# Drawn matches

**Future proposal.** Teammaker still requires a winner. This proposal covers
matches where every team ties. Partial ties and ranked finishes would need
separate controls.

## Current behavior

[The entry form](../../../src/client/components/Matches.tsx) uses a blank
winner for an unfinished draft. [The API](../../../src/worker/app.ts)
requires an integer team index. [The rating engine](../../../src/shared/elo.ts)
awards the result point to that index and rejects out-of-range winners.
[Profile replay](../../../src/shared/profile.ts) counts a non-winning
appearance toward a loss streak. Treating a missing index as a draw would
produce ambiguous entries and inconsistent records.

## Recording a draw

Offer **Draw** alongside the team winner choices. Save an explicit
`winner: "draw"` and keep numeric team indexes for wins. A blank selection
still needs a decision. A tied or unreadable screenshot should prompt the
person reviewing it to choose the result. Keep the draw selected when editing
the match and clear it when starting a rematch.

## Ratings and records

Split one result point equally among the teams. Each side of a two-team draw
gets half a point. Under formula 7, compare each share with that team's
expected chance of winning. Keep the existing damage adjustment, rating limits
and whole-point exchange. An underdog can gain Elo in a draw, and tracked
players' gains and losses still balance.

For example, suppose the model gives two teams a 70% and 30% chance to
win. Their draw result terms would be −0.20 and +0.20 before damage and
rounding. For three evenly matched teams, each receives one third and
each result term is zero. Equal shares preserve the current one-point
total for any supported team count.

Count a draw as a match played and show **D** in recent form. End the current
streak. Exclude draws from wins, losses, best wins and worst losses. Keep win
rate as wins divided by all matches. Show draws separately in player,
teammate, opponent and two-team records.

## Compatibility and checks

Accept draws on new matches and edits to formula 7 matches. Reject a draw
when editing an older formula and explain why. Preserve the original rating
rules, finishing places and K factor on historical events. Existing match
payloads need no rewrite. Read missing draw counts in saved profile summaries
as zero so older summaries remain usable.

Ship draw-aware readers, profile aggregation, exports and replay before
enabling writes. Older clients calculate a team number from the winner
index. They need a version check and a clear upgrade prompt before opening
a log containing draws. Never convert an existing match from its damage
totals or score margin. Require an explicit action to change its outcome.

Before release, check equal and uneven teams, three-way draws, unranked
players and a lone tracked player. Verify that saving, reloading, editing
and deleting a draw produces the same ratings as replaying the final log.
Compare profiles before and after folding older events into summaries and
confirm that existing wins and losses replay unchanged.
