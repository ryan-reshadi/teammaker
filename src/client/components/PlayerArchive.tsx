import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Player } from '../../shared/types'
import { UncertainWrite, WriteConflict } from '../groupWrites'
import '../playerArchive.css'

export type ArchivedPlayer = {
  id: string
  name: string
  username: string
  elo: number
  archivedAt: number
  /** Display labels for tags still defined by this group. */
  tags: string[]
}

type Page = { items: ArchivedPlayer[]; next: string | null; total: number }
type Props = {
  players: readonly Player[]
  revision?: number
  onLoad: (before?: string) => Promise<Page>
  onRestore: (id: string, revision: number) => Promise<void>
  onRefresh: () => Promise<boolean>
  onClose: () => void
}

type Selection = { player: ArchivedPlayer; base: number; uncertain: boolean }
const fold = (name: string) => name.trim().toLowerCase()
const handle = (name = '') => name.trim().replace(/^@/, '')
const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function Identity({ player }: { player: ArchivedPlayer }) {
  return (
    <div className="archive-identity">
      <div>
        <strong>{player.name}</strong>
        {player.username && <span>@{handle(player.username)}</span>}
        <span className="archive-elo">{player.elo ? `${player.elo} Elo` : 'Unrated'}</span>
      </div>
      <small>Archived {when.format(player.archivedAt)}</small>
    </div>
  )
}

export function PlayerArchive({ players, revision, onLoad, onRestore, onRefresh, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const mounted = useRef(false)
  const [page, setPage] = useState<(Page & { base?: number }) | null>(null)
  const [request, setRequest] = useState<{ cursor?: string; base?: number; retry?: Selection }>({})
  const [busy, setBusy] = useState<'' | 'reading' | 'refreshing' | 'saving'>('reading')
  const [query, setQuery] = useState('')
  const [review, setReview] = useState<Selection | null>(null)
  const [checked, setChecked] = useState(false)
  const [needsRefresh, setNeedsRefresh] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const latest = useRef({ onLoad, revision, players })

  useLayoutEffect(() => {
    const node = dialog.current!
    mounted.current = true
    node.showModal()
    return () => {
      mounted.current = false
      node.close()
    }
  }, [])
  useLayoutEffect(() => { latest.current = { onLoad, revision, players } })
  useLayoutEffect(() => {
    if (review) heading.current?.focus()
    else search.current?.focus()
  }, [review])

  // Start a fresh page only after a successful group refresh has rendered.
  // Callback identity changes or live updates must never rebase an open review.
  useEffect(() => {
    let live = true
    const { onLoad, revision, players } = latest.current
    const { cursor, retry } = request
    void (async () => {
      try {
        if (cursor && request.base !== revision) throw new WriteConflict()
        const result = await onLoad(cursor)
        if (!live) return
        if (cursor && cursor === result.next) throw new Error()
        setPage((old) => {
          const rows = new Map<string, ArchivedPlayer>()
          if (cursor && old) for (const player of old.items) rows.set(player.id, player)
          for (const player of result.items) rows.set(player.id, player)
          return { ...result, items: [...rows.values()], base: revision }
        })
        setNeedsRefresh(false)
        if (retry) {
          if (players.some((p) => p.id === retry.player.id)) {
            setReview(null)
            setNotice(`${retry.player.name} is back on the roster.`)
          } else if (revision !== retry.base) {
            setReview(null)
            setNotice('The group changed. Review the archived player again before restoring.')
          } else {
            setNotice('The player is still off the roster. You can retry the original restore.')
          }
        }
      } catch (problem) {
        if (!live) return
        if (problem instanceof WriteConflict) setNeedsRefresh(true)
        else setError(cursor ? 'Could not load the next page. Try loading more again.' :
          'Could not load archived players. Refresh the group and archive to try again.')
      } finally {
        if (live) setBusy('')
      }
    })()
    return () => { live = false }
  }, [request])

  const refresh = async () => {
    if (busy) return
    setBusy('refreshing')
    setError('')
    setNotice('')
    setNeedsRefresh(true)
    try {
      if (!await onRefresh()) throw new Error()
      if (!mounted.current) return
      const retry = review?.uncertain ? review : undefined
      if (!retry) setReview(null)
      setPage(null)
      setRequest({ retry })
    } catch {
      if (!mounted.current) return
      setBusy('')
      setError('Could not refresh the group. No restore was retried.')
    }
  }

  const stale = needsRefresh || revision === undefined || (page !== null && page.base !== revision)
  const full = players.length >= 200
  const selected = review?.player
  const collisions = selected ? players.filter((player) =>
    player.id !== selected.id && (fold(player.name) === fold(selected.name) ||
      (handle(selected.username) && fold(handle(player.username)) === fold(handle(selected.username)))),
  ) : []
  const canRestore = !!review && !!page && !busy && !stale && !full &&
    review.base === revision && !players.some((player) => player.id === review.player.id) &&
    (!collisions.length || checked)

  const restore = async () => {
    if (!review || !canRestore) return
    setBusy('saving')
    setError('')
    setNotice('')
    try {
      await onRestore(review.player.id, review.base)
      if (!mounted.current) return
      setNotice(`${review.player.name} restored to the roster.`)
      setReview(null)
      setPage(null)
      setBusy('reading')
      setRequest({})
    } catch (problem) {
      if (!mounted.current) return
      setBusy('')
      if (problem instanceof UncertainWrite) {
        setReview({ ...review, uncertain: true })
        setNeedsRefresh(true)
        setError('The restore could not be confirmed. Refresh to check whether the player is back.')
      } else if (problem instanceof WriteConflict) {
        setNeedsRefresh(true)
      } else {
        setError('Could not restore this player. Check the roster and your editing access.')
      }
    }
  }

  const terms = fold(query).split(/\s+/)
  const visible = page?.items.filter((player) => {
    const text = fold(`${player.name} @${handle(player.username)}`)
    return terms.every((word) => text.includes(word))
  }) ?? []
  const saving = busy === 'saving'

  return (
    <dialog ref={dialog} className="player-archive" aria-labelledby="archive-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) onClose()
      }}>
      <header>
        <h2 id="archive-title">Player archive</h2>
        <button className="quiet" type="button" disabled={saving} onClick={onClose}>Close</button>
      </header>
      <div className="archive-body">
        {notice && <p role="status" className="archive-good">{notice}</p>}
        {error && <p role="alert" className="archive-alert">{error}</p>}
        {stale && !busy && !error && <p role="alert" className="archive-alert">
          This group changed. Refresh the roster and archive before restoring a player.
        </p>}
        {full && <p className="archive-alert">All 200 roster spots are filled. Make room before restoring a player.</p>}
        {review && selected ? (
          <section className="archive-review">
            <h3 ref={heading} tabIndex={-1}>Restore this player?</h3>
            <Identity player={selected} />
            <p>The same player returns with their rating and match history. Only tags still in this group carry over. Account links stay disconnected.</p>
            {selected.tags.length > 0 && <ul aria-label="Retained tags" className="archive-tags">
              {selected.tags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>}
            {collisions.length > 0 && (
              <div className="archive-alert">
                <p>A name or username matches the active roster. Restoring keeps these players separate.</p>
                <ul>{collisions.map((player) => <li key={player.id}>
                  {player.name}{player.username && ` · @${handle(player.username)}`}
                </li>)}</ul>
                <label>
                  <input type="checkbox" checked={checked} disabled={!!busy || stale}
                    onChange={(event) => setChecked(event.target.checked)} />
                  I checked the matching roster entries.
                </label>
              </div>
            )}
          </section>
        ) : (
          <>
            <label className="archive-search">Search archived players
              <input type="search" className="input" ref={search} placeholder="Name or username"
                value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            {page && <p role="status" className="archive-coverage">
              {query.trim() && `${visible.length} found · `}
              {page.items.length} of {page.total} loaded{page.next && ' · Search covers loaded players only'}
            </p>}
            {page && !visible.length && (
              <p>{page.total ? 'No matches among the loaded players.' : 'No archived players in this group.'}</p>
            )}
            {visible.length > 0 && <ul className="archive-list">
              {visible.map((player) => (
                <li key={player.id}>
                  <Identity player={player} />
                  <button type="button" className="quiet" disabled={!!busy || stale}
                    aria-label={`Review ${player.name}`} onClick={() => {
                      if (revision === undefined || stale) return
                      setChecked(false)
                      setError('')
                      setNotice('')
                      setReview({ player, base: revision, uncertain: false })
                    }}>Review</button>
                </li>
              ))}
            </ul>}
          </>
        )}
        {busy && <p role="status">
          {saving ? 'Restoring player…' : busy === 'reading' ? 'Loading archived players…' : 'Refreshing group and archive…'}
        </p>}
      </div>
      <footer>
        {review ? (
          <button type="button" className="quiet" disabled={!!busy}
            onClick={() => {
              setReview(null)
              setError('')
              setNotice('')
            }}>Back to archive</button>
        ) : <span>{players.length} of 200 active</span>}
        {stale || (!page && !busy) ? (
          <button type="button" className="primary" disabled={!!busy} onClick={() => void refresh()}>
            Refresh group and archive
          </button>
        ) : review ? (
          <button type="button" className="primary" disabled={!canRestore} onClick={() => void restore()}>
            {review.uncertain ? 'Retry unchanged' : 'Restore player'}
          </button>
        ) : page?.next && (
          <button type="button" className="primary" disabled={!!busy} onClick={() => {
            setBusy('reading')
            setError('')
            setNotice('')
            setRequest({ cursor: page.next!, base: page.base })
          }}>Load more</button>
        )}
      </footer>
    </dialog>
  )
}
