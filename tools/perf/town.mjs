// What the town costs without anybody in it, on High: every layer hidden in turn, and every double-sided material with and without the fade
// at the lens (its discard switches off hidden-surface removal on Apple's chips). A frozen picture, the variants in turns, one go at the GPU.
// node --experimental-strip-types tools/perf/town.mjs --url http://127.0.0.1:8143/ --out refs/perf/pass9/town [--views square,quad,flat,lot] [--rounds 3] [--maps <folder of the build>]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { chromium } from 'playwright'; import { arguments_, takeTurn } from '../bench/page.mjs';
const args = arguments_(), out = args.out, rounds = Number(args.rounds ?? 3); mkdirSync(out, { recursive: true });
const { default: quad } = await import('../../content/missions/16-first-day/index.ts'), Q = quad.start;
/** at: x, height above the ground, z. Without it: where the mission begins. */
const VIEWS = {
  square: { mission: '10-epiphany', extra: '&seed=5' }, quad: { mission: '16-first-day', at: [Q[0], 1.65, Q[2]], yaw: 0.6, pitch: -0.05, weather: 'rain', hour: 15 },
  flat: { mission: '01-quiet-hours', at: [3521, null, -293], y: -24, yaw: -1.6, pitch: -0.05 }, lot: { mission: '01-quiet-hours', at: [3560, 1.65, -262], yaw: 2.2, pitch: -0.06 },
};
const wanted = (args.views ?? Object.keys(VIEWS).join()).split(','), report = {}, leave = await takeTurn('timing'); let browser; const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4), ...a);
function prepare() {
  const { ctx, pause } = window.__game, r = window.__render, frame = () => new Promise((f) => requestAnimationFrame(f)); pause(true); let drawn = 0, cpu = []; const draw = ctx.draw;
  ctx.draw = () => { if (r.gpu.backlog > 1) return; const t = performance.now(); draw(); cpu.push(performance.now() - t); drawn++; };
  const frames = async (n) => { const to = drawn + n, stop = performance.now() + 9000; while (drawn < to && performance.now() < stop) await frame(); }, mid = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
  const S = window.__town = { masks: new Map(), swaps: [], groups: new Map() };
  const label = (o) => { const path = []; for (let p = o; p && p !== ctx.scene; p = p.parent) if (p.name) path.push(p.name); return (path.at(-1) ?? [o.material].flat()[0]?.name ?? '').replace(/[-\d.,:/]+.*$/, '').trim() || `${o.type} without a name`; };
  // Soldiers and people out of the picture: this is about the town.
  S.people = /^(Army|Distant ranks|People|player|weapon|Warhorses|Hounds|Bridles|Legs|Hooves|Hound|breath)/;
  S.look = async (v) => {
    if (v.weather) await r.jump({ weather: v.weather, hour: v.hour }); const place = () => { if (!v.at) return; const c = ctx.camera, y = v.y ?? ctx.world.groundHeight(v.at[0], v.at[2]) + v.at[1]; c.position.set(v.at[0], y, v.at[2]); c.rotation.set(v.pitch, v.yaw, 0, 'YXZ'); c.updateMatrixWorld(); };
    window.__place = place; if (!S.tripod) { S.tripod = true; window.__game.modules.unshift({ name: 'tripod', update: () => window.__place() }); } await frames(30); const end = performance.now() + 20_000; while (performance.now() < end && !window.__game.modules.every((m) => (typeof m.settled === 'function' ? m.settled(ctx) : m.settled ?? true))) await frame(); await frames(60);
    for (const [o, m] of S.masks) o.layers.mask = m; S.masks.clear(); S.groups.clear(); S.swaps.length = 0;
    ctx.scene.traverse((o) => { if (!o.isMesh || !o.material) return; S.masks.set(o, o.layers.mask); const k = label(o); if (!S.groups.has(k)) S.groups.set(k, []); S.groups.get(k).push(o);
      const list = [o.material].flat(), faded = (m) => m.side === 2 && m.transparent !== true && m.userData?.nearFade !== false && !m.isMeshBasicMaterial && !m.isMeshBasicNodeMaterial; if (!list.some(faded)) return;
      const other = list.map((m) => { if (!faded(m)) return m; S.twins ??= new Map(); let t = S.twins.get(m); if (!t) { const own = m.userData; m.userData = {}; try { t = m.clone(); } catch (e) { t = m; S.failed = (S.failed ?? 0) + 1; } m.userData = own; if (t !== m) { t.userData = { ...own, nearFade: false }; const key = m.customProgramCacheKey.bind(m); t.customProgramCacheKey = () => key() + ' without the fade'; } S.twins.set(m, t); } return t; });
      S.swaps.push({ o, a: o.material, b: Array.isArray(o.material) ? other : other[0], k, cut: list.some((m) => m.maskNode || m.alphaTest > 0 || m.alphaHash) }); });
    return { groups: [...S.groups].map(([k, l]) => [k, l.filter((o) => o.visible).length]), faded: S.swaps.map((s) => `${s.k} / ${[s.a].flat().map((m) => m.name || m.type).join('+')}${s.cut ? ' (cut out anyway)' : ''}`), failed: S.failed ?? 0 };
  };
  S.apply = (v) => { for (const [o, m] of S.masks) o.layers.mask = m; for (const [k, l] of S.groups) if ((!v.people && S.people.test(k)) || v.hide === k) for (const o of l) o.layers.mask = 0; for (const s of S.swaps) s.o.material = v.bare === true ? s.b : v.bare && s.k === v.bare ? s.b : s.a; };
  S.measure = async (v, warm, n) => { S.apply(v); await frames(warm); r.gpu.timings.clear(); cpu = []; r.gpu.profiling = true; await frames(n); r.gpu.profiling = false; await new Promise((f) => setTimeout(f, 200)); const g = (k) => mid(r.gpu.timings.get(k) ?? []), passes = {}; for (const [k, l] of r.gpu.timings) passes[k] = mid(l); return { all: g('frame'), scene: g('Scene'), passes }; };
  S.main = async (n) => { S.apply({}); await frames(20); cpu = []; const i = ctx.renderer.info.render, calls = i.drawCalls; await frames(n); return { draw: mid(cpu), calls: i.drawCalls || calls, triangles: i.triangles }; }; S.frames = frames;
}
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
  for (const mission of new Set(wanted.map((v) => VIEWS[v].mission))) {
    const mine = wanted.filter((v) => VIEWS[v].mission === mission), page = await browser.newPage({ viewport: { width: 1920, height: 1200 } }), errors = new Set(); page.on('pageerror', (e) => errors.add(String(e).slice(0, 200)));
    try {
      await page.goto(`${args.url}?play&loose&mission=${mission}&tier=high&drs=0&res=1920x1200${VIEWS[mine[0]].extra ?? ''}`); await page.waitForFunction(() => window.__game?.ready && window.__render && window.__game.ctx.snapshot, null, { timeout: 120_000 }); await page.waitForTimeout(3000); await page.evaluate(prepare); say(mission, 'ready');
      for (const name of mine) {
        const found = await page.evaluate((v) => __town.look(v), VIEWS[name]), first = await page.evaluate(() => __town.measure({}, 40, 12)), layers = []; 
        // Whatever is in this picture at all: a first look at each layer, and only those that count are measured properly.
        for (const [k, n] of found.groups) { if (!n) continue; const m = await page.evaluate((v) => __town.measure(v, 6, 8), { hide: k }); if (Math.abs(first.scene - m.scene) > 0.15) layers.push(k); }
        const kinds = [...new Set(found.faded.map((f) => f.split(' / ')[0]))], variants = { town: {}, 'no fade': { bare: true }, ...Object.fromEntries(kinds.map((k) => [`no fade: ${k}`, { bare: k }])), ...Object.fromEntries(layers.slice(0, 14).map((k) => [`without ${k}`, { hide: k }])), 'with people': { people: true } }, names = Object.keys(variants), got = Object.fromEntries(names.map((n) => [n, []]));
        for (const n of names) await page.evaluate((v) => __town.measure(v, 45, 4), variants[n]);
        for (let k = 0; k < rounds; k++) for (const n of k % 2 ? [...names].reverse() : names) got[n].push(await page.evaluate((v) => __town.measure(v, 8, 20), variants[n]));
        const main = await page.evaluate(() => __town.main(60)); for (const n of ['town', 'no fade']) { await page.evaluate(async (v) => { __town.apply(v); await __town.frames(40); }, variants[n]); await page.screenshot({ path: `${out}/${name}-${n.replace(' ', '-')}.png` }); }
        const cdp = await page.context().newCDPSession(page); await page.evaluate(() => __town.apply({})); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); await page.waitForTimeout(3000); writeFileSync(`${out}/${name}.cpuprofile`, JSON.stringify((await cdp.send('Profiler.stop')).profile)); await cdp.detach();
        report[name] = { found, got, main }; const mid = (n, k) => { const s = got[n].map((q) => q[k]).sort((a, b) => a - b); return s[s.length >> 1]; }, spread = (n) => { const s = got[n].map((q) => q.scene); return `${Math.min(...s).toFixed(1)}-${Math.max(...s).toFixed(1)}`; }, base = mid('town', 'scene');
        say(`\n${name}: town ${mid('town', 'all').toFixed(2)} ms on the chip, main pass ${base.toFixed(2)} (${spread('town')}); drawing on the main thread ${main.draw.toFixed(2)} ms, ${main.calls} draws, ${(main.triangles / 1e6).toFixed(2)}M triangles`);
        for (const n of names.slice(1).sort((a, b) => mid(a, 'scene') - mid(b, 'scene'))) console.log(`  ${n.padEnd(44)} main pass ${mid(n, 'scene').toFixed(2).padStart(6)} (${spread(n)})  ${(mid(n, 'scene') - base).toFixed(2).padStart(6)}   all ${mid(n, 'all').toFixed(2)}`);
        console.log('  faded:', [...new Set(found.faded)].join('; '), found.failed ? `| ${found.failed} could not be cloned` : ''); console.log('  passes:', Object.entries(got.town[0].passes).filter(([, v]) => v > 0.1).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
      }
    } catch (e) { say('FAILED', mission, String(e).slice(0, 400), [...errors].slice(0, 3)); } finally { if (errors.size) console.log('errors', [...errors].slice(0, 3)); await page.close(); }
  }
} finally { await browser?.close(); await leave(); writeFileSync(`${out}/report.json`, JSON.stringify(report)); }
