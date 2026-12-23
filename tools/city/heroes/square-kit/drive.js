// The real player, scripted keys only, along a route from places.json. ?site=square-nw&route=0 or a list of points in ?path=
const { ctx, view, input } = game, q = ctx.params, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const routes = JSON.parse(q.get('path') ?? 'null') ?? (await (await fetch(`/tools/city/heroes/${q.get('site')}/places.json`)).json()).routes[Number(q.get('route'))].points;
const until = performance.now() + 45000; let k = 1, stuck = 0, last = null;
while (k < routes.length && performance.now() < until) {
  const p = ctx.local.position, t = routes[k], d = Math.hypot(t[0] - p[0], t[2] - p[2]);
  if (d < 0.3) { k++; stuck = 0; continue; }
  if (last && Math.hypot(p[0] - last[0], p[2] - last[2]) < 0.02) stuck++; else stuck = 0; last = [...p];
  if (stuck > 50) break;
  input.scripted = { moveX: 0, moveY: d < 1 ? 0.55 : 1, yaw: Math.atan2(p[0] - t[0], p[2] - t[2]) - view.yaw, pitch: 0 };
  await wait(33);
}
input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }; await wait(300);
const p = ctx.local.position.map((v) => +v.toFixed(2)), end = routes.at(-1);
console.log(`PLAY ${k >= routes.length ? 'arrived' : `stopped before point ${k} of ${routes.length - 1}`} at ${p}, aimed for ${end}`);
