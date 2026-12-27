# Match intelligence

Open **Match intelligence** from Matches. Select a player and all loaded games or
their latest 5, 10, 25 or 50 appearances. **Load older entries** reads another
page on demand. The loaded count includes manual adjustments. A full page set
covers the retained log only. Entries already folded into profile summaries
cannot be recovered here.

**Match Elo** sums recorded changes from rated games. The chart and **Rating
details** include manual changes in log order. Missing or zero placeholder
readings leave gaps. Wins above expectation use only games with both a known
result and pre-match odds. Team damage share includes random teammates in
the denominator and skips solo and zero-damage teams.

**Teammates** and **Opponents** show the selected player's wins and last
five shared results in each role. **Apart** excludes every game featuring the other player. Use the
minimum game count to filter small samples. The approximate 95% Wilson
intervals assume independent outcomes. Repeated lineups, changing opposition
and a partial log limit comparisons. Unknown results stay outside the win-rate
denominator. Random slots have no persistent identity.

**Download JSON** saves numeric aggregates for the selection and its coverage
locally. It omits names, identifiers, dates, pairings, notes and event details.
The panel performs no automatic downloads, writes, scoring or analytics calls.

## Verification and rollback

The intelligence and history suites passed nine tests. [Edge](intelWide.png)
showed four wins from seven synthetic matches and an additional manual
adjustment. The local API served real pages with a forced four-entry limit.
A simulated older-page failure recovered on retry. Filtering down to five
appearances showed three wins and [six rating rows](intel320.png) including
the adjustment. The 320 px check exercised keyboard opening, opponent form,
scrolling, Escape and return of focus. The log was unchanged. The download
anchor was intercepted to read the real JSON blob in memory. It held the
expected totals and omitted the name and ID. Disk download was not tested.
The browser test project includes both Worker and DOM type definitions.
Using the DOM-specific `appendChild` for the temporary anchor passed that
type check and the repeated Edge export check.

Remove the Matches
launcher and component mount, then remove the panel, stylesheet, shared
analysis module and its tests to roll back. No data migration is needed.
