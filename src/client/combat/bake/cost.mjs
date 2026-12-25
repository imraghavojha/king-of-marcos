// What the dust of a house costs on the graphics chip in the real game, in its thickest second:
//   node src/client/combat/bake/cost.mjs [--mission 01-quiet-hours --act run] [--tier high] [--size 1920x1200] [--seconds 60] [--pairs 3]
// The test pilot plays the act, with the dust and without it in turns (the same game otherwise, the picture always at full size), and then
// once more with the dust switched every eight pictures, which leaves no difference but the dust. Milliseconds from timestamp queries.
import { readFileSync } from 'node:fs';
import { arguments_, open } from '../../../../tools/bench/page.mjs';
const { mission = '01-quiet-hours', act = 'run', tier = 'high', size = '1920x1200', seconds = 60, pairs = 3, pilot = 'refs/perf/pass10/pilot.js' } = arguments_();
/** Seconds after the strike: closed all round, and the whole time it is there. */
const THICK = [1, 2], WHOLE = [0, 8];
const play = ({ how, seconds }) => new Promise((done) => {
  const { ctx, modules } = window.__game, g = window.__render.gpu, palls = modules.find((m) => m.name === 'combat').fx.haze.palls, rows = [];
  if (!palls.length) return done({ error: 'no volume on this tier' });
  let n = 0, on = how !== 'off', age = -1, seen = false;
  for (const p of palls) { const step = p.update.bind(p); p.update = (dt) => { const there = step(dt); if (there && !on) p.mesh.visible = false; return there; }; }
  window.__pilot.start('good'); window.__lab.speed = 1; g.timings.clear(); g.profiling = true;
  const from = performance.now(), draw = ctx.draw;
  // Answers come some pictures late. So each turn throws its first four away.
  ctx.draw = () => {
    draw(); age = Math.max(...palls.map((p) => p.age)); n++;
    if (how === 'turns') { if (n % 8 === 0) { take(); on = !on; } else if (n % 8 === 4) g.timings.clear(); } else if (n % 6 === 0) take();
    // The dust has come and gone: nothing more to learn from this play.
    if (age > 0) seen = true;
    if ((seen && age < 0) || performance.now() - from > seconds * 1000) { ctx.draw = draw; g.profiling = false; done({ rows, met: Math.max(...rows.map((r) => r.age)), size: window.__render.frame?.size.value.toArray().join('x') }); }
  };
  function take() { const frames = g.timings.get('frame')?.length; if (frames) rows.push({ age, on, passes: Object.fromEntries([...g.timings].map(([k, l]) => [k, l.reduce((a, b) => a + b, 0) / frames])) }); g.timings.clear(); }
});
const mid = (l) => l.length ? [...l].sort((a, b) => a - b)[l.length >> 1] : NaN;
const at = (rows, [a, b], pass, on = null) => mid(rows.filter((r) => r.age >= a && r.age < b && (on === null || r.on === on)).map((r) => r.passes[pass] ?? 0));
const session = await open({ query: 'only=render', size, flags: ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--enable-webgpu-developer-features'], kind: 'timing' }), { page } = session, all = { on: [], off: [], turns: [] };
try {
  const home = new URL(page.url()).origin;
  for (const how of [...Array.from({ length: pairs * 2 }, (_, k) => k % 2 ? 'off' : 'on'), 'turns']) {
    await page.goto(`${home}/?lab&go&loose&seed=1&mission=${mission}&act=${act}&tier=${tier}&res=${size}&drs=0`);
    await page.waitForFunction(() => window.__game?.ready && window.__render, null, { timeout: 240_000 });
    const start = page.locator('.pick', { hasText: 'Start' }).first(); await start.waitFor({ timeout: 240_000 });
    await page.addScriptTag({ content: readFileSync(pilot, 'utf8') }); await start.click();
    const { error, rows, met, size: real } = await page.evaluate(play, { how, seconds: Number(seconds) });
    if (error) { console.log(error); break; }
    all[how].push(rows);
    const say = (on) => ['frame', 'Transparent'].map((p) => `${p} ${at(rows, THICK, p, on).toFixed(2)} (whole ${at(rows, WHOLE, p, on).toFixed(2)})`).join(', ');
    console.log(`${how.padEnd(6)}${real} dust seen to ${met.toFixed(1)} s, thickest second: ${how === 'turns' ? `on ${say(true)}; off ${say(false)}` : say(null)}`);
  }
  for (const span of [THICK, WHOLE]) for (const pass of ['frame', 'Transparent']) {
    const one = (list) => list.map((rows) => at(rows, span, pass)), a = one(all.on), b = one(all.off), t = all.turns[0] ?? [];
    console.log(`${pass}, ${span.join(' to ')} s: dust costs ${(mid(a) - mid(b)).toFixed(2)} ms between plays (${a.map((x, i) => (x - b[i]).toFixed(2)).join(', ')}), ${(at(t, span, pass, true) - at(t, span, pass, false)).toFixed(2)} ms switched every eight pictures`);
  }
  console.log('errors', JSON.stringify(session.errors().slice(0, 4)));
} finally { await session.close(); }
process.stdout.write('', () => process.exit(0));
