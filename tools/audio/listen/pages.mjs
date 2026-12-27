// One silent browser with the project's own dev server, for all the tools in this folder.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export const options = (argv = process.argv.slice(2)) => Object.fromEntries(argv.join('\0').split('--').filter(Boolean).map((p) => { const [k, ...v] = p.split('\0'); return [k.trim(), v.filter(Boolean).join(' ') || 'true']; }));

/** Folder with sounds.json: what --pack names, the real pack, or the stand-in made by standin.py. Returns its address in the page. */
export function pack(args) {
  if (args.pack !== undefined && (!args.pack || !existsSync(join(args.pack, 'sounds.json')))) {
    throw new Error('Missing sounds.json in requested --pack ' + args.pack);
  }
  const found = args.pack ?? ['assets/built/audio', 'reports/standin-audio'].find((d) => existsSync(join(d, 'sounds.json')));
  if (!found) throw new Error('No sounds. Make a stand-in: python3 tools/audio/listen/standin.py');
  if (found.includes('standin')) console.log('Sounds: the stand-in. Costs and levels mean something, timbre does not.');
  const at = relative(process.cwd(), resolve(found));
  return at.startsWith('..') ? `/@fs${resolve(found)}/` : `/${at}/`;
}

/** Never on a speaker. The Mac has Chrome, cloud machines have a browser of their own. */
export async function chrome(more = []) {
  const args = ['--mute-audio', '--js-flags=--max-old-space-size=8192', ...more], own = '/opt/pw-browsers/chromium';
  return chromium.launch(existsSync(own) ? { executablePath: own, headless: true, args } : { channel: 'chrome', headless: true, args });
}

/** `old`: a folder with an earlier copy of src/client/audio in `client`. Its imports are followed as if it still stood there. */
export async function open(html, args = {}) {
  const old = args.old && resolve(args.old), here = resolve('src/client/audio');
  const swap = { name: 'old-sound', enforce: 'pre', async resolveId(id, from) { if (!old || !from) return null; if (id.endsWith('src/client/audio/engine.ts')) return join(old, 'client/engine.ts'); if (from.startsWith(join(old, 'client')) && id.startsWith('../')) return resolve(here, id); return null; } };
  // The bot of the late missions asks for a name that its mission does not have at the moment. Everything else in it works.
  const mend = { name: 'mend-pilot', enforce: 'pre', transform(code, id) { return id.endsWith('tests/missions/c-pilot.ts') ? code.replace(/import \{ soundSources \} from ('[^']+');/, "import * as quiet from $1; const soundSources: Record<string, [number, number, number]> = (quiet as any).soundSources ?? {};") : null; } };
  // Avoid the IRC ports in the 6000s that Chromium blocks before connecting.
  const server = await createServer({ plugins: [swap, mend], logLevel: 'error', cacheDir: `node_modules/.vite-listen`, optimizeDeps: { entries: [`tools/audio/listen/${html}`] }, server: { port: 16100 + Math.floor(Math.random() * 800), strictPort: false, hmr: false, watch: null, fs: { allow: [process.cwd(), ...(old ? [old] : []), ...(args.pack ? [resolve(args.pack)] : [])] } } });
  await server.listen();
  const browser = await chrome();
  const close = async () => { await browser.close(); await server.close(); };
  const page = async (query = '', ready = '__scenes') => {
    const p = await browser.newPage();
    p.setDefaultTimeout(0);
    p.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' || m.type() === 'warning') && !t.includes('[vite]') && !t.includes('404')) console.log('  page:', t.slice(0, 400)); });
    p.on('pageerror', (e) => console.log('  error:', String(e).slice(0, 500)));
    p.load = async () => { await p.goto(`http://localhost:${server.config.server.port}/tools/audio/listen/${html}?${query}`); await p.waitForFunction((name) => window[name], ready, { timeout: 60_000 }); };
    return p;
  };
  return { page, close, port: server.config.server.port };
}

/** Nanoseconds of processor time per thread name of every process below this one. Linux only. */
export function threads() {
  const out = {}, parent = new Map(), mine = new Set([process.pid]);
  if (!existsSync('/proc/self/schedstat')) return null;
  const read = (f) => { try { return readFileSync(f, 'utf8'); } catch { return ''; } };
  const all = readdirSync('/proc').filter((d) => /^\d+$/.test(d)).map(Number);
  for (const p of all) { const s = read(`/proc/${p}/stat`); parent.set(p, Number(s.slice(s.lastIndexOf(')') + 2).split(' ')[1])); }
  for (const p of all) { let q = p, n = 0; while (q && q !== process.pid && n++ < 20) q = parent.get(q); if (q === process.pid && p !== process.pid) mine.add(p); }
  for (const p of mine) {
    if (p === process.pid || !read(`/proc/${p}/cmdline`).includes('--type=renderer')) continue;
    let tasks = []; try { tasks = readdirSync(`/proc/${p}/task`); } catch { /* It has gone. */ }
    for (const t of tasks) { const name = read(`/proc/${p}/task/${t}/comm`).trim(), ns = Number(read(`/proc/${p}/task/${t}/schedstat`).split(' ')[0]); if (name) out[name] = (out[name] ?? 0) + ns; }
  }
  return out;
}
