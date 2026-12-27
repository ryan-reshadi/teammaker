# Reviewing a batch of match results

Owners and editors can open **Import matches** under Matches. Choose a local file or paste up to 2 MiB and 100 matches, then select **Preview matches**. The original file stays on this device. Closing the dialog or changing groups discards its unsaved drafts.

## Input

For CSV, start with one header row. Use one line per player, double quotes around commas, and double a quote inside a quoted field. Repeat the winning team for every player in a match. Both team numbers and winners start at **1**. Give each match its own key. The first appearance of that key sets its place in the import order.

```csv
match,team,winner,player,damage
Game 1,1,2,Alex,120
Game 1,2,2,Sam,230
```

Optional columns are `label` (defaults to the match key), `playerId` and `tracked` (defaults to `true`). Use `false` for an untracked random. Multi-line fields are unsupported.

JSON accepts a single `MatchInput`, an array, or a history object containing `events` or `matches`. A JSON winner starts at **0**. Arrange results from oldest to newest. An event with a `payload` can also be read when its `kind` is `match`.

```json
[{"label":"Game 1","winner":1,"teams":[
  {"players":[{"name":"Alex","tracked":true,"damage":120}]},
  {"players":[{"name":"Sam","tracked":true,"damage":230}]}
]}]
```

Each entry needs one winner, 2–8 teams, 1–10 players per team, at least one tracked player, and some damage. Damage must be a whole number from 0 through 100,000. Explicit finishing places and ties are unsupported. The workbench counts and excludes adjustments. It appends new results with current group ratings, K and scoring rules. It does not restore historical timestamps, rating changes or formula versions.

## Review and recovery

- Verify assignments, winners and damage. A supplied roster ID must match. Without one, an exact case-insensitive name or username can fill a unique match. Choose ambiguous players by hand or explicitly mark them random.
- **Skip match** omits a draft. **Undo change** reverses up to 25 local edits before the next append. Use **Edit source** before the first save to correct malformed data or order.
- The workbench compares selected entries with earlier entries in this batch and the loaded log. Matching results ignore ordering and labels. Shared event IDs, conflicting winners for equal damage, and changed damage for a matching label and lineup also prompt review. Skip the entry or explicitly include it as another match. Older unloaded history can still contain duplicates.
- **Check older results** loads another retained page for comparison. Open **Preview append order** to see all ready winners, players and damage before consent.
- Confirm the review checkbox, then choose **Append**. The app submits one match at a time and stops at the first failure. **Stop after current match** leaves confirmed rows intact. The workbench blocks batches that would exceed the kept log limit and compact older history. Older servers without revision support allow preview only.
- On a stale group, refresh, check the drafts and confirm again. After an uncertain reply, refresh before using **Retry unchanged**. That action uses the original payload and revision for just the interrupted entry. The existing group write transport checks its saved receipt. There is no automatic resubmission.
- For a mistaken confirmed result, use the normal match log to edit it or delete it and replay later ratings. There is no batch rollback. Reverting the workbench feature commit removes its UI and parser without changing the database schema or existing results.

## Local evidence

The parser, review and delivery suites passed 11 tests. A real Edge file
picker input received a synthetic CSV. Mapping an unknown name surfaced
[a duplicate at 320 px](batch320.png). Skip, undo, include and skip again
left [two results in order](batchWide.png). The roster and log were
unchanged through preview. Even checking the confirmation box sent no
matches. A test hook discarded the second successful POST response.
Refreshing and retrying reused the same ID, revision and body. The local
server replayed its receipt. After reload, both winners and updated Elo
matched the retained results. Pasting that log as JSON flagged both
entries before saving. No OCR process, upload of the source file or
external service was used.
