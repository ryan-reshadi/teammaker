import { VisitAnalytics } from './VisitAnalytics'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { signInHref } from '../shared/auth'
import {
  connectRealtime,
  type RealtimeStatus,
} from './realtime'
import { groupRevision, GroupWrites, UncertainWrite, WriteConflict } from './groupWrites'
import { PlayerArchive, type ArchivedPlayer } from './components/PlayerArchive'
import { suggestSitOuts } from '../shared/balance'
import { sitOutCounts } from '../shared/bench'
import {
  DEFAULT_K_FACTOR,
  MAX_EVENTS,
  ratingFromPatch,
  type MatchCorrection,
  type MatchInput,
  type MatchesResponse,
  type RatingEventView,
  type RatingPreview,
  type SquashInfo,
} from '../shared/elo'
import type {
  BookmarkedGroup,
  GroupDetail,
  GroupPlayerRequest,
  GroupRole,
  GroupSummary,
  GroupTag,
  GroupVisibility,
  Player,
  Round,
  RoundConfig,
  Session,
} from '../shared/types'
import { AccountMenu } from './components/AccountMenu'
import { Build } from './components/Build'
import { FullRoster } from './components/FullRoster'
import { Gallery } from './components/Gallery'
import {
  ArrowLeftIcon,
  BookmarkIcon,
  CompassIcon,
  GroupsIcon,
  InboxIcon,
  ShareIcon,
  SlidersIcon,
  TagIcon,
} from './components/Icons'
import {
  assignPlayer,
  emptyTeams,
  reconcileTeams,
  resizeTeams,
  teamOfPlayer,
  unassignPlayer,
  type BuilderMode,
} from './customTeams'
import { parseJoinToken } from './joinRoute'
import { usePlayerDrag } from './playerDrag'
import { DropDock } from './components/DropDock'
import {
  GroupSettingsDialog,
  JoinGroupDialog,
  JoinPanel,
  NewGroupDialog,
  ShareDialog,
  TagsDialog,
} from './components/Groups'
import { History } from './components/History'
import { Matches, type MatchEntry } from './components/Matches'
import { SessionPlanner } from './components/SessionPlanner'
import { lineupDraft } from './lineup'
import type { LineupHandlers } from './components/LineupActions'
import { MePage } from './components/Me'
import { MyGroups, type MyGroupsTab } from './components/MyGroups'
import { PlayerProfile } from './components/Profile'
import { ConnectDialog, RequestsDialog, type ClaimPayload } from './components/Requests'
import { Roster } from './components/Roster'
import { Select } from './components/Select'
import {
  importLegacyRounds,
  readActiveGroupId,
  readCollapsed,
  readGuestTags,
  readLocalRounds,
  readSitOuts,
  removeLocalRound,
  restoreLocalRound,
  saveLocalRound,
  saveSession,
  wereLegacyRoundsImported,
  writeActiveGroupId,
  writeCollapsed,
  writeGuestTags,
  writeSitOuts,
} from './localState'
import {
  createGuestStore,
  createStore,
  readLocalPlayers,
  type PlayerDraft,
  type PlayerPatch,
  type Store,
} from './store'

const message = (problemValue: unknown) =>
  problemValue instanceof Error
    ? problemValue.message
    : 'Something went wrong. Please try again.'

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  const body = (await response.json().catch(() => ({}))) as T & { error?: string }
  if (!response.ok)
    throw new Error(body.error || 'The request failed. Please try again.')
  return body
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

const roleName = (role: GroupRole) =>
  role === 'owner' ? 'Owner' : role === 'editor' ? 'Can edit' : 'View only'

/** Keep the elo and its 1-10 mirror consistent while a request is in flight. */
function applyPatch(player: Player, patch: PlayerPatch): Player {
  return { ...player, ...patch, ...ratingFromPatch(player, patch) }
}

/**
 * Load the two store sections together. One that fails must not blank the one
 * that answered, so each is applied on its own and one message covers the rest.
 */
async function loadWorkspace(store: Store, retry = true): Promise<{
  players: Player[] | null; matches: MatchesResponse | null; failure: string | null; revision?: number
}> {
  let rosterRevision: number | undefined
  const [players, matches] = await Promise.allSettled([
    store.players((revision) => { rosterRevision = revision }),
    store.matches(),
  ])
  const logRevision = matches.status === 'fulfilled' ? matches.value.revision : undefined
  if (rosterRevision !== undefined && logRevision !== undefined && rosterRevision !== logRevision) {
    if (retry) return loadWorkspace(store, false)
    return { players: null, matches: null, failure: 'This group is changing. Retry to load a consistent roster and log.' }
  }
  const failed = [players, matches].find((result) => result.status === 'rejected')
  return {
    revision: logRevision ?? rosterRevision,
    players: players.status === 'fulfilled' ? players.value : null,
    matches: matches.status === 'fulfilled' ? matches.value : null,
    failure: failed?.status === 'rejected' ? message(failed.reason) : null,
  }
}

const initialJoinToken = () => {
  const match = window.location.pathname.match(/^\/join\/(.+)$/)
  return match ? parseJoinToken(match[1]) : null
}

type ProfileRoute = { groupId: string; playerId: string }

/** A full-screen profile at `/player/:groupId/:playerId`, or null elsewhere. */
function readProfileRoute(): ProfileRoute | null {
  const match = window.location.pathname.match(/^\/player\/([^/]+)\/([^/]+)\/?$/)
  if (!match) return null
  try {
    const groupId = decodeURIComponent(match[1]!)
    const playerId = decodeURIComponent(match[2]!)
    return groupId && playerId ? { groupId, playerId } : null
  } catch {
    return null
  }
}

/** The address for one profile, so it can be copied and sent. */
const profilePath = (route: ProfileRoute) =>
  `/player/${encodeURIComponent(route.groupId)}/${encodeURIComponent(route.playerId)}`

/** The account's own page lives at `/me`, with or without its trailing slash. */
const readMeRoute = () => /^\/me\/?$/.test(window.location.pathname)

/** The public gallery lives at `/explore`, with or without a trailing slash. */
const readExploreRoute = () => /^\/explore\/?$/.test(window.location.pathname)

/** My groups lives at `/groups`, with or without its trailing slash. */
const readGroupsRoute = () => /^\/groups\/?$/.test(window.location.pathname)

export function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [groups, setGroups] = useState<GroupSummary[]>([])
  const [group, setGroup] = useState<GroupDetail | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [guestTags, setGuestTags] = useState<GroupTag[]>([])
  const [players, setPlayers] = useState<Player[]>([])
  const [rounds, setRounds] = useState<Round[]>([])
  const [removedRound, setRemovedRound] = useState<Round | null>(null)
  const [roundError, setRoundError] = useState('')
  const [sitOuts, setSitOuts] = useState<string[]>([])
  const [collapsed, setCollapsed] = useState<string[]>([])
  const [fullRoster, setFullRoster] = useState(false)
  const [dragNotice, setDragNotice] = useState('')
  const [events, setEvents] = useState<RatingEventView[]>([])
  const [eventTotal, setEventTotal] = useState(0)
  const [logBehind, setLogBehind] = useState(false)
  const [benchCounts, setBenchCounts] = useState<{
    counts: Record<string, number>
    matchCount: number
  } | null>(null)
  const [kFactor, setKFactor] = useState(DEFAULT_K_FACTOR)
  const [squashed, setSquashed] = useState<SquashInfo | null>(null)
  const [teamCount, setTeamCount] = useState(3)
  const [tolerance, setTolerance] = useState(300)
  /** A manual draft is session-only: no reload, no group switch, no server. */
  const [builderMode, setBuilderMode] = useState<BuilderMode>('balanced')
  const matchEntry = useRef<MatchEntry>(null)
  const [customTeams, setCustomTeams] = useState<string[][]>(() =>
    emptyTeams(teamCount),
  )
  const [previousDraft, setPreviousDraft] = useState<string[][] | null>(null)
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(false)
  const [saved, setSaved] = useState('')
  const [live, setLive] = useState<{ text: string; warn?: boolean } | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  /** Members connected to the open group's room, this tab included. */
  const [presence, setPresence] = useState<string[]>([])
  const [realtime, setRealtime] = useState<RealtimeStatus | 'off'>('off')
  const [importable, setImportable] = useState<Player[]>([])
  const [importStatus, setImportStatus] = useState<'idle' | 'busy' | 'paused'>('idle')
  const [ready, setReady] = useState(false)
  const [nonce, setNonce] = useState(0)
  const [dialog, setDialog] = useState<
    null | 'new' | 'share' | 'settings' | 'tags' | 'requests' | 'connect' | 'join' | 'session' | 'archive'
  >(null)
  const [joinToken, setJoinToken] = useState<string | null>(initialJoinToken)
  const [requests, setRequests] = useState<GroupPlayerRequest[]>([])
  /** Players this account's approved claim connects it to in this group. */
  const [connectedPlayers, setConnectedPlayers] = useState<string[]>([])
  /** The player whose profile is open as a dialog, if any. */
  const [profileFor, setProfileFor] = useState<string | null>(null)
  /** A profile opened full screen, from its own shareable address. */
  const [profileRoute, setProfileRoute] = useState<ProfileRoute | null>(
    readProfileRoute,
  )
  /** The account page at `/me`, opened over the group like a profile. */
  const [meOpen, setMeOpen] = useState(readMeRoute)
  /** The public gallery at `/explore`; the header stays put above it. */
  const [browse, setBrowse] = useState(readExploreRoute)
  /** My groups at `/groups`, opened over the group like the account page. */
  const [groupsOpen, setGroupsOpen] = useState(readGroupsRoute)
  const [groupsTab, setGroupsTab] = useState<MyGroupsTab>('owned')
  /** Account-level shortcuts to groups, a lost one included. */
  const [bookmarks, setBookmarks] = useState<BookmarkedGroup[]>([])
  /** One live region announces bookmark changes. */
  const [announce, setAnnounce] = useState('')
  /**
   * A group opened from the gallery. It is session-only: never written as this
   * device's active group, and leaving it returns to Explore.
   */
  const [openedGroupId, setOpenedGroupId] = useState<string | null>(null)
  /** A second exit before the traversal lands must not walk past the roster. */
  const leavingProfile = useRef(false)
  const bannerNode = useRef<HTMLElement | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  useEffect(() => { setMenuOpen(false) }, [activeId, browse, groupsOpen, meOpen])
  const bannerHeight = useRef(0)
  /**
   * The banner's height is whatever its action row wraps to, so it is measured
   * into `--banner-h` for the sticky roster and for scroll padding. The row's
   * contents (the group switcher, Share, the synced chip) arrive after the
   * first paint, so every render and every resize re-measures it.
   */
  const measureBanner = useCallback(() => {
    const node = bannerNode.current
    if (!node) return
    const height = Math.ceil(node.getBoundingClientRect().height)
    if (height === bannerHeight.current) return
    bannerHeight.current = height
    document.documentElement.style.setProperty('--banner-h', `${height}px`)
  }, [])
  useLayoutEffect(measureBanner)
  useEffect(() => {
    // A hidden tab can resize without a render; the change lands on return.
    const events = ['resize', 'orientationchange', 'visibilitychange'] as const
    for (const name of events) window.addEventListener(name, measureBanner)
    return () => {
      for (const name of events) window.removeEventListener(name, measureBanner)
    }
  }, [measureBanner])

  const remote = Boolean(session?.user && session.database)
  /**
   * A signed-out visitor who arrived on an invite link: the group opens
   * read-only, straight from the server, and nothing has to be chosen first.
   */
  const guestAccess = !remote && session?.guest ? session.guest : null
  /** Reads come from the server for a member, a guest or a gallery visitor. */
  const server = remote || Boolean(guestAccess) || Boolean(openedGroupId)

  // One lifetime per visit, including A → B → A. Delayed completions from
  // the first visit cannot change the next visit's data or revision counters.
  const [revision, setRevision] = useState<number>()
  const [reviewRoster, setReviewRoster] = useState(false)
  const visit = useMemo(() => ({
    active: true, seenRev: null as number | null, writing: 0,
    refreshing: false, logVersion: 0, generation: 0,
    writes: new GroupWrites(activeId ?? '', session?.user?.sub ?? ''),
  }), [activeId, server, session?.user?.sub])

  // Never claim a revision from a poll, a live notice or a metadata-only read.
  const acceptRevision = useCallback((rev?: number) => {
    if (!visit.active || rev === undefined) return
    visit.writes.revision = rev
    visit.seenRev = rev
    setRevision(rev)
  }, [visit])
  useLayoutEffect(() => {
    visit.active = true
    setRevision(undefined)
    setReviewRoster(false)
    setPlayers([])
    setEvents([])
    setEventTotal(0)
    setLogBehind(false)
    setBenchCounts(null)
    setSquashed(null)
    setKFactor(DEFAULT_K_FACTOR)
    setRounds([])
    setRemovedRound(null)
    setRoundError('')
    setSitOuts([])
    setCollapsed([])
    setRequests([])
    setConnectedPlayers([])
    setSaved('')
    setLive(null)
    setLoadFailed(false)
    setImportStatus('idle')
    setImportable([])
    return () => { visit.active = false }
  }, [visit])

  const guestGroup = useMemo<GroupDetail | null>(() => {
    if (!session || server) return null
    return {
      id: 'local',
      name: 'This device',
      role: 'owner',
      kFactor: DEFAULT_K_FACTOR,
      rev: 0,
      playerCount: players.length,
      memberCount: 1,
      updatedAt: 0,
      ownerName: 'You',
      tags: guestTags,
      members: [],
      visibility: 'private',
      allowCreateRequests: true,
      allowRepresentRequests: true,
      visitor: false,
      averageElo: null,
    }
  }, [session, server, players.length, guestTags])
  const current = server ? group : guestGroup
  const activeGroup = current?.id === activeId ? current : null
  const role: GroupRole = activeGroup?.role ?? 'viewer'
  const canEdit = role !== 'viewer'
  const groupBase = activeId ? `/api/groups/${encodeURIComponent(activeId)}` : ''
  const ownedGroups = useMemo(
    () => groups.filter((entry) => entry.role === 'owner'),
    [groups],
  )
  const sharedGroups = useMemo(
    () => groups.filter((entry) => entry.role !== 'owner'),
    [groups],
  )
  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((entry) => entry.id)),
    [bookmarks],
  )
  const lostBookmarks = useMemo(
    () => bookmarks.filter((entry) => !entry.accessible),
    [bookmarks],
  )
  /** Lost bookmarks this account has not been told about yet. */
  const unheardBookmarks = useMemo(
    () =>
      bookmarks.filter(
        (entry) => !entry.accessible && entry.noticedAt === undefined,
      ),
    [bookmarks],
  )
  /** The account email is what a claim attaches; it is never an access key. */
  const myEmail = (session?.user?.email ?? '').trim().toLowerCase()
  const myRequest = requests.find((request) => request.isYou) ?? null
  /**
   * The approved claim is the authority, not the account email: a member who
   * typed an address on their request has a different address on file, and an
   * account without one has none at all. The email match stays as a fallback for
   * a connection an editor made by hand.
   */
  const myPlayerIds = useMemo(() => {
    const ids = new Set(connectedPlayers)
    if (myEmail)
      for (const player of players)
        if ((player.emails ?? []).includes(myEmail)) ids.add(player.id)
    return [...ids]
  }, [connectedPlayers, players, myEmail])
  /** Every roster player this account holds; normally exactly one. */
  const myPlayers = players.filter((player) =>
    myPlayerIds.includes(player.id),
  )
  const connectedToMe = myPlayers.length > 0
  /**
   * The account menu's player shortcut opens the same dialog as a roster name.
   * It needs exactly one player this account holds in the open group; anything
   * else is explained rather than guessed.
   */
  const playerHint = !activeGroup
    ? 'Open a group to see its player profile.'
    : myPlayers.length === 0
      ? `No player in “${activeGroup.name}” is linked to your account.`
      : myPlayers.length > 1
        ? 'Your account is linked to more than one player in this group.'
        : null

  const storeFor = useCallback(
    (id: string): Store => {
      // A listed group opened from the gallery is read-only on this device, so a
      // doomed write is refused before it is sent. The account's own groups keep
      // their store, since a member opening one from Explore is still a member.
      if (openedGroupId === id && !groups.some((entry) => entry.id === id))
        return createGuestStore(id)
      return remote
        ? createStore(true, id, visit.writes)
        : guestAccess
          ? createGuestStore(id)
          : createStore(false, id)
    },
    [remote, guestAccess, openedGroupId, groups, visit],
  )
  const store = useMemo<Store | null>(
    () => (session && activeId ? storeFor(activeId) : null),
    [session, activeId, storeFor],
  )

  // A profile and the full roster belong to the group they were opened in.
  useEffect(() => {
    setProfileFor(null)
    setFullRoster(false)
    setBuilderMode('balanced')
    setCustomTeams(emptyTeams(teamCount))
    setPreviousDraft(null)
    // Only a group switch resets the draft; a team-count change resizes it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId])

  // Keep the columns in step with the stepper, preserving placed players.
  useEffect(() => {
    setCustomTeams((previous) => resizeTeams(previous, teamCount))
  }, [teamCount])

  // A player who leaves the roster or sits out cannot stay on a team.
  useEffect(() => {
    setCustomTeams((previous) =>
      reconcileTeams(previous, players, sitOuts),
    )
  }, [players, sitOuts])

  // The address is the source of truth for a full-screen profile, so the
  // browser's Back and Forward buttons move in and out of it.
  useEffect(() => {
    const onPop = () => {
      const next = readProfileRoute()
      if (next) leavingProfile.current = false
      setProfileRoute(next)
      setMeOpen(readMeRoute())
      const explore = readExploreRoute()
      setBrowse(explore)
      setGroupsOpen(readGroupsRoute())
      // Back out of an opened group returns to the list it came from.
      if ((explore || readGroupsRoute()) && openedGroupId) {
        setOpenedGroupId(null)
        setGroup(null)
        const preferred = readActiveGroupId()
        setActiveId(remote
          ? groups.find((entry) => entry.id === preferred)?.id ?? groups[0]?.id ?? null
          : guestAccess?.groupId ?? 'local')
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [openedGroupId, remote, groups, guestAccess])

  // The roster stays put behind the full-screen view.
  useEffect(() => {
    if (!profileRoute && !meOpen && !groupsOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [profileRoute, meOpen, groupsOpen])

  // A profile link, or Forward into one, opens its group behind it.
  useEffect(() => {
    if (!profileRoute || activeId === profileRoute.groupId) return
    if (!groups.some((entry) => entry.id === profileRoute.groupId)) return
    writeActiveGroupId(profileRoute.groupId)
    setActiveId(profileRoute.groupId)
  }, [profileRoute, activeId, groups])

  // Leaving a full-screen view hands focus back to the page it returned to.
  const hadFullscreen = useRef(Boolean(profileRoute) || meOpen || groupsOpen)
  useEffect(() => {
    const had = hadFullscreen.current
    const open = Boolean(profileRoute) || meOpen || groupsOpen
    hadFullscreen.current = open
    if (had && !open)
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('main')?.focus()
      })
  }, [profileRoute, meOpen, groupsOpen])

  /**
   * The log arrives as its newest page. `total` and `bench` cover the whole kept
   * window, so the page the reader loaded never changes who should sit out.
   */
  const applyMatches = useCallback((loaded: MatchesResponse) => {
    if (!visit.active) return
    visit.logVersion++
    setLogBehind(false)
    setEvents(loaded.events)
    setKFactor(loaded.kFactor)
    setSquashed(loaded.squashed)
    setBenchCounts(loaded.bench ?? null)
    setEventTotal(loaded.total ?? loaded.events.length)
  }, [visit])

  /**
   * Pending claims (editors see them all, everyone else only theirs), plus
   * whether this account's approved claim still connects it to a player.
   */
  const loadRequests = useCallback(async (groupId: string) => {
    try {
      const body = await api<{
        requests: GroupPlayerRequest[]
        connected: boolean
        playerIds?: string[]
      }>(`/api/groups/${encodeURIComponent(groupId)}/player-requests`)
      if (!visit.active) return
      setRequests(body.requests)
      setConnectedPlayers(body.playerIds ?? [])
    } catch {
      // The review panel is secondary: a failed read simply leaves it empty.
      if (!visit.active) return
      setRequests([])
      setConnectedPlayers([])
    }
  }, [visit])

  useEffect(() => {
    let liveRequest = true
    void (async () => {
      try {
        const response = await fetch('/api/session')
        const current = (await response.json()) as Session
        if (liveRequest) setSession(current)
      } catch {
        if (!liveRequest) return
        setSession({ user: null, mode: 'setup', database: false })
        setOffline(true)
      }
    })()
    return () => {
      liveRequest = false
    }
  }, [])

  const refreshGroups = useCallback(
    async (preferId?: string): Promise<GroupSummary[]> => {
      const body = await api<{ groups: GroupSummary[] }>('/api/groups')
      setGroups(body.groups)
      const stored = preferId ?? readActiveGroupId()
      const next =
        body.groups.find((entry) => entry.id === stored) ?? body.groups[0] ?? null
      setActiveId(next?.id ?? null)
      if (!next) {
        setGroup(null)
        setReady(true)
      }
      return body.groups
    },
    [],
  )

  const refreshBookmarks = useCallback(async () => {
    if (!remote) {
      setBookmarks([])
      return
    }
    try {
      const body = await api<{ bookmarks: BookmarkedGroup[] }>(
        '/api/bookmarks',
        { cache: 'no-store' },
      )
      setBookmarks(body.bookmarks)
    } catch {
      // A shortcut list that failed to read simply stays as it was.
    }
  }, [remote])

  // Read with the session, so the header badge and the lost-access notice are
  // right on the first paint after a load.
  useEffect(() => {
    void refreshBookmarks()
  }, [refreshBookmarks])

  /**
   * Bookmarking is optimistic: the row appears or leaves at once, and the
   * server's list is re-read afterwards. A refusal puts the old list back and
   * says why, and the re-read is also what reports a lost seat.
   */
  const toggleBookmark = useCallback(
    (groupId: string, next: boolean) => {
      const name =
        bookmarks.find((entry) => entry.id === groupId)?.name ??
        groups.find((entry) => entry.id === groupId)?.name ??
        activeGroup?.name ??
        'that group'
      setAnnounce(
        next ? `Bookmarked “${name}”.` : `Removed the bookmark for “${name}”.`,
      )
      setBookmarks((previous) => {
        if (!next) return previous.filter((entry) => entry.id !== groupId)
        if (previous.some((entry) => entry.id === groupId)) return previous
        const known = groups.find((entry) => entry.id === groupId)
        return [
          {
            id: groupId,
            name: known?.name ?? activeGroup?.name ?? name,
            role: known?.role ?? null,
            visibility:
              activeGroup?.id === groupId ? activeGroup.visibility : null,
            accessible: true,
            addedAt: Date.now(),
            playerCount: known?.playerCount ?? 0,
            memberCount: known?.memberCount ?? 0,
          },
          ...previous,
        ]
      })
      void (async () => {
        try {
          await api(`/api/bookmarks/${encodeURIComponent(groupId)}`, {
            method: next ? 'PUT' : 'DELETE',
          })
        } catch (problemValue) {
          setError(message(problemValue))
        }
        await refreshBookmarks()
      })()
    },
    [activeGroup, bookmarks, groups, refreshBookmarks],
  )

  /** The lost-access notice was read: it stays quiet for these bookmarks. */
  const acknowledgeLostBookmarks = useCallback(async () => {
    try {
      await api('/api/bookmarks/acknowledge', { method: 'POST' })
    } catch {
      // Nothing to do: the notice simply comes back next time.
    }
    await refreshBookmarks()
  }, [refreshBookmarks])

  useEffect(() => {
    if (!session) return
    if (!remote) {
      setGroups([])
      setGroup(null)
      setRequests([])
      setConnectedPlayers([])
      // A guest opens the group their link names; anyone else gets this
      // device's own workspace.
      if (guestAccess) {
        setActiveId(guestAccess.groupId)
        return
      }
      setActiveId('local')
      setGuestTags(readGuestTags())
      return
    }
    let liveRequest = true
    setReady(false)
    void (async () => {
      try {
        const list = await api<{ groups: GroupSummary[] }>('/api/groups')
        if (!liveRequest) return
        setGroups(list.groups)
        // A profile's address picks the roster behind it, even when the group
        // is not the one that was last open.
        const linked = readProfileRoute()?.groupId
        const preferred = linked ?? readActiveGroupId()
        const next =
          list.groups.find((entry) => entry.id === preferred) ??
          list.groups[0] ??
          null
        if (linked && next?.id === linked) writeActiveGroupId(linked)
        setActiveId(next?.id ?? null)
        if (!next) {
          setGroup(null)
          setReady(true)
        }
      } catch (problemValue) {
        if (liveRequest) {
          setError(message(problemValue))
          setReady(true)
        }
      }
    })()
    return () => {
      liveRequest = false
    }
  }, [session, remote, guestAccess])

  useEffect(() => {
    if (!session || !activeId) return
    let liveRequest = true
    setReady(false)
    void (async () => {
      try {
        const generation = visit.generation
        const loaded = await loadWorkspace(storeFor(activeId))
        if (!liveRequest || generation !== visit.generation) return
        if (!loaded.failure) acceptRevision(loaded.revision)
        if (loaded.players) setPlayers(loaded.players)
        if (loaded.matches) applyMatches(loaded.matches)
        try {
          setRounds(readLocalRounds(activeId))
          setRoundError('')
        } catch (problem) {
          setRoundError(message(problem))
        }
        setSitOuts(readSitOuts(activeId))
        setCollapsed(readCollapsed(activeId))
        setError(loaded.failure ?? '')
        setLoadFailed(Boolean(loaded.failure))
        if (server) {
          if (remote) await loadRequests(activeId)
          if (!liveRequest) return
          const response = await fetch(
            `/api/groups/${encodeURIComponent(activeId)}`,
          )
          const body = (await response.json().catch(() => null)) as {
            group?: GroupDetail
            error?: string
          } | null
          if (!liveRequest) return
          if (response.ok && body?.group) {
            setGroup(body.group)
            visit.seenRev ??= body.group.rev
            // Snaps saved before groups lived on the account. Bring them into
            // this browser once; the server copy stays read-only.
            if (
              body.group.role === 'owner' &&
              !wereLegacyRoundsImported(activeId)
            ) {
              const legacyResponse = await fetch(
                `/api/groups/${encodeURIComponent(activeId)}/rounds`,
                { cache: 'no-store' },
              )
              if (legacyResponse.ok) {
                const legacy = (await legacyResponse.json().catch(() => null)) as {
                  rounds?: Round[]
                } | null
                if (liveRequest && Array.isArray(legacy?.rounds)) {
                  try {
                    const merged = importLegacyRounds(activeId, legacy.rounds)
                    if (merged) setRounds(merged)
                  } catch (problem) {
                    setRoundError(message(problem))
                  }
                }
              }
            }
          } else {
            setLoadFailed(true)
            setError(body?.error ?? 'The group could not be loaded.')
          }
        }
      } catch (problemValue) {
        if (liveRequest) {
          setLoadFailed(true)
          setError(message(problemValue))
        }
      } finally {
        if (liveRequest) setReady(true)
      }
    })()
    return () => {
      liveRequest = false
    }
  }, [session, remote, server, activeId, nonce, applyMatches, loadRequests, storeFor, visit, acceptRevision])

  const reloadGroup = useCallback(async () => {
    if (!server || !activeId) return
    const response = await fetch(`/api/groups/${encodeURIComponent(activeId)}`)
    const body = (await response.json().catch(() => null)) as {
      group?: GroupDetail
    } | null
    if (visit.active && response.ok && body?.group) {
      setGroup(body.group)
    }
  }, [server, activeId, visit])

  /** Only apply a complete read from the current visit, with no intervening write. */
  const reloadWorkspace = useCallback(async (): Promise<boolean> => {
    if (!activeId || !visit.active || visit.writing > 0) return false
    const generation = ++visit.generation
    const loaded = await loadWorkspace(storeFor(activeId))
    if (!visit.active || loaded.failure || generation !== visit.generation ||
        (loaded.revision !== undefined && loaded.revision < (visit.seenRev ?? 0))) return false
    setLoadFailed(false)
    if (loaded.players) setPlayers(loaded.players)
    if (loaded.matches) applyMatches(loaded.matches)
    acceptRevision(loaded.revision)
    await reloadGroup()
    if (remote) await loadRequests(activeId)
    return visit.active && generation === visit.generation
  }, [activeId, remote, storeFor, reloadGroup, applyMatches, loadRequests, visit, acceptRevision])

  const reviewWorkspace = useCallback(async () => {
    const ok = await reloadWorkspace().catch(() => false)
    if (ok) {
      setReviewRoster(false)
      setError('')
    }
    return ok
  }, [reloadWorkspace])

  const ownWrite = useCallback(
    async <T,>(run: () => Promise<T>) => {
      if (!visit.active || visit.writing > 0)
        throw new Error('A save is already in progress. Try again when it finishes.')
      if (remote && loadFailed) throw new WriteConflict('Refresh this group before saving.')
      visit.generation++
      visit.writing++
      let value: T
      try {
        value = await run()
      } finally {
        visit.writing--
      }
      const replayed = remote && visit.writes.replayed
      if (visit.active && remote) {
        if (replayed) {
          // The receipt belongs to an earlier revision. It confirms this action,
          // but a newer roster may already be visible. Never apply the old copy.
          if (!(await reviewWorkspace()) && visit.active) {
            setLoadFailed(true)
            setLogBehind(true)
            setError('Save confirmed. Refresh the group to see the latest changes.')
          }
        } else {
          const confirmed = visit.writes.confirmed
          acceptRevision(confirmed)
          // This tab made the intervening change. Avoid marking stale group
          // metadata current if there was also a gap from another editor.
          if (confirmed !== undefined)
            setGroup((previous) => previous?.rev === confirmed - 1
              ? { ...previous, rev: confirmed } : previous)
        }
      }
      return { value, replayed }
    },
    [visit, remote, loadFailed, acceptRevision, reviewWorkspace],
  )

  /** Membership can be revoked while the tab is open; drop what was shared. */
  const loseAccess = useCallback(async () => {
    // A gallery group that stopped being listed returns to Explore.
    if (openedGroupId) {
      setOpenedGroupId(null)
      setBrowse(true)
      window.history.replaceState({}, '', '/explore')
      setError('This group is no longer open.')
      return
    }
    setGroup(null)
    visit.seenRev = null
    setPlayers([])
    setEvents([])
    setRounds([])
    setSitOuts([])
    setCollapsed([])
    setRequests([])
    setConnectedPlayers([])
    setLive(null)
    setReady(true)
    setError('You no longer have access to this group.')
    // A revoked guest link drops back to this device's own workspace.
    if (guestAccess)
      setSession((previous) =>
        previous ? { ...previous, guest: null } : previous,
      )
    if (remote) await refreshGroups()
  }, [guestAccess, remote, refreshGroups, openedGroupId])

  // Live sync: every content write bumps the group's rev, so one small poll is
  // enough to know when to reload the authoritative data.
  useEffect(() => {
    if (!server || !activeId || group?.id !== activeId) return
    let cancelled = false
    const tick = async () => {
      if (document.visibilityState !== 'visible') return
      if (visit.refreshing || visit.writing > 0) return
      try {
        const response = await fetch(
          `/api/groups/${encodeURIComponent(activeId)}/rev`,
          { cache: 'no-store' },
        )
        if (cancelled) return
        if (response.status === 404 || response.status === 403) {
          await loseAccess()
          return
        }
        if (!response.ok) return
        const body = (await response.json()) as { rev: number }
        if (cancelled || visit.writing > 0 || visit.refreshing) return
        if (body.rev <= (visit.seenRev ?? group.rev)) return
        visit.refreshing = true
        let applied = false
        try {
          applied = await reloadWorkspace()
        } catch {
          applied = false
        } finally {
          visit.refreshing = false
        }
        if (cancelled) return
        // A revision counts as seen only once its data has landed: a failed
        // reload leaves it pending and says so until a retry succeeds.
        if (!applied) {
          setLive({ text: 'Could not refresh — retrying', warn: true })
          return
        }
        if (visit.writes.revision === undefined) visit.seenRev = body.rev
        setLive({ text: 'Updated from a teammate' })
        window.setTimeout(() => { if (visit.active) setLive(null) }, 4000)
      } catch {
        // A missed poll is harmless; the next one retries.
      }
    }
    // The room is the fast path; the poll is the guarantee. While the socket is
    // healthy it slows down, and it returns to full speed as soon as it is not.
    const delay = realtime === 'connected' ? 15_000 : 2500
    const timer = window.setInterval(() => void tick(), delay)
    const onFocus = () => void tick()
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      cancelled = true
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
    }
    // Keyed by the group, not by its object: reloading one replaces that object,
    // and restarting here would cancel the notice the reload just earned.
  }, [server, activeId, group?.id, realtime, reloadWorkspace, loseAccess])

  // Live presence: a member-only room per group. D1 stays authoritative — a
  // broadcast only names the revision to fetch, and every ready re-syncs.
  const applyRevision = useCallback(
    async (rev: number) => {
      if (rev <= (visit.seenRev ?? -1)) return
      if (visit.refreshing || visit.writing > 0) return
      visit.refreshing = true
      try {
        if (await reloadWorkspace()) {
          if (visit.writes.revision === undefined) visit.seenRev = rev
        } else if (visit.active) setLive({ text: 'Could not refresh — retrying', warn: true })
      } catch {
        if (visit.active) setLive({ text: 'Could not refresh — retrying', warn: true })
      } finally {
        visit.refreshing = false
      }
    },
    [reloadWorkspace],
  )
  // The socket must not reconnect just because a callback identity changed.
  const applyRevisionRef = useRef(applyRevision)
  useEffect(() => {
    applyRevisionRef.current = applyRevision
  }, [applyRevision])

  useEffect(() => {
    const member = Boolean(
      remote && activeId && group?.id === activeId && !group.visitor && !guestAccess,
    )
    if (!member || !activeId) {
      setPresence([])
      setRealtime('off')
      return
    }
    if (session?.realtime === false) {
      setPresence([])
      setRealtime('disconnected')
      return
    }
    const connection = connectRealtime({
      groupId: activeId,
      onStatus: setRealtime,
      onPresence: (members) =>
        setPresence(members.map((entry) => entry.name).filter(Boolean)),
      onRevision: (rev) => void applyRevisionRef.current(rev),
    })
    return () => connection.close()
  }, [remote, activeId, group?.id, group?.visitor, guestAccess, session?.realtime])

  // A guest who signs in can bring the roster from this device.
  useEffect(() => {
    if (importStatus !== 'idle') return
    if (!remote || !ready || loadFailed || !activeGroup?.id || !canEdit || players.length > 0) {
      setImportable((previous) => (previous.length === 0 ? previous : []))
      return
    }
    setImportable(readLocalPlayers())
  }, [remote, ready, loadFailed, activeGroup?.id, canEdit, players.length, importStatus])

  const refreshMatches = useCallback(async () => {
    if (!store) return
    const version = ++visit.logVersion
    const loaded = await store.matches()
    if (!visit.active || version !== visit.logVersion) return
    if (loaded.revision !== undefined && loaded.revision !== visit.writes.revision) {
      if (!(await reloadWorkspace())) throw new Error('Could not load the current group.')
    } else applyMatches(loaded)
  }, [store, applyMatches, visit, reloadWorkspace])

  // The mutation has already succeeded. A failed follow-up GET must never
  // invite another submission of the same result, including screenshot saves.
  const refreshAfterWrite = useCallback(async () => {
    if (!visit.active) return
    setError('')
    try {
      await refreshMatches()
    } catch {
      if (visit.active) setLogBehind(true)
    }
  }, [visit, refreshMatches])

  /** Stable identity: the roster refetches when this changes. */
  const playerHistoryFor = useCallback(
    (id: string) => (store ? store.history(id) : Promise.resolve([])),
    [store],
  )

  /** Walks one page older from the oldest event already loaded. */
  const loadOlderEvents = useCallback(async () => {
    if (!store || events.length === 0) return
    const oldest = events.reduce(
      (lowest, event) => Math.min(lowest, event.position),
      Infinity,
    )
    if (!Number.isFinite(oldest)) return
    const version = visit.logVersion
    const loaded = await store.matches({ before: oldest })
    if (!visit.active || version !== visit.logVersion) return
    if (loaded.revision !== undefined && loaded.revision !== visit.writes.revision)
      throw new WriteConflict('The log changed. Refresh before loading earlier matches.')
    const seen = new Set(events.map((event) => event.id))
    setEvents([
      ...loaded.events.filter((event) => !seen.has(event.id)),
      ...events,
    ])
    setEventTotal(loaded.total ?? eventTotal)
    if (loaded.bench) setBenchCounts(loaded.bench)
  }, [store, events, eventTotal, visit])

  const addPlayers = useCallback(
    async (drafts: PlayerDraft[]) => {
      if (!store || !canEdit || !visit.active) return false
      try {
        const { value: created, replayed } = await ownWrite(() => store.addPlayers(drafts))
        if (!visit.active) return false
        if (replayed) return true
        setPlayers((previous) => [...previous, ...created])
        setError('')
        return true
      } catch (problemValue) {
        if (visit.active) {
          setError(message(problemValue))
          if (problemValue instanceof WriteConflict || problemValue instanceof UncertainWrite)
            setReviewRoster(true)
        }
        return false
      }
    },
    [store, canEdit, ownWrite, visit],
  )

  const recoverRoster = useCallback(async (problem: unknown) => {
    if (!visit.active || !store) return
    setError(message(problem))
    if (!remote) return
    if (problem instanceof WriteConflict || problem instanceof UncertainWrite) setReviewRoster(true)
    try {
      const restored = await store.players()
      if (visit.active) setPlayers(restored)
    } catch {
      if (visit.active) {
        setLoadFailed(true)
        setError(`${message(problem)} Could not refresh the roster. Retry loading the group.`)
      }
    }
  }, [store, visit, remote])

  const updatePlayer = useCallback(
    async (id: string, patch: PlayerPatch) => {
      if (!store || !canEdit) return false
      if (remote) setPlayers((previous) =>
        previous.map((player) =>
          player.id === id ? applyPatch(player, patch) : player,
        ),
      )
      try {
        const { value: { player: next, adjustment }, replayed } = await ownWrite(() =>
          store.updatePlayer(id, patch),
        )
        if (!visit.active || replayed) return true
        setPlayers((previous) =>
          previous.map((player) => (player.id === id ? next : player)),
        )
        // A rated edit logs one adjustment and touches nothing else, so the log
        // gains that row instead of downloading itself again.
        if (adjustment) {
          if (eventTotal >= MAX_EVENTS || logBehind) {
            // A squash may have shortened the log before this append.
            await refreshAfterWrite()
          } else {
            visit.logVersion++
            setEvents((previous) => [...previous, adjustment])
            setEventTotal((previous) => previous + 1)
          }
        }
        setError('')
        return true
      } catch (problemValue) {
        await recoverRoster(problemValue)
        return false
      }
    },
    [store, canEdit, ownWrite, visit, eventTotal, logBehind, refreshAfterWrite, remote, recoverRoster],
  )

  const removePlayer = useCallback(
    async (id: string) => {
      if (!store || !canEdit) return
      const drop = () => setPlayers((previous) => previous.filter((player) => player.id !== id))
      if (remote) drop()
      try {
        const { replayed } = await ownWrite(() => store.removePlayer(id))
        if (!visit.active || replayed) return
        if (!remote) drop()
        await refreshAfterWrite()
      } catch (problemValue) {
        await recoverRoster(problemValue)
      }
    },
    [store, canEdit, refreshAfterWrite, ownWrite, visit, remote, recoverRoster],
  )

  const loadArchive = useCallback(async (before?: string) => {
    const suffix = before ? '?before=' + encodeURIComponent(before) : ''
    const response = await fetch(groupBase + '/players/archived' + suffix, { cache: 'no-store' })
    if (response.status === 409 ||
        (response.ok && groupRevision(response) !== visit.writes.revision))
      throw new WriteConflict('The group changed. Refresh the archive and roster.')
    if (!response.ok || !visit.active) throw new Error('Could not load the player archive.')
    return await response.json() as { items: ArchivedPlayer[]; next: string | null; total: number }
  }, [groupBase, visit])

  const restorePlayer = async (id: string, base: number) => {
    const path = groupBase + '/players/' + encodeURIComponent(id) + '/restore'
    // A later removal of the same player starts a new restore attempt,
    // distinct from any lost reply still in this tab's retry history.
    const { value, replayed } = await ownWrite(() =>
      visit.writes.send<{ player: Player }>(path, json('POST', { revision: base }), base))
    if (!visit.active || replayed) return
    setPlayers(previous => [...previous.filter(p => p.id !== id), value.player]
      .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id)))
    if (!(await reviewWorkspace()) && visit.active) {
      setLogBehind(true)
      setError('Player restored. Refresh the group to update the roster and bench counts.')
    }
  }

  const saveMatch = useCallback(
    async (input: MatchInput, id?: string, base?: number) => {
      if (!store || !canEdit) return
      const { value: next, replayed } = await ownWrite(() =>
        id ? store.updateMatch(id, input, base) : store.addMatch(input, base),
      )
      if (!visit.active || replayed) return
      setPlayers(next)
      await refreshAfterWrite()
    },
    [store, canEdit, refreshAfterWrite, ownWrite, visit],
  )

  const previewMatch = useCallback(async (id: string, change: MatchCorrection, base: number) => {
    const response = await fetch(groupBase + '/matches/' + encodeURIComponent(id) + '/preview', {
      ...json('POST', change),
      headers: { 'Content-Type': 'application/json', 'X-Group-Revision': String(base) },
      cache: 'no-store',
    })
    if (response.status === 409 || !visit.active)
      throw new WriteConflict('The group changed. Review this entry again.')
    if (!response.ok) {
      const issue = await response.json().catch(() => null) as { error?: string } | null
      throw new Error(issue?.error || 'Could not preview this change. Try again.')
    }
    const result = await response.json() as RatingPreview
    if (result.revision !== base) throw new WriteConflict('The group changed during preview.')
    return result
  }, [groupBase, visit])

  const removeMatch = useCallback(
    async (id: string, base?: number) => {
      if (!store || !canEdit) return
      const { value: next, replayed } = await ownWrite(() => store.removeMatch(id, base))
      if (!visit.active || replayed) return
      setPlayers(next)
      await refreshAfterWrite()
    },
    [store, canEdit, refreshAfterWrite, ownWrite, visit],
  )

  const moveMatch = useCallback(
    async (id: string, position: number, base?: number) => {
      if (!store || !canEdit) return
      const { value: next, replayed } = await ownWrite(() => store.moveMatch(id, position, base))
      if (!visit.active || replayed) return
      setPlayers(next)
      await refreshAfterWrite()
    },
    [store, canEdit, refreshAfterWrite, ownWrite, visit],
  )

  const changeKFactor = useCallback(
    async (k: number) => {
      if (!store || !canEdit) return
      const { value: next, replayed } = await ownWrite(() => store.setKFactor(k))
      if (!visit.active || replayed) return
      setPlayers(next.players)
      setKFactor(next.kFactor)
      await refreshAfterWrite()
      await reloadGroup().catch(() => { if (visit.active) setLoadFailed(true) })
    },
    [store, canEdit, refreshAfterWrite, reloadGroup, ownWrite, visit],
  )

  const toggleSit = useCallback(
    (id: string) => {
      if (!activeId) return
      setSitOuts((previous) => {
        const next = previous.includes(id)
          ? previous.filter((entry) => entry !== id)
          : [...previous, id]
        writeSitOuts(activeId, next)
        return next
      })
    },
    [activeId],
  )

  const toggleCollapse = useCallback(
    (id: string) => {
      if (!activeId) return
      setCollapsed((previous) => {
        const next = previous.includes(id)
          ? previous.filter((entry) => entry !== id)
          : [...previous, id]
        writeCollapsed(activeId, next)
        return next
      })
    },
    [activeId],
  )

  const setAllCollapsed = useCallback(
    (ids: string[]) => {
      if (!activeId) return
      const next = [...new Set(ids)]
      writeCollapsed(activeId, next)
      setCollapsed(next)
    },
    [activeId],
  )

  const chooseBuilderMode = useCallback(
    (mode: BuilderMode) => {
      setBuilderMode(mode)
      setCustomTeams((previous) => resizeTeams(previous, teamCount))
    },
    [teamCount],
  )

  const clearCustomTeams = useCallback(() => {
    if (customTeams.some((team) => team.length)) setPreviousDraft(customTeams)
    setCustomTeams(emptyTeams(teamCount))
  }, [customTeams, teamCount])

  const startBalanced = useCallback(() => {
    setBuilderMode('balanced')
    clearCustomTeams()
  }, [clearCustomTeams])

  /**
   * Placing a player is the one path shared by dragging and the assign menu:
   * a team adds or moves them, and unassigned takes them back off. A benched
   * player is brought back in as soon as they are placed.
   */
  const placeCustomPlayer = useCallback(
    (playerId: string, teamIndex: number | null) => {
      if (!activeId) return
      if (
        teamIndex !== null &&
        (!Number.isInteger(teamIndex) ||
          teamIndex < 0 ||
          teamIndex >= teamCount)
      )
        return
      if (teamIndex !== null || teamOfPlayer(customTeams, playerId) !== null)
        setPreviousDraft(customTeams)
      setCustomTeams((previous) =>
        teamIndex === null
          ? unassignPlayer(previous, playerId)
          : assignPlayer(previous, playerId, teamIndex),
      )
      if (sitOuts.includes(playerId)) {
        const next = sitOuts.filter((id) => id !== playerId)
        writeSitOuts(activeId, next)
        setSitOuts(next)
      }
      const player = players.find((entry) => entry.id === playerId)
      if (!player) return
      setDragNotice(
        teamIndex === null
          ? `${player.name} is unassigned.`
          : `${player.name} is on Team ${teamIndex + 1}.`,
      )
    },
    [activeId, players, sitOuts, teamCount, customTeams],
  )

  const dropCustomPlayer = useCallback(
    (playerId: string, target: { kind: 'team'; teamIndex: number } | { kind: 'roster' }) => {
      placeCustomPlayer(
        playerId,
        target.kind === 'roster' ? null : target.teamIndex,
      )
    },
    [placeCustomPlayer],
  )
  const drag = usePlayerDrag(dropCustomPlayer)

  /**
   * Tap placement: the picked player waits while every team offers itself as a
   * target. The drag path shares the placard body with it, so picking a player
   * up and dragging from the same press are two readings of one gesture, and a
   * lift always stands the pick down.
   */
  const [armedId, setArmedId] = useState<string | null>(null)
  const armed = armedId
    ? (players.find((player) => player.id === armedId) ?? null)
    : null
  const armedName = armed?.name ?? null

  const armFor = useCallback(
    (id: string) => {
      const player = players.find((entry) => entry.id === id)
      if (!player) return
      if (armedId === id) {
        setArmedId(null)
        setDragNotice('Selection cleared.')
        return
      }
      setArmedId(id)
      setDragNotice(`${player.name} selected — tap a team to place.`)
    },
    [armedId, players],
  )

  const standDown = useCallback(() => setArmedId(null), [])

  const undoCustom = previousDraft ? () => {
    // A roster change or an absence since the edit takes precedence over undo.
    const next = reconcileTeams(previousDraft, players, sitOuts)
    const skipped = previousDraft.flat().length - next.flat().length
    if (skipped && !window.confirm(
      `Restore the previous draft without ${skipped} unavailable or removed ${skipped === 1 ? 'player' : 'players'}?`,
    )) return
    standDown()
    setTeamCount(next.length)
    setCustomTeams(next)
    setPreviousDraft(null)
    setBuilderMode('custom')
    setSaved('')
    setDragNotice('Restored the previous Custom draft.')
    document.querySelector<HTMLElement>('.builder-mode-select')?.focus({ preventScroll: true })
  } : undefined

  const cancelArm = useCallback(() => {
    setArmedId(null)
    setDragNotice('Selection cleared.')
  }, [])

  /** Placing goes through the drop path, then hands focus back to the card. */
  const placeArmed = useCallback(
    (teamIndex: number | null) => {
      if (!armedId) return
      const id = armedId
      setArmedId(null)
      placeCustomPlayer(id, teamIndex)
      document.getElementById(`placard-arm-${id}`)?.focus()
    },
    [armedId, placeCustomPlayer],
  )

  // A pick only lives while custom placement is on screen.
  useEffect(() => {
    if (!armedId) return
    if (
      builderMode !== 'custom' ||
      !players.some((player) => player.id === armedId)
    )
      setArmedId(null)
  }, [armedId, builderMode, players])

  // Escape gives the picked player back, unless a dialog already used it.
  useEffect(() => {
    if (!armedId) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      setArmedId(null)
      setDragNotice('Selection cleared.')
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [armedId])

  const applySitOuts = useCallback(
    (ids: string[]) => {
      if (!activeId) return
      setSitOuts((previous) => {
        const next = [...new Set([...previous, ...ids])]
        writeSitOuts(activeId, next)
        return next
      })
    },
    [activeId],
  )

  const lineupHandlers: LineupHandlers = {
    availability: JSON.stringify([players.map(({ id, name }) => [id, name]), sitOuts]),
    customize(config) {
      const original = config.teams.map((team) => team.players.map((p) => p.id))
      if (original.length < 2 || original.length > 8) return 'Choose a round with 2 to 8 teams.'
      const next = reconcileTeams(original, players, sitOuts)
      if (!next.some((team) => team.length)) return 'No players from this lineup are available.'
      const skipped = original.flat().length - next.flat().length
      const warnings = [
        ...(skipped ? [`Skip ${skipped} unavailable, removed or duplicate players?`] : []),
        ...(customTeams.some((team) => team.length) ? ['Replace your current Custom draft?'] : []),
      ]
      if (warnings.length && !window.confirm(warnings.join(' '))) return
      standDown()
      setPreviousDraft(customTeams.some((team) => team.length) ? customTeams : null)
      setTeamCount(next.length)
      setCustomTeams(next)
      setBuilderMode('custom')
      setSaved('')
      window.requestAnimationFrame(() => {
        const menu = document.querySelector<HTMLElement>('.builder-mode-select')
        menu?.focus({ preventScroll: true })
        document.querySelector('.build')?.scrollIntoView?.({ block: 'start' })
      })
    },
    record: server && canEdit ? (config) => {
      const draft = lineupDraft(config, players, sitOuts)
      if ('error' in draft) return draft.error
      return matchEntry.current?.start(draft.teams)
    } : undefined,
  }

  const saveRound = useCallback(
    async (config: RoundConfig) => {
      if (!activeId) return
      const round: Round = {
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        config,
      }
      try {
        setRounds(saveLocalRound(activeId, round))
        setRoundError('')
        setRemovedRound(null)
        setSaved('Round saved on this device')
        window.setTimeout(() => { if (visit.active) setSaved('') }, 3000)
      } catch (problem) {
        setSaved('')
        setRoundError(message(problem))
      }
    },
    [activeId, visit],
  )

  const removeRound = useCallback(
    async (id: string) => {
      if (!activeId) return
      try {
        setRounds(removeLocalRound(activeId, id))
        setRemovedRound(rounds.find((round) => round.id === id) ?? null)
        setRoundError('')
        setSaved('')
      } catch (problem) {
        setRoundError(message(problem))
      }
    },
    [activeId, rounds],
  )

  const undoRemove = () => {
    if (!activeId || !removedRound) return
    try {
      setRounds(restoreLocalRound(activeId, removedRound))
      setRemovedRound(null)
      setRoundError('')
    } catch (problem) {
      setRoundError(message(problem))
    }
  }

  const createGroupAction = async (
    name: string,
    visibility: GroupVisibility,
  ) => {
    const body = await api<{ group: GroupSummary }>(
      '/api/groups',
      json('POST', { name, visibility }),
    )
    writeActiveGroupId(body.group.id)
    await refreshGroups(body.group.id)
    setNonce((value) => value + 1)
  }

  const deleteGroupAction = async () => {
    if (!activeId) return
    await api(groupBase, { method: 'DELETE' })
    writeActiveGroupId(null)
    await refreshGroups()
    setNonce((value) => value + 1)
  }

  const connectEmail = useCallback(
    async (id: string, email: string): Promise<boolean> => {
      if (!activeId || !canEdit) return false
      try {
        await api(
          `${groupBase}/players/${encodeURIComponent(id)}/emails`,
          json('POST', { email }),
        )
        await reloadWorkspace()
        setError('')
        return true
      } catch (problemValue) {
        setError(message(problemValue))
        return false
      }
    },
    [activeId, canEdit, groupBase, reloadWorkspace],
  )

  const disconnectEmail = useCallback(
    async (id: string, email: string) => {
      if (!activeId || !canEdit) return
      try {
        await api(
          `${groupBase}/players/${encodeURIComponent(id)}/emails/${encodeURIComponent(email)}`,
          { method: 'DELETE' },
        )
        await reloadWorkspace()
        setError('')
      } catch (problemValue) {
        setError(message(problemValue))
      }
    },
    [activeId, canEdit, groupBase, reloadWorkspace],
  )

  const fileRequest = useCallback(
    async (payload: ClaimPayload) => {
      if (!activeId) throw new Error('Open a group first.')
      await api(`${groupBase}/player-requests`, json('POST', payload))
      await loadRequests(activeId)
      await reloadGroup()
      // Filing from a listed group also grants membership, so the group joins
      // this account's list.
      if (activeGroup?.visitor) await refreshGroups(activeId)
    },
    [activeId, groupBase, loadRequests, reloadGroup, activeGroup, refreshGroups],
  )

  /** Joining a public group: the account is a member from here on. */
  const finishJoinGroup = useCallback(async () => {
    setDialog(null)
    if (!activeId) return
    // Drop the gallery's read-only seat: the group now opens with its own store
    // and the ordinary switcher, and the reload effect fetches member data.
    setOpenedGroupId(null)
    writeActiveGroupId(activeId)
    await refreshGroups(activeId)
    setNonce((value) => value + 1)
  }, [activeId, refreshGroups])

  const approveRequest = useCallback(
    async (id: string) => {
      if (!activeId) return
      await api(
        `${groupBase}/player-requests/${encodeURIComponent(id)}/approve`,
        { method: 'POST' },
      )
      await reloadWorkspace()
    },
    [activeId, groupBase, reloadWorkspace],
  )

  const dismissRequest = useCallback(
    async (id: string) => {
      if (!activeId) return
      await api(`${groupBase}/player-requests/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
      await loadRequests(activeId)
    },
    [activeId, groupBase, loadRequests],
  )

  const saveGroupSettings = async (init: RequestInit, base?: number) => {
    const { value: { group: updated }, replayed } = await ownWrite(() =>
      visit.writes.send<{ group: GroupDetail }>(groupBase, init, base))
    if (!visit.active || replayed) return
    setGroup(updated)
    setKFactor(updated.kFactor)
    setGroups((previous) =>
      previous.map((entry) =>
        entry.id === updated.id
          ? { ...entry, name: updated.name, kFactor: updated.kFactor }
          : entry,
      ),
    )
  }

  const writeTag = async <T,>(path: string, init: RequestInit, base?: number): Promise<T> => {
    try {
      const { value } = await ownWrite(() => visit.writes.send<T>(path, init, base))
      return value
    } catch (problem) {
      if (visit.active && (problem instanceof WriteConflict || problem instanceof UncertainWrite))
        setReviewRoster(true)
      throw problem
    }
  }

  const addTag = async (label: string, short: string) => {
    if (!remote) {
      const next = [
        ...guestTags,
        { id: crypto.randomUUID(), label, short, sort: guestTags.length },
      ]
      setGuestTags(next)
      writeGuestTags(next)
      return
    }
    await writeTag(`${groupBase}/tags`, json('POST', { label, short }))
    await reloadGroup()
  }

  const renameTag = async (id: string, label: string, short: string, base?: number) => {
    if (!remote) {
      const next = guestTags.map((tag) =>
        tag.id === id ? { ...tag, label, short } : tag,
      )
      setGuestTags(next)
      writeGuestTags(next)
      return
    }
    await writeTag(`${groupBase}/tags/${encodeURIComponent(id)}`, json('PATCH', { label, short }), base)
    await reloadGroup()
  }

  const deleteTag = async (id: string) => {
    if (!remote) {
      const nextTags = guestTags.filter((tag) => tag.id !== id)
      setGuestTags(nextTags)
      writeGuestTags(nextTags)
      if (store) {
        const affected = players.filter((player) => player.tags.includes(id))
        for (const player of affected)
          await store.updatePlayer(player.id, {
            tags: player.tags.filter((tag) => tag !== id),
          })
        const updated = await store.players()
        if (visit.active) setPlayers(updated)
      }
      return
    }
    await writeTag(`${groupBase}/tags/${encodeURIComponent(id)}`, { method: 'DELETE' })
    await reloadWorkspace()
  }

  const importRoster = async () => {
    if (!activeGroup || !remote || !canEdit || !store || !visit.active ||
        !importable.length || importStatus === 'busy') return
    // On a paused import the last batch may already be present. Its receipt
    // must be checked before the server decides if another batch will fit.
    if (importStatus === 'idle' && players.length + importable.length > 200) {
      setError('There are not enough open roster spots for this import.')
      return
    }
    setImportStatus('busy')
    try {
      const guestList = readGuestTags()
      const byLabel = new Map(
        activeGroup.tags.map((tag) => [tag.label.toLowerCase(), tag.id]),
      )
      for (const tag of guestList) {
        if (!visit.active) return
        const label = tag.label.toLowerCase()
        if (byLabel.has(label)) continue
        const created = await writeTag<{ tag: GroupTag }>(
          `${groupBase}/tags`,
          json('POST', { label: tag.label, short: tag.short }),
        )
        byLabel.set(label, created.tag.id)
      }
      if (visit.active && guestList.length) await reloadGroup()
      const guestLabel = new Map(guestList.map((tag) => [tag.id, tag.label.toLowerCase()]))
      // Respect the same batch limit as ordinary adds. Only advance the
      // in-memory cursor after the server confirms a batch for this visit.
      for (let i = 0; i < importable.length; i += 50) {
        if (!visit.active) return
        const drafts = importable.slice(i, i + 50).map((player) => ({
          name: player.name,
          username: player.username,
          skill: player.skill,
          ...(player.elo === player.skill * 100 ? {} : { startingElo: player.elo }),
          tags: player.tags
            .map((tag) => byLabel.get(guestLabel.get(tag) ?? '') ?? '')
            .filter(Boolean),
        }))
        if (!await addPlayers(drafts)) {
          if (visit.active) setImportStatus('paused')
          return
        }
        setImportable(importable.slice(i + 50))
      }
      setImportStatus('idle')
    } catch (problem) {
      if (!visit.active) return
      setError(message(problem))
      setImportStatus('paused')
      // Earlier tags may already exist even though a later tag failed.
      await reloadGroup().catch(() => {})
    }
  }

  const finishJoin = (groupId: string) => {
    writeActiveGroupId(groupId)
    setJoinToken(null)
    window.history.replaceState({}, '', '/')
    void refreshGroups(groupId).then(() => {
      setActiveId(groupId)
      setNonce((value) => value + 1)
    })
  }

  /**
   * A guest joins nothing: the invite cookie opens the group read-only, so the
   * roster and builder work without an account or a chosen player.
   */
  const finishGuestJoin = (groupId: string, name: string) => {
    setSession((previous) =>
      previous ? { ...previous, guest: { groupId, name } } : previous,
    )
    setJoinToken(null)
    window.history.replaceState({}, '', '/')
    setGroup(null)
    setActiveId(groupId)
    setNonce((value) => value + 1)
  }

  /** Full screen is a real address, so a profile can be copied and sent. */
  const openFullscreen = useCallback((groupId: string, playerId: string) => {
    const route = { groupId, playerId }
    leavingProfile.current = false
    window.history.pushState({ profileEntry: true }, '', profilePath(route))
    setProfileFor(null)
    setProfileRoute(route)
  }, [])

  const openFullscreenPlayer = useCallback(
    (playerId: string) => {
      if (!profileRoute) return
      const next = { groupId: profileRoute.groupId, playerId }
      // One history entry covers the view, so Back returns to the roster
      // rather than walking through every profile visited inside it.
      window.history.replaceState(window.history.state, '', profilePath(next))
      setProfileRoute(next)
    },
    [profileRoute],
  )

  const closeFullscreen = useCallback(() => {
    // Escape repeats while it is held, and each call would step back again.
    if (leavingProfile.current) return
    leavingProfile.current = true
    // Opened from the app: Back restores the roster exactly as it was.
    if (window.history.state?.profileEntry) {
      window.history.back()
      return
    }
    // Opened from a shared link: there is no app entry behind it, so land on
    // the roster instead of leaving the site.
    window.history.replaceState({}, '', '/')
    setProfileRoute(null)
  }, [])

  /** The account page opens from the menu and is shareable at `/me`. */
  const openMe = useCallback(() => {
    if (!readMeRoute()) window.history.pushState({ meEntry: true }, '', '/me')
    setMeOpen(true)
  }, [])

  /** Explore is its own address, so it can be linked and left with Back. */
  const openExplore = useCallback(() => {
    window.history.pushState({ exploreEntry: true }, '', '/explore')
    setBrowse(true)
    setOpenedGroupId(null)
  }, [])

  /** A gallery card opens its group read-only, without touching the device's list. */
  const openGalleryGroup = useCallback((groupId: string) => {
    if (!readExploreRoute())
      window.history.pushState({ exploreEntry: true }, '', '/explore')
    window.history.pushState({ galleryEntry: true }, '', '/')
    setOpenedGroupId(groupId)
    setBrowse(false)
    setActiveId(groupId)
    setGroup(null)
    setNonce((value) => value + 1)
  }, [])

  const leaveGalleryGroup = useCallback(() => {
    if (
      window.history.state?.galleryEntry ||
      window.history.state?.groupsGroupEntry
    ) {
      window.history.back()
      return
    }
    setOpenedGroupId(null)
    setBrowse(true)
    window.history.replaceState({}, '', '/explore')
  }, [])

  const closeMe = useCallback(() => {
    // Opened from the menu: Back restores the group exactly as it was.
    if (window.history.state?.meEntry) {
      window.history.back()
      return
    }
    // Opened from a shared link: there is no app entry behind it.
    window.history.replaceState({}, '', '/')
    setMeOpen(false)
  }, [])

  /** My groups opens from the header, the account menu and its own address. */
  const openMyGroups = useCallback((tab: MyGroupsTab = 'owned') => {
    setGroupsTab(tab)
    if (!readGroupsRoute())
      window.history.pushState({ groupsEntry: true }, '', '/groups')
    setGroupsOpen(true)
  }, [])

  const closeMyGroups = useCallback(() => {
    // Opened from the app: Back restores the group exactly as it was.
    if (window.history.state?.groupsEntry) {
      window.history.back()
      return
    }
    // Opened from a shared link: there is no app entry behind it.
    window.history.replaceState({}, '', '/')
    setGroupsOpen(false)
  }, [])

  /**
   * Opening a card from My groups: a group this account belongs to becomes the
   * open group; a bookmark to a listed group it does not belong to opens
   * read-only, and Back returns to My groups rather than Explore.
   */
  const openMyGroupsGroup = useCallback(
    (groupId: string) => {
      setGroupsOpen(false)
      setGroup(null)
      if (groups.some((entry) => entry.id === groupId)) {
        writeActiveGroupId(groupId)
        setActiveId(groupId)
        setOpenedGroupId(null)
        setBrowse(false)
        window.history.replaceState({}, '', '/')
      } else {
        if (!readGroupsRoute())
          window.history.pushState({ groupsEntry: true }, '', '/groups')
        window.history.pushState({ groupsGroupEntry: true }, '', '/')
        setOpenedGroupId(groupId)
        setBrowse(false)
        setActiveId(groupId)
      }
      setNonce((value) => value + 1)
    },
    [groups],
  )

  // The server's full-log counts win when there are matches; the local window is
  // only what an older response or device-only mode can offer.
  const bench = useMemo(
    () =>
      benchCounts && benchCounts.matchCount > 0
        ? {
            counts: benchCounts.counts,
            source: 'matches' as const,
            matchCount: benchCounts.matchCount,
          }
        : sitOutCounts(events, rounds, players),
    [benchCounts, events, rounds, players],
  )
  const benchNote =
    bench.source === 'matches'
      ? `from ${bench.matchCount} logged ${bench.matchCount === 1 ? 'match' : 'matches'}`
      : bench.source === 'rounds'
        ? 'from saved rounds on this device'
        : 'so far'
  const suggestions = useMemo(
    () => builderMode === 'balanced'
      ? suggestSitOuts(players, teamCount, bench.counts, sitOuts)
      : [],
    [builderMode, players, teamCount, bench.counts, sitOuts],
  )


  if (!session)
    return (
      <div className="app">
        <main className="page">
          <p className="empty-state">Loading…</p>
        </main>
      </div>
    )

  if (joinToken)
    return (
      <JoinPanel
        token={joinToken}
        signedIn={Boolean(session.user)}
        email={session.user?.email}
        authMode={session.mode}
        onDone={finishJoin}
        onGuest={finishGuestJoin}
      />
    )

  const showWorkspace = Boolean(activeGroup)
  /** A group opened from My groups exits back there, not to Explore. */
  const openedFromGroups = Boolean(window.history.state?.groupsGroupEntry)
  // One href for the header and the device-only notice; absent when the
  // deployment has no sign-in configured.
  const signIn = signInHref(session.mode, '/')
  // A visitor who signs in from a gallery group lands back in Explore.
  const exploreSignIn = signInHref(session.mode, '/explore')

  return (
    <div className="app">
      <VisitAnalytics eligible={session.user===null && !session.guest && !(session.accounts?.length) && !joinToken && !profileFor && !profileRoute && !meOpen && !browse && !groupsOpen && !openedGroupId && !dialog && players.length===0 && rounds.length===0 && ready && !offline} />
      {drag.drag && (
        <div
          ref={drag.ghostRef}
          className="drag-ghost"
          style={{
            transform: `translate3d(${drag.drag.x}px, ${drag.drag.y}px, 0)`,
          }}
        >
          {drag.drag.name}
        </div>
      )}
      {builderMode === 'custom' && (drag.drag || armedName) && (
        <DropDock
          teamCount={teamCount}
          target={drag.target}
          armedName={armedName}
          onPlace={placeArmed}
          onCancel={cancelArm}
        />
      )}
      <p className="sr-only" role="status">
        {dragNotice || announce}
      </p>
      <header className="app-header" ref={bannerNode}
        onKeyDown={(event) => {
          if (menuOpen && event.key === 'Escape' && !bannerNode.current?.querySelector('.account-popup')) {
            setMenuOpen(false)
            menuButton.current?.focus()
          }
        }}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="brand-name">Teammaker</span>
        </div>
        <button type="button" className="menu-toggle" aria-expanded={menuOpen}
          ref={menuButton} aria-controls="group-tools" onClick={() => setMenuOpen(!menuOpen)}>
          <span>{browse ? 'Explore' : activeGroup?.name ?? 'Groups'}</span>
          {menuOpen ? 'Close' : 'Menu'}
          <span aria-hidden="true">{menuOpen ? '▴' : '▾'}</span>
        </button>
        <div className="header-right" id="group-tools">
          {openedGroupId ? (
            <div className="group-switcher">
              <span className="group-label">
                {activeGroup?.name ?? 'Group'}
              </span>
              <button
                type="button"
                className="tool-button group-exit"
                onClick={leaveGalleryGroup}
              >
                <ArrowLeftIcon />
                <span>
                  {openedFromGroups ? 'Back to My groups' : 'Back to Explore'}
                </span>
              </button>
            </div>
          ) : remote ? (
            <div className="group-switcher">
              <Select
                className="input group-select"
                value={activeId ?? ''}
                label="Open group"
                onChange={(event) => {
                  const next = event.target.value
                  writeActiveGroupId(next)
                  setActiveId(next)
                  setGroup(null)
                  setBrowse(false)
                  setOpenedGroupId(null)
                  if (readExploreRoute())
                    window.history.replaceState({}, '', '/')
                  setNonce((value) => value + 1)
                }}
              >
                {groups.length === 0 && <option value="">No groups yet</option>}
                {ownedGroups.length > 0 && (
                  <optgroup label="Your groups">
                    {ownedGroups.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                {sharedGroups.length > 0 && (
                  <optgroup label="Shared with you">
                    {sharedGroups.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </Select>
              <button
                type="button"
                className="new-group-button new-group-button--compact"
                onClick={() => setDialog('new')}
              >
                <span className="new-group-mark" aria-hidden="true" />
                New group
              </button>
            </div>
          ) : (
            <span className="group-switcher">
              <span className="group-label">
                {guestAccess
                  ? (activeGroup?.name ?? guestAccess.name)
                  : 'This device'}
              </span>
            </span>
          )}
          {!openedGroupId && !browse && (
            <button
              type="button"
              className="tool-button"
              onClick={openExplore}
            >
              <CompassIcon />
              <span>Explore</span>
            </button>
          )}
          {!openedGroupId && remote && (
            <button
              type="button"
              className="tool-button"
              onClick={() => openMyGroups()}
              aria-label={
                lostBookmarks.length > 0
                  ? `My groups, ${lostBookmarks.length} no longer available`
                  : 'My groups'
              }
            >
              <GroupsIcon />
              <span>My groups</span>
              {lostBookmarks.length > 0 && (
                <span className="tool-badge">{lostBookmarks.length}</span>
              )}
            </button>
          )}
          {!browse && activeGroup && (
            <span className="chip">
              {activeGroup.visitor
                ? activeGroup.visibility === 'public'
                  ? 'Open to join'
                  : 'Open to view'
                : roleName(role)}
            </span>
          )}
          {!browse && remote && activeGroup && (
            <button
              type="button"
              className="tool-button"
              aria-pressed={bookmarkedIds.has(activeGroup.id)}
              aria-label={`Bookmark “${activeGroup.name}”`}
              onClick={() =>
                toggleBookmark(
                  activeGroup.id,
                  !bookmarkedIds.has(activeGroup.id),
                )
              }
            >
              <BookmarkIcon filled={bookmarkedIds.has(activeGroup.id)} />
              <span>Bookmark</span>
            </button>
          )}
          {!browse && remote && activeGroup && !activeGroup.visitor && (
            <button
              type="button"
              className="tool-button"
              onClick={() => setDialog('settings')}
              disabled={!canEdit}
              title={
                canEdit ? 'Group settings' : 'Only editors can change group settings'
              }
            >
              <SlidersIcon />
              <span>Settings</span>
            </button>
          )}
          {!browse && activeGroup && canEdit && (
            <button
              type="button"
              className="tool-button"
              onClick={() => setDialog('tags')}
            >
              <TagIcon />
              <span>Tags</span>
            </button>
          )}
          {!browse && remote && activeGroup && canEdit && (
            <button
              type="button"
              className="tool-button"
              onClick={() => setDialog('requests')}
            >
              <InboxIcon />
              <span>
                Requests{requests.length > 0 ? ` (${requests.length})` : ''}
              </span>
            </button>
          )}
          {!browse && remote && activeGroup && canEdit && (
            <button
              type="button"
              className="primary share-button"
              onClick={() => setDialog('share')}
              title={
                role === 'owner'
                  ? 'Invite people and assign players'
                  : 'Assign members to players'
              }
            >
              <ShareIcon />
              <span>Share</span>
            </button>
          )}
          {realtime === 'connected' && presence.length > 0 && (
            <span className="chip" title={presence.join(', ')}>
              {presence.length === 1 ? '1 online' : `${presence.length} online`}
            </span>
          )}
          {realtime === 'disconnected' && (
            <span className="chip">
              {session?.realtime === false ? 'Polling for updates' : 'Live paused — polling'}
            </span>
          )}
          {live && (
            <span className={live.warn ? 'chip warn' : 'chip good'}>
              {live.text}
            </span>
          )}
          <span className={`chip${remote ? ' good' : ''}`}>
            {remote ? 'Synced' : guestAccess ? 'Guest' : 'This device only'}
          </span>
          <div className="account">
            {session.mode === 'local' ? (
              <span className="account-name">Local preview</span>
            ) : session.user || (session.accounts?.length ?? 0) > 0 ? (
              <AccountMenu
                session={session}
                playerHint={playerHint}
                onOpenGroups={() => openMyGroups()}
                onOpenProfile={openMe}
                onOpenPlayer={() => {
                  if (myPlayers[0]) setProfileFor(myPlayers[0].id)
                }}
              />
            ) : signIn ? (
              <a className="link-button" href={signIn}>
                {guestAccess ? 'Sign in to edit' : 'Sign in to share'}
              </a>
            ) : null}
          </div>
        </div>
        {showWorkspace && !browse && (
          <nav className="workspace-links" aria-label="Jump to section">
            {['Roster', 'Build', 'Rounds', 'Matches'].map((name) => (
              <button key={name} type="button" onClick={() => {
                setMenuOpen(false)
                window.requestAnimationFrame(() => {
                  const id = name === 'Rounds' ? 'history' : name.toLowerCase()
                  const heading = document.getElementById(`${id}-title`)
                  if (!heading) return
                  heading.tabIndex = -1
                  heading.focus({ preventScroll: true })
                  heading.closest('section')?.scrollIntoView?.({ block: 'start' })
                })
              }}>{name}</button>
            ))}
          </nav>
        )}
      </header>

      <main className="page" tabIndex={-1}>
        {unheardBookmarks.length > 0 && (
          <div className="notice import lost-notice">
            <span>
              You no longer have access to “{unheardBookmarks[0]?.name}”
              {unheardBookmarks.length > 1
                ? ` and ${unheardBookmarks.length - 1} other ${
                    unheardBookmarks.length === 2 ? 'group' : 'groups'
                  }`
                : ''}
              . It stays bookmarked in case access returns.
            </span>
            <button
              type="button"
              className="quiet"
              onClick={() => openMyGroups('bookmarked')}
            >
              Review
            </button>
            <button
              type="button"
              className="quiet"
              onClick={() => void acknowledgeLostBookmarks()}
            >
              Got it
            </button>
          </div>
        )}
        {browse ? (
          <Gallery
            onOpen={openGalleryGroup}
            bookmarks={remote ? bookmarkedIds : undefined}
            onToggleBookmark={remote ? toggleBookmark : undefined}
          />
        ) : (
          <>
            <div className="intro">
              <h1>Balanced teams, every round.</h1>
              <p>
                {!canEdit
                  ? 'Build teams from this roster. Your availability choices and saved rounds stay on this device.'
                  : players.length
                  ? 'Mark who’s out, then build teams. Your availability choices and saved rounds stay on this device.'
                  : 'Add players and rate them from 1 to 10. Choose how many teams you need, then generate.'}
              </p>
            </div>

            {guestAccess && (
              <p className="notice">
                You are viewing “{activeGroup?.name ?? guestAccess.name}” as a guest.
                The roster, ratings and team builder work here; sign in to change
                ratings or keep anything in sync.
              </p>
            )}
            {activeGroup?.visitor && (
              <div className="notice import">
                <span>
                  {activeGroup.visibility === 'public'
                    ? `Public group — you are viewing “${activeGroup.name}”. Build teams with the roster; ${session.user ? 'join to keep it in your list, and edits need an editor.' : 'sign in to join, and edits need an editor.'}`
                    : `Open to view — you are viewing “${activeGroup.name}”. Build teams with the roster; edits need an editor.`}
                </span>
                {activeGroup.visibility === 'public' ? (
                  session.user ? (
                    <button
                      type="button"
                      className="primary"
                      onClick={() => setDialog('join')}
                    >
                      Join group
                    </button>
                  ) : (
                    exploreSignIn && (
                      <a className="quiet link-button" href={exploreSignIn}>
                        Sign in to join
                      </a>
                    )
                  )
                ) : session.user ? (
                  activeGroup.allowCreateRequests ||
                  activeGroup.allowRepresentRequests ? (
                    <button
                      type="button"
                      className="primary"
                      onClick={() => setDialog('connect')}
                    >
                      Request a player
                    </button>
                  ) : (
                    <span className="hint">
                      Requests are off — ask the owner for an invite link.
                    </span>
                  )
                ) : (
                  exploreSignIn && (
                    <a className="quiet link-button" href={exploreSignIn}>
                      Sign in to request
                    </a>
                  )
                )}
              </div>
            )}
            {signIn && !session.user && !guestAccess && !activeGroup?.visitor && (
              <p className="notice">
                You are working in a device-only group.{' '}
                <a href={signIn}>Sign in</a> to create shared groups and sync across
                devices.
              </p>
            )}
            {offline && (
              <p className="notice">
                Could not reach the workspace server, so this roster is saved in
                this browser only.
              </p>
            )}
            {session.mode === 'setup' &&
              session.database === false &&
              !activeGroup?.visitor &&
              !error &&
              !offline && (
                <p className="notice">
                  This deployment has no database configured, so this roster is
                  saved in this browser only.
                </p>
              )}
            {session.mode === 'setup' &&
              session.database &&
              !activeGroup?.visitor &&
              !error &&
              !offline && (
              <p className="notice">
                Sign-in is not configured on this deployment, so this roster is
                saved in this browser only.
              </p>
            )}
            {session.mode === 'local' && !activeGroup?.visitor && (
              <p className="notice">
                Local preview: everything works here. Published projects use your
                Google account.
              </p>
            )}

            {remote && !activeGroup && ready && groups.length === 0 && (
              <section className="panel empty-group">
                <h2>Create your first group</h2>
                <p>
                  A group is one roster with its own elo history and skill tags. Make
                  one per game or friend circle, then share a viewer or editor link.
                </p>
                <button
                  type="button"
                  className="primary new-group-button"
                  onClick={() => setDialog('new')}
                >
                  <span className="new-group-mark" aria-hidden="true" />
                  New group
                </button>
              </section>
            )}

            {remote && !activeGroup && groups.length > 0 && (
              <p className="empty-state">Open a group to get started.</p>
            )}

            {remote && canEdit && importable.length > 0 && activeGroup && (
              <div className="notice import">
                <span role="status">
                  {importStatus === 'idle'
                    ? `This device has ${importable.length} saved ${importable.length === 1 ? 'player' : 'players'}.`
                    : `${importable.length} left to import. ${importStatus === 'paused'
                      ? 'Check the roster before retrying. Keep this tab open to resume.'
                      : 'Keep this tab open.'}`}
                </span>
                <button
                  type="button"
                  className="quiet"
                  disabled={importStatus === 'busy'}
                  onClick={() => void importRoster()}
                >
                  {importStatus === 'busy' ? 'Importing…' : `Import into “${activeGroup.name}”`}
                </button>
              </div>
            )}
            {activeGroup && myRequest && (
              <div className="notice import">
                <span>
                  {myRequest.kind === 'create' ? (
                    <>Your request to add “{myRequest.name}” is waiting for an editor.</>
                  ) : (
                    <>
                      Your request to connect to
                      {myRequest.playerName
                        ? ` “${myRequest.playerName}”`
                        : ' your player'}{' '}
                      is waiting for an editor.
                    </>
                  )}
                </span>
                <button
                  type="button"
                  className="quiet"
                  onClick={() =>
                    void dismissRequest(myRequest.id).catch((problemValue) =>
                      setError(message(problemValue)),
                    )
                  }
                >
                  Cancel request
                </button>
              </div>
            )}
            {remote && activeGroup && !activeGroup.visitor && !connectedToMe && !myRequest && (
              <div className="notice import">
                <span>
                  {myEmail
                    ? `No player is connected to ${myEmail} in this group.`
                    : 'No player is connected to your account yet.'}
                </span>
                <button
                  type="button"
                  className="quiet"
                  onClick={() => setDialog('connect')}
                >
                  Connect a player
                </button>
              </div>
            )}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}

            {reviewRoster && !loadFailed && (
              <div className="notice" role="status">
                <span>Refresh to check the latest roster. Your unsaved entry stays open.</span>
                <button type="button" className="quiet" onClick={async () => {
                  if (!(await reviewWorkspace()) && visit.active)
                    setError('Could not refresh the roster. Try again.')
                }}>Refresh roster</button>
              </div>
            )}
            {loadFailed && (
              <button type="button" className="quiet" disabled={!ready}
                onClick={() => setNonce((value) => value + 1)}>
                Retry loading group
              </button>
            )}

            {showWorkspace && activeGroup && (
              <div className="columns">
                <div className="column">
                  <Roster
                    key={activeGroup.id}
                    groupId={activeGroup.id}
                    viewRevision={fullRoster ? 1 : 0}
                    players={players}
                    events={events}
                    onHistory={playerHistoryFor}
                    kFactor={kFactor}
                    tags={activeGroup.tags}
                    sitOutIds={sitOuts}
                    collapsedIds={collapsed}
                    onToggleCollapse={toggleCollapse}
                    onCollapseAll={() =>
                      setAllCollapsed(
                        players.length > 0 ? players.map((player) => player.id) : [],
                      )
                    }
                    onExpandAll={() => setAllCollapsed([])}
                    onOpenFullRoster={() => setFullRoster(true)}
                    onOpenArchive={remote && canEdit ? () => setDialog('archive') : undefined}
                    assignable={builderMode === 'custom'}
                    assignedTeam={
                      builderMode === 'custom'
                        ? (id) => teamOfPlayer(customTeams, id)
                        : undefined
                    }
                    teamCount={teamCount}
                    onAssignPlayer={placeCustomPlayer}
                    armedId={builderMode === 'custom' ? armedId : null}
                    onArmPlayer={armFor}
                    onArmDrag={
                      builderMode === 'custom'
                        ? (event, player) =>
                            drag.start(event, player.id, player.name, {
                              lockAxis: true,
                              onLift: standDown,
                              onTap: () => armFor(player.id),
                            })
                        : undefined
                    }
                    onStartDrag={
                      builderMode === 'custom'
                        ? (event, player) => {
                            standDown()
                            drag.start(event, player.id, player.name, {
                              onLift: standDown,
                            })
                          }
                        : undefined
                    }
                    dropActive={
                      builderMode === 'custom' && drag.target?.kind === 'roster'
                    }
                    suggestions={suggestions}
                    canEdit={canEdit}
                    onAdd={addPlayers}
                    onUpdate={updatePlayer}
                    onRemove={removePlayer}
                    onToggleSit={toggleSit}
                    onConnectEmail={connectEmail}
                    onDisconnectEmail={disconnectEmail}
                    onOpenProfile={server ? setProfileFor : undefined}
                    connectedIds={myPlayers.map((player) => player.id)}
                  />
                </div>
                <div className="column">
                  <Build
                    key={activeGroup.id}
                    players={players}
                    tags={activeGroup.tags}
                    sitOutIds={sitOuts}
                    customTeams={customTeams}
                    builderMode={builderMode}
                    onBuilderMode={chooseBuilderMode}
                    onGenerateBalanced={startBalanced}
                    onClearCustom={clearCustomTeams}
                    onUndoCustom={undoCustom}
                    onAssignPlayer={placeCustomPlayer}
                    dropTarget={builderMode === 'custom' ? drag.target : null}
                    armedName={builderMode === 'custom' ? armedName : null}
                    onPlace={placeArmed}
                    teamCount={teamCount}
                    tolerance={tolerance}
                    onTeamCount={(count) => {
                      if (customTeams.slice(count).some((team) => team.length))
                        setPreviousDraft(customTeams)
                      setTeamCount(count)
                    }}
                    onTolerance={setTolerance}
                    suggestions={suggestions}
                    benchNote={benchNote}
                    onSitOut={applySitOuts}
                    onSaveRound={saveRound}
                    handlers={lineupHandlers}
                    saved={saved}
                  />
                  <section className="session-launch" aria-label="Session planner">
                    <div>
                      <h2>Session planner</h2>
                      <p className="sub">Rotate the bench and mix up pairings across rounds.</p>
                    </div>
                    <button type="button" className="tool-button" onClick={() => setDialog('session')}>
                      Plan session
                    </button>
                  </section>
                  {dialog === 'session' && (
                    <SessionPlanner key={`session-${activeGroup.id}`}
                      players={players.filter(p => !sitOuts.includes(p.id))}
                      teamCount={teamCount} prior={bench.counts} benchNote={bench.source === 'none' ? '' : benchNote}
                      onClose={() => setDialog(null)}
                      onSave={planned => {
                        setRounds(saveSession(activeGroup.id, planned))
                        setRoundError('')
                        setAnnounce(`Saved ${planned.length} rounds on this device.`)
                      }}
                    />
                  )}
                  {roundError && <p role="alert" className="error">{roundError}</p>}
                  {removedRound && (
                    <div className="notice" role="status">
                      Round deleted
                      <button type="button" className="quiet" onClick={undoRemove}>Undo delete</button>
                    </div>
                  )}
                  <History rounds={rounds} onRemove={removeRound} handlers={lineupHandlers} />
                </div>
              </div>
            )}

            {showWorkspace && (
              <Matches
                key={activeId}
                entryRef={matchEntry}
                players={players}
                events={events}
                kFactor={kFactor}
                squashed={squashed}
                total={eventTotal}
                logBehind={logBehind}
                onLoadOlder={loadOlderEvents}
                remote={server}
                canEdit={canEdit}
                revision={revision}
                onReviewChanges={reviewWorkspace}
                onSave={saveMatch}
                onPreview={previewMatch}
                onDelete={removeMatch}
                onMove={moveMatch}
                onKFactor={changeKFactor}
                onRefresh={refreshMatches}
                onScan={(file, onProgress, signal) =>
                  store
                    ? store.scanRivals(file, onProgress, signal)
                    : Promise.reject(new Error('Sign in to import screenshots.'))
                }
              />
            )}
          </>
        )}
      </main>

      {fullRoster && activeGroup && (
        <FullRoster
          groupId={activeGroup.id}
          groupName={activeGroup.name}
          players={players}
          tags={activeGroup.tags}
          sitOutIds={sitOuts}
          assignedTeam={
            builderMode === 'custom'
              ? (id) => teamOfPlayer(customTeams, id)
              : undefined
          }
          teamCount={teamCount}
          onAssignPlayer={
            builderMode === 'custom' ? placeCustomPlayer : undefined
          }
          onToggleSit={toggleSit}
          onOpenProfile={server ? setProfileFor : undefined}
          profileOpen={profileFor !== null}
          onClose={() => setFullRoster(false)}
        />
      )}

      {dialog === 'archive' && remote && activeGroup && canEdit && (
        <PlayerArchive key={activeGroup.id} players={players} revision={revision}
          onLoad={loadArchive} onRestore={restorePlayer} onRefresh={reviewWorkspace}
          onClose={() => setDialog(null)} />
      )}
      {dialog === 'new' && (
        <NewGroupDialog
          onClose={() => setDialog(null)}
          onCreate={createGroupAction}
        />
      )}
      {dialog === 'join' && group && group.visibility === 'public' && (
        <JoinGroupDialog
          group={group}
          players={players.map((player) => ({
            id: player.id,
            name: player.name,
            username: player.username ?? '',
            elo: player.elo,
          }))}
          accountEmail={session.user?.email}
          onClose={() => setDialog(null)}
          onJoined={finishJoinGroup}
        />
      )}
      {dialog === 'share' && group && canEdit && (
        <ShareDialog
          group={group}
          players={players.map((player) => ({
            id: player.id,
            name: player.name,
          }))}
          owner={role === 'owner'}
          onClose={() => setDialog(null)}
          onChanged={reloadGroup}
        />
      )}
      {dialog === 'settings' && group && canEdit && (
        <GroupSettingsDialog
          group={group}
          canDelete={role === 'owner'}
          onClose={() => setDialog(null)}
          revision={revision}
          onSave={saveGroupSettings}
          onRefresh={reviewWorkspace}
          onDeleted={deleteGroupAction}
        />
      )}
      {dialog === 'tags' && activeGroup && canEdit && (
        <TagsDialog
          tags={activeGroup.tags}
          revision={revision}
          onRefresh={reviewWorkspace}
          onClose={() => setDialog(null)}
          onAdd={addTag}
          onRename={renameTag}
          onDelete={deleteTag}
        />
      )}
      {dialog === 'requests' && activeGroup && canEdit && (
        <RequestsDialog
          requests={requests}
          canCopy={role === 'owner'}
          onClose={() => setDialog(null)}
          onApprove={approveRequest}
          onDismiss={dismissRequest}
        />
      )}
      {dialog === 'connect' && activeGroup && (
        <ConnectDialog
          players={players.map((player) => ({
            id: player.id,
            name: player.name,
            username: player.username ?? '',
            elo: player.elo,
          }))}
          accountEmail={session.user?.email}
          onClose={() => setDialog(null)}
          onSubmit={fileRequest}
        />
      )}
      {profileFor && activeId && server && (
        <PlayerProfile
          groupId={activeId}
          playerId={profileFor}
          isYou={myPlayerIds.includes(profileFor)}
          onClose={() => setProfileFor(null)}
          onOpenPlayer={setProfileFor}
          onFullscreen={() => openFullscreen(activeId, profileFor)}
        />
      )}
      {profileRoute && session && (
        <PlayerProfile
          fullscreen
          groupId={profileRoute.groupId}
          playerId={profileRoute.playerId}
          groupName={
            activeGroup?.id === profileRoute.groupId
              ? activeGroup.name
              : undefined
          }
          signedIn={Boolean(session.user)}
          signInHref={signInHref(session.mode, profilePath(profileRoute))}
          isYou={myPlayerIds.includes(profileRoute.playerId)}
          onClose={closeFullscreen}
          onOpenPlayer={openFullscreenPlayer}
        />
      )}
      {meOpen && session && (
        <MePage
          session={session}
          onClose={closeMe}
          onOpenGroup={(groupId) => {
            if (groups.some((entry) => entry.id === groupId)) {
              writeActiveGroupId(groupId)
              setActiveId(groupId)
            } else {
              // A represented group this account no longer belongs to still
              // opens read-only, the same way a gallery card does.
              setOpenedGroupId(groupId)
              setActiveId(groupId)
            }
            setGroup(null)
            setNonce((value) => value + 1)
            window.history.replaceState({}, '', '/')
            setMeOpen(false)
          }}
        />
      )}
      {groupsOpen && session && (
        <MyGroups
          session={session}
          owned={ownedGroups}
          shared={sharedGroups}
          bookmarks={bookmarks}
          initialTab={groupsTab}
          onClose={closeMyGroups}
          onOpenGroup={openMyGroupsGroup}
          onToggleBookmark={toggleBookmark}
          onRefresh={refreshBookmarks}
          onCreateGroup={() => {
            // The dialog sits below this page, so leave it first. Back still
            // works: the pushed `/groups` entry stays where it was.
            if (window.history.state?.groupsEntry) window.history.back()
            else window.history.replaceState({}, '', '/')
            setGroupsOpen(false)
            setDialog('new')
          }}
        />
      )}
    </div>
  )
}
