// What the dust of a fallen house costs on the graphics chip in the real game, in its thickest second:
//   node src/client/combat/bake/cost.mjs [--mission 01-quiet-hours --act run] [--tier high] [--size 1920x1200] [--scale 1] [--rounds 8] [--stand 3595,-30.8,-342] [--shot PICTURE.png]
// He stands out of doors where the wing comes down, a house falls 12 m ahead (`haze.collapse`, what the game calls then), and at `--at` 1.5 s the dust is held still.
// Then it is drawn whole, only the dome, only the clouds, and not at all, in turns of 40 pictures; the first 14 of each are thrown away, because answers come late.
// Falls with and without dust one after the other were no use: the clock of the chip and he himself change more in between than the dust costs.
// He cannot be hurt, the army stands still, and a lens that has moved is an error: once he died of the soldiers meanwhile, and half the rounds measured the wall of his flat.
import { arguments_, open } from '../../../../tools/bench/page.mjs';
const { mission = '01-quiet-hours', act = 'run', tier = 'high', size = '1920x1200', scale = 1, rounds = 8, stand = '3595,-30.8,-342', at = 1.5, shot } = arguments_();
const session = await open({ query: 'only=render', size, flags: ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--enable-webgpu-developer-features'], kind: 'timing' }), { page } = session;
const part = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)];
try {
  await page.goto(`${new URL(page.url()).origin}/?lab&go&loose&seed=1&mission=${mission}&act=${act}&tier=${tier}&res=${size}&drs=0&scale=${scale}`);
  await page.waitForFunction(() => window.__game?.ready && window.__render, null, { timeout: 240_000 });
  const start = page.locator('.pick', { hasText: 'Start' }).first(); await start.waitFor({ timeout: 240_000 }); await start.click();
  await page.waitForTimeout(3000);
  await page.evaluate((to) => { for (const it of ['god', 'freeze']) window.__lab.command({ do: it, on: true }); window.__lab.command({ do: 'teleport', player: 0, to }); }, stand.split(',').map(Number));
  await page.waitForTimeout(5000);
  const { error, rows, clouds, age } = await page.evaluate(({ at, rounds }) => new Promise((done) => {
    const { ctx, modules } = window.__game, g = window.__render.gpu, { haze } = modules.find((m) => m.name === 'combat').fx, { palls } = haze, { draw } = ctx, { update } = haze;
    if (!palls.length) return done({ error: 'no volume on this tier' });
    const eye = ctx.camera.position, home = eye.clone(), e = ctx.camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]), x = eye.x - e[8] / l * 12, z = eye.z - e[10] / l * 12;
    if (ctx.world.raycast([eye.x, eye.y, eye.z], [0, 1, 0], 30)) return done({ error: 'something is over his head: nothing falls on him there' });
    const WAYS = ['whole', 'dome', 'clouds', 'none', 'none', 'clouds', 'dome', 'whole'], rows = []; let n = -1;
    const end = (what) => { ctx.draw = draw; haze.update = update; g.profiling = false; done({ rows, clouds: haze.mesh.count, age: Math.max(...palls.map((p) => p.age)), ...what }); };
    haze.collapse([x, ctx.world.groundHeight(x, z, eye.y), z], 9, 0x968d81, 0xbdb29f); g.profiling = true;
    ctx.draw = () => {
      if (n < 0) { draw(); if (Math.max(...palls.map((p) => p.age)) >= at) { haze.update = () => {}; n = 0; } return; }
      const way = WAYS[Math.floor(n / 40) % WAYS.length], domes = palls.map((p) => p.mesh), all = [...domes, haze.mesh], were = all.map((m) => m.visible);
      if (way === 'clouds' || way === 'none') for (const m of domes) m.visible = false;
      if (way === 'dome' || way === 'none') haze.mesh.visible = false;
      draw(); all.forEach((m, i) => { m.visible = were[i]; });
      const k = n++ % 40, sum = (pass) => (g.timings.get(pass) ?? []).reduce((a, b) => a + b, 0);
      if (k === 13) g.timings.clear();
      if (k === 39) { const pictures = g.timings.get('frame')?.length; if (pictures) rows.push({ round: Math.floor(n / 160 - .01), way, frame: sum('frame') / pictures, glass: sum('Transparent') / pictures }); g.timings.clear(); }
      if (eye.distanceTo(home) > 1.5) return end({ error: `the lens went ${eye.distanceTo(home).toFixed(1)} m away after ${n} pictures` });
      if (n >= 160 * rounds) end({});
    };
  }), { at: Number(at), rounds: Number(rounds) });
  if (shot) await page.screenshot({ path: shot });
  if (error) throw new Error(error);
  console.log(`${mission}/${act}, ${tier}, ${size} at ${scale}, held at ${age.toFixed(2)} s, ${clouds} clouds, ${rounds} rounds`);
  // Only neighbours are compared, so whatever drifts falls out.
  for (const [name, way] of [['dust, whole', 'whole'], ['dome alone', 'dome'], ['clouds alone', 'clouds']]) for (const pass of ['frame', 'glass']) {
    const more = rows.filter((r) => r.way === way).flatMap((r) => rows.filter((o) => o.round === r.round && o.way === 'none').map((o) => r[pass] - o[pass]));
    console.log(`${name.padEnd(13)}${(pass === 'glass' ? 'Transparent' : 'frame').padEnd(12)}${part(more, .5).toFixed(2)} ms (half of ${more.length} rounds ${part(more, .25).toFixed(2)} to ${part(more, .75).toFixed(2)})`);
  }
  const none = rows.filter((r) => r.way === 'none').map((r) => r.frame); console.log(`the picture without dust ${part(none, .5).toFixed(2)} ms (${Math.min(...none).toFixed(2)} to ${Math.max(...none).toFixed(2)})`);
  console.log('errors', JSON.stringify(session.errors().slice(0, 4)));
} catch (error) { console.log(String(error)); process.exitCode = 1; } finally { await session.close(); }
process.stdout.write('', () => process.exit());
