export type CacheEnvelope<T> = {
  storedAt: number; // Unix ms
  ttlMs: number;
  value: T;
};

export function getCachedEnvelope<T>(key: string): CacheEnvelope<T> | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;

    const env = JSON.parse(raw) as CacheEnvelope<T>;
    if (!env || typeof env !== "object") return null;

    if (typeof env.storedAt !== "number" || typeof env.ttlMs !== "number") return null;

    const expired = Date.now() > env.storedAt + env.ttlMs;
    return expired ? null : env;
  } catch {
    return null;
  }
}

export function setCached<T>(key: string, value: T, ttlMs: number) {
  const env: CacheEnvelope<T> = {
    storedAt: Date.now(),
    ttlMs,
    value,
  };

  localStorage.setItem(key, JSON.stringify(env));
}
