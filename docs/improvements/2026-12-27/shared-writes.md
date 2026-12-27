# Shared writes and recovery

## Baseline and priorities

At `e0b641a` a match append selected a position, inserted its event, recalculated
ratings and advanced the revision in separate database operations. Another
editor could interleave a replay, and a failed response left the client
unsure whether resubmitting would add another match.

1. Keep roster, event, results, rating, profile and revision changes together.
2. Make retrying one user action safe, including after a lost response.
3. Keep the draft visible through a conflict and let the organizer review it.
4. Exercise independent clients locally. Leave scoring and live data alone.

## Transaction and HTTP contract

For roster adds (including batches), player edits, archive, direct Elo,
match add/edit/reorder/delete, tags, group settings and the K shortcut,
the request guard captures
the group revision before reading the data. The handler prepares SQL and the
response using the proposed state. One database batch checks the revision,
active group and current owner/editor rights again, writes all changes, stores
the optional receipt and advances the revision once. A failed check violates
a NOT NULL constraint before any mutation. This works on adapters that do
not report affected rows. Compaction during append is in the same batch.
A failed attempt cannot leave a partial change or consume the request ID.

| Header | Meaning |
| --- | --- |
| `X-Group-Revision` | Group reads identify the revision at the start of the read. Send that integer on a write. A stale value gets HTTP 409 with code `revision_conflict`. Success returns the committed revision. |
| `Idempotency-Key` | Use a fresh UUID per action. Retry with the same method, route, body bytes and original revision. A different request using that key returns 409 with code `request_id_reused`. |
| `Idempotency-Replayed: true` | An authorized retry received the original successful JSON, status and revision. This historical response may be older than the current group. |

Both request headers are optional. Older clients still get atomic batches
and protection against concurrent in-flight changes. They cannot signal
that a draft predates the request or identify a duplicate delivery. Only
the listed endpoints participate. Sharing, accounts, group creation and
deletion, player connections and membership workflows keep their previous
contracts. An older client can still overwrite a change that completed
before its own request began.

Receipts are scoped to the authenticated account and group. The server
checks access before returning a receipt. Each group keeps at most its last
32 keyed successes. Replay expires after 24 hours. Expired rows are removed
on a subsequent keyed success for the same group. A receipt contains the
original success response, which can include roster names and connected
emails, plus a fingerprint of the request. Treat these rows like private
group data. No authentication headers are stored. After expiry or eviction,
the original revision still prevents a duplicate. A key without a revision
alone gives no protection beyond the retention window.

## Local migration and rollback

The existing bootstrap adds only `group_write_receipts` and its index.
Existing players, anchors, log entries and revisions keep their formats.
The upgrade test starts without the new table, runs bootstrap, removes the
table, checks the original player rows and upgrades again. For a local
rollback, stop writers, restore the previous app, and only then drop
`group_write_receipts` if the retry history can be discarded. SQLite drops
its index with the table. No live database was contacted or migrated.

## Server evidence

- `bun test tests/group-writes.test.ts tests/libsql.test.ts` passed 22 tests.
  Two clients interleaved writes at the batch boundary. Only the winner
  committed. A 500/500 match became 516/484 on both the roster and the log.
  Tests covered concurrent import, edit, reorder and archive, access revoked
  during a save, duplicate delivery, changed payload, scope, expiry and the
  32-receipt bound. A fresh app and adapter replayed a lost response.
- A synthetic result-slot failure rolled back the event. A separate failure
  on the final revision update with 1,000 events rolled back automatic
  compaction. Retrying left 501 entries and exactly one new revision.
- Two focused Miniflare tests passed for concurrent D1 imports and logged
  adjustments. The Worker TypeScript check and local `build:api` passed.

## What the organizer sees

The client uses the revision shared by the roster and match log. A later
notification alone cannot promote an older draft to a newer revision.
A stale match editor compares the current result against the draft before
the organizer can accept the new version and save again. A lost reply
leaves the draft open. **Retry unchanged** uses the same ID and original
revision. A replay reloads the current workspace so the old response
cannot undo a later edit in the browser.

| Lost reply | Review at 320 px |
| --- | --- |
| ![Unconfirmed match with retry and log actions](match-unconfirmed.png) | ![Saved result and draft comparison](match-review.png) |

For groups with revision support the tab stores up to 16 unresolved IDs,
timestamps, revisions and request hashes per account and group. Reopening
the same payload in that tab can recover its ID. The full draft is held
in memory through a workspace refresh, and is not backed up across a hard
page reload. Blocked tab storage falls back to memory. Offline and guest
workspaces keep their existing storage behavior.

## Browser evidence

- 12 tests passed across client group writes, roster controls and rematches.
  Reconstructing the transport from session storage recovered the original
  ID, revision and body hash. Confirmed requests used a new ID next time.
- 14 tests passed across live sync and Rivals import in a synthetic DOM
  with a local Worker. One test dropped a committed match reply, added a
  player from a second client and recovered the match without losing the
  later player. A competing edit preserved the draft for explicit review.
- A separate headless Edge run used a temporary profile, local server and
  synthetic SQLite data. An intercepted success was retried with identical
  request ID, revision and body. One match remained after reload. A second HTTP client changed
  its result. Save stayed disabled through review until the draft was
  accepted. The comparison fit at 320 and 375 CSS pixels without horizontal
  page overflow. No browser errors were observed. The screenshots above
  are from that run. This does not test physical phones or screen readers.

## Settings and final checks

The group settings dialog used a second route for K. Both `PATCH` on the
group and `PUT` on its settings now pin the old rating factor and share
the same transaction guard. Only owners can change visibility or request
switches. The dialog sends changed fields only. It keeps a copy of the
settings at open, shows the saved version on conflict and requires a
separate Save after **Keep my changes**. Cancel discards the draft.

[Settings comparison at 320 px](settings-review.png)

In Edge, Enter opened the modal and Escape returned focus to Settings.
While a name was being edited, another client changed K from 32 to 19.
Save was disabled until review. Enter saved both the draft name and K 19,
verified through a fresh read. A separate DOM test preserved a visibility
change against a concurrent K edit and checked all three visibility levels.

The [tag editor at 320 px](tags-review.png) also showed the saved and draft
values. In Edge, accepting a draft label kept the other client's updated
short form, confirmed by reading the saved group. The live-sync test put a
competing write between two renames. It confirmed the first rename stayed
saved and the second required review. Deleting a tag remotely surfaced
the unsaved draft without automatically recreating the deleted tag.

Final focused checks passed **55 distinct tests**. This count supersedes
the intermediate server count and excludes reruns.

| Local check | Passed |
| --- | ---: |
| Group writes and libSQL adapter, including cross-group denial, legacy K and stale settings | 25 |
| Client delivery, roster controls and rematches | 12 |
| Live sync, including tags, and Rivals import | 15 |
| Local D1 import race and Elo notification in the app suite | 2 |
| Settings conflict and visibility transitions | 1 |

The client, Worker and browser-test TypeScript projects passed. The checked-in
API bundle was regenerated with `bun run build:api`. The Edge harness used
a temporary profile and the local development server. Vite reported its
existing future native-config warning about the extensionless OCR alias.
No hosted services, real accounts, paid calls or live databases were used.
The full suite and heavy production builds were deferred to keep Zillo
responsive. Phoenix stayed asleep.

## Remaining verification

- Run the full suite and production builds in a dedicated window before release.
- Measure receipt size and transaction limits with a large synthetic roster
  on the intended host before rollout. Hosted throughput and regional read
  consistency remain unverified.
- Multi-step actions such as renaming several tags or creating tags before
  a roster import still have one transaction per request. Cancel discards
  pending drafts. It cannot undo earlier confirmed requests in a sequence.
- [Drawn matches](drawn-matches.md) describes the proposed outcome, rating
  rule and compatibility checks. This pass leaves match scoring unchanged.
