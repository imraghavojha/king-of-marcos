// Plays a mission from its first second with the pilot's hands and says for every ten seconds what the pictures cost. Works on a laptop without the checkout.
// node play-through.mjs --url http://127.0.0.1:8111/ --pilot pilot.js --out out/run [--query 'lean&play&mission=01-quiet-hours'] [--limit 420] [--film] [--shots 10] [--size 1280x720]
import { spawn } from 'node:child_process'; import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const { chromium } = await import('playwright').catch(() => import('playwright-core'));
const args = {}; for (let i = 2, key; i < process.argv.length; i++) { const a = process.argv[i]; if (a.startsWith('--')) args[key = a.slice(2)] = true; else args[key] = a; }
const linux = process.platform === 'linux', [width, height] = (args.size ?? '1280x720').split('x').map(Number), out = args.out, limit = Number(args.limit ?? 420), read = (p) => { try { return Number(readFileSync(p, 'utf8')); } catch { return 0; } };
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true }); const say = (s) => { console.log(s); appendFileSync(`${out}/log.txt`, s + '\n'); };
const browser = await chromium.launch({ ...(linux ? { executablePath: '/usr/bin/google-chrome' } : { channel: 'chrome' }), headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...(linux ? ['--use-gl=angle', '--use-angle=gl-egl'] : ['--use-angle=metal', '--enable-unsafe-webgpu'])] });
try {
  const page = await (await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' })).newPage(), errors = new Map(); const bad = (s) => { const k = s.slice(0, 500); if (!errors.has(k)) say('!! ' + k); errors.set(k, (errors.get(k) ?? 0) + 1); };
  page.on('pageerror', (e) => bad(String(e.stack ?? e))); page.on('console', (m) => { if (m.type() === 'error') bad(m.text()); }); const t0 = Date.now();
  // The pilot shoots worse than a person. `--ease easy` lets it get to the end.
  if (args.ease) await page.addInitScript((difficulty) => localStorage.setItem('kom-save', JSON.stringify({ version: 2, done: [], campaign: {}, character: 'raghav', name: '', difficulty })), args.ease);
  await page.goto(`${args.url}?${args.query ?? 'lean&play&mission=01-quiet-hours'}`); await page.waitForFunction(() => window.__game?.ready, null, { timeout: 150_000 }); say(`ready after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await page.addScriptTag({ content: readFileSync(args.pilot, 'utf8') }); await page.evaluate((who) => { window.hand = window.__pilot.start(who); }, args.who ?? 'good');
  let ff, frames = 0, list = [];
  if (args.film) { mkdirSync(`${out}/frames`); const cdp = await page.context().newCDPSession(page); cdp.on('Page.screencastFrame', ({ data, sessionId, metadata }) => { cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); list.push(metadata.timestamp); writeFileSync(`${out}/frames/${String(frames++).padStart(6, '0')}.jpg`, Buffer.from(data, 'base64')); }); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, everyNthFrame: Number(args.every ?? 2) }); }
  const begun = Date.now(), all = []; let told = 0, over = 0;
  // --profile 280 : from this second of the mission on, look for twenty seconds at which functions take the page's time.
  let looking = 0; const probe = args.profile ? await page.context().newCDPSession(page) : null;
  for (let n = 0; (Date.now() - begun) / 1000 < limit; n++) {
    if (probe && looking === 0 && (await page.evaluate(() => window.__game.ctx.snapshot ? hand.state().t : 0)) >= Number(args.profile)) { looking = n + 1; await probe.send('Profiler.enable'); await probe.send('Profiler.setSamplingInterval', { interval: 400 }); await probe.send('Profiler.start'); } else if (looking > 0 && n > looking) { writeFileSync(`${out}/page.cpuprofile`, JSON.stringify((await probe.send('Profiler.stop')).profile)); looking = -1; say('   profile written'); }
    await page.waitForTimeout(10_000);
    const r = await page.evaluate(() => { const l = window.__lean, rows = l ? l.rows.splice(0) : [], chip = l ? Object.fromEntries([...l.lean.clock.times].map(([k, v]) => [k, v.splice(0)])) : {}; const parts = l ? { ...l.lean.parts } : {}; if (l) for (const k of Object.keys(l.lean.parts)) l.lean.parts[k] = 0; return { parts, meter: l?.meter ?? [], share: l?.lean.share ?? 1, ...hand.state(), log: [...hand.log], rows, chip }; });
    if (args.top && r.parts.things / Math.max(1, r.rows.length) > 450_000 && !all.some((x) => x.top)) { r.top = true; say(await page.evaluate((code) => eval(code).join('\n'), readFileSync(args.top, 'utf8'))); }
    for (; told < r.log.length; told++) say('   ' + r.log[told]);
    const at = (l, q) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0; }, col = (i) => r.rows.map((x) => x[i]), gaps = col(1), f = (v, d = 1) => v.toFixed(d), chip = Object.values(r.chip).flat().reduce((a, b) => a + b, 0) / Math.max(1, r.rows.length), fps = 1000 * gaps.length / gaps.reduce((a, b) => a + b, 1e-9);
    say(`${String(r.t).padStart(4)} s ${r.goal.padEnd(9)} ${r.film ? 'film' : r.drives ? 'car ' : '    '} ${f(fps, 0).padStart(3)} fps, gap p95 ${f(at(gaps, 0.95), 0)} max ${f(at(gaps, 1), 0)} ms | chip ${f(chip)} at ${f(r.share * 100, 0)}% (${Object.entries(r.chip).map(([k, l]) => `${k} ${f(l.reduce((a, b) => a + b, 0) / Math.max(1, r.rows.length))}${r.parts[k] ? '/' + f(r.parts[k] / 1000 / Math.max(1, r.rows.length), 0) + 'k' : ''}`).join(', ')}) | page p50 ${f(at(col(2), 0.5))} p95 ${f(at(col(2), 0.95))} | ${at(col(3), 0.5)} draws ${f(at(col(4), 0.5) / 1000, 0)}k tri, ${at(col(5), 1)} men | at ${r.at} hp ${r.hp} eye ${r.meter.map((v) => f(v, 2)).join('/')}${linux ? ` | ${f(read('/sys/class/hwmon/hwmon6/temp1_input') / 1000, 0)} C` : ''}`);
    all.push({ ...r, rows: undefined, chip, gaps, page: col(2) }); if (args.shots && n % Number(args.shots) === 0) await page.screenshot({ path: `${out}/${String(n).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 88 }).catch(() => {});
    if (r.goal === 'complete' && ++over > 1) break;
  }
  const gaps = all.flatMap((r) => r.gaps).sort((a, b) => a - b); say(`all: ${(1000 * gaps.length / gaps.reduce((a, b) => a + b, 1e-9)).toFixed(1)} fps, gap p95 ${gaps[Math.floor(gaps.length * 0.95)]} p99 ${gaps[Math.floor(gaps.length * 0.99)]} max ${gaps.at(-1)} ms, over 40 ms ${gaps.filter((g) => g > 40).length} of ${gaps.length}`);
  writeFileSync(`${out}/run.json`, JSON.stringify({ all, errors: [...errors] })); if (args.film) writeFileSync(`${out}/frames.json`, JSON.stringify(list)); void ff; void spawn;
} catch (e) { say('FAILED ' + String(e).slice(0, 600)); process.exitCode = 1; } finally { await browser.close(); }
