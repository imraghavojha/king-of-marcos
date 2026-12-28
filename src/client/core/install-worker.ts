import { RETRY_MS } from './fetch-file.ts';
import { sha256, shardUrl, type ShardEntry } from './install-manifest.ts';
import { openStore, type PackStore } from './install-store.ts';

/** Downloads packs into browser storage. Runs in a worker because only workers can write files in place. */
export type ToInstaller =
  | { type: 'open'; prefer: string | null }
  /** Shards wanted sooner go to the front of the line. `calm`: somebody is playing on a small computer, so these come one after the other and slowly. */
  | { type: 'ensure'; id: number; shards: ShardEntry[]; first: boolean; calm?: boolean }
  /** Deletes every pack not listed. */
  | { type: 'keep'; id: number; shards: string[] };
export type FromInstaller =
  | { type: 'opened'; kind: 'opfs' | 'cache' | null }
  | { type: 'progress'; id: number; done: number; total: number }
  | { type: 'done'; id: number }
  | { type: 'failed'; id: number; reason: InstallProblem; needed: number };
export type InstallProblem = 'offline' | 'disk-full' | 'outdated' | 'damaged' | 'storage';

const PARALLEL = 4, STALL_MS = 20_000;
/**
 * On two cores the whole game at full speed takes every thread there is, and it began in the very second of Start: twenty pictures a second for the first quarter of a minute.
 * Calm shards wait until the first pictures are through and then come at so many bytes a millisecond, the whole game in about four minutes.
 */
const CALM_AFTER = 15_000, CALM_RATE = 3000;
const post = (message: FromInstaller) => postMessage(message);
class Failure extends Error { reason: InstallProblem; constructor(reason: InstallProblem) { super(reason); this.reason = reason; } }

interface Job { shard: ShardEntry; got: number; state: 'waiting' | 'running'; requests: Set<Request> }
interface Request { id: number; total: number; before: number; jobs: Set<Job>; told: number; calm: boolean }

let store: PackStore | null = null;
const jobs = new Map<string, Job>();
let line: Job[] = [];
let running = 0, strolling = false;
/** Nobody is waiting for it. As soon as the game itself asks for the same shard, it comes as fast as it can. */
const calm = (job: Job): boolean => { for (const r of job.requests) if (!r.calm) return false; return true; };

self.onmessage = async ({ data }: MessageEvent<ToInstaller>) => {
  if (data.type === 'open') {
    store = await openStore(data.prefer).catch(() => null);
    post({ type: 'opened', kind: store?.kind ?? null });
  } else if (data.type === 'ensure') {
    try { await ensure(data.id, data.shards, data.first, data.calm ?? false); } catch { post({ type: 'failed', id: data.id, reason: 'storage', needed: 0 }); }
  } else {
    const keep = new Set(data.shards);
    for (const id of await store!.all()) {
      if (keep.has(id) || jobs.has(id)) continue;
      // Skip anything another tab is writing at this moment.
      await navigator.locks.request(`kom-pack-${id}`, { ifAvailable: true }, async (lock) => { if (lock) await store!.remove(id); });
    }
    post({ type: 'done', id: data.id });
  }
};

async function ensure(id: number, shards: ShardEntry[], first: boolean, slowly: boolean) {
  if (slowly) await new Promise((r) => setTimeout(r, CALM_AFTER));
  const found = await Promise.all(shards.map(s => store!.has(s.id, s.size)));
  const missing = shards.filter((_, i) => !found[i]), total = shards.reduce((n, s) => n + s.size, 0);
  const request: Request = { id, total, before: total - missing.reduce((n, s) => n + s.size, 0), jobs: new Set(), told: 0, calm: slowly };
  if (missing.length) {
    const space: StorageEstimate = await navigator.storage?.estimate?.().catch(() => ({})) ?? {}, { quota = Infinity, usage = 0 } = space;
    const needed = missing.reduce((n, s) => n + s.size, 0);
    if (needed > quota - usage) { post({ type: 'failed', id, reason: 'disk-full', needed: needed - (quota - usage) }); return; }
  }
  for (const shard of missing) {
    let job = jobs.get(shard.id);
    if (!job) { job = { shard, got: 0, state: 'waiting', requests: new Set() }; jobs.set(shard.id, job); line.push(job); }
    job.requests.add(request);
    request.jobs.add(job);
  }
  if (first) line = [...line.filter((j) => j.requests.has(request)), ...line.filter((j) => !j.requests.has(request))];
  progress(request, true);
  if (!request.jobs.size) post({ type: 'done', id });
  for (let free = PARALLEL - running; free > 0; free--) void run();
}

function progress(request: Request, now = false) {
  const time = performance.now();
  if (!now && time - request.told < 100) return;
  request.told = time;
  let done = request.before;
  for (const job of request.jobs) done += Math.min(job.got, job.shard.size);
  post({ type: 'progress', id: request.id, done, total: request.total });
}

/** The next shard to fetch. Of the calm ones only one is on its way at a time, so that whatever the game asks for finds a free place. */
function next(): Job | undefined {
  const at = line.findIndex((j) => !strolling || !calm(j));
  return at < 0 ? undefined : line.splice(at, 1)[0];
}

async function run() {
  running++;
  for (let job = next(); job; job = next()) {
    const slow = calm(job); if (slow) strolling = true;
    job.state = 'running';
    try {
      // Only the holder of this shard's lock can tell us whether to retry it.
      if (!await download(job, line.length > 0)) {
        job.state = 'waiting';
        line.push(job);
        await new Promise((r) => setTimeout(r, 250));
        continue;
      }
      jobs.delete(job.shard.id);
      for (const request of job.requests) {
        request.jobs.delete(job);
        request.before += job.shard.size;
        progress(request, true);
        if (!request.jobs.size) post({ type: 'done', id: request.id });
      }
    } catch (error) {
      const reason = error instanceof Failure ? error.reason : (error as Error)?.name === 'QuotaExceededError' ? 'disk-full' : 'storage';
      if (reason === 'storage') console.error(error);
      jobs.delete(job.shard.id);
      // One missing pack fails the whole request. What did arrive stays for the next try.
      for (const request of job.requests) {
        let needed = 0;
        for (const other of request.jobs) { needed += other.shard.size - other.got; other.requests.delete(request); if (!other.requests.size && other.state === 'waiting') { jobs.delete(other.shard.id); line = line.filter((j) => j !== other); } }
        post({ type: 'failed', id: request.id, reason, needed });
      }
    } finally { if (slow) strolling = false; }
  }
  running--;
}

/** Returns without finishing when another tab has this pack and there is other work to do first. */
async function download(job: Job, busy: boolean) {
  const { shard } = job;
  return navigator.locks.request(`kom-pack-${shard.id}`, { ifAvailable: busy }, async (lock) => {
    if (!lock) return false;
    if (await store!.has(shard.id, shard.size)) return true;
    const writer = await store!.writer(shard.id);
    try {
      for (let damaged = 0; ; damaged++) {
        if (writer.size > shard.size) await writer.restart();
        await fill(job, writer, damaged > 0);
        if (await sha256(await writer.content()) === shard.id) break;
        await writer.restart();
        job.got = 0;
        if (damaged === 2) throw new Failure('damaged');
      }
      await writer.finish();
      job.got = shard.size;
      return true;
    } finally { await writer.close(); }
  });
}

async function fill(job: Job, writer: Awaited<ReturnType<PackStore['writer']>>, again: boolean) {
  const { shard } = job;
  for (let tries = 0; writer.size < shard.size;) {
    const stop = new AbortController();
    let timer = setTimeout(() => stop.abort(), STALL_MS);
    const before = writer.size;
    let writing = false;
    try {
      job.got = before;
      // After a bad copy, ask past any cache on the way that may hold it.
      const response = await fetch(shardUrl(shard.id) + (again ? `?again=${Date.now()}` : ''), { cache: 'no-store', signal: stop.signal, headers: before ? { Range: `bytes=${before}-` } : {} });
      if (response.status === 404 && tries === RETRY_MS.length) throw new Failure('outdated');
      if (!response.ok || !response.body) throw new Error(`Status ${response.status}`);
      if (before && response.status !== 206) await writer.restart();
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        clearTimeout(timer);
        timer = setTimeout(() => stop.abort(), STALL_MS);
        if (writer.size + value.length > shard.size) { stop.abort(); await writer.restart(); throw new Error('Longer than expected'); }
        writing = true;
        await writer.write(value);
        writing = false;
        job.got = writer.size;
        for (const request of job.requests) progress(request);
        for (let left = value.length / CALM_RATE; left > 0 && calm(job); left -= 100) await new Promise((r) => setTimeout(r, Math.min(left, 100)));
      }
    } catch (error) {
      stop.abort();
      if (writing || error instanceof Failure) throw error;
    } finally { clearTimeout(timer); }
    if (writer.size >= shard.size) return;
    tries = writer.size > before ? 1 : tries + 1;
    if (tries > RETRY_MS.length) throw new Failure('offline');
    await new Promise((r) => setTimeout(r, RETRY_MS[tries - 1]));
  }
}
