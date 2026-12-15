const KEEP_MS = 10_000;

/**
 * The API accepts a refresh token only once, so calls with the same token share one request.
 * A success is kept for a short time for requests that were already on their way.
 * This works only while the app runs as a single process.
 */
export function createSharedRefresh<T extends { ok: boolean }>(
  refresh: (refreshToken: string) => Promise<T>,
) {
  const entries = new Map<string, Promise<T>>();

  return (refreshToken: string): Promise<T> => {
    const existing = entries.get(refreshToken);
    if (existing) return existing;

    const forget = () => entries.delete(refreshToken);
    const request = refresh(refreshToken);
    entries.set(refreshToken, request);
    request.then((result) => {
      if (result.ok) setTimeout(forget, KEEP_MS);
      else forget();
    }, forget);
    return request;
  };
}
