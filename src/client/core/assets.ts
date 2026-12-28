import { fetchFile } from './fetch-file.ts';
import { heightPacking } from '../../shared/height-pack.ts';
import { columns } from '../../shared/columns.ts';
import { releaseBytes } from './bytes.ts';
import type { TierName } from '../../shared/types.ts';
import type { AssetStore } from './context.ts';
import { MANIFEST_URL, localTier, shardsFor, shardUrl, type Manifest, type ShardEntry } from './install-manifest.ts';
import { goBack, isPageOf, registerWorker, savedBuild, savedManifest, saveShell } from './install-shell.ts';
import { openStore, type PackStore } from './install-store.ts';
import type { FromInstaller, InstallProblem, ToInstaller } from './install-worker.ts';

/** Development store: reads straight from assets/built. */
export function devAssets(): AssetStore {
  return {
    async ensure() {},
    buffer: path => fetchFile(`/assets/built/${path}`, r => r.arrayBuffer()),
    json: <T>(path: string) => fetchFile(`/assets/built/${path}`, r => r.json() as Promise<T>),
  };
}

export type Progress = (done: number, total: number) => void;
export class InstallError extends Error {
  readonly reason: InstallProblem;
  /** Bytes to free up when the disk is full. */
  readonly needed: number;
  constructor(reason: InstallProblem, needed = 0) { super(`Could not install the game: ${reason}`); this.name = 'InstallError'; this.reason = reason; this.needed = needed; }
}

export interface InstalledAssets extends AssetStore {
  /** `direct` reads from the server or the folder download as it goes. That happens when the browser offers no storage. */
  readonly mode: 'installed' | 'direct';
  /** Schedule the first view in dependency order, excluding already stored bytes. */
  prepare?(packs: string[], onProgress: Progress): Promise<void>;
  readonly build: string;
  /** The tier in use. The folder download has only one, whatever was asked for. */
  readonly tier: TierName;
  /** Bytes still to download for one pack, or for the whole tier. */
  missing(pack?: string): Promise<number>;
  /** Downloads the whole tier. Once it is complete the game also opens and plays with no connection. */
  ensureAll(onProgress?: Progress): Promise<void>;
  /** A newer version is on the server. This version keeps working until apply() has everything, then the page reloads. */
  readonly update: {
    build: string; bytes: number; apply(onProgress?: Progress): Promise<void>;
    /** Opens the newer version at once. Only its page files are fetched before the page reloads, the rest arrives as on a first visit.
     * Rejects after `within` ms, and then this page is never reloaded, however late they arrive: somebody may be playing. */
    open(within?: number): Promise<void>;
  } | null;
}

/** In the session: the build that this window has already tried to open. */
export const TRIED = 'kom-update';
/** Opens the installed game, or starts installing it. In development it reads from assets/built unless the address has ?packs. */
export async function openAssets(tier: TierName, params = new URLSearchParams(location.search)): Promise<AssetStore | InstalledAssets> {
  if (import.meta.env.DEV && !params.has('packs')) return devAssets();
  const [fresh, saved] = await Promise.all([fetchManifest(), savedManifest().catch(() => null)]);
  // With a service worker in charge, this page came from the saved copy and must use the assets that belong to it. But a saved page
  // that never looks for a newer version is passed over by the worker (tools/pack/sw.js), and then this is the new page.
  const fromSaved = saved !== null && !!navigator.serviceWorker?.controller && isPageOf(saved), manifest = fromSaved ? saved : fresh ?? saved;
  // The new page, and the line went dead before its list came. It cannot use the old files, so the old page is opened, once.
  if (saved && !fresh && !isPageOf(saved)) {
    let again = false;
    try { again = sessionStorage.getItem(TRIED) !== 'back'; sessionStorage.setItem(TRIED, 'back'); } catch { /* Then it says that there is no connection. */ }
    if (again) { location.reload(); await new Promise(() => {}); }
    throw new InstallError('offline');
  }
  if (!manifest) throw new InstallError('offline');
  const installer = manifest.local ? null : await Installer.open(params.get('store'));
  if (!installer) return directAssets(manifest, localTier(manifest.local, tier));

  // Other tabs must not delete packs this one is reading.
  void navigator.locks.request(`kom-run-${manifest.build}`, { mode: 'shared' }, () => new Promise(() => {}));
  void navigator.storage?.persist?.().catch(() => false);
  void registerWorker();

  const reader = new Reader(manifest, tier, (id, at, n) => installer.store.read(id, at, n), (shard) => installer.ensure([manifest.shards[shard]], true));
  const pick = (m: Manifest, pack?: string) => shardsFor(m, tier, pack).map((i) => m.shards[i]);
  const missing = async (m: Manifest, pack?: string) => { const have = await installer.store.complete(); return pick(m, pack).reduce((n, s) => n + (have.get(s.id) === s.size ? 0 : s.size), 0); };
  // The page of a new version came, its files did not, and now there is no connection. The version before is still here whole.
  if (fromSaved && !fresh && await missing(manifest) > 0) {
    const before = await savedManifest('previous').catch(() => null);
    if (before && before.build !== manifest.build && await missing(before) === 0) { try { sessionStorage.removeItem(TRIED); } catch { /* Then it is tried again in the next window. */ } await goBack(before.build); location.reload(); await new Promise(() => {}); }
  }
  /** Once everything is here, make this the version that opens, and drop what no version needs. */
  const settle = async (m: Manifest) => {
    if (await missing(m) > 0) return;
    // The page of the newer version came late, while this one was being played. The next start is the newer one's.
    if (fresh && m.build !== fresh.build && await savedBuild() === fresh.build) return;
    await saveShell(m);
    const { held = [] } = await navigator.locks.query();
    if (held.every((l) => !l.name?.startsWith('kom-run-') || l.name === `kom-run-${m.build}`)) await installer.keep(m.shards.map((s) => s.id));
  };
  const install = async (m: Manifest, pack: string | undefined, first: boolean, onProgress?: Progress, calm = false) => {
    const shards = pick(m, pack);
    if (pack !== undefined && !shards.length && !m.packs.some((p) => p.name === pack)) throw new Error(`No pack called ${pack}`);
    try { await installer.ensure(shards, first, onProgress, calm); } catch (error) {
      if (!(error instanceof InstallError) || error.reason !== 'disk-full') throw error;
      // Packs from other tiers and old versions are the first thing to go.
      const keep = new Set([...pick(manifest), ...pick(m)].map((s) => s.id));
      await installer.keep([...keep]);
      await installer.ensure(shards, first, onProgress, calm);
    }
    await settle(m).catch((e) => console.warn('Not ready for offline play yet:', e));
  };
  return {
    has: path => !!manifest.files[path],
    mode: 'installed', build: manifest.build, tier,
    async prepare(packs, onProgress) {
      const have = await installer.store.complete();
      const ids = new Set(packs.flatMap(name => shardsFor(manifest, tier, name)));
      const needed = [...ids].map(i => manifest.shards[i]).filter(s => have.get(s.id) !== s.size);
      if (needed.length) await installer.ensure(needed, false, onProgress);
      onProgress(1, 1);
    },
    ensure: (pack, onProgress) => install(manifest, pack, true, onProgress),
    // Runs while somebody plays. A computer with four threads or fewer has none to spare for it.
    ensureAll: (onProgress) => install(manifest, undefined, false, onProgress, (navigator.hardwareConcurrency ?? 8) <= 4),
    missing: (pack) => missing(manifest, pack),
    buffer: (path) => reader.buffer(path),
    json: (path) => reader.json(path),
    update: fresh && fresh.build !== manifest.build ? {
      build: fresh.build, bytes: await missing(fresh),
      async open(within = 20_000) {
        const late = new Promise<never>((_, fail) => { setTimeout(() => fail(new InstallError('offline')), within); });
        await Promise.race([saveShell(fresh), late]);
        location.reload();
      },
      async apply(onProgress) {
        await install(fresh, undefined, true, onProgress);
        await saveShell(fresh);
        location.reload();
      },
    } : null,
  };
}

export async function fetchManifest(): Promise<Manifest | null> {
  return fetchFile(MANIFEST_URL, async response => {
    if (!response.headers.get('content-type')?.includes('json')) throw new Error('Missing pack list');
    const manifest = await response.json() as Manifest;
    if (manifest.format !== 1) throw new Error('Unknown pack list');
    return manifest;
  }, { fresh: true }).catch(() => null);
}

export function directAssets(manifest: Manifest, tier: TierName): InstalledAssets {
  const reader = new Reader(manifest, tier, (id, at, n) => fetchFile(shardUrl(id), async response => {
    const data = await response.arrayBuffer();
    const bytes = response.status === 206 ? data : data.slice(at, at + n);
    if (bytes.byteLength !== n) throw new Error('Incomplete pack read');
    return bytes;
  }, {
    range: `bytes=${at}-${at + n - 1}`,
    failure: status => new InstallError(status === 404 ? 'outdated' : 'offline'),
  }), async () => {});
  return {
    has: path => !!manifest.files[path],
    mode: 'direct', build: manifest.build, tier, update: null,
    async ensure() {}, async ensureAll() {}, async missing() { return 0; },
    buffer: (path) => reader.buffer(path), json: (path) => reader.json(path),
  };
}

class Reader {
  private ready = new Map<number, Promise<void>>();
  private manifest: Manifest;
  private mine: Set<number>;
  private read: (id: string, offset: number, length: number) => Promise<ArrayBuffer>;
  private fetchShard: (shard: number) => Promise<void>;
  constructor(manifest: Manifest, tier: TierName, read: Reader['read'], fetchShard: Reader['fetchShard']) {
    this.manifest = manifest; this.mine = new Set(shardsFor(manifest, tier)); this.read = read; this.fetchShard = fetchShard;
  }

  async buffer(path: string): Promise<ArrayBuffer> {
    const entry = this.manifest.files[path];
    if (!entry) throw new Error(`Missing asset ${path}`);
    if (!this.mine.has(entry.s)) console.warn(`${path} is not in this tier's download. Fix tools/pack/packs.json, or it will be missing offline.`);
    const stored = await this.stored(entry.s, entry.o, entry.n);
    let raw = stored;
    if (entry.z !== undefined) {
      const compressed = new Blob([stored]);
      releaseBytes(stored);
      raw = await new Response(compressed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    }
    if (!entry.heightDelta && !entry.stride) return raw;
    const decoded = entry.stride ? columns(raw, entry.stride, true) : heightPacking(raw, true);
    releaseBytes(raw);
    return decoded;
  }
  async json<T>(path: string): Promise<T> {
    const bytes = await this.buffer(path);
    const text = new TextDecoder().decode(bytes);
    releaseBytes(bytes);
    return JSON.parse(text);
  }

  private async stored(shard: number, offset: number, length: number) {
    const get = async () => {
      let ready = this.ready.get(shard);
      if (!ready) { this.ready.set(shard, (ready = this.fetchShard(shard))); ready.catch(() => this.ready.delete(shard)); }
      await ready;
      return this.read(this.manifest.shards[shard].id, offset, length);
    };
    // The direct reader already retried the complete range request.
    if (this.manifest.local) return get();
    // The browser may clear storage while we run. Fetch that pack again once.
    return get().catch((error) => { if (error instanceof InstallError) throw error; this.ready.delete(shard); return get(); });
  }
}

class Installer {
  readonly store: PackStore;
  private worker: Worker;
  private next = 1;
  private waiting = new Map<number, { resolve(): void; reject(e: Error): void; onProgress?: Progress }>();

  private constructor(worker: Worker, store: PackStore) {
    this.worker = worker; this.store = store;
    worker.onmessage = ({ data }: MessageEvent<FromInstaller>) => {
      if (data.type === 'opened') return;
      const request = this.waiting.get(data.id);
      if (!request) return;
      if (data.type === 'progress') { request.onProgress?.(data.done, data.total); return; }
      this.waiting.delete(data.id);
      if (data.type === 'done') request.resolve(); else request.reject(new InstallError(data.reason, data.needed));
    };
    worker.onerror = (e) => { for (const r of this.waiting.values()) r.reject(new Error(`Installer failed: ${e.message}`)); this.waiting.clear(); };
  }

  /** Null when this browser has nowhere to keep the game. */
  static async open(prefer: string | null): Promise<Installer | null> {
    if (!isSecureContext || !navigator.locks) return null;
    const worker = new Worker(new URL('./install-worker.ts', import.meta.url), { type: 'module' });
    const kind = await new Promise<'opfs' | 'cache' | null>((resolve) => {
      worker.onmessage = ({ data }: MessageEvent<FromInstaller>) => { if (data.type === 'opened') resolve(data.kind); };
      worker.onerror = () => resolve(null);
      worker.postMessage({ type: 'open', prefer } satisfies ToInstaller);
    });
    if (kind) return new Installer(worker, await openStore(kind));
    worker.terminate();
    return null;
  }

  ensure(shards: ShardEntry[], first: boolean, onProgress?: Progress, calm = false) {
    return this.ask((id) => ({ type: 'ensure', id, shards, first, calm }), onProgress);
  }
  keep(shards: string[]) { return this.ask((id) => ({ type: 'keep', id, shards })); }

  private ask(message: (id: number) => ToInstaller, onProgress?: Progress) {
    return new Promise<void>((resolve, reject) => {
      const id = this.next++;
      this.waiting.set(id, { resolve, reject, onProgress });
      this.worker.postMessage(message(id));
    });
  }
}
