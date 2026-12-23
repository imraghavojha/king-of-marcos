// --eval for tools/bench/shot.mjs: plays a mission in the browser with the headless bot, stops at a beat and looks at a mark.
// node tools/bench/shot.mjs --query 'play&mission=07-high-water&debug=bodies&tier=low&beat=Look%20at%20the%20dam&look=bedBend' --eval tests/missions/b-eye.js --out x.png
if (!game) return;
const { ctx, view } = game, { pilot } = await import('/tests/missions/b-pilot.ts'), { plans } = await import('/tests/missions/b-plans.ts');
const m = ctx.level.mission, goal = ctx.params.get('beat'), linger = Number(ctx.params.get('linger') ?? 60);
const waitFor = async (test, ms) => { const end = performance.now() + ms; while (!test() && performance.now() < end) await new Promise(requestAnimationFrame); return test(); };
if (!(await waitFor(() => ctx.snapshot, 8000))) throw Error('No snapshot');
const drive = pilot(m, plans[Number(m.id.slice(0, 2))] ?? {}, 1, Number(ctx.params.get('seed') || 1), ctx.level.world);
game.pause(true);
const channel = new MessageChannel(), turn = () => new Promise((done) => { channel.port1.onmessage = done; channel.port2.postMessage(0); });
const limit = performance.now() + Number(ctx.params.get('budget') ?? 60) * 1000;
let left = linger, reached = false;
while (ctx.snapshot.objective && performance.now() < limit) {
  const s = ctx.snapshot;
  if (s.objective.id === goal && left-- <= 0) { reached = true; break; }
  const f = drive(s, 0);
  view.yaw = f.yaw; view.pitch = f.pitch;
  ctx.transport.send(f);
  do await turn(); while (s === ctx.snapshot && performance.now() < limit);
}
channel.port1.close(); channel.port2.close();
const { render } = await import('/src/client/render/api.ts');
render.snapWeather?.();
const s = ctx.snapshot, p = s.players[0].position, look = m.areas[ctx.params.get('look')]?.center;
if (look) { view.yaw = Math.atan2(p[0] - look[0], p[2] - look[2]); view.pitch = Math.max(-1, Math.min(0.6, Math.atan2(look[1] - p[1] - 1.4, Math.hypot(p[0] - look[0], p[2] - look[2])))); }
console.log('EYE', JSON.stringify({ mission: m.id, beat: s.objective?.id ?? 'complete', reached, tick: s.tick, at: p.map((v) => +v.toFixed(1)), soldiers: s.soldiers.count }));
if (!reached) throw Error('Stopped at ' + s.objective?.id + ' ' + p.map((v) => v.toFixed(1)));
