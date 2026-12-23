// node tools/lab/watch.mjs <report> [--port 8080] [--last 10] [--tier low] [--out /tmp/moment.jpg]
// Opens a report in real Chrome, plays its last seconds, says whether it is still the same game, and takes a picture of the moment. Silent.
// Without --port it uses the files as they are now.
import { arguments_, open, takeTurn } from '../bench/page.mjs';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const id = process.argv[2], args = arguments_();
const meta = JSON.parse(readFileSync(new URL(`../../reports/${id}/meta.json`, import.meta.url), 'utf8'));
const query = `lab&play&mission=${meta.mission}&report=${id}&tier=${args.tier ?? 'low'}&from=${Math.max(0, meta.ticks / 30 - Number(args.last ?? 10))}`;
let page, close, errors = () => [];
if (args.port) {
  const end = await takeTurn('picture'), browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'] });
  page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  const list = []; page.on('console', (m) => { if (m.type() === 'error') list.push(m.text().slice(0, 300)); }); page.on('pageerror', (e) => list.push(String(e)));
  errors = () => list; close = async () => { await browser.close(); await end(); };
  await page.goto(`http://localhost:${args.port}/?${query}`);
} else ({ page, close, errors } = await open({ query, size: '1440x810' }));
try {
  await page.waitForFunction(() => /Identical|Different|stopped/.test(document.querySelector('.lab-say')?.textContent ?? ''), null, { timeout: 100_000 });
  console.log(meta.note || meta.act, '\n', await page.evaluate(() => document.querySelector('.lab-say').textContent));
  await page.screenshot({ path: args.out ?? '/tmp/moment.jpg', type: 'jpeg', quality: 80 });
} finally { console.log('page errors', JSON.stringify(errors())); await close(); }
