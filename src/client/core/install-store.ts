/** Where downloaded packs live in the browser. */
export interface PackStore {
  readonly kind: 'opfs' | 'cache';
  /** Check one marker without enumerating a directory while other writers change it. */
  has(id: string, size: number): Promise<boolean>;
  /** Complete packs with their sizes. */
  complete(): Promise<Map<string, number>>;
  /** Every pack, finished or not. */
  all(): Promise<string[]>;
  /** Continues a partial pack. One writer at a time; callers hold a lock. */
  writer(id: string): Promise<PackWriter>;
  read(id: string, offset: number, length: number): Promise<ArrayBuffer>;
  remove(id: string): Promise<void>;
}
export interface PackWriter {
  /** Bytes already here. */
  readonly size: number;
  write(chunk: Uint8Array<ArrayBuffer>): Promise<void>;
  /** Everything written so far, for checking. */
  content(): Promise<ArrayBuffer>;
  restart(): Promise<void>;
  /** Marks the pack complete. */
  finish(): Promise<void>;
  /** Always call this. Unfinished data stays for next time. */
  close(): Promise<void>;
}

const FOLDER = 'packs', CACHE = 'kom-packs', PART = 4 << 20;

/** Throws when the browser has neither kind of storage, as on a plain http address. */
export async function openStore(prefer?: string | null): Promise<PackStore> {
  if (prefer !== 'cache') {
    const store = await openFiles().catch(() => null);
    if (store) return store;
  }
  if (!('caches' in globalThis)) throw new Error('No storage in this browser');
  return openCache();
}

// ---- Origin private file system ----

async function openFiles(): Promise<PackStore> {
  const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(FOLDER, { create: true });
  // The window never writes, but it must agree with the worker about which storage is in use.
  if (!('createSyncAccessHandle' in FileSystemFileHandle.prototype) && typeof document === 'undefined') throw new Error('Cannot write files');
  const open = new Map<string, File>();
  const opening = new Set<FileSystemFileHandle>();
  const names = async () => { const out: string[] = []; for await (const name of (folder as unknown as { keys(): AsyncIterable<string> }).keys()) out.push(name); return out; };
  return {
    kind: 'opfs',
    async has(id, size) {
      try { await folder.getFileHandle(`${id}.${size}.ok`); return true; }
      catch (error) { if (error instanceof DOMException && error.name === 'NotFoundError') return false; throw error; }
    },
    async complete() {
      const out = new Map<string, number>();
      for (const name of await names()) {
        // The finished size is in the marker's name, so one listing tells us everything.
        const mark = /^(\w+)\.(\d+)\.ok$/.exec(name);
        if (mark) out.set(mark[1], Number(mark[2]));
      }
      return out;
    },
    async all() { return [...new Set((await names()).map((n) => n.split('.')[0]))]; },
    async writer(id) {
      const file = await folder.getFileHandle(`${id}.pack`, { create: true });
      // Keep the file handle alive until Chrome has opened the writer. Under
      // memory pressure the open can otherwise stall with an empty pack.
      opening.add(file);
      const handle = await file.createSyncAccessHandle().finally(() => opening.delete(file));
      let size = handle.getSize();
      return {
        get size() { return size; },
        async write(chunk) {
          const wrote = handle.write(chunk, { at: size });
          if (wrote < chunk.length) { handle.truncate(size); throw new DOMException('Disk full', 'QuotaExceededError'); }
          size += wrote;
        },
        async content() { const data = new Uint8Array(size); handle.read(data, { at: 0 }); return data.buffer; },
        async restart() { handle.truncate(0); size = 0; },
        async finish() { handle.flush(); await folder.getFileHandle(`${id}.${size}.ok`, { create: true }); },
        async close() { handle.close(); },
      };
    },
    async read(id, offset, length) {
      let file = open.get(id);
      if (!file) open.set(id, (file = await (await folder.getFileHandle(`${id}.pack`)).getFile()));
      const data = await file.slice(offset, offset + length).arrayBuffer().catch((e) => { open.delete(id); throw e; });
      if (data.byteLength !== length) { open.delete(id); throw new Error(`Pack ${id} is incomplete`); }
      return data;
    },
    async remove(id) {
      open.delete(id);
      // Marker first: a pack without one counts as unfinished.
      for (const name of (await names()).filter((n) => n.startsWith(`${id}.`)).sort()) await folder.removeEntry(name).catch(() => {});
    },
  };
}

// ---- Cache storage, in parts, because an entry cannot be extended ----

async function openCache(): Promise<PackStore> {
  const cache = await caches.open(CACHE), url = (id: string, part: number | string) => `/packs/${id}/${part}`;
  const keys = async () => (await cache.keys()).map((r) => new URL(r.url).pathname.split('/').slice(2) as [string, string]);
  const part = async (id: string, n: number) => { const hit = await cache.match(url(id, n)); if (!hit) throw new Error(`Pack ${id} is incomplete`); return hit.arrayBuffer(); };
  return {
    kind: 'cache',
    async has(id, size) { return !!await cache.match(url(id, `ok-${size}`)); },
    async complete() { return new Map((await keys()).filter(([, p]) => p.startsWith('ok-')).map(([id, p]) => [id, Number(p.slice(3))])); },
    async all() { return [...new Set((await keys()).map(([id]) => id))]; },
    async writer(id) {
      let parts = 0;
      while (await cache.match(url(id, parts))) parts++;
      // A short last part means the pack ended there, before it was checked. Read it back in.
      let buffer = new Uint8Array(PART), fill = 0;
      if (parts > 0) { const last = await part(id, parts - 1); if (last.byteLength < PART) { buffer.set(new Uint8Array(last)); fill = last.byteLength; parts--; } }
      const put = () => cache.put(url(id, parts), new Response(buffer.slice(0, fill)));
      return {
        get size() { return parts * PART + fill; },
        async write(chunk) {
          for (let at = 0; at < chunk.length;) {
            const n = Math.min(PART - fill, chunk.length - at);
            buffer.set(chunk.subarray(at, at + n), fill);
            fill += n; at += n;
            if (fill === PART) { await put(); parts++; fill = 0; }
          }
        },
        async content() {
          const out = new Uint8Array(parts * PART + fill);
          for (let i = 0; i < parts; i++) out.set(new Uint8Array(await part(id, i)), i * PART);
          out.set(buffer.subarray(0, fill), parts * PART);
          return out.buffer;
        },
        async restart() { for (const [other, p] of await keys()) if (other === id) await cache.delete(url(id, p)); parts = fill = 0; },
        async finish() { const size = parts * PART + fill; if (fill) await put(); await cache.put(url(id, `ok-${size}`), new Response('')); },
        async close() { if (fill) await put().catch(() => {}); buffer = new Uint8Array(0); },
      };
    },
    async read(id, offset, length) {
      const out = new Uint8Array(length);
      for (let at = offset; at < offset + length;) {
        const n = Math.floor(at / PART), from = at - n * PART, hit = await cache.match(url(id, n));
        if (!hit) throw new Error(`Pack ${id} is incomplete`);
        const piece = new Uint8Array(await (await hit.blob()).slice(from, from + offset + length - at).arrayBuffer());
        if (!piece.length) throw new Error(`Pack ${id} is incomplete`);
        out.set(piece, at - offset);
        at += piece.length;
      }
      return out.buffer;
    },
    async remove(id) { for (const [other, p] of (await keys()).sort((a, b) => Number(b[1].startsWith('ok')) - Number(a[1].startsWith('ok')))) if (other === id) await cache.delete(url(id, p)); },
  };
}
