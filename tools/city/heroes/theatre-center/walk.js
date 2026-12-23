// tools/bench/shot.mjs --eval. Use the normal city worker, terrain and mission.
if (!game) return;
const { ctx, view, input } = game;
const buildings = game.modules.find((m) => m.name === 'buildings');
const slug = ctx.params.get('site');
const { install } = await import('/tools/city/heroes/theatre-center/show.mjs');
let site;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
game.loadSite = async (name) => {
  game.control?.dispose();
  const path = '/tools/city/heroes/' + name + '/';
  site = await (await fetch(path + 'site.json')).json();
  game.control = site.probes && ctx.params.has('show') ? await install(ctx, name, buildings) : null;
};
await game.loadSite(slug);
game.damage = async (ids) => {
  const index = await ctx.assets.json('city/buildings/index.json');
  const building = index.buildings.findIndex((b) => index.heroes[b.source] === slug);
  const fx = { events: [], random: () => 0.52, crush() {} };
  ctx.level.world.collapse(fx, building, ids);
  for (const m of game.modules) m.events?.(fx.events, ctx);
  console.log('PLAY collapse', building, fx.events.length);
};
game.modules.push({ name: 'show', events: (ev) => game.control?.events(ev), update: (dt) => game.control?.tick(dt) });
const first = ctx.params.get('views').split(',')[0];
const [from, to] = site.shots[first];
const path = site.routes.find((r) => r.name === ctx.params.get('route'))?.path;
const walk = path ?? [from, to];
console.log('PLAY start', JSON.stringify(ctx.local?.position));
const until = performance.now() + (path ? 12500 : 850);
for (const target of walk.slice(1)) {
  while (performance.now() < until) {
    const pos = ctx.local?.position ?? from;
    if (Math.hypot(target[0] - pos[0], target[2] - pos[2]) < 0.27) break;
    input.scripted = { moveX: 0, moveY: 1, yaw: Math.atan2(pos[0] - target[0], pos[2] - target[2]) - view.yaw, pitch: 0 };
    await wait(40);
  }
}
input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
console.log('PLAY end', JSON.stringify(ctx.local?.position));
game.takeView = (name) => {
  const [eye, target, fov] = site.shots[name];
  const outside =
    /^(entry|pond|bridge|hill|roof|front|entrance|street|courtyard|jackson|end|rear|court|tower5|tower8|west|east|pano060|pano120|northwest|pac|west-sign|approach)$/.test(
      name,
    );
  view.update = () => {
    ctx.camera.position.fromArray(eye);
    ctx.camera.lookAt(...target);
    ctx.camera.fov = fov;
    ctx.camera.updateProjectionMatrix();
    ctx.environment.hour = Number(outside ? (ctx.params.get('hour') ?? 13) : (ctx.params.get('indoor') ?? 17.65));
  };
};
game.takeView(first);
