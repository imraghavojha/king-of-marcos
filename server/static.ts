import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.zip': 'application/zip', '.txt': 'text/plain; charset=utf-8',
};
const SQUEEZE = new Set(['.html', '.js', '.css', '.json', '.wasm', '.svg', '.txt']);

export const PAGE_HEADERS: Record<string, string> = {
  // Shared memory needs the first two. The policy keeps the game from ever loading anything from a third party.
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self' ws: wss: blob: data:; "
    + "img-src 'self' blob: data:; media-src 'self' blob: data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
};

interface Entry { path: string; size: number; type: string; etag: string; cache: string; ext: string; packed: Map<string, Promise<Buffer>> }

/** Serves a folder that was listed at startup. A path that is not in the list does not exist, so nothing outside can be read. */
export class StaticSite {
  private entries = new Map<string, Entry>();
  private root: string;
  private pace: Pace | null;
  /** `packMbps` caps all pack downloads together, so a friend installing does not lag the friends playing. */
  constructor(root: string, packMbps = 0) { this.root = root; this.pace = packMbps > 0 ? new Pace((packMbps * 1e6) / 8) : null; }

  get size() { return this.entries.size; }

  async index() {
    const found = new Map<string, Entry>();
    const walk = async (dir: string, url: string): Promise<void> => {
      const list = await readdir(dir, { withFileTypes: true }).catch(() => []);
      await Promise.all(list.map(async (item) => {
        const path = join(dir, item.name), name = `${url}/${item.name}`;
        if (item.isDirectory()) return walk(path, name);
        if (!item.isFile() || item.name.startsWith('.') || item.name.endsWith('.map')) return;
        const info = await stat(path), ext = extname(item.name);
        // These names contain a hash of the content, so they never change.
        const fixed = /^\/packs\/[0-9a-f]{32}\.pack$/.test(name) || /^\/assets\/.*-[\w-]{8}\.\w+$/.test(name);
        const etag = `"${createHash('sha1').update(fixed || info.size > 5e6 ? `${name}${info.size}${info.mtimeMs}` : await readFile(path)).digest('base64url')}"`;
        found.set(name, {
          path, size: info.size, ext, type: TYPES[ext] ?? 'application/octet-stream', etag, packed: new Map(),
          cache: fixed ? 'public, max-age=31536000, immutable' : 'no-cache',
        });
      }));
    };
    await walk(this.root, '');
    const home = found.get('/index.html');
    if (home) found.set('/', home);
    this.entries = found;
  }

  async handle(req: IncomingMessage, res: ServerResponse) {
    for (const [key, value] of Object.entries(PAGE_HEADERS)) res.setHeader(key, value);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
    let path: string;
    try { path = decodeURIComponent((req.url ?? '/').split('?')[0]); } catch { res.writeHead(400).end(); return; }
    const entry = this.entries.get(path);
    if (!entry) { res.writeHead(404, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }).end(this.entries.size ? 'Not found' : 'The game is not built yet. Run: node tools/pack/build.mjs'); return; }
    res.setHeader('Content-Type', entry.type);
    res.setHeader('Cache-Control', entry.cache);
    res.setHeader('ETag', entry.etag);
    if (req.headers['if-none-match'] === entry.etag) { res.writeHead(304).end(); return; }

    if (SQUEEZE.has(entry.ext) && entry.size > 1024 && entry.size < 3e7) {
      res.setHeader('Vary', 'Accept-Encoding');
      const accepts = String(req.headers['accept-encoding'] ?? ''), encoding = /\bbr\b/.test(accepts) ? 'br' : /\bgzip\b/.test(accepts) ? 'gzip' : '';
      if (encoding) {
        let body = entry.packed.get(encoding);
        if (!body) { entry.packed.set(encoding, (body = compress(entry.path, encoding))); body.catch(() => entry.packed.delete(encoding)); }
        const data = await body;
        res.writeHead(200, { 'Content-Encoding': encoding, 'Content-Length': data.length });
        res.end(req.method === 'HEAD' ? undefined : data);
        return;
      }
    }

    res.setHeader('Accept-Ranges', 'bytes');
    const range = /^bytes=(\d{1,15})-(\d{0,15})$/.exec(req.headers.range ?? '');
    let start = 0, end = entry.size - 1;
    if (range) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
      if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${entry.size}` }).end(); return; }
      res.writeHead(206, { 'Content-Range': `bytes ${start}-${end}/${entry.size}`, 'Content-Length': end - start + 1 });
    } else res.writeHead(200, { 'Content-Length': entry.size });
    if (req.method === 'HEAD' || entry.size === 0) { res.end(); return; }
    const file = createReadStream(entry.path, { start, end });
    // A closed tab ends the stream early. That is normal.
    await (this.pace && (entry.ext === '.pack' || entry.ext === '.zip') ? pipeline(file, this.pace.stream(), res) : pipeline(file, res)).catch(() => {});
  }
}

async function compress(path: string, encoding: string) {
  const data = await readFile(path);
  return encoding === 'br' ? promisify(brotliCompress)(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }) : promisify(gzip)(data);
}

/** One shared allowance in bytes per second. */
class Pace {
  private ready = 0;
  private rate: number;
  constructor(rate: number) { this.rate = rate; }
  stream() {
    return new Transform({
      transform: (chunk: Buffer, _, done) => {
        const now = Date.now();
        this.ready = Math.max(this.ready, now) + (chunk.length / this.rate) * 1000;
        setTimeout(() => done(null, chunk), this.ready - now);
      },
    });
  }
}
