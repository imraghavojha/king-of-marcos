// node tools/lab/prove.mjs [out folder] [port]   With a port: the released build that is served there.
// Plays in real Chrome, reports with F8, opens the report and checks that it is the same game. Silent.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { open, takeTurn } from '../bench/page.mjs';

const out = process.argv[2] ?? '/tmp/lab-proof';
mkdirSync(out, { recursive: true });
const port = process.argv[3], session = port ? await released(port) : await open({ query: 'lab', size: '1440x810', ready: 500 }), { page } = session;
async function released(at) {
  const end = await takeTurn('picture'), errors = [], browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${at}/?lab`);
  return { page, errors: () => errors, close: async () => { await browser.close(); await end(); } };
}
const origin = new URL(page.url()).origin, shot = (name) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 80 });
const go = async (query) => { await page.goto(`${origin}/?${query}`); await page.waitForFunction(() => window.__game?.ready && window.__game.ctx.snapshot, null, { timeout: 120_000 }); };
const lab = (f, a) => page.evaluate(f, a);
let id;
try {
  await page.waitForTimeout(1500); await shot('1-lab');
  await go('lab&play&mission=01-quiet-hours&tier=low');
  await lab(() => { const g = window.__game; g.input.scripted = { moveX: 0, moveY: 1, yaw: 0, pitch: 0 }; let n = 0; window.__walk = setInterval(() => { n++; g.input.scripted.yaw = Math.sin(n * 1.7) * 0.4; if (n % 5 === 0) g.input.press(4); if (n % 5 === 1) g.input.release(4); if (n % 7 === 0) g.input.press(1); if (n % 7 === 2) g.input.release(1); }, 200); });
  await page.waitForTimeout(4000);
  await page.keyboard.press('l'); await page.waitForTimeout(300);
  for (const name of ['Invincible', 'Endless ammunition', 'Region', 'Collision', 'Frames', 'Levies', '½']) { await page.locator('.panel .pick', { hasText: new RegExp(`^${name}$`) }).click(); await page.waitForTimeout(400); }
  await page.waitForTimeout(3000); await shot('2-panel');
  await page.locator('.panel .pick', { hasText: /^1$/ }).click(); await page.waitForTimeout(6000);
  await page.keyboard.press('F8'); await page.waitForTimeout(600); await shot('3-report');
  const answer = page.waitForResponse((r) => r.url().endsWith('/note') && r.ok(), { timeout: 20_000 });
  await page.keyboard.type('proof run'); await page.keyboard.press('Enter');
  id = (await (await answer).json()).id;
  console.log('report', id);
  await go(`lab&play&mission=01-quiet-hours&tier=low&report=${id}&from=0`);
  await page.waitForFunction(() => /Identical|Different|stopped/.test(document.querySelector('.lab-say')?.textContent ?? ''), null, { timeout: 90_000 });
  console.log('in Chrome:', await lab(() => document.querySelector('.lab-say').textContent)); await shot('4-replay');
  await page.goto(`${origin}/?lab`); await page.waitForTimeout(1500); await shot('5-lab');
} finally { console.log('page errors', JSON.stringify(session.errors())); await session.close(); }
console.log('in Node:', execFileSync('node', ['--experimental-strip-types', '--no-warnings', new URL('./verify.ts', import.meta.url).pathname, id], { encoding: 'utf8' }).trim());
