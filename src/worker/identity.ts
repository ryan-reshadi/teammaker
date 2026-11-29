import type { Database, Statement } from './db'

/** What a Google ID token asserts, after its signature and nonce are checked. */
export type GoogleProfile = {
  sub: string
  name: string
  email: string
  emailVerified: boolean
}

export type IdentityUser = { sub: string; name: string; email: string }

const PROVIDER = 'google'
const MAX_NAME = 80
const MAX_EMAIL = 254
/** Sign-in provider ids this app mints itself, never handed out by Freebuff. */
export const NEW_ACCOUNT_PREFIX = 'google:'

const clean = (value: string, limit: number): string =>
  value.trim().slice(0, limit)

const upsertUser = (
  db: Database,
  sub: string,
  name: string,
  email: string,
  verified: boolean,
  now: number,
): Statement =>
  db
    .prepare(
      `INSERT INTO users (user_sub, name, email, email_verified, created_at, updated_at, last_login_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_sub) DO UPDATE SET
         name = CASE WHEN excluded.name <> '' THEN excluded.name ELSE users.name END,
         email = CASE WHEN excluded.email <> '' THEN excluded.email ELSE users.email END,
         email_verified = excluded.email_verified,
         updated_at = excluded.updated_at,
         last_login_at = excluded.last_login_at`,
    )
    .bind(sub, name, email, verified ? 1 : 0, now, now, now)

/**
 * The one account holding this address, when that is unambiguous.
 *
 * Two accounts sharing an address means the address cannot say who the visitor
 * is, and neither does an unverified one. Google only vouches for the address
 * it just handed back, so an unconfirmed claim starts a new account instead of
 * handing over somebody else's groups.
 */
async function linkableAccount(
  db: Database,
  email: string,
  verified: boolean,
): Promise<string | null> {
  if (!verified || !email) return null
  const rows = await db
    .prepare(
      'SELECT DISTINCT user_sub FROM user_identities WHERE lower(email) = lower(?)',
    )
    .bind(email)
    .all<{ user_sub: string }>()
  return rows.results.length === 1 ? rows.results[0].user_sub : null
}

/**
 * The internal account behind a Google identity.
 *
 * An existing account keeps its own sub as the internal id, so every
 * `owner_sub` / `user_sub` row already points at the right account and nothing
 * needs rewriting. A first-time Google visitor gets an id of their own.
 */
export async function resolveIdentity(
  db: Database,
  profile: GoogleProfile,
  now = Date.now(),
): Promise<IdentityUser> {
  const providerSub = profile.sub.trim()
  if (!providerSub) throw new Error('Google identity has no subject')
  const email = clean(profile.email, MAX_EMAIL)
  const name = clean(profile.name, MAX_NAME)

  const known = await db
    .prepare(
      'SELECT user_sub FROM user_identities WHERE provider = ? AND provider_sub = ?',
    )
    .bind(PROVIDER, providerSub)
    .first<{ user_sub: string }>()

  if (known) {
    // A returning identity: refresh what Google says, keep its internal id.
    await db.batch([
      db
        .prepare(
          `UPDATE user_identities
           SET email = ?, email_verified = ?, last_seen_at = ?
           WHERE provider = ? AND provider_sub = ?`,
        )
        .bind(
          email,
          profile.emailVerified ? 1 : 0,
          now,
          PROVIDER,
          providerSub,
        ),
      upsertUser(db, known.user_sub, name, email, profile.emailVerified, now),
    ])
    return { sub: known.user_sub, name, email }
  }

  const linked = await linkableAccount(db, email, profile.emailVerified)
  const sub = linked ?? `${NEW_ACCOUNT_PREFIX}${providerSub}`
  await db.batch([
    db
      .prepare(
        `INSERT OR IGNORE INTO user_identities
           (provider, provider_sub, user_sub, email, email_verified, created_at, last_seen_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        PROVIDER,
        providerSub,
        sub,
        email,
        profile.emailVerified ? 1 : 0,
        now,
        now,
      ),
    upsertUser(db, sub, name, email, profile.emailVerified, now),
  ])
  return { sub, name, email }
}
