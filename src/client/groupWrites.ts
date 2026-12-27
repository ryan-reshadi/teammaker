/** A 409 is a known refusal. Network failures and lost replies are ambiguous. */
export class WriteConflict extends Error {}
export class UncertainWrite extends Error {}

export function groupRevision(response: Response): number | undefined {
  const raw = response.headers.get('X-Group-Revision')
  if (raw === null || !/^\d+$/.test(raw)) return undefined
  const revision = Number(raw)
  return Number.isSafeInteger(revision) ? revision : undefined
}

type Delivery = { hash: string; key: string; revision: number; at: number }
const lifetime = 24 * 60 * 60 * 1000

/** A single group's write transport, scoped to this visit and signed-in account. */
export class GroupWrites {
  revision?: number
  confirmed?: number
  replayed = false
  private pending: Delivery[] = []
  private readonly storageKey: string

  constructor(groupId: string, actor: string) {
    this.storageKey = 'teammaker.pending.v1:' + JSON.stringify([groupId, actor])
    try {
      const previous = JSON.parse(window.sessionStorage.getItem(this.storageKey) ?? '[]')
      if (Array.isArray(previous)) this.pending = previous.filter((d) =>
        typeof d?.hash === 'string' && typeof d.key === 'string' &&
        Number.isSafeInteger(d.revision) && Number.isFinite(d.at) &&
        d.at > Date.now() - lifetime).slice(-16)
    } catch { /* The in-memory cursor still works if storage is disabled. */ }
  }

  private persist() {
    try {
      if (this.pending.length)
        window.sessionStorage.setItem(this.storageKey, JSON.stringify(this.pending))
      else window.sessionStorage.removeItem(this.storageKey)
    } catch { /* No roster or match payload is needed for retry. */ }
  }

  async send<T>(url: string, init: RequestInit, base = this.revision): Promise<T> {
    this.confirmed = undefined
    this.replayed = false
    const headers = new Headers(init.headers)
    let delivery: Delivery | undefined
    if (base !== undefined) {
      const bytes = new TextEncoder().encode(JSON.stringify([init.method, url, init.body]))
      const digest = await crypto.subtle.digest('SHA-256', bytes)
      const hash = Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, '0')).join('')
      delivery = this.pending.find((d) => d.hash === hash)
      if (!delivery) {
        delivery = { hash, key: crypto.randomUUID(), revision: base, at: Date.now() }
        this.pending = [...this.pending.slice(-15), delivery]
        this.persist()
      }
      headers.set('Idempotency-Key', delivery.key)
      headers.set('X-Group-Revision', String(delivery.revision))
    }

    let response: Response
    let body: T & { error?: string }
    try {
      response = await fetch(url, { ...init, headers })
      body = await response.json() as T & { error?: string }
      if (response.status >= 500 && typeof body?.error === 'string')
        throw new UncertainWrite(body.error + ' Check the latest data before retrying.')
      if (!body || typeof body !== 'object' || response.status >= 500 ||
          (response.ok && (Object.keys(body).length === 0 ||
            (delivery && groupRevision(response) !== delivery.revision + 1))))
        throw new Error()
    } catch (problem) {
      if (problem instanceof UncertainWrite) throw problem
      throw new UncertainWrite('The server did not confirm this save. Check the latest data or retry the same change.')
    }

    if (delivery) {
      this.pending = this.pending.filter((d) => d !== delivery)
      this.persist()
    }
    if (response.status === 409) throw new WriteConflict(body.error || 'The group has changed.')
    if (!response.ok) throw new Error(body.error || 'Could not save this change.')
    this.confirmed = groupRevision(response)
    this.replayed = response.headers.get('Idempotency-Replayed') === 'true'
    return body
  }
}
