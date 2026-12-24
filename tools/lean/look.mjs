// Opens the lean page in real Chrome and takes pictures. node tools/lean/look.mjs --url http://127.0.0.1:8240/lean.html --query "men=300" --out /tmp/a [--eyes "x,y,z,yaw,pitch;..."] [--seconds 3]
import { chromium } from 'playwright'; import { arguments_, takeTurn } from '../bench/page.mjs';
const args = arguments_(), leave = await takeTurn('picture'); let b;
try { b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--use-angle=metal', '--ignore-gpu-blocklist'] }); const page = await b.newPage({ viewport: { width: 1280, height: 720 } }), seen = new Set();
  page.on('pageerror', (e) => seen.add(String(e.stack ?? e).slice(0, 500))); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) seen.add(m.text().slice(0, 700)); });
  await page.goto(`${args.url}?${args.query ?? ''}`); await page.waitForFunction(() => window.__lean?.rows.length > 5, null, { timeout: 60_000 }).catch(() => seen.add('no picture in 60 s'));
  await page.waitForTimeout(Number(args.seconds ?? 2) * 1000); let n = 0;
  for (const eye of (args.eyes ?? '').split(';')) { if (eye) await page.evaluate((e) => { window.__lean.look(e.split(',').map(Number)); }, eye); await page.waitForTimeout(500); await page.screenshot({ path: `${args.out}${n++}.png` }); }
  console.log(JSON.stringify(await page.evaluate(() => { const l = window.__lean; if (!l) return null; const r = l.rows.slice(-60), m = (i) => r.map((x) => x[i]).sort((a, b) => a - b)[r.length >> 1], t = {}; for (const [k, v] of l.lean.clock.times) { const s = [...v].sort((a, b) => a - b); t[k] = [+s[s.length >> 1].toFixed(2), v.length]; } return { gap: m(1), page: m(2), draws: m(3), triangles: m(4), men: m(5), tick: r.at(-1)[6], chip: t, marks: l.marks, eye: Array.from(l.frame.eye), hour: l.snapshot.hour, weather: l.snapshot.weather, heap: performance.memory?.usedJSHeapSize }; }))); for (const s of seen) console.log('!', s);
} finally { await b?.close(); await leave(); }
