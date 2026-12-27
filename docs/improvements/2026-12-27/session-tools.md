# Teammaker session tools · acceptance report

Baseline `eb6d7a0` already offered single-round balancing, locally saved
snapshots, lifetime player profiles, manual entry and single-image OCR.
The three additions below run in the existing client. No server contract,
deployment files, rating formulas, draw interpretation or historical events
were changed.

## Acceptance matrix

| Upgrade and entry point | Acceptance check | Evidence and boundaries |
| --- | --- | --- |
| [Session planner](session.md) below Build · `7ac00b8` | Exclude an absent player, reserve a spot, edit the preview, inspect playing time and save three lineups. | **Passed.** Edge restored all three after reload. The shared roster was unchanged and the match count stayed zero. Above nine active players it samples candidate splits. Saving refuses to overwrite a full local history. |
| [Match intelligence](intelligence.md) in Matches · `6f119ba` and `eee2317` | Load an older page, compare roles, filter to five appearances, inspect rating changes and request numeric export. | **Passed.** Edge showed three wins in five games and six Elo rows including a manual edit. The request failure was simulated. The JSON blob was inspected before a disk download. No automatic export. |
| [Import matches](workbench.md) in Matches · `3b1c947` | Open CSV, map an unknown player, resolve a duplicate, undo, approve two entries, recover an interrupted reply and reopen as JSON. | **Passed.** No writes before Append. A simulated lost success replayed once with exactly two matches retained. JSON review flagged both. A separate app test rejected a stale group revision and kept both drafts. Earlier confirmed entries remain if a later one fails. |

The feature pages include desktop and narrow-screen captures, limits and
rollback steps. For code rollback, revert the local feature commits in
reverse order, including the small browser typing fix. Keep local snapshots
and any intentionally logged results unless separately removing them.

## Verification environment

All data was synthetic. Isolated headless Edge profiles ran the real React
app via loopback Vite and the Bun-backed in-memory SQLite adapter. Tests
used desktop widths and a 320 CSS pixel viewport. Only the local page
limit, a failed page read, an intercepted download and a lost write response
were injected into those journeys. The app's existing Vite warning about
future native configuration loading remains. No model or OCR ran.

The targeted suites below passed **58 distinct tests** across serial runs.
The browser suites use a simulated DOM, the real app with local Miniflare
where applicable, and stubbed OCR. The integration journey in
`tests/live-sync-browser.test.tsx` exercises all three launchers with a
competing client between review and submit.

| Bun test files under `tests/` | Passed |
| --- | ---: |
| `session-plan.test.ts`, `store.test.ts` | 22 |
| `intelligence.test.ts`, `history.test.ts` | 9 |
| `match-batch.test.ts`, `client-group-writes.test.ts` | 11 |
| `live-sync-browser.test.tsx`, `rivals-browser.test.tsx` | 16 |

Client, Worker and browser-test TypeScript checks passed. The full suite
and production builds were deferred for machine responsiveness. No live
database, real account data, hosted services, pushes or deployments were
used. Physical phone, screen-reader, OS file-download and live-host checks
remain outside this verification. Next release checks should include a
large retained history, a physical phone with a keyboard and screen reader,
and the normal full suite and builds in a dedicated window.
