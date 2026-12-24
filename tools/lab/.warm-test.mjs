import { chromium } from 'playwright';
import { mkdtempSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const S = process.argv[2], url = 'http://localhost:8081/?lab&play&mission=01-quiet-hours&act=armed&tier=high';
const args = ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'];
const load = async (name, dir) => {
  const t = Date.now(), context = dir ? await chromium.launchPersistentContext(dir, { channel: 'chrome', headless: true, args, viewport: { width: 1280, height: 720 } }) : null;
  const browser = context ? null : await chromium.launch({ channel: 'chrome', headless: true, args }), page = context ? context.pages()[0] ?? await context.newPage() : await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const marks = {};
  await page.goto(url);
  await page.waitForFunction(() => window.__game?.ready && window.__game.ctx.snapshot, null, { timeout: 280000 }).then(() => { marks.ready = ((Date.now() - t) / 1000).toFixed(1); }, () => { marks.ready = 'never'; });
  await page.mouse.click(600, 400);
  const from = Date.now(), n = await page.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(), gaps = []; let last = t; const f = (now) => { gaps.push(now - last); last = now; n++; if (now - t > 5000) r({ frames: n, worst: Math.round(Math.max(...gaps)) }); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  console.log(name, JSON.stringify({ ...marks, ...n, all: ((Date.now() - t) / 1000).toFixed(1) }));
  await (context ?? browser).close();
};
await load('kept profile, first time', `${S}/cache/seat`);
console.log(execSync(`du -sh ${S}/cache/seat ${S}/cache/seat/*Cache* ${S}/cache/seat/Default/*Cache* 2>/dev/null || true`).toString());
await Promise.all([load('kept profile, second time', `${S}/cache/seat`), load('thrown away', null)]);
