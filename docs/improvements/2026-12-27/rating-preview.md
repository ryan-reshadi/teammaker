# Previewing a match correction

Open a match in the shared log. Choose **Edit**, change the result or damage,
then choose **Preview ratings**. Direct **Save changes** still works for an
edit. **Earlier**, **Later** and **Delete** now ask for confirmation in the
preview. Cancel or press Escape to leave the draft intact. Delete is permanent.

The table shows current and proposed Elo for every player whose final rating
would change, largest change first. It identifies archived players. Zero means
unrated and is shown as a status. A later opponent can appear here even if
they never played in the corrected match. Manual adjustments can also cancel
out earlier changes. An empty table does not mean the log itself is unchanged.
For a historical placement, check the original places in the edit form.
Team count and finishing order are fixed.

## How it works

The shared API accepts an editor-only POST to
`/api/groups/:groupId/matches/:matchId/preview` with the current
`X-Group-Revision` and an input, a zero-based destination or
`{"remove":true}`. This read checks the revision before and after replay.
It skips write receipts, revision increments and live announcements.
It uses the replay read limit and returns no account data. The response
contains the reviewed revision, changed players and the count of retained
entries from the first affected position onward. The removed match itself
is excluded from that count.

The server replays the retained log from its base ratings, including entries
outside the loaded page. Preview and save use the same historical formulas
and K factors. No scoring rule changes. Confirmation submits the existing
PATCH or DELETE against the reviewed revision. A later group change
invalidates the preview. Refresh and check the current version before
applying. An unavailable preview can be retried without retrying a write.

## Verification and rollback

In [Edge at 320 px](rating320.png), correcting an opening result predicted
Arden 909 → 877, Briar 801 → 831 and Drew 690 → 692. Drew appeared only in
the next match. All three final ratings matched a fresh API read. Enter
opened review, Escape returned focus to the launcher, and the winner choice
survived cancellation. A desktop check covered moving a result, cancelling
deletion, invalidating a pending deletion after another write, refreshing
and deleting the intended match. The competing entry survived.

The SQLite tests compare complete snapshots of eight tables before and after
previews. They also cover a no-rating-change edit, archived ratings, a manual
adjustment, stale confirmation, cross-group access and view-only denial.
The D1 tests include legacy scoring and an interrupted preview read.
Revert this feature commit with the client and API together to remove
the dialog and endpoint. No schema change is needed. Reverting code
cannot undo a confirmed deletion.
