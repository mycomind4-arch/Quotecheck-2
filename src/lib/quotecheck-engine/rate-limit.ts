/**
 * Best-effort in-isolate sliding-window limiter. Workers isolates are ephemeral and not shared
 * across locations, so this is a speed bump, NOT a guarantee. The authoritative limit should be a
 * Cloudflare WAF rate-limiting rule on /api/review (documented in docs/DEPLOY.md).
 */
const hits = new Map<string, number[]>();
export function allow(
  key: string,
  limit = 8,
  windowMs = 60_000,
  now = Date.now(),
): { ok: boolean; retryAfter: number } {
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    hits.set(key, arr);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - arr[0])) / 1000) };
  }
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000)
    for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return { ok: true, retryAfter: 0 };
}
