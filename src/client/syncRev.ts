/**
 * The revision a write of this tab's own produced, if the current one can be
 * claimed for it. A jump larger than the writes this tab has completed means a
 * teammate wrote too, so nothing is claimed and the notice stays theirs.
 */
export function claimOwnRevision(input: {
  seen: number | null
  ownWrites: number
  rev: number
}): number | null {
  if (input.seen === null) return null
  return input.rev <= input.seen + input.ownWrites ? input.rev : null
}
