import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type {
  GroupDetail,
  GroupInvite,
  GroupInvitePreview,
  GroupTag,
  GroupVisibility,
  InvitePlayer,
  Session,
} from '../../shared/types'
import { signInHref } from '../../shared/auth'
import { UncertainWrite, WriteConflict } from '../groupWrites'
import { PlayerClaimForm, type ClaimPayload } from './Requests'
import { RolePicker } from './RolePicker'
import { Select } from './Select'

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  const body = (await response.json().catch(() => ({}))) as T & { error?: string }
  if (!response.ok)
    throw new Error(body.error || 'That change could not be saved.')
  return body
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

const problem = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.'

const roleLabel = (role: string) =>
  role === 'owner' ? 'Owner' : role === 'editor' ? 'Can edit' : 'View only'

const VISIBILITY_CHOICES: {
  id: GroupVisibility
  label: string
  hint: string
}[] = [
  {
    id: 'public',
    label: 'Public',
    hint: 'Listed in Explore. Anyone can read it, join, and add their own player at the group average.',
  },
  {
    id: 'transparent',
    label: 'Open to view',
    hint: 'Listed in Explore. Anyone can read and build teams; you choose whether people may ask for a player.',
  },
  {
    id: 'private',
    label: 'Private',
    hint: 'Only people with an invite link can open it.',
  },
]

const visibilityLabel = (visibility: GroupVisibility) =>
  visibility === 'public'
    ? 'Public — listed, readable and joinable'
    : visibility === 'transparent'
      ? 'Open to view — listed and readable'
      : 'Private — invite link only'

export function NewGroupDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void
  onCreate: (name: string, visibility: GroupVisibility) => Promise<void>
}) {
  const [name, setName] = useState('')
  const [visibility, setVisibility] = useState<GroupVisibility>('private')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      await onCreate(name.trim(), visibility)
      onClose()
    } catch (problemValue) {
      setError(problem(problemValue))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="dialog-backdrop" role="dialog" aria-modal="true" aria-label="New group">
      <form className="dialog" onSubmit={submit}>
        <h2>New group</h2>
        <p className="hint">
          A group is a roster, its elo history and its own skill tags. Make one
          per game or friend circle.
        </p>
        <input
          className="input"
          autoFocus
          maxLength={40}
          placeholder="Group name — e.g. Tuesday RIVALS"
          aria-label="Group name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <fieldset className="visibility-choices">
          <legend>Who can see this group?</legend>
          {VISIBILITY_CHOICES.map((choice) => (
            <label key={choice.id} className="visibility-choice">
              <input
                type="radio"
                name="new-group-visibility"
                checked={visibility === choice.id}
                onChange={() => setVisibility(choice.id)}
              />
              <span>
                <strong>{choice.label}</strong>
                <span className="hint">{choice.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="dialog-actions">
          <button className="primary new-group-button" disabled={!name.trim() || busy}>
            <span className="new-group-mark" aria-hidden="true" />
            {busy ? 'Creating…' : 'Create group'}
          </button>
          <button type="button" className="quiet" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

export function ShareDialog({
  group,
  players,
  owner,
  onClose,
  onChanged,
}: {
  group: GroupDetail
  /** The live roster: the share menu assigns people to one of these. */
  players: { id: string; name: string }[]
  /** Invite links and roles stay with the owner; editors only assign players. */
  owner: boolean
  onClose: () => void
  onChanged: () => Promise<void>
}) {
  const [invites, setInvites] = useState<GroupInvite[]>([])
  const [role, setRole] = useState<'editor' | 'viewer'>('viewer')
  /** The link just created: its row opens focused, ready to copy. */
  const [createdId, setCreatedId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState<{ id: string; text: string } | null>(null)
  const base = `/api/groups/${encodeURIComponent(group.id)}`

  const loadInvites = async () => {
    try {
      const body = await api<{ invites: GroupInvite[] }>(`${base}/invites`)
      setInvites(body.invites)
    } catch (problemValue) {
      setError(problem(problemValue))
    }
  }

  useEffect(() => {
    if (owner) void loadInvites()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group.id, owner])

  const create = async () => {
    setError('')
    try {
      const body = await api<{ invite: GroupInvite }>(
        `${base}/invites`,
        json('POST', { role }),
      )
      setCreatedId(body.invite.id)
      await loadInvites()
    } catch (problemValue) {
      setError(problem(problemValue))
    }
  }

  /** Any active link can go out again; nothing is minted for each person. */
  const copy = async (invite: GroupInvite) => {
    if (!invite.url) return
    try {
      await navigator.clipboard.writeText(invite.url)
      setNotice({ id: invite.id, text: 'Copied' })
    } catch {
      setNotice({ id: invite.id, text: 'Select the link and copy it' })
    }
    window.setTimeout(() => setNotice(null), 2500)
  }

  const revoke = async (id: string) => {
    setError('')
    try {
      await api(`${base}/invites/${encodeURIComponent(id)}`, { method: 'DELETE' })
      await loadInvites()
    } catch (problemValue) {
      setError(problem(problemValue))
    }
  }

  const changeRole = async (id: string, next: 'editor' | 'viewer') => {
    setError('')
    try {
      await api(`${base}/members/${encodeURIComponent(id)}`, json('PATCH', { role: next }))
      await onChanged()
    } catch (problemValue) {
      setError(problem(problemValue))
    }
  }

  const remove = async (id: string) => {
    setError('')
    try {
      await api(`${base}/members/${encodeURIComponent(id)}`, { method: 'DELETE' })
      await onChanged()
    } catch (problemValue) {
      setError(problem(problemValue))
    }
  }

  /**
   * A person holds one player here: choosing another replaces the connection and
   * the empty choice disconnects them. The player and its history stay put.
   */
  const assign = async (memberId: string, playerId: string) => {
    setError('')
    try {
      await api(
        `${base}/player-assignments/${encodeURIComponent(memberId)}`,
        json('PUT', { playerId: playerId || null }),
      )
      await onChanged()
    } catch (problemValue) {
      setError(problem(problemValue))
    }
  }

  return (
    <div className="dialog-backdrop" role="dialog" aria-modal="true" aria-label="Share group">
      <div className="dialog share-dialog">
        <h2>Share “{group.name}”</h2>
        <p className="hint">
          {owner
            ? 'Anyone signed in who opens the link joins this group. An active link can be copied again for each new person, so you never need to make a fresh one; revoked links stop working immediately.'
            : 'Owners and editors connect each person to the player they play. Only the owner can manage invite links and roles.'}
        </p>

        {owner && (
          <>
            <div className="share-create">
              <Select
                className="input"
                value={role}
                label="Role for the new invite link"
                onChange={(event) =>
                  setRole(event.target.value === 'editor' ? 'editor' : 'viewer')
                }
              >
                <option value="viewer">Can view and build teams</option>
                <option value="editor">Can edit players, elo and matches</option>
              </Select>
              <button
                type="button"
                className="primary"
                onClick={() => void create()}
              >
                Create invite link
              </button>
            </div>
            <div className="share-section">
              <h3>Active links</h3>
              {invites.length === 0 ? (
                <p className="hint">
                  No active links yet — create one and copy it for as many
                  people as you like.
                </p>
              ) : (
                <ul className="member-list invite-list">
                  {invites.map((invite) => (
                    <li
                      key={invite.id}
                      className={
                        invite.id === createdId
                          ? 'invite-row fresh'
                          : 'invite-row'
                      }
                    >
                      <span className="invite-role">
                        {roleLabel(invite.role)}
                      </span>
                      {invite.url ? (
                        <>
                          <input
                            className="input invite-url"
                            readOnly
                            autoFocus={invite.id === createdId}
                            aria-label={`Invite link (${roleLabel(invite.role)})`}
                            value={invite.url}
                            onFocus={(event) => event.currentTarget.select()}
                          />
                          <button
                            type="button"
                            className="quiet"
                            onClick={() => void copy(invite)}
                          >
                            Copy
                          </button>
                          {notice?.id === invite.id && (
                            <span className="hint" role="status">
                              {notice.text}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="hint invite-missing">
                          Link unavailable — create a new one
                        </span>
                      )}
                      <span className="muted">
                        {new Date(invite.createdAt).toLocaleDateString()}
                      </span>
                      <button
                        type="button"
                        className="quiet danger"
                        onClick={() => void revoke(invite.id)}
                      >
                        Revoke
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        <div className="share-section">
          <h3>People with access</h3>
          <p className="hint">
            Connect each person to the player they play. It is the same
            connection an approved request makes, and clearing it leaves the
            player on the roster.
          </p>
          <ul className="member-list">
            {group.members.map((member) => (
              <li key={member.id}>
                <span className="member-name">
                  {member.name}
                  {member.isYou ? ' (you)' : ''}
                </span>
                {member.email && (
                  <span className="member-email" title={member.email}>
                    {member.email}
                  </span>
                )}
                {member.joinedVia && (
                  <span className="member-invite">
                    joined via a{' '}
                    {member.joinedVia.role === 'editor' ? 'editor' : 'viewer'} link
                    {' · '}
                    {new Date(member.joinedVia.createdAt).toLocaleDateString()}
                  </span>
                )}
                <Select
                  className="input member-player"
                  size="compact"
                  value={member.player?.id ?? ''}
                  label={`Player for ${member.name}`}
                  onChange={(event) =>
                    void assign(member.id, event.target.value)
                  }
                >
                  <option value="">
                    {players.length === 0
                      ? 'No players on the roster yet'
                      : 'No player assigned'}
                  </option>
                  {players.map((player) => (
                    <option key={player.id} value={player.id}>
                      {player.name}
                    </option>
                  ))}
                </Select>
                {member.role === 'owner' || !owner ? (
                  <span className="chip">{roleLabel(member.role)}</span>
                ) : (
                  <>
                    <Select
                      className="input member-role"
                      size="compact"
                      value={member.role}
                      label={`Role for ${member.name}`}
                      onChange={(event) =>
                        void changeRole(
                          member.id,
                          event.target.value === 'editor' ? 'editor' : 'viewer',
                        )
                      }
                    >
                      <option value="viewer">Can view</option>
                      <option value="editor">Can edit</option>
                    </Select>
                    <button
                      type="button"
                      className="quiet danger"
                      onClick={() => void remove(member.id)}
                    >
                      Remove
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>

        {error && <p role="alert" className="error">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="quiet" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}

function useGroupDialog() {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = dialog.current
    node?.showModal?.()
    return () => node?.close?.()
  }, [])
  return dialog
}

export function GroupSettingsDialog({
  group,
  canDelete,
  onClose,
  revision,
  onSave,
  onRefresh,
  onDeleted,
}: {
  group: GroupDetail
  canDelete: boolean
  onClose: () => void
  revision?: number
  onSave: (init: RequestInit, base?: number) => Promise<void>
  onRefresh: () => Promise<boolean>
  onDeleted: () => Promise<void>
}) {
  const [source, setSource] = useState(group)
  const dialog = useGroupDialog()
  const [conflict, setConflict] = useState(false)
  const [uncertain, setUncertain] = useState(false)
  const [name, setName] = useState(group.name)
  const [kDraft, setKDraft] = useState(String(group.kFactor))
  const [visibility, setVisibility] = useState<GroupVisibility>(group.visibility)
  const [allowCreate, setAllowCreate] = useState(group.allowCreateRequests)
  const [allowRepresent, setAllowRepresent] = useState(
    group.allowRepresentRequests,
  )
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const owner = group.role === 'owner'
  const base = `/api/groups/${encodeURIComponent(group.id)}`
  const stale = !uncertain && revision !== undefined && source.rev !== revision
  const needsRead = conflict || (!uncertain && revision !== undefined && group.rev !== revision)
  const blocked = busy || needsRead || stale

  const refresh = async () => {
    setBusy(true)
    setError('')
    try {
      if (await onRefresh()) setConflict(false)
      else setError('Could not refresh settings. Your changes are still here.')
    } finally {
      setBusy(false)
    }
  }

  // Rebase only the fields the user actually changed. Unedited controls
  // follow the saved version, including hidden request switches.
  const keepChanges = () => {
    if (name.trim() === source.name) setName(group.name)
    if (Number(kDraft) === source.kFactor) setKDraft(String(group.kFactor))
    if (visibility === source.visibility) setVisibility(group.visibility)
    if (allowCreate === source.allowCreateRequests) setAllowCreate(group.allowCreateRequests)
    if (allowRepresent === source.allowRepresentRequests) setAllowRepresent(group.allowRepresentRequests)
    setSource(group)
    setError('')
    dialog.current?.querySelector('input')?.focus()
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (blocked) return
    const kFactor = Number(kDraft)
    if (!Number.isInteger(kFactor) || kFactor < 8 || kFactor > 64) {
      setError('K is a whole number from 8 to 64.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const patch: Partial<GroupDetail> = {}
      if (name.trim() !== source.name) patch.name = name.trim()
      if (kFactor !== source.kFactor) patch.kFactor = kFactor
      if (owner && visibility !== source.visibility) patch.visibility = visibility
      if (owner && allowCreate !== source.allowCreateRequests)
        patch.allowCreateRequests = allowCreate
      if (owner && allowRepresent !== source.allowRepresentRequests)
        patch.allowRepresentRequests = allowRepresent
      if (Object.keys(patch).length)
        await onSave(json('PATCH', patch), revision === undefined ? undefined : source.rev)
      onClose()
    } catch (problemValue) {
      setUncertain(problemValue instanceof UncertainWrite)
      if (problemValue instanceof WriteConflict) setConflict(true)
      else setError(problem(problemValue))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(`Delete “${group.name}”? Its players and match log are archived, and members lose access.`))
      return
    setBusy(true)
    setError('')
    try {
      await api(base, { method: 'DELETE' })
      await onDeleted()
      onClose()
    } catch (problemValue) {
      setError(problem(problemValue))
      setBusy(false)
    }
  }

  return (
    <dialog ref={dialog} className="dialog settings-dialog" role="dialog"
      aria-modal="true" aria-label="Group settings"
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}>
      <form onSubmit={save}>
        <h2>Group settings</h2>
        <fieldset className="settings-fields" aria-label="Group details" disabled={busy || uncertain}>
          <label className="field">
            <span>Name</span>
            <input
              className="input"
              maxLength={40}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label className="field">
            <span>K for new matches</span>
            <input
              className="input"
              type="number"
              min={8}
              max={64}
              step={1}
              value={kDraft}
              onChange={(event) => setKDraft(event.target.value)}
            />
            <span className="hint">
              Applies to future matches in this group only. Past ratings stay as rated.
            </span>
          </label>
          <section className="visibility-settings">
            <h3>Who can see this group</h3>
            {owner ? (
              <fieldset className="visibility-choices">
                <legend className="sr-only">Who can see this group</legend>
                {VISIBILITY_CHOICES.map((choice) => (
                  <label key={choice.id} className="visibility-choice">
                    <input
                      type="radio"
                      name="group-visibility"
                      checked={visibility === choice.id}
                      onChange={() => setVisibility(choice.id)}
                    />
                    <span>
                      <strong>{choice.label}</strong>
                      <span className="hint">{choice.hint}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            ) : (
              <p className="hint">{visibilityLabel(group.visibility)}</p>
            )}
            {owner && visibility === 'transparent' && (
              <div className="visibility-toggles">
                <p className="hint">
                  People who can see this group may ask for a player. With both
                  off, only someone with an invite link can ask.
                </p>
                <label className="visibility-toggle">
                  <input
                    type="checkbox"
                    checked={allowCreate}
                    onChange={(event) => setAllowCreate(event.target.checked)}
                  />
                  Let people ask to add a new player
                </label>
                <label className="visibility-toggle">
                  <input
                    type="checkbox"
                    checked={allowRepresent}
                    onChange={(event) => setAllowRepresent(event.target.checked)}
                  />
                  Let people ask to represent an existing player
                </label>
              </div>
            )}
          </section>
        </fieldset>
        {needsRead ? (
          <div className="warning match-review" role="alert">
            <p>The group changed. Refresh to compare your draft with the saved settings.</p>
            <button type="button" className="quiet" disabled={busy} onClick={() => void refresh()}>
              Refresh group
            </button>
          </div>
        ) : stale ? (
          <div className="warning match-review" role="alert">
            <p><strong>Saved settings</strong> · {group.name} · K {group.kFactor} · {visibilityLabel(group.visibility)}</p>
            {owner && group.visibility === 'transparent' && (
              <p>New player requests {group.allowCreateRequests ? 'on' : 'off'} ·
                Representation requests {group.allowRepresentRequests ? 'on' : 'off'}</p>
            )}
            <p>Keep the fields you edited and use the saved values for the rest. Review them before saving.</p>
            <button type="button" className="quiet" disabled={busy} onClick={keepChanges}>
              Keep my changes
            </button>
          </div>
        ) : null}
        {error && <p role="alert" className="error">{error}</p>}
        <div className="dialog-actions">
          <button className="primary" disabled={blocked || !name.trim()}>
            {uncertain ? 'Retry unchanged' : 'Save'}
          </button>
          <button type="button" className="quiet" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          {canDelete && (
            <button
              type="button"
              className="quiet danger push-right"
              disabled={blocked || uncertain}
              onClick={() => void remove()}
            >
              Delete group
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}

export function TagsDialog({
  tags,
  revision,
  onRefresh,
  onClose,
  onAdd,
  onRename,
  onDelete,
}: {
  tags: GroupTag[]
  revision?: number
  onRefresh: () => Promise<boolean>
  onClose: () => void
  onAdd: (label: string, short: string) => Promise<void>
  onRename: (id: string, label: string, short: string, base?: number) => Promise<void>
  onDelete: (id: string) => Promise<void>
}) {
  const [label, setLabel] = useState('')
  const [short, setShort] = useState('')
  const dialog = useGroupDialog()
  type Draft = { label: string; short: string; source: GroupTag }
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [needsRead, setNeedsRead] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const draftFor = (tag: GroupTag) =>
    drafts[tag.id] ?? { source: tag, label: tag.label, short: tag.short }

  const isDirty = (tag: GroupTag) => {
    const draft = drafts[tag.id]
    return (
      draft !== undefined &&
      (draft.label !== tag.label || draft.short !== tag.short)
    )
  }

  const update = (tag: GroupTag, patch: Partial<Draft>) =>
    setDrafts((previous) => {
      const next = { ...previous }
      const draft = { ...draftFor(tag), ...patch }
      if (draft.label === tag.label && draft.short === tag.short) delete next[tag.id]
      else next[tag.id] = draft
      return next
    })

  const discard = (id: string) => setDrafts((previous) => {
    const next = { ...previous }
    delete next[id]
    return next
  })
  const conflicts = Object.values(drafts).flatMap((draft) => {
    const tag = tags.find((entry) => entry.id === draft.source.id)
    if (tag && (!isDirty(tag) ||
        (draft.source.label === tag.label && draft.source.short === tag.short))) return []
    return [{ tag, draft }]
  })

  const run = async (action: () => Promise<void>) => {
    setError('')
    setSaving(true)
    try {
      await action()
      return true
    } catch (problemValue) {
      setError(problem(problemValue))
      if (problemValue instanceof WriteConflict || problemValue instanceof UncertainWrite)
        setNeedsRead(true)
      return false
    } finally {
      setSaving(false)
    }
  }

  /*
   * The editor writes once, not once per tag: every changed row is renamed in
   * order and the dialog closes only after all of them landed. A label that
   * was emptied is refused here rather than at the server, so the message
   * names the row the reader can still see.
   */
  const saveAndClose = async () => {
    const changed = tags.filter(isDirty)
    if (changed.some((tag) => !draftFor(tag).label.trim())) {
      setError('Every tag needs a label.')
      return
    }
    const saved = await run(async () => {
      // Each rename advances the revision once. A live update between rows
      // must not silently rebase the remaining writes onto somebody else's edit.
      let base = revision
      for (const tag of changed) {
        const draft = draftFor(tag)
        await onRename(tag.id, draft.label.trim(), draft.short.trim(), base)
        if (base !== undefined) base++
        discard(tag.id)
      }
    })
    if (saved) onClose()
  }

  return (
    <dialog ref={dialog} className="dialog tag-dialog" role="dialog" aria-modal="true"
      aria-label="Skill tags" onCancel={(event) => {
        event.preventDefault()
        if (!saving) onClose()
      }}>
      <h2>Skill tags</h2>
      <p className="hint">
        Tags belong to this group. The team builder prefers splits that spread
        tags every team can have; deleting a tag removes it from its players.
        Save &amp; close applies renames in order. Adding and deleting take effect immediately.
      </p>
      <ul className="tag-list">
        {tags.map((tag) => (
          <li key={tag.id} data-dirty={isDirty(tag)}>
            <input
              className="input"
              maxLength={24}
              aria-label={`Label for ${tag.label}`}
              disabled={saving}
              aria-invalid={draftFor(tag).label.trim() ? undefined : true}
              value={draftFor(tag).label}
              onChange={(event) => update(tag, { label: event.target.value })}
            />
            <input
              className="input tag-short"
              maxLength={3}
              aria-label={`Short form for ${tag.label}`}
              disabled={saving}
              value={draftFor(tag).short}
              onChange={(event) => update(tag, { short: event.target.value })}
            />
            <button
              type="button"
              className="icon-button"
              aria-label={`Delete ${tag.label}`}
              title={`Delete ${tag.label}`}
              disabled={saving || needsRead}
              onClick={() => void run(async () => {
                await onDelete(tag.id)
                discard(tag.id)
              })}
            >
              ×
            </button>
          </li>
        ))}
        {tags.length === 0 && (
          <li className="muted">No tags yet — add the ones this group uses.</li>
        )}
      </ul>
      <form
        className="tag-add"
        onSubmit={(event) => {
          event.preventDefault()
          if (saving || needsRead || !label.trim()) return
          void run(async () => {
            await onAdd(label.trim(), short.trim())
            setLabel('')
            setShort('')
          })
        }}
      >
        <input
          className="input"
          maxLength={24}
          placeholder="New tag — e.g. AWPer"
          aria-label="New tag label"
          disabled={saving}
          value={label}
          onChange={(event) => setLabel(event.target.value)}
        />
        <input
          className="input tag-short"
          maxLength={3}
          placeholder="SN"
          aria-label="New tag short form"
          disabled={saving}
          value={short}
          onChange={(event) => setShort(event.target.value)}
        />
        <button
          className="tool-button tool-button--solid tag-add-button"
          disabled={saving || needsRead || !label.trim()}
        >
          Add tag
        </button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      {needsRead ? (
        <button type="button" className="quiet" disabled={saving}
          onClick={() => void run(async () => {
            if (!await onRefresh()) throw new Error('Could not refresh tags. Your edits are still here.')
            setNeedsRead(false)
          })}>Refresh tags</button>
      ) : conflicts.map(({ tag, draft }) => (
        <div key={draft.source.id} className="warning match-review" role="alert">
          <p>{tag ? `Saved tag · ${tag.label} · ${tag.short || 'no short form'}`
            : `“${draft.source.label}” was deleted.`}</p>
          <p>Your draft · {draft.label} · {draft.short || 'no short form'}</p>
          {tag && <button type="button" className="quiet" disabled={saving}
            onClick={() => update(tag, {
              source: tag,
              label: draft.label === draft.source.label ? tag.label : draft.label,
              short: draft.short === draft.source.short ? tag.short : draft.short,
            })}>Keep my edits</button>}
          <button type="button" className="quiet" disabled={saving}
            onClick={() => discard(draft.source.id)}>{tag ? 'Use saved tag' : 'Discard draft'}</button>
        </div>
      ))}
      <div className="dialog-actions tag-dialog-actions">
        <button
          type="button"
          className="primary"
          disabled={saving || needsRead || conflicts.length > 0}
          aria-busy={saving || undefined}
          onClick={() => void saveAndClose()}
        >
          Save &amp; close
        </button>
        <button type="button" className="quiet" disabled={saving} onClick={onClose}>Cancel</button>
      </div>
    </dialog>
  )
}

export function JoinPanel({
  token,
  signedIn,
  email,
  onDone,
  onGuest,
  authMode,
}: {
  token: string
  signedIn: boolean
  /** The signed-in account's email, shown on the claim form. */
  email?: string
  /** How this deployment signs people in, so the join page offers it. */
  authMode: Session['mode']
  onDone: (groupId: string) => void
  /** No account: open the group read-only on this device. */
  onGuest: (groupId: string, name: string) => void
}) {
  const [preview, setPreview] = useState<GroupInvitePreview | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const joinSignIn = signInHref(authMode, `/join/${token}`)

  useEffect(() => {
    let live = true
    void (async () => {
      try {
        const body = await api<{ invite: GroupInvitePreview }>(
          `/api/invites/${encodeURIComponent(token)}`,
        )
        if (live) setPreview(body.invite)
      } catch (problemValue) {
        if (live) setError(problem(problemValue))
      }
    })()
    return () => {
      live = false
    }
  }, [token])

  /** Joining is immediate; a claim rides along as a pending request. */
  const accept = async (payload?: ClaimPayload) => {
    setBusy(true)
    setError('')
    try {
      const body = await api<{ group: { id: string } }>(
        `/api/invites/${encodeURIComponent(token)}/accept`,
        payload ? json('POST', payload) : { method: 'POST' },
      )
      onDone(body.group.id)
    } catch (problemValue) {
      setError(problem(problemValue))
      setBusy(false)
    }
  }

  /**
   * The guest option keeps the invite in an HttpOnly cookie and joins nothing:
   * the group opens read-only, so no player has to be chosen first.
   */
  const continueAsGuest = async () => {
    setBusy(true)
    setError('')
    try {
      const body = await api<{ guest: { groupId: string; name: string } }>(
        `/api/invites/${encodeURIComponent(token)}/guest`,
        { method: 'POST' },
      )
      onGuest(body.guest.groupId, body.guest.name)
    } catch (problemValue) {
      setError(problem(problemValue))
      setBusy(false)
    }
  }

  return (
    <div className="join-page">
      <div className="dialog join-dialog">
        <span className="brand-name">Teammaker</span>
        {error && !preview ? (
          <>
            <h1>Invite unavailable</h1>
            <p role="alert" className="error">{error}</p>
            <a className="link-button" href="/">Back to Teammaker</a>
          </>
        ) : !preview ? (
          <p>Checking the invite…</p>
        ) : !signedIn ? (
          <>
            <h1>Join “{preview.name}”</h1>
            <p>
              You are invited as <strong>{roleLabel(preview.role)}</strong>.
              Look around the roster and build teams as a guest — no account
              needed. Sign in when you want to change ratings or keep
              everything in sync.
            </p>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <div className="dialog-actions">
              <button
                type="button"
                className="primary"
                disabled={busy}
                onClick={() => void continueAsGuest()}
              >
                {busy ? 'Opening…' : 'Continue as guest'}
              </button>
              {joinSignIn && (
                <a className="quiet link-button" href={joinSignIn}>
                  Sign in to join
                </a>
              )}
              <a className="quiet link-button" href="/">
                Not now
              </a>
            </div>
          </>
        ) : (
          <>
            <h1>Join “{preview.name}”</h1>
            <p>
              You are joining as <strong>{roleLabel(preview.role)}</strong>.
              Joining needs no player: you can connect the player you
              represent now, or ask an editor later from inside the group.
            </p>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <div className="dialog-actions">
              <button
                type="button"
                className="primary"
                disabled={busy}
                onClick={() => void accept()}
              >
                {busy ? 'Joining…' : 'Join group'}
              </button>
              <a className="quiet link-button" href="/">
                Not now
              </a>
            </div>
            <div className="join-claim">
              <h2>Which player are you?</h2>
              <p className="hint">
                Optional. Pick the player you are and an editor will connect
                your email to them; nothing changes until they approve it.
              </p>
              <PlayerClaimForm
                players={preview.players}
                accountEmail={email}
                submitLabel="Send request and join"
                busy={busy}
                onSubmit={(payload) => void accept(payload)}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/**
 * Joining a public group: the account becomes a viewer at once and may bring
 * its own player (which appears on the roster immediately, at the group
 * average) or ask to be connected to one already there.
 */
export function JoinGroupDialog({
  group,
  players,
  accountEmail,
  onClose,
  onJoined,
}: {
  group: GroupDetail
  players: InvitePlayer[]
  accountEmail?: string
  onClose: () => void
  onJoined: () => Promise<void>
}) {
  const [mode, setMode] = useState<'create' | 'link'>('create')
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const account = accountEmail?.trim() ?? ''
  const typedEmail = email.trim().toLowerCase()
  // The server is the authority on the address; the form only needs one typed.
  const ready =
    mode === 'create' &&
    Boolean(name.trim() && username.trim()) &&
    Boolean(account || typedEmail)

  const joinPath = `/api/groups/${encodeURIComponent(group.id)}/join`

  const submitCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!ready || busy) return
    setBusy(true)
    setError('')
    try {
      await api(
        joinPath,
        json('POST', {
          player: {
            name: name.trim(),
            username: username.trim(),
            tags,
          },
          ...(account ? {} : { email: typedEmail }),
        }),
      )
      await onJoined()
    } catch (problemValue) {
      setError(problem(problemValue))
      setBusy(false)
    }
  }

  const submitClaim = async (payload: ClaimPayload) => {
    setBusy(true)
    setError('')
    try {
      await api(joinPath, json('POST', payload))
      await onJoined()
    } catch (problemValue) {
      setError(problem(problemValue))
      setBusy(false)
    }
  }

  const average =
    group.averageElo === null
      ? 'A new player joins at 500 elo while the roster is empty.'
      : `A new player joins at the group average — ${group.averageElo} elo.`

  return (
    <div className="dialog-backdrop" role="dialog" aria-modal="true" aria-label="Join group">
      <div className="dialog">
        <h2>Join “{group.name}”</h2>
        <p className="hint">
          You join as a viewer: the roster, team builders and profiles work
          right away. Changes still need an editor.
        </p>

        <div className="claim-modes" role="radiogroup" aria-label="How to join">
          <label className="claim-mode">
            <input
              type="radio"
              name="join-mode"
              checked={mode === 'create'}
              onChange={() => setMode('create')}
            />
            Create my player
          </label>
          {players.length > 0 && (
            <label className="claim-mode">
              <input
                type="radio"
                name="join-mode"
                checked={mode === 'link'}
                onChange={() => setMode('link')}
              />
              I'm already on the roster
            </label>
          )}
        </div>

        {error && <p role="alert" className="error">{error}</p>}

        {mode === 'create' ? (
          <form className="claim-form" onSubmit={submitCreate}>
            <label className="field">
              <span>Display name</span>
              <input
                className="input"
                autoFocus
                maxLength={40}
                placeholder="Name on the roster"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Username</span>
              <input
                className="input"
                maxLength={32}
                placeholder="Handle"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
            </label>
            {group.tags.length > 0 && (
              <div className="field">
                <span>Skill tags</span>
                <RolePicker
                  tags={group.tags}
                  value={tags}
                  onChange={setTags}
                  label="Your skill tags"
                />
              </div>
            )}
            <label className="field">
              <span>Email to connect</span>
              {account ? (
                <span className="claim-email">{account}</span>
              ) : (
                <input
                  className="input"
                  type="email"
                  maxLength={254}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              )}
              <span className="hint">
                {average} The email connects the player to this account.
              </span>
            </label>
            <div className="dialog-actions">
              <button className="primary" disabled={!ready || busy}>
                {busy ? 'Joining…' : 'Join and add my player'}
              </button>
              <button type="button" className="quiet" onClick={onClose}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <p className="hint">
              Pick the player you are. An editor reviews the connection before
              your account holds that player; you join the group right away.
            </p>
            <PlayerClaimForm
              players={players}
              accountEmail={accountEmail}
              submitLabel="Join and send request"
              busy={busy}
              allowCreate={false}
              onSubmit={(payload) => void submitClaim(payload)}
            />
            <div className="dialog-actions">
              <button type="button" className="quiet" onClick={onClose}>
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
