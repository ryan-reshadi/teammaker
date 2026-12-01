import { useCallback, useEffect, useRef, useState } from 'react'
import type { GalleryGroup } from '../../shared/types'
import { BookmarkButton } from './MyGroups'

const PAGE_SIZE = 24

const chipLabel = (visibility: GalleryGroup['visibility']) =>
  visibility === 'public' ? 'Open to join' : 'Open to view'

const day = (value: number) =>
  new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

const problem = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.'

/**
 * The public gallery at `/explore`: every public and transparent group, with a
 * keyword search over group, owner, tag and player names. It needs no account,
 * and opening a card reads that group without joining it.
 */
export function Gallery({
  onOpen,
  bookmarks,
  onToggleBookmark,
}: {
  onOpen: (groupId: string) => void
  /** Ids this account bookmarked; absent when there is no account. */
  bookmarks?: Set<string>
  onToggleBookmark?: (groupId: string, next: boolean) => void
}) {
  const [query, setQuery] = useState(
    () => new URLSearchParams(window.location.search).get('q') ?? '',
  )
  const [groups, setGroups] = useState<GalleryGroup[]>([])
  const [nextOffset, setNextOffset] = useState<number | null>(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  /** Only the newest request may write: typing restarts the search. */
  const latest = useRef(0)

  const load = useCallback(async (text: string, offset: number) => {
    const id = ++latest.current
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (text.trim()) params.set('q', text.trim())
      if (offset > 0) params.set('offset', String(offset))
      const response = await fetch(`/api/gallery?${params.toString()}`, {
        cache: 'no-store',
      })
      const body = (await response.json().catch(() => ({}))) as {
        groups?: GalleryGroup[]
        nextOffset?: number | null
        error?: string
      }
      if (!response.ok)
        throw new Error(body.error || 'The gallery could not load.')
      if (id !== latest.current) return
      setGroups((previous) =>
        offset === 0 ? (body.groups ?? []) : [...previous, ...(body.groups ?? [])],
      )
      setNextOffset(body.nextOffset ?? null)
    } catch (problemValue) {
      if (id === latest.current) setError(problem(problemValue))
    } finally {
      if (id === latest.current) setLoading(false)
    }
  }, [])

  // The address carries the query, so Back returns to the same search.
  useEffect(() => {
    const text = query.trim()
    const timer = window.setTimeout(() => {
      window.history.replaceState(
        {},
        '',
        text ? `/explore?q=${encodeURIComponent(text)}` : '/explore',
      )
      void load(text, 0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query, load])

  const searching = query.trim().length > 0

  return (
    <section className="panel gallery" aria-label="Group gallery">
      <div className="gallery-head">
        <div>
          <h1>Explore groups</h1>
          <p className="hint">
            Public groups can be joined; open groups can be read and used to
            build teams. Nothing here needs an invite.
          </p>
        </div>
        <label className="gallery-search field">
          <span>Search groups</span>
          <input
            className="input"
            type="search"
            maxLength={40}
            placeholder="Name, owner, tag or player"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>

      <p className="sr-only" role="status">
        {loading
          ? 'Loading groups'
          : `${plural(groups.length, 'group', 'groups')} listed`}
      </p>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      {groups.length === 0 && !loading && !error ? (
        <p className="empty-state">
          {searching
            ? `No groups match “${query.trim()}”.`
            : 'No public groups yet. Create one and set it to Public or Open to view.'}
        </p>
      ) : (
        <ul className="gallery-grid">
          {groups.map((group) => {
            const saved = bookmarks?.has(group.id) ?? false
            return (
              <li key={group.id} className="gallery-card">
                {/* The card's content is the button; the bookmark is a
                    sibling, because a control inside a button is not
                    reachable and not valid HTML. */}
                <button
                  type="button"
                  className="gallery-card-open"
                  onClick={() => onOpen(group.id)}
                >
                  <span className="gallery-card-head">
                    <strong>{group.name}</strong>
                    <span
                      className={`chip${group.visibility === 'public' ? ' good' : ''}`}
                    >
                      {chipLabel(group.visibility)}
                    </span>
                  </span>
                  <span className="gallery-owner">by {group.ownerName}</span>
                  <span className="gallery-meta">
                    {plural(group.playerCount, 'player', 'players')} ·{' '}
                    {plural(group.memberCount, 'member', 'members')}
                  </span>
                  {group.tags.length > 0 && (
                    <span className="gallery-tags">
                      {group.tags.map((label) => (
                        <span className="chip" key={label}>
                          {label}
                        </span>
                      ))}
                    </span>
                  )}
                  <span className="gallery-updated">
                    Updated {day(group.updatedAt)}
                  </span>
                </button>
                {onToggleBookmark && (
                  <BookmarkButton
                    className="gallery-card-bookmark"
                    name={group.name}
                    saved={saved}
                    onToggle={() => onToggleBookmark(group.id, !saved)}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}

      {nextOffset !== null && groups.length > 0 && (
        <div className="gallery-more">
          <button
            type="button"
            className="quiet"
            disabled={loading}
            onClick={() => void load(query, nextOffset)}
          >
            {loading ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </section>
  )
}
