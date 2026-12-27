import type { Campaign } from '../../../content/missions/campaign.ts';
import type { InputFrame, Vec3 } from '../../shared/types.ts';

// Local diagnostic data only. No text, audio, URLs, room codes, images or network transport.
export const KEEP_MS = 600_000, MARK_MS = 30_000, KEEP_SESSIONS = 20;
type Row = [ms: number, kind: 'key' | 'mouse' | 'button' | 'wheel' | 'clear' | 'tick' | 'picture', ...values: (number | string)[]];
type Header = { id: string; campaign: Campaign; mission: string; tier: string; character: string; seed: number; difficulty: string; drs: string; build: string; dpr: number };
type Chunk = { id: string; end: number; rows: Row[] };
type Mark = Chunk & { label: 'this felt wrong' };
const names = ['heads', 'chunks', 'marks'];
const codes = /^(Key[WASDCXREFGQ]|Arrow(Left|Right|Up|Down)|Digit[0-9]|ShiftLeft|ShiftRight|Space|Tab)$/;
export const localMac = (hostname: string, platform: string) =>
  ['localhost', '127.0.0.1', '[::1]'].includes(hostname) && /^Mac/.test(platform);
export const recent = (rows: Row[], end: number, length: number) => rows.filter(r => r[0] >= end - length && r[0] <= end);
export const expired = (ids: string[]) => ids.sort().slice(0, -KEEP_SESSIONS);

function openStore() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('kom-motion-local', 1);
    request.onupgradeneeded = () => {
      for (const name of names) request.result.createObjectStore(name, { keyPath: name === 'heads' ? 'id' : ['id', 'end'] });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
const range = (id: string, end = Infinity) => IDBKeyRange.bound([id, 0], [id, end]);
const finish = (tx: IDBTransaction) => new Promise<void>((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onabort = () => reject(tx.error);
});
export async function store(db: IDBDatabase, header: Header, chunk: Chunk, mark?: Mark) {
  const tx = db.transaction(names, 'readwrite'), done = finish(tx);
  const heads = tx.objectStore('heads'), chunks = tx.objectStore('chunks'), marks = tx.objectStore('marks');
  heads.put({ ...header, end: chunk.end });
  if (chunk.rows.length) chunks.put(chunk);
  if (chunk.end > KEEP_MS) {
    const cutoff = chunk.end - KEEP_MS;
    chunks.delete(range(header.id, cutoff));
    const oldest = chunks.openCursor(IDBKeyRange.bound([header.id, cutoff], [header.id, Infinity], true));
    oldest.onsuccess = () => {
      const cursor = oldest.result, first = cursor?.value as Chunk | undefined;
      if (cursor && first && first.rows[0]?.[0] < cutoff) cursor.update({ ...first, rows: recent(first.rows, chunk.end, KEEP_MS) });
    };
  }
  if (mark) marks.put(mark);
  const all = heads.getAllKeys();
  all.onsuccess = () => {
    for (const id of expired(all.result as string[])) {
      heads.delete(id); chunks.delete(range(id)); marks.delete(range(id));
    }
  };
  await done;
}

function read<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function replay(db: IDBDatabase, id: string) {
  const tx = db.transaction(names);
  const [header, chunks, marks] = await Promise.all([
    read(tx.objectStore('heads').get(id)), read(tx.objectStore('chunks').getAll(range(id))),
    read(tx.objectStore('marks').getAll(range(id))),
  ]);
  if (!header) throw Error('No local recording');
  return { version: 1, header, rows: recent(chunks.flatMap((c: Chunk) => c.rows), header.end, KEEP_MS), marks };
}

export function localTape(canvas: HTMLCanvasElement, meta: Omit<Header, 'id' | 'dpr'>) {
  if (!localMac(location.hostname, navigator.platform)) return;
  const id = new Date().toISOString() + '-' + Math.random().toString(36).slice(2);
  const header = { ...meta, id, dpr: devicePixelRatio };
  const origin = performance.now(), now = () => Math.round((performance.now() - origin) * 100) / 100;
  const database = openStore().catch(() => null);
  let pending: Row[] = [], last: Row[] = [], since = 0, previous = 0;
  const held = new Set<string>();
  const active = () => document.pointerLockElement === canvas && !document.hidden;
  function notice(text: string) {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;bottom:9%;left:50%;transform:translateX(-50%);background:#111d;color:white;padding:.5em 1em;pointer-events:none;z-index:9000';
    el.textContent = text;
    document.body.append(el);
    setTimeout(() => el.remove(), 1800);
  }
  async function flush(mark = false, download = false) {
    const end = now(), rows = pending;
    if (!rows.length && !mark && !download) return;
    pending = []; since = end;
    last = recent(last.concat(rows), end, MARK_MS);
    const marked = last;
    try {
      const db = await database;
      if (!db) throw Error('No local storage');
      await store(db, header, { id, end, rows }, mark ? { id, end, rows: marked, label: 'this felt wrong' } : undefined);
      if (mark) notice('Last 30 seconds marked on this Mac');
      if (download) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(await replay(db, id))], { type: 'application/json' }));
        a.download = 'marcos-' + id.replaceAll(':', '-') + '.json';
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
    } catch {
      if (mark || download) notice('Could not save local tape');
    }
  }
  const key = (event: KeyboardEvent) => {
    if (event.repeat || document.hidden) return;
    if (event.code === 'F9') {
      if (event.type === 'keydown') { event.preventDefault(); void flush(!event.shiftKey, event.shiftKey); }
      return;
    }
    if (!active() || !codes.test(event.code)) return;
    if (event.type === 'keydown') held.add(event.code); else held.delete(event.code);
    pending.push([now(), 'key', event.code, +(event.type === 'keydown')]);
  };
  window.addEventListener('keydown', key);
  window.addEventListener('keyup', key);
  window.addEventListener('mousemove', e => { if (active()) pending.push([now(), 'mouse', e.movementX, e.movementY]); });
  canvas.addEventListener('mousedown', e => { if (active()) { held.add('M' + e.button); pending.push([now(), 'button', e.button, 1]); } });
  window.addEventListener('mouseup', e => { held.delete('M' + e.button); if (active()) pending.push([now(), 'button', e.button, 0]); });
  window.addEventListener('wheel', e => { if (active()) pending.push([now(), 'wheel', e.deltaY]); });
  const clear = () => { held.clear(); pending.push([now(), 'clear']); void flush(); };
  window.addEventListener('blur', clear);
  document.addEventListener('pointerlockchange', () => { if (!active()) clear(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
  window.addEventListener('pagehide', clear);
  return {
    tick(f: InputFrame) { pending.push([now(), 'tick', f.seq, f.moveX, f.moveY, f.yaw, f.pitch, f.buttons, f.weaponSlot]); },
    picture(at: number, pos: Vec3 | undefined, yaw: number, pitch: number, fov: number) {
      const t = now();
      pending.push([t, 'picture', previous ? at - previous : 0, canvas.width, canvas.height, yaw, pitch, fov, ...(pos ?? []), [...held].join(' ')]);
      previous = at;
      if (t >= since + 2000) void flush();
    },
    async list() { const db = await database; return db ? read(db.transaction('heads').objectStore('heads').getAll()) : []; },
    async get(which = id) { await flush(); const db = await database; return db && replay(db, which); },
  };
}
