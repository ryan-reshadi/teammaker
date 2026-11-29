/**
 * A fixed-window request limiter.
 *
 * It lives in module memory, so on a serverless host it counts per instance
 * rather than across the fleet: it stops one connection (or one account) from
 * hammering an endpoint, not a distributed flood. A durable limiter would need
 * shared state; the database should not take a write for every probe.
 */
type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()
/** Enough for the unauthenticated keys a busy hour can produce. */
const MAX_BUCKETS = 4096

/** The host that terminates the connection and writes the address header. */
export type HostPlatform = 'cloudflare' | 'vercel'

/**
 * Workers carry an `ASSETS` binding; the Node/Vercel host does not. The
 * platform decides which header is trusted, because each host overwrites only
 * its own address header and passes the other platform's through untouched.
 */
export const hostPlatform = (env: { ASSETS?: unknown }): HostPlatform =>
  env.ASSETS ? 'cloudflare' : 'vercel'

/** The caller's address, as the host reports it; loopback/local share one key. */
export function clientKey(
  request: Request,
  host: HostPlatform = 'vercel',
): string {
  // Every host below overwrites the header it sets, so a client cannot choose
  // its own key. It must be that host's header, though: a Vercel request can
  // carry a forged `cf-connecting-ip`, and a Worker request a forged
  // `x-vercel-forwarded-for`. Reading both would reopen the rotation bypass.
  const header =
    host === 'cloudflare'
      ? request.headers.get('cf-connecting-ip')
      : (request.headers.get('x-vercel-forwarded-for') ??
        request.headers.get('x-real-ip') ??
        request.headers.get('x-forwarded-for'))
  // A chain still ends with the hop the host added, so a prepended value is
  // never the key. The slice keeps an oversized header out of the bucket map.
  const address = header?.split(',').pop()?.trim().slice(0, 64)
  return address || 'local'
}

/**
 * Counts one request against `key`. `false` means the window is full.
 * `now` is injectable so the window can be tested without sleeping.
 */
export function allowRequest(
  key: string,
  limit: number,
  windowMs = 60_000,
  now = Date.now(),
): boolean {
  let bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs }
    buckets.set(key, bucket)
  }
  bucket.count += 1

  if (buckets.size > MAX_BUCKETS) {
    for (const [entry, value] of buckets) if (value.resetAt <= now) buckets.delete(entry)
    while (buckets.size > MAX_BUCKETS) {
      const oldest = buckets.keys().next().value
      if (oldest === undefined) break
      buckets.delete(oldest)
    }
  }
  return bucket.count <= limit
}
