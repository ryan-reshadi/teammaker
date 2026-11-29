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

/** The caller's address, as the host reports it; loopback/local share one key. */
export function clientKey(request: Request): string {
  // Cloudflare and Vercel each set an authoritative address header. A
  // generic forwarded chain only names the nearest hop last, so a caller
  // cannot pick its own key by prepending a value.
  const forwarded =
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-vercel-forwarded-for') ??
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for') ??
    ''
  return forwarded.split(',').pop()!.trim() || 'local'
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
