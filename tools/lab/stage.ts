import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { ROOT } from './level.ts';

/** Chrome with the shaders of earlier runs. */
interface Kept { newPage(options: { viewport: { width: number; height: number } }): Promise<Page>; close(): Promise<void> }

export const SIZE = { width: 1920, height: 1080 };

/** A folder of its own for this run, named after the second. Whoever comes in the same second gets the next one. */
export function claim(home: string, now = Date.now()): string {
  mkdirSync(home, { recursive: true });
  for (let t = now; ; t += 1000) {
    const stamp = new Date(t).toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');
    try { mkdirSync(join(home, stamp)); return stamp; } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
  }
}

/** Finished folders beyond the newest few, for removal. Folders of runs that still wait or play do not count: with four of them waiting, every finished film was thrown away. */
export function surplus(home: string, page: string, keep: number): string[] {
  return readdirSync(home).filter((n) => /^\d{8}-\d{6}$/.test(n) && existsSync(join(home, n, page))).sort().slice(0, -keep);
}

/** With thirty in line an hour is not enough, and a job that gives up has waited for nothing. */
const PATIENCE = 6 * 3_600_000;
/** A second try stays inside the turn if there is time for it. The queue ends a turn after twelve minutes. */
const TURN = 5 * 60_000;

export interface Stage {
  url: string; readonly page: Page; errors: Map<string, number>; /** Memory of this browser. */ readonly pulse: Pulse;
  wrong(text: string): void;
  /** Throws when the game fails in every frame, which is what half-saved files do. */
  whole(): void;
  /** A new browser after the page has died, on the same server. */
  reopen(): Promise<void>;
  close(): Promise<void>;
}
/** Real Chrome, silent, on a released build or on the frozen files this runs from. */
export async function stage(url: string, project: string, alone: boolean): Promise<Stage> {
  const { takeTurn, chrome } = await import(join(project, 'tools/bench/page.mjs')) as { takeTurn(kind: string, patience: number, near: (() => void) | null): Promise<() => Promise<void>>; chrome(flags: string[], cold: boolean): Promise<Kept> };
  let shut = async () => {}, end = async () => {}, since = 0, serving: Promise<void> | undefined, browser: Kept | undefined, page: Page, pulse: Pulse, crashes = 0;
  // The files were frozen when this run began. Their server holds half a gigabyte, so it starts only when at most two others are ahead.
  const serve = async () => {
    const { createServer } = await import('vite');
    const server = await createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.ts'), cacheDir: join(ROOT, '.vite'), logLevel: 'silent', server: { forwardConsole: false, port: 5900 + Math.floor(Math.random() * 90), strictPort: false, hmr: false, watch: null, fs: { strict: false } } });
    await server.listen(); await server.warmupRequest('/src/client/core/main.ts').catch(() => {});
    url = `http://localhost:${server.config.server.port}`; shut = () => server.close();
  };
  const turn = async (near: (() => void) | null) => { console.log(alone ? 'Waiting for the GPU, alone' : 'Waiting for the GPU'); end = await takeTurn(alone ? 'timing' : 'picture', PATIENCE, near); since = Date.now(); };
  const errors = new Map<string, number>(), wrong = (text: string) => { errors.set(text.slice(0, 240), (errors.get(text.slice(0, 240)) ?? 0) + 1); };
  const launch = async () => {
    // It takes every browser process that is there already for somebody else's, so it has to come first.
    pulse = new Pulse();
    browser = await chrome(['--auto-accept-this-tab-capture', '--auto-select-tab-capture-source-by-title=King'], alone);
    page = await browser.newPage({ viewport: SIZE }); crashes = 0;
    page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || (m.type() === 'warning' && /missing|not found|failed|could not|unable|without/i.test(t) && !/TSL: Vertex attribute/.test(t))) wrong(t); });
    page.on('pageerror', (e) => { crashes++; wrong(String(e)); });
    page.on('response', (r) => {
      const { pathname } = new URL(r.url());
      if (r.status() >= 400) wrong(`${r.status()} ${pathname}`);
      // The development server answers with the page itself when a file is missing, and says 200.
      else if (/\.(bin|json|jpg|webp|png|gz|bc7|mesh|glb|ttf|woff2?)$/.test(pathname) && /text\/html/.test(r.headers()['content-type'] ?? '')) wrong(`missing file ${pathname}`);
    });
  };
  const close = async () => { await browser?.close().catch(() => {}); await end(); await serving?.catch(() => {}); await shut(); };
  try {
    // A mistake while loading is thrown below, when the turn has come.
    await turn(url ? null : () => { serving = serve(); serving.catch(() => {}); });
    await serving;
    await launch();
    return {
      get url() { return url; }, get page() { return page; }, get pulse() { return pulse; }, errors, wrong, close,
      whole() { if (crashes > 20) throw new Error('The game fails in every frame'); },
      async reopen() {
        await browser?.close().catch(() => {}); errors.clear();
        if (Date.now() - since > TURN) { await end(); end = async () => {}; await turn(null); }
        await launch();
      },
    };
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
