/** Initial read plus three retries. Used in the page and both kinds of worker. */
export const RETRY_MS = [500, 1500, 4000] as const;

/** Read the whole resource inside each attempt. A connection can close after the headers
 * but before the last bytes, and each retry needs its own timeout and request body. */
export async function fetchFile<T>(url: string | URL, read: (response: Response) => Promise<T>, options: {
  range?: string; fresh?: boolean; failure?: (status: number) => Error;
} = {}): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const stop = new AbortController();
    try {
      const response = await fetch(url, {
        signal: AbortSignal.any([stop.signal, AbortSignal.timeout(20_000)]),
        ...(options.fresh && { cache: 'no-store' }),
        ...(options.range && { headers: { Range: options.range } }),
      });
      if (!response.ok) throw options.failure?.(response.status) ?? new Error(`Could not load ${url} (${response.status})`);
      return await read(response);
    } catch (error) {
      stop.abort();
      if (attempt >= RETRY_MS.length) throw error;
      await new Promise(resolve => setTimeout(resolve, RETRY_MS[attempt]));
    }
  }
}

// A browser may remember a failed dynamic import for the rest of this document.
// Reload with the same room ticket. Keep the counter across reloads to bound the wait.
const MODULE_RETRY = 'kom-module-retry';
export function moduleReady() {
  try { sessionStorage.removeItem(MODULE_RETRY); } catch { /* private mode */ }
}
export function retryModule(error: unknown): boolean {
  if (!(error instanceof Error) || !/dynamically imported module|importing a module script|loading module script|unable to preload css/i.test(error.message)) return false;
  try {
    const attempt = Number(sessionStorage.getItem(MODULE_RETRY));
    const ms = RETRY_MS[attempt];
    if (ms === undefined) { moduleReady(); return false; }
    sessionStorage.setItem(MODULE_RETRY, String(attempt + 1));
    setTimeout(() => location.reload(), ms);
    return true;
  } catch { return false; }
}
