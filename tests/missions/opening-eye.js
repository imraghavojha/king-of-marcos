// --eval for tools/bench/shot.mjs. Send ordinary inputs through the worker
// transport and leave the real chase camera on the requested beat.
if (!game) return;
const { ctx, view } = game;
const { pilot } = await import('/tests/missions/opening-pilot.ts');
const m = ctx.level.mission;
const goal =
  ctx.params.get('beat') ||
  ['Open the pool gate', 'Break the toll line', 'Stay for supper', 'Watch the west stand', 'Drift past the patrol'][
    Number(m.id.slice(0, 2)) - 1
  ];
const drive = pilot(m, 1, Number(ctx.params.get('seed') || 1), ctx.level.world);
const startup = performance.now();
while (!ctx.snapshot && performance.now() - startup < 5000) await new Promise(requestAnimationFrame);
if (!ctx.snapshot) throw Error('No initial simulation snapshot');
game.pause(true);
const channel = new MessageChannel();
const step = () =>
  new Promise((resolve) => {
    channel.port1.onmessage = resolve;
    channel.port2.postMessage(0);
  });
const limit = performance.now() + 45000;
let reached = false,
  linger = Number(ctx.params.get('linger') ?? (m.id.startsWith('04') ? 105 : 0));
while (ctx.snapshot.objective && performance.now() < limit) {
  const s = ctx.snapshot;
  if (s.objective.id === goal && linger-- <= 0) {
    reached = true;
    break;
  }
  const input = drive(s);
  view.yaw = input.yaw;
  view.pitch = input.pitch;
  ctx.transport.send(input);
  do {
    await step();
  } while (s === ctx.snapshot && performance.now() < limit);
}
channel.port1.close();
channel.port2.close();
const { render } = await import('/src/client/render/api.ts');
render.snapWeather();
const p = ctx.snapshot.players[0].position;
const look =
  m.areas[ctx.params.get('look') || ['road', 'grille', 'throne', 'west', 'patrol'][Number(m.id.slice(0, 2)) - 1]]
    .center;
view.yaw = Math.atan2(p[0] - look[0], p[2] - look[2]);
view.pitch = goal === 'Look through the glass' ? -0.84 : m.id.startsWith('04') ? 0.08 : -0.12;
if (!reached) throw Error('Stopped at ' + ctx.snapshot.objective?.id + ' ' + p);
