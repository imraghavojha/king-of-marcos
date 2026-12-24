import { MANIFEST_URL, sha256, type Manifest } from './install-manifest.ts';

// The page's own files, saved for offline play. tools/pack/sw.js reads what this writes.
const META = 'kom-meta', PREFIX = 'kom-shell-';

/** The build this browser opens with, or the one it had before that. Null when nothing is saved. */
export async function savedBuild(which: 'current' | 'previous' = 'current'): Promise<string | null> {
  if (!('caches' in globalThis)) return null;
  const hit = await (await caches.open(META)).match('/' + which);
  return hit ? hit.text() : null;
}

/** The asset list that belongs to the saved build. */
export async function savedManifest(which: 'current' | 'previous' = 'current'): Promise<Manifest | null> {
  const build = await savedBuild(which);
  const hit = build && (await (await caches.open(PREFIX + build)).match(MANIFEST_URL));
  return hit ? hit.json() : null;
}

/** Saves every page file of this build, then makes it the one that opens. Safe to interrupt at any point. */
export async function saveShell(manifest: Manifest): Promise<void> {
  if (!('caches' in globalThis)) return;
  if (await savedBuild() === manifest.build) return;
  const cache = await caches.open(PREFIX + manifest.build), have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
  const missing = manifest.shell.filter((f) => !have.has(f.path));
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let f = missing.pop(); f; f = missing.pop()) {
      const response = await fetch(f.path, { cache: 'no-store', signal: AbortSignal.timeout(20_000) });
      if (!response.ok) throw new Error(`${f.path} answered ${response.status}`);
      const body = await response.arrayBuffer();
      if (await sha256(body) !== f.hash) throw new Error(`${f.path} is from another version`);
      const headers = new Headers(response.headers);
      headers.delete('content-encoding'); headers.delete('content-length');
      await cache.put(f.path, new Response(body, { headers }));
    }
  }));
  await cache.put(MANIFEST_URL, new Response(JSON.stringify(manifest)));
  const before = await savedBuild();
  if (before) await (await caches.open(META)).put('/previous', new Response(before));
  await (await caches.open(META)).put('/current', new Response(manifest.build));
  // The build before this one stays for tabs that are still open on it.
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== PREFIX + manifest.build && name !== PREFIX + before) await caches.delete(name);
}

/** Opens the build before this one again. For when the new one has not arrived whole and there is no connection. */
export async function goBack(build: string): Promise<void> {
  await (await caches.open(META)).put('/current', new Response(build));
}

export async function registerWorker(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch((e) => console.warn('No offline play:', e));
}
