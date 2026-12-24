// What a crowd costs: the same view with 0, 30 and 60 people, chip time per pass and processor time, on one tier. The chip is ours alone meanwhile.
// node tools/characters/people/cost.mjs [--tier high] [--query webgl] [--people 0,30,60]      Writes refs/shots/people/cost-<tier>.json and a picture.
import { writeFileSync } from 'node:fs';
import { arguments_, open } from '../../bench/page.mjs';

const a = arguments_(), tier = a.tier ?? 'high', size = { low: '1280x800', medium: '1600x1000', high: '1920x1200' }[tier], steps = (a.people ?? '0,30,60').split(',').map(Number), out = `refs/shots/people/cost-${tier}${a.query ? '-' + a.query.replace(/\W/g, '') : ''}`;
const s = await open({ kind: 'timing', ready: 300_000, size, flags: ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--enable-webgpu-developer-features'], query: `only=render,terrain,characters,stage&play&mission=yard&hour=6.9&drs=0&people=full&tier=${tier}&${a.query ?? ''}` });
try {
  const { page } = s; await page.waitForFunction(() => window.__game?.ctx.scene.getObjectByName('player:0'), null, { timeout: 240000 });
  await page.evaluate(async (n) => { const { stand } = await import('/tools/characters/people/look.ts'); window.__look = await stand(window.__game, { ids: Array(n).fill('someone'), poses: ['wait', 'wait', 'cold', 'talk', 'mouth', 'kerb', 'wait', 'film'], gap: 1.05, fire: true, columns: 10 }); window.__look.crowd(); }, Math.max(...steps));
  await page.waitForTimeout(2500); const rows = [];
  for (const n of [...steps, ...[...steps].reverse()]) rows.push(await page.evaluate(async (n) => {
    const { ctx, modules } = window.__game, r = window.__render; window.__look.only(n); await new Promise((d) => setTimeout(d, 700)); r.gpu.timings.clear(); r.gpu.profiling = true;
    const stage = modules.find((m) => m.name === 'stage'), update = stage.update, draw = ctx.draw, cpu = [], gaps = []; let spent = 0, last = 0; stage.update = (...x) => { const t = performance.now(); update.apply(stage, x); spent = performance.now() - t; };
    await new Promise((done) => { ctx.draw = () => { const t = performance.now(); draw(); const e = performance.now(); cpu.push(e - t + spent); if (last) gaps.push(t - last); last = t; if (cpu.length > 160) { ctx.draw = draw; done(); } }; });
    stage.update = update; r.gpu.profiling = false; await new Promise((d) => setTimeout(d, 200)); const mid = (l) => { const q = [...l].sort((x, y) => x - y); return q.length ? +q[q.length >> 1].toFixed(2) : null; }, passes = Object.fromEntries([...r.gpu.timings].map(([k, l]) => [k, mid(l)])), info = ctx.renderer.info.render;
    return { people: n, drawn: window.__look.count().drawn, triangles: Math.round(window.__look.count().triangles), gpu: +Object.values(passes).reduce((x, y) => x + (y ?? 0), 0).toFixed(2), scene: passes.Scene ?? null, shadows: passes['Shadows, moving'] ?? null, main: mid(cpu), frame: mid(gaps), calls: info.drawCalls };
  }, n));
  await page.evaluate((n) => window.__look.only(n), Math.max(...steps)); await page.waitForTimeout(1200); await page.screenshot({ path: `${out}.png` }); const best = steps.map((n) => { const two = rows.filter((r) => r.people === n); return Object.fromEntries(Object.keys(two[0]).map((k) => [k, two[0][k] === null ? null : Math.min(...two.map((t) => t[k]))])); }); writeFileSync(`${out}.json`, JSON.stringify({ tier, size, best, rows, errors: s.errors() }, null, 1)); console.table(best); console.log(`${out}.png`, JSON.stringify(s.errors()).slice(0, 600));
} finally { await s.close(); }
