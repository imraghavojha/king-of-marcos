// tools/bench/shot.mjs --eval: follows one of path.json's walks in the running game with scripted input. &walk=inside or outside.
const { ctx, view, input } = game, name = ctx.params.get('walk') ?? 'inside', path = (await fetch('/tools/city/heroes/arba/path.json').then((r) => r.json()))[name];
const { city } = await import('/src/client/world/buildings/api.ts'), { install } = await import('/tools/city/heroes/arba/client.mjs'), arba = await install(ctx, city);
game.modules.push({ name: 'arba', update: (dt) => arba.update(dt), events: (e) => arba.events(e), reset: (b) => arba.reset(b) });
arba.change('night');
// Closed doors are for shooting and kicking. The walk only uses open ones, so nothing is removed here.
const started = performance.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let slowest = 0, at = 0, short = 0;
for (const target of path) {
  const t0 = performance.now();
  for (;;) {
    const p = ctx.local?.position; if (!p) { await wait(30); continue; }
    if (Math.hypot(target[0] - p[0], target[2] - p[2]) < 0.45 && Math.abs(target[1] - p[1]) < 1) break;
    if (performance.now() - t0 > 4000) { console.log(`PLAY caught at point ${at} ${p.map((v) => v.toFixed(2))}, wanted ${target}`); short++; break; }
    input.scripted = { moveX: 0, moveY: 1, yaw: Math.atan2(p[0] - target[0], p[2] - target[2]) - view.yaw, pitch: 0 };
    await wait(16);
  }
  slowest = Math.max(slowest, performance.now() - t0); at++;
  if (short > 2) break;
}
input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
console.log(`PLAY ${name}: ${at} of ${path.length} points in ${((performance.now() - started) / 1000).toFixed(0)} s, ${short} caught, ends at ${ctx.local.position.map((v) => v.toFixed(2))}`);
