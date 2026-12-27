# Teammaker roster and history improvements

The starting checkout at `face27b` preserved removed players, paged the
match log, and replayed ratings after corrections. The next three priorities
were recovering a player's identity, locating a past result and checking
the consequences of correcting it. Each feature has a separate local commit.

| Entry point | Previous limitation | Acceptance result |
| --- | --- | --- |
| Roster → [Player archive](player-archive.md) | No return path for a removed player. | **Passed.** A duplicate name required review. After a simulated lost success reply, refresh and reload showed the original ID, Elo and history with one restore request. Concurrent restores could not overfill the roster. |
| Matches → [Search log](log-explorer.md) | Finding an old result required scanning pages. | **Passed.** Filters narrowed four entries to two wins. Jumping focused the correct match or adjustment. Exported JSON preserved order and omitted labels by default. Workbench review flagged both duplicates and left the log unchanged. |
| Edit → [Preview ratings](rating-preview.md) | Applying a correction was the first chance to see its effect on today's ratings. | **Passed.** Predictions matched all three observed changes, including a later opponent. A competing write invalidated the review. Cancel preserved the draft. Legacy placements retained their order and were excluded from single-winner exports. |

## Local verification

All checks ran serially with synthetic data. The three Edge journeys used
the actual React client over loopback Vite and the Bun in-memory SQLite API.
The 320 CSS pixel viewport simulated a narrow screen. The archive reply
was intentionally dropped, the JSON download was inspected as a blob in
memory, and a competing local API request represented another editor.
No external account, live database, OCR or hosted service was used.

| Local check | Result |
| --- | --- |
| `bun test tests/group-writes.test.ts tests/log-explorer.test.ts tests/match-batch.test.ts` | 35 passed |
| `tests/app.test.ts` with local Miniflare D1, filtered to replay edits, stamped K, placement, reorder and archive | 5 passed |
| `tests/live-sync-browser.test.tsx` with a simulated DOM, local Miniflare and stubbed OCR, filtered to planning, stale edit, historical placement and failed refresh | 4 passed |
| TypeScript with `--noEmit` for client, Worker and browser tests | All three passed |
| `bun run build:api` | Regenerated the tracked API bundle locally |

Total **44 distinct tests**, plus the Edge journeys. The full suite,
production client build and physical mobile and screen-reader testing
remain unrun. Vite still warns about future native configuration loading.
A useful next check is a large paged log in a second browser engine.

No database migration or deployment changes. To remove the features,
revert their commits newest first, including the bundled API, then refresh
the graph. Reverting code leaves confirmed roster and log changes in place.
