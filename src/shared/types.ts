export type Player = {
  id: string
  name: string
  /** Optional handle, empty when the player has none. */
  username?: string
  /** 1 - 10, derived from elo. Kept for readers that predate the elo scale. */
  skill: number
  /** 100 - 1000. 100 points is one point on the 1-10 scale. */
  elo: number
  /** Any number of ids from the group's tag list (see shared/types GroupTag). */
  tags: string[]
  /**
   * Emails connected to this player. They let one person hold several accounts
   * (or several people share one), and never decide access: every route keys
   * on the account sub.
   */
  emails?: string[]
  /**
   * Local only. The API never sends it and never accepts it: who is sitting
   * out is a per-device decision stored in localStorage.
   */
  sittingOut?: boolean
  createdAt: number
  updatedAt: number
}

export type GroupRole = 'owner' | 'editor' | 'viewer'

/**
 * Private groups are reachable only through an invite link, transparent groups
 * are listed and readable by anyone, and public groups are listed, readable and
 * joinable. "Transparent" reads as "Open to view" in the interface.
 */
export type GroupVisibility = 'public' | 'transparent' | 'private'

/** A group's skill tag. Ids are unique within their group. */
export type GroupTag = {
  id: string
  label: string
  short: string
  sort: number
}

export type GroupSummary = {
  id: string
  name: string
  role: GroupRole
  kFactor: number
  /** Bumped by every content write, for the live refresh poll. */
  rev: number
  playerCount: number
  memberCount: number
  updatedAt: number
}

/**
 * The invite someone came through. `url` is present only when the token was
 * kept and the link still works; a revoked or legacy link names only itself.
 */
export type InviteRef = {
  id: string
  role: 'editor' | 'viewer'
  createdAt: number
  url?: string
  /** The link was revoked after the join, so it must never be handed back. */
  revoked?: boolean
}

export type GroupMember = {
  /** The member's user sub; the owner is included with role "owner". */
  id: string
  name: string
  role: GroupRole
  isYou: boolean
  joinedAt: number
  /**
   * The account's email, sent only in the owner's view of the group so the
   * share list can tell people apart. Never used for access.
   */
  email?: string
  /**
   * The link this person joined through, sent to owners and editors only. The
   * owner who joined also has no invite, so the field stays absent.
   */
  joinedVia?: InviteRef
  /**
   * The roster player this person's account is connected to, sent to owners and
   * editors: the share menu names it and can assign another. The assignment is
   * the same approved claim that an editor's approval leaves.
   */
  player?: { id: string; name: string }
}

export type GroupDetail = GroupSummary & {
  ownerName: string
  tags: GroupTag[]
  members: GroupMember[]
  visibility: GroupVisibility
  /** Transparent groups: may a non-member ask for a new player / an existing one? */
  allowCreateRequests: boolean
  allowRepresentRequests: boolean
  /** A non-member reading a listed group: reads and building only. */
  visitor: boolean
  /** Rounded average of the live roster, or null while it is empty. */
  averageElo: number | null
}

/**
 * A group this account bookmarked. A bookmark is a shortcut, never a
 * permission: every read still resolves access on the server. A group that
 * stops being reachable keeps its bookmark so the person can see what went
 * away, ask for a new link, and remove the row when they are done.
 */
export type BookmarkedGroup = {
  id: string
  name: string
  /** The caller's role, or null when they no longer belong to the group. */
  role: GroupRole | null
  /** Null only when the group row itself is gone. */
  visibility: GroupVisibility | null
  /** Can the group still be opened? False once access is lost. */
  accessible: boolean
  /** When access was lost; absent while the group is still reachable. */
  lostAt?: number
  /** When the person was told access was lost; absent until they are. */
  noticedAt?: number
  addedAt: number
  playerCount: number
  memberCount: number
}

/** One public or transparent group where an approved claim holds a player. */
export type RepresentedPlayer = {
  group: { id: string; name: string; visibility: 'public' | 'transparent' }
  player: {
    id: string
    name: string
    username: string
    elo: number
    /** Tag labels, in the group's own order. */
    tags: string[]
  }
}

/** One card in the public gallery: names, counts and tags only. */
export type GalleryGroup = {
  id: string
  name: string
  ownerName: string
  visibility: 'public' | 'transparent'
  playerCount: number
  memberCount: number
  tags: string[]
  updatedAt: number
}

export type GroupInvite = {
  id: string
  role: 'editor' | 'viewer'
  createdAt: number
  /**
   * The copyable link, sent only to the owner. Absent when only the token's
   * hash was kept, which is every link created before copying was supported.
   */
  url?: string
}

export type InvitePlayer = {
  id: string
  name: string
  username: string
  elo: number
}

export type GroupInvitePreview = {
  groupId: string
  name: string
  role: 'editor' | 'viewer'
  /** Enough of the roster to pick "that's me" before joining. */
  players: InvitePlayer[]
}

/**
 * A pending claim on a roster player, or a proposal to add one. Accepting an
 * invite grants membership straight away; the player connection waits for an
 * editor, who applies it from the group.
 */
export type GroupPlayerRequest = {
  id: string
  kind: 'link' | 'create'
  /** The roster player a link request claims; null for a new player. */
  playerId: string | null
  /** That player's current name, when the row still exists. */
  playerName: string | null
  /** A proposed new player's display name. */
  name: string | null
  username: string | null
  email: string
  note: string
  requesterName: string
  isYou: boolean
  createdAt: number
  /** The link the request arrived with; absent when filed from inside the group. */
  joinedVia?: InviteRef
}

export type RoundPlayer = {
  id: string
  name: string
  elo: number
  tags?: string[]
}

export type RoundTeam = { players: RoundPlayer[]; sum: number }

/** A snapshot of a saved round: the teams as they were, plus who sat out. */
export type RoundConfig = {
  version: 2
  teamCount: number
  tolerance: number
  spread: number
  teams: RoundTeam[]
  benchedIds: string[]
}

export type Round = {
  id: string
  createdAt: number
  config: RoundConfig
  /** Optional labels on locally planned rounds. Existing snapshots have none. */
  session?: { number: number; count: number }
}

/** An account this device can switch back to, kept in a sealed cookie. */
export type SessionAccount = {
  sub: string
  name?: string
  email?: string
}

export type Session = {
  user: { sub: string; name?: string; email?: string } | null
  mode: 'local' | 'google' | 'freebuff' | 'setup'
  database: boolean
  /** Older servers omit this flag. Only an explicit false rules out a room. */
  realtime?: boolean
  /** Accounts signed in on this device, current first; empty when unsupported. */
  accounts?: SessionAccount[]
  /**
   * A signed-out visitor who arrived on an invite link: they read the named
   * group as a guest, with no membership and nothing they can change.
   */
  guest?: { groupId: string; name: string } | null
}
