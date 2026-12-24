// What plants cost, part by part, against another build, in one turn on the graphics chip. About 40 s per build.
//   node tools/models/vegetation/cost.mjs STAGE [STAGE ...]     a stage is a folder made by stage.sh; `shared` is the checkout
// At each place the camera stands still and the parts are switched off in turn, three rounds, so that a warming chip hurts all alike.
import { spawnSync } from 'node:child_process';
const at = { yard: ['arba', -7.2, -5.6, 3, 3.5, 10], hedge: ['world', -287, -24, -296, -32, 15], quad: ['world', -261, 23, -158, 8, 15], lawn: ['world', -290.5, 171, -287, 175, 15] };
if (process.argv[2] !== '--one') { const list = process.argv.slice(2); let bad = 0; for (const s of [...list, ...list.slice().reverse()]) bad |= spawnSync('node', [process.argv[1], '--one', s], { stdio: 'inherit', env: s === 'shared' ? process.env : { ...process.env, GAME_ROOT: s, GAME_CACHE: `${s}-cache` } }).status; process.exit(bad); }
const { open } = await import('../../bench/page.mjs'), { readFileSync } = await import('node:fs');
const hero = JSON.parse(readFileSync(new URL('../../city/heroes/arba/hero.json', import.meta.url), 'utf8')), c = Math.cos(hero.yaw), s = Math.sin(hero.yaw), world = (p, x, y) => p === 'world' ? [x, y] : [hero.origin[0] + x * c - y * s, hero.origin[2] - x * s - y * c];
const places = Object.entries(at).map(([name, [p, a, b, d, e, hour]]) => ({ name, eye: world(p, a, b), to: world(p, d, e), hour }));
const session = await open({ query: 'only=render,terrain,buildings,vegetation&tier=high&res=1920x1200&drs=0', size: '1920x1200', kind: 'timing', flags: ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--enable-webgpu-developer-features'] });
const result = await session.page.evaluate(async (places) => {
  const { ctx, modules } = window.__game, r = window.__render, veg = modules.find((m) => m.name === 'vegetation'), cam = ctx.camera, out = {}, draw = ctx.draw, mid = (l) => { const q = [...l].sort((a, b) => a - b); return q.length ? q[q.length >> 1] : 0; };
  const grass = new Set(veg.grass.meshes), all = veg.group.children, near = all.filter((m) => m.isBatchedMesh), far = all.filter((m) => !grass.has(m) && !near.includes(m)), hide = { all: [], 'no plants near': near, 'no grass': [...grass], 'no far trees': far, none: all };
  const run = (off, frames, keep) => new Promise((done) => { let n = 0; ctx.draw = () => { if (r.gpu.backlog > 1) return; if (n === 12) { for (const l of r.gpu.timings.values()) l.length = 0; r.gpu.profiling = true; } const was = off.map((m) => [m, m.visible]); for (const m of off) m.visible = false; draw(); for (const [m, v] of was) m.visible = v; if (++n > frames + 12) { r.gpu.profiling = false; ctx.draw = draw; setTimeout(() => { if (keep) keep.push([mid(r.gpu.timings.get('frame') ?? []), mid(r.gpu.timings.get('Scene') ?? [])]); done(); }, 120); } }; });
  for (const p of places) {
    const y = ctx.world.groundHeight(...p.eye), t = ctx.world.groundHeight(...p.to), aim = () => { cam.position.set(p.eye[0], y + 1.65, p.eye[1]); cam.fov = 62; cam.updateProjectionMatrix(); cam.lookAt(p.to[0], t + 0.9, p.to[1]); cam.updateMatrixWorld(); }; if (window.__game.view) window.__game.view.update = aim; aim();
    ctx.environment.wind = [3, 0, 1]; await r.jump({ hour: p.hour, weather: 'clear', wetness: 0, snow: 0 }); aim(); await run([], 120);
    const got = Object.fromEntries(Object.keys(hide).map((k) => [k, []])); for (let round = 0; round < 3; round++) for (const [k, off] of Object.entries(hide)) await run(off, 26, got[k]);
    out[p.name] = Object.fromEntries(Object.entries(got).map(([k, l]) => [k, [mid(l.map((q) => q[0])), mid(l.map((q) => q[1]))]])); out[p.name].report = veg.report();
  }
  return out;
}, places);
const errors = session.errors(); await session.close();
console.log(`\n${process.argv[3]}   GPU ms, whole frame (scene pass)`);
for (const [name, { report, all, ...rest }] of Object.entries(result)) console.log(`  ${name.padEnd(6)} ${all[0].toFixed(2)} (${all[1].toFixed(2)})   ` + Object.entries(rest).map(([k, v]) => `${k === 'none' ? 'all plants' : k.slice(3)} ${(all[0] - v[0]).toFixed(2)}`).join('   ') + `   triangles: near ${report.nearTriangles}, grass ${report.grassTriangles}`);
if (errors.length) console.log(errors.join('\n').slice(0, 800)); process.exit(errors.length ? 1 : 0);
