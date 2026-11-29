# An elo edit announces a revision before the adjustment exists

**Status:** proposed · **Severity:** S2 · **Confidence:** confirmed (write order traced) · **Effort:** S

## Problem

`PATCH /api/groups/:groupId/players/:playerId` with `elo` or `skill` on a player
who already has history does two things: it updates the player row in a batch
that also bumps the group revision, and *then* it inserts the adjustment event
and replays the log. A teammate's tab that polls between those two writes sees a
new revision, refetches, and gets the roster with the new elo but a match log
without the adjustment — and because the revision is now up to date, it never
refetches. That tab keeps the wrong log (and the wrong profile history and bench
counts) until somebody else writes.

The window is not theoretical: it contains a full `recompute`, which replays and
rewrites every result row.

## Evidence

`src/worker/app.ts:2028-2034` — the bump ships with the player update:

```ts
await db.batch([
  db.prepare(`UPDATE players SET ${sets.join(', ')} WHERE id = ? AND group_id = ?`)
    .bind(...values),
  bumpRev(db, groupId),
])
```

`src/worker/app.ts:2037-2059` — then the event is written, the log replayed, and
the handler returns without touching the revision again:

```ts
if (targetElo !== null && logAdjustment && targetElo !== current.elo) {
  await makeRoom(db, groupId)
  const position = await nextPosition(db, groupId)
  ...
  await db.prepare('INSERT INTO rating_events ...').run()
  const players = await recompute(db, groupId, position)
  return c.json({ player: players.find((entry) => entry.id === id) ?? null })
}
```

Every other rating mutation bumps after its recompute —
`app.ts:2173-2174` (`POST .../elo`), `:2240-2241` (log a match), `:2325-2326`
(edit), `:2344-2345` (delete).

A wrapped `Database` that prints each statement in order shows the bump
committing three statements before the adjustment exists:

```
21: UPDATE players SET elo = ?, skill = ?, updated_a
22: BUMP REV
23: BATCH(2)
24: SELECT COUNT(*) ... rating_events
25: SELECT COALESCE(MAX(position), -1) + 1 ...
26: INSERT INTO rating_events (id, owner_sub, group_...
```

## Desired behaviour

- The revision changes once, after the adjustment event and its replayed results
  are committed, so any poller that reacts to the new revision sees a consistent
  group.
- A request that fails before the event lands does not advertise a change at all.

## Approach

Take `bumpRev` out of the pre-write batch and bump once at the end of the
handler, on both branches:

- the adjustment branch: after `recompute` returns, `await bumpRev(db, groupId).run()`;
- the plain branch (rename/username/tags, or an elo change with no history):
  after the returning row is read.

Rejected: bumping twice (once in the batch, once at the end). A poller can see
the intermediate revision, which is the bug. Rejected: reordering the batch to
put `bumpRev` last inside it — the event insert and replay happen after the
batch, so the bump would still precede them.

## Changes

- `src/worker/app.ts:1938-2075` — remove `bumpRev(db, groupId)` from the batch,
  add one bump after `recompute` in the adjustment branch and one before the
  final `return` in the plain branch.
- `tests/app.test.ts` — a test that wraps the Miniflare `Database` and records
  the SQL order for a PATCH that logs an adjustment, asserting the last
  `rev = rev + 1` comes after the `INSERT INTO rating_events`; plus a plain
  assertion that the response carries an elo the log agrees with
  (`GET .../matches` contains an `adjust` view for that player at the returned
  elo).

## Risks and rollback

- One extra round trip for the plain branch (a single `UPDATE`). Negligible
  beside the replay the adjustment branch already runs.
- If `recompute` throws, no bump happens and the client sees an error while the
  player row keeps the optimistic value until the next load. That is strictly
  better than today's "changed but no event".
- No schema or response-shape change.

## Verification

```sh
bun run typecheck
bun test tests/app.test.ts
```

The ordering assertion fails before the change (the bump is statement 22, the
insert 26) and passes after it. The existing elo-edit tests stay green.

## Out of scope

- Making the revision a per-section token.
- The same ordering question for tag and member routes, which already bump last.
