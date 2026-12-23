// Pictures of all four players on one tier: front, back and from as far as the coarser levels of detail are used.
// node tools/characters/players/tiers.mjs low|medium|high|webgl [out folder] [gear 0..4]
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { open } from '../../bench/page.mjs';

const [tier = 'high', out = 'refs/shots/players/tiers', gear = '2'] = process.argv.slice(2), webgl = tier === 'webgl'; mkdirSync(out, { recursive: true });
const session = await open({ query: `only=render,terrain,characters,combat&play&mission=yard&hour=15&gear=${gear}&tier=${webgl ? 'low&webgl' : tier}`, size: '1400x800' });
try {
  const { page } = session;
  await page.waitForFunction(() => window.__game?.ctx.scene.getObjectByName('player:0'), null, { timeout: 60000 });
  const backend = await page.evaluate(async () => {
    const g = window.__game, { ctx } = g; g.view.yaw = Math.PI; g.input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }; g.input.slot = 3;
    const m = g.modules.find((x) => x.name === 'characters'), run = m.update.bind(m), events = m.events?.bind(m), start = ctx.local.position.slice(), names = ['raghav', 'aadin', 'dhruv', 'mohit'];
    // Nobody shoots at a model. The other three stand beside this machine's player.
    m.events = (list, c) => events?.(list.filter((e) => e.type !== 'playerHurt'), c);
    m.update = (dt, c) => { for (const s of [c.snapshot, c.previous]) if (s) { s.soldiers.count = 0; const me = s.players[0]; if (s.players.length === 1) s.players = [me, ...names.filter((n) => n !== me.character).map((n, i) => ({ ...me, id: i + 1, character: n, health: 100, position: [start[0] + 0.95 * (i + 1), start[1], start[2]], velocity: [0, 0, 0], motion: undefined }))]; } run(dt, c); };
    const draw = ctx.draw, cam = ctx.camera;
    ctx.draw = () => { const v = window.__v; if (!v) return draw(); const p = cam.position.clone(), q = cam.quaternion.clone(), f = cam.fov, x = start[0] + 1.42; cam.position.set(x + v[0], start[1] + v[1], start[2] + v[2]); cam.lookAt(x, start[1] + v[3], start[2]); cam.fov = v[4]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); draw(); cam.position.copy(p); cam.quaternion.copy(q); cam.fov = f; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
    window.__v = [0.3, 1.4, 4.4, 0.92, 40];
    for (let i = 0; i < 300 && !['1', '2', '3'].every((n) => ctx.scene.getObjectByName(`player:${n}`)); i++) await new Promise((r) => setTimeout(r, 100));
    // Shaders compile while the first frames are drawn; wait until twenty frames in a row are quick.
    for (let calm = 0, last = performance.now(), until = last + 40000; calm < 20 && last < until;) { await new Promise(requestAnimationFrame); const t = performance.now(); calm = t - last < 90 ? calm + 1 : 0; last = t; }
    return ctx.renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2';
  });
  const files = [];
  // Distance and lens together decide the level: the same size in the picture, once near and twice from further off.
  for (const [name, v] of [['front', [0.3, 1.4, 4.4, 0.92, 40]], ['back', [-0.3, 1.5, -4.4, 0.92, 40]], ['middle', [2, 1.8, 17, 0.92, 24]], ['far', [6, 3, 60, 0.92, 16]]]) { await page.evaluate(async (v) => { window.__v = v; await new Promise((r) => setTimeout(r, 1200)); }, v); const f = `${out}/${tier}-${name}.png`; await page.screenshot({ path: f }); files.push(f); }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', '[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack,scale=2000:-1', '-frames:v', '1', '-update', '1', `${out}/${tier}.jpg`]);
  console.log(tier, backend, JSON.stringify(session.errors().slice(0, 5)));
} finally { await session.close(); }
