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
