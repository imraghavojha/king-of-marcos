// Runs in the page: tools/bench/shot.mjs --eval. Gives game.look(slug, eye, target, state, hour, fov) in a block's own axes.
const { ctx } = game, { render } = await import('/src/client/render/api.ts'), { city } = await import('/src/client/world/buildings/api.ts');
const { install } = await import('/tools/city/heroes/arba/client.mjs');
const arba = await install(ctx, city), infos = {};
for (const s of ['arba', 'arba-one', 'arba-three', 'arba-four', 'arba-club']) infos[s] = await fetch(`/tools/city/heroes/${s}/hero.json`).then((r) => r.json());
game.arba = arba;
let aim = () => {};
// game.tell = ['run/dressed']: as if the mission had given these signals. The game writes a new snapshot every tick, so it is said again before each picture.
game.tell = [];
game.modules.unshift({ name: 'arba', update: (dt) => { aim(); if (game.tell.length) ctx.snapshot = { ...(ctx.snapshot ?? {}), told: game.tell.map((id) => ({ id, at: 1 })) }; arba.update(dt); }, events: (e) => arba.events(e) });
const world = (s, [x, y, z]) => { const { origin: o, yaw } = infos[s], c = Math.cos(yaw), q = Math.sin(yaw); return [o[0] + x * c - y * q, o[1] + z, o[2] - x * q - y * c]; };
game.toWorld = world;
game.look = async (slug, eye, target, state = 'on', hour = 12, fov = 65, weather = 'clear') => {
  game.tell = [];
  const a = slug === 'world' ? eye : world(slug, eye), b = slug === 'world' ? target : world(slug, target);
  aim = game.view.update = () => { ctx.camera.position.set(...a); ctx.camera.lookAt(...b); ctx.camera.fov = fov; ctx.camera.updateProjectionMatrix(); ctx.camera.updateMatrixWorld(); };
  aim();
  await window.__render.jump({ hour, weather, wetness: 0 });
  arba.change(state);
  const buildings = game.modules.find((m) => m.name === 'buildings'), from = performance.now();
  do await new Promise(requestAnimationFrame); while (((!buildings.settled || !arba.props.settled) && performance.now() - from < 6000) || performance.now() - from < 2600)  // long enough for exposure to adapt;
};
// Breaks panels of a block by name, as the opening stone does.
game.breach = async (slug, names) => {
  const ids = Object.keys(await fetch(`/tools/city/heroes/${slug}/names.json`).then((r) => r.json())), index = await ctx.assets.json('city/buildings/index.json');
  const building = index.buildings.findIndex((b) => index.heroes[b.source] === slug), o = infos[slug].origin;
  const events = names.map((n) => ({ type: 'panelBreak', building, panel: ids.indexOf(n), impulse: [4, 2, 4], point: [o[0], o[1] + 7.6, o[2]], seed: 0.4 }));
  for (const m of game.modules) m.events?.(events, ctx);
};
