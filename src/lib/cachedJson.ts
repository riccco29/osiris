import { cachedSource } from './sourceCache';

/**
 * One upstream JSON document behind sourceCache: served from memory for
 * `ttlMs`, and — sourceCache being stale-on-error — its last good copy kept
 * when a refresh fails. Resolves to undefined only if nothing has ever loaded.
 *
 * `url` may be a function, for feeds queried by time window ("the last two
 * hours"), so that every refresh asks for a window ending now.
 */
export function cachedJson<T>(
  key: string,
  url: string | (() => string),
  ttlMs: number,
  timeoutMs = 20000,
): () => Promise<T | undefined> {
  const load = cachedSource<T>(key, async () => {
    const target = typeof url === 'function' ? url() : url;
    const res = await fetch(target, { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`${target} HTTP ${res.status}`);
    // Parsed whatever the content type says: the Shom serves JSON as text/html.
    return [(await res.json()) as T];
  }, ttlMs);
  return async () => (await load())[0];
}
