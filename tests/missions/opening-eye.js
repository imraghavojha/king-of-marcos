// --eval for tools/bench/shot.mjs. Send ordinary inputs through the worker
// transport and leave the real chase camera on the requested beat.
if (!game) return;
const { ctx, view } = game;
const { pilot } = await import('/tests/missions/opening-pilot.ts');
const m = ctx.level.mission;
const goal = ctx.params.get('beat') || ['Hold the courtyard', 'Break the toll line', 'Stay for supper',
  'Bring out the truck', 'Look through the glass'][Number(m.id.slice(0, 2)) - 1];
const drive = pilot(m, 1, Number(ctx.params.get('seed') || 1), ctx.level.world);
const startup = performance.now();
while (!ctx.snapshot && performance.now() - startup < 5000) await new Promise(requestAnimationFrame);
if (!ctx.snapshot) throw Error('No initial simulation snapshot');
game.pause(true);
const channel = new MessageChannel();
const step = () => new Promise(resolve => {
  channel.port1.onmessage = resolve;
  channel.port2.postMessage(0);
});
const limit = performance.now() + 19000;
let reached = false;
while (ctx.snapshot.objective && performance.now() < limit) {
  const s = ctx.snapshot;
  if (s.objective.id === goal) { reached = true; break; }
  const input = drive(s);
  view.yaw = input.yaw;
  view.pitch = input.pitch;
  ctx.transport.send(input);
  do { await step(); } while (s === ctx.snapshot && performance.now() < limit);
}
channel.port1.close();
channel.port2.close();
const { render } = await import('/src/client/render/api.ts');
render.snapWeather();
const p = ctx.snapshot.players[0].position;
const look = m.areas[ctx.params.get('look') || ['road','wall','pass','west','branch'][Number(m.id.slice(0,2))-1]].center;
view.yaw = Math.atan2(p[0] - look[0], p[2] - look[2]);
view.pitch = m.id.startsWith('05') ? -0.84 : -0.12;
if (!reached) throw Error('Stopped at ' + ctx.snapshot.objective?.id + ' ' + p);
