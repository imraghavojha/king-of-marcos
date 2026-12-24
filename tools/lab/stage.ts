import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright';
import { ROOT } from './level.ts';

export const SIZE = { width: 1920, height: 1080 };

/** A folder of its own for this run, named after the second. Whoever comes in the same second gets the next one. */
export function claim(home: string, now = Date.now()): string {
  mkdirSync(home, { recursive: true });
  for (let t = now; ; t += 1000) {
    const stamp = new Date(t).toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');
    try { mkdirSync(join(home, stamp)); return stamp; } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
  }
}

export interface Stage {
  url: string; page: Page; errors: Map<string, number>;
  wrong(text: string): void;
  /** Throws when the game fails in every frame, which is what half-saved files do. */
  whole(): void;
  close(): Promise<void>;
}
/** Real Chrome, silent, on a released build or on the frozen files this runs from. */
export async function stage(url: string, project: string, alone: boolean): Promise<Stage> {
  const { takeTurn } = await import(join(project, 'tools/bench/page.mjs')) as { takeTurn(kind: string): Promise<() => Promise<void>> };
  let shut = async () => {};
  if (!url) {
    const { createServer } = await import('vite');
    const server = await createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.ts'), cacheDir: join(ROOT, '.vite'), logLevel: 'silent', server: { forwardConsole: false, port: 5900 + Math.floor(Math.random() * 90), strictPort: false, hmr: false, watch: null, fs: { strict: false } } });
    await server.listen(); await server.warmupRequest('/src/client/core/main.ts').catch(() => {});
    url = `http://localhost:${server.config.server.port}`; shut = () => server.close();
  }
  console.log(alone ? 'Waiting for the GPU, alone' : 'Waiting for the GPU');
  const end = await takeTurn(alone ? 'timing' : 'picture'), errors = new Map<string, number>();
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio', '--auto-accept-this-tab-capture', '--auto-select-tab-capture-source-by-title=King'] });
  const close = async () => { await browser.close(); await end(); await shut(); };
  try {
    const page = await browser.newPage({ viewport: SIZE }), wrong = (text: string) => { errors.set(text.slice(0, 240), (errors.get(text.slice(0, 240)) ?? 0) + 1); };
    let crashes = 0;
    page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || (m.type() === 'warning' && /missing|not found|failed|could not|unable|without/i.test(t) && !/TSL: Vertex attribute/.test(t))) wrong(t); });
    page.on('pageerror', (e) => { crashes++; wrong(String(e)); });
    page.on('response', (r) => {
      const { pathname } = new URL(r.url());
      if (r.status() >= 400) wrong(`${r.status()} ${pathname}`);
      // The development server answers with the page itself when a file is missing, and says 200.
      else if (/\.(bin|json|jpg|webp|png|gz|bc7|mesh|glb|ttf|woff2?)$/.test(pathname) && /text\/html/.test(r.headers()['content-type'] ?? '')) wrong(`missing file ${pathname}`);
    });
    return { url, page, errors, wrong, whole() { if (crashes > 20) throw new Error('The game fails in every frame'); }, close };
  } catch (error) { await close(); throw error; }
}
/** How much the page and its processes hold, once a second. After a crash it is the only thing that is left to look at. */
export class Pulse {
  readonly beats: { at: number; tick: number; heap: number; geometries: number; textures: number; page: number; gpu: number }[] = [];
  private readonly began = Date.now();
  private readonly known = new Set<number>();
  constructor() { for (const p of helpers()) this.known.add(p.pid); }
  async beat(page: Page): Promise<void> {
    const inside = await page.evaluate(() => {
      const w = window as never as { __lab?: { tick: number }; __game?: { ctx: { renderer: { info: { memory: { geometries: number; textures: number } } } } }; performance: { memory?: { usedJSHeapSize: number } } }, info = w.__game?.ctx.renderer.info.memory;
      return { tick: w.__lab?.tick ?? 0, heap: (w.performance.memory?.usedJSHeapSize ?? 0) / 1e6, geometries: info?.geometries ?? 0, textures: info?.textures ?? 0 };
    });
    // Only the browser of this film: the others were there before it. The largest page and the largest graphics process.
    const mine = helpers().filter((p) => !this.known.has(p.pid)), most = (kind: string) => Math.max(0, ...mine.filter((p) => p.kind === kind).map((p) => p.mb));
    this.beats.push({ at: (Date.now() - this.began) / 1000, ...inside, page: most('renderer'), gpu: most('gpu-process') });
  }
  /** The first, the largest and the last. */
  get text(): string {
    const { beats } = this;
    if (!beats.length) return 'Memory: never looked at.';
    const show = (b: (typeof beats)[number]) => `${b.at.toFixed(0)} s, step ${b.tick}: page ${b.page.toFixed(0)} MB (script ${b.heap.toFixed(0)}), graphics ${b.gpu.toFixed(0)} MB, ${b.geometries} geometries, ${b.textures} textures`;
    const top = beats.reduce((a, b) => (b.page + b.gpu > a.page + a.gpu ? b : a));
    return `Memory at first: ${show(beats[0])}. Most: ${show(top)}. Last: ${show(beats.at(-1)!)}.`;
  }
}
/** The browser processes on this machine, with what they hold in MB. */
function helpers(): { pid: number; mb: number; kind: string }[] {
  try {
    return execFileSync('ps', ['-axo', 'pid=,rss=,command='], { encoding: 'utf8', maxBuffer: 3e7 }).split('\n').flatMap((l) => { const m = /^\s*(\d+)\s+(\d+)\s+.*--type=(renderer|gpu-process)/.exec(l); return m ? [{ pid: +m[1], mb: +m[2] / 1024, kind: m[3] }] : []; });
  } catch { return []; }
}
interface Lab { tick: number; until: number; speed: number; apart: number | null; build?: string }
/** The game stands still at the first step, with the lab in charge. */
export const loaded = (page: Page) => page.waitForFunction(() => { const w = window as never as { __lab?: unknown; __game?: { ctx: { snapshot: unknown } } }; return w.__lab && w.__game?.ctx.snapshot; }, null, { timeout: 150_000 });
/** Plays on to a step and stops there. */
export async function until(page: Page, tick: number) {
  await page.evaluate((t) => { const { __lab: lab } = window as never as { __lab: Lab }; lab.until = t; lab.speed = 1; }, tick);
  await page.waitForFunction(() => { const { __lab: lab } = window as never as { __lab: Lab }; return lab.tick >= lab.until; }, null, { timeout: 90_000 });
  // The worker's last answer, and a few pictures for the antialiasing to settle.
  await page.waitForTimeout(350);
}
