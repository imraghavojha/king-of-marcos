// Pose a local review snapshot, keeping the game's normal collision-tested chase camera.
if (!game) throw Error('PLAY launch failed ' + document.body.innerText.slice(0, 200));
const { ctx, view, predictor } = game;
const m = ctx.level.mission,
  stage = game.modules.find((x) => x.name === 'stage');
const deadline = performance.now() + 7000;
while (!ctx.snapshot && performance.now() < deadline) await new Promise(requestAnimationFrame);
if (!ctx.snapshot) throw Error('Review did not receive an initial snapshot');
game.pause(true);
await new Promise((resolve) => setTimeout(resolve, 160));
const base = structuredClone(ctx.snapshot);
const { render } = await import('/src/client/render/api.ts');
const awaitStageData = m.id.startsWith('09') ? await import('/content/missions/09-top-down/stages.ts') : null;
const { Game } = await import('/src/sim/index.ts');
window.beat = ({
  id,
  at,
  to,
  phase = '',
  progress,
  seconds = 0,
  pitch,
  carry = false,
  freed = false,
  lowered = false,
  drop = false,
  active = [],
  cues = [],
  hour,
  weather,
  props = [],
  aim = false,
  boat = false,
  pickups = [],
}) => {
  const s = structuredClone(base);
  if (freed && s.heroSets?.courthouse) {
    for (const name of Object.keys(s.heroSets.courthouse)) s.heroSets.courthouse[name] = false;
    if (s.heroSets['square-east']) s.heroSets['square-east'].forge = false;
    s.soldiers.count = 0;
  }
  if (lowered) s.weaponsLowered = true;
  const resolve = ([name, x = 0, y = 0, z = 0]) => {
    const p = name === 'start' ? m.start : m.areas[name].center;
    return [p[0] + x, p[1] + y, p[2] + z];
  };
  const p = resolve(at),
    target = resolve(to);
  const hero = s.players[0];
  hero.position = p;
  hero.velocity = [0, 0, 0];
  hero.aiming = aim;
  if (boat) {
    hero.vehicle = 0;
    s.vehicles[0].position = p;
  }
  s.tick = id === 'Get out' ? 0 : 9000;
  if (['Get out', 'Watch the west stand', 'Lower your weapon', 'Hold the rope', 'Hear the trial'].includes(id)) {
    const g = new Game(
      { mission: m.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] },
      { mission: m, capacity: 3500, ground: ctx.level.ground ?? undefined, tiles: ctx.level.tiles },
    );
    const o = m.objectives.findIndex((o) => o.id === id);
    if (id === 'Hear the trial') {
      const { events } = g.tick();
      for (const mod of game.modules) if (mod !== stage) mod.events?.(events, ctx);
    }
    if (id === 'Hold the rope') g.runtime.begin(o - 1);
    if (o > 0) g.runtime.begin(o);
    if (id === 'Watch the west stand') {
      for (const trigger of m.objectives[o].triggers)
        if (trigger.after <= seconds) for (const action of trigger.actions) g.runtime.act(action);
      if (g.s.army.view.count < 390) throw Error('Missing spectators');
    }
    s.soldiers = structuredClone(g.s.army.view);
    if (id === 'Get out') {
      for (let i = 0; i < seconds * 30; i++) {
        const { events } = g.tick();
        for (const mod of game.modules) if (mod !== stage) mod.events?.(events, ctx);
      }
    }
  }
  // The empty house follows the Herald's defeat. The opening worker
  // snapshot still contains his standing company at the lectern.
  if (id === 'Read the last page') s.soldiers.count = 0;
  if (carry) {
    // The mess has left centre court by the time the patient is picked up.
    s.soldiers.count = 0;
    hero.carrying = 'test';
    s.people = [{ id: 'test', kind: 'wounded', position: [p[0], p[1] + 0.85, p[2]], mode: 'carry', player: hero.id }];
  }
  const objective = m.objectives.find((o) => o.id === id);
  if (!objective && id !== 'complete') throw Error('Unknown objective ' + id);
  s.objective = { id, target, progress: progress ?? (objective?.kind === 'survive' ? seconds / objective.seconds : 0) };
  s.bossPhase = phase;
  for (const prop of s.props ?? []) prop.active = active.includes(prop.id);
  if (props.length) s.props = props.map(([id, mark]) => ({ id, position: resolve(mark), active: true }));
  s.pickups = pickups.map(([reward, mark]) => ({ position: resolve(mark), reward }));
  if (hour !== undefined) ctx.environment.hour = hour;
  if (weather) ctx.environment.weather = weather;
  stage.reset({}, ctx);
  ctx.snapshot = s;
  ctx.previous = s;
  stage.events(
    cues.map((phase) => ({ type: 'mission', id: m.id, phase })),
    ctx,
  );
  stage.update(0, ctx);
  s.tick += Math.round(seconds * 30);
  if (drop) {
    const { stages } = awaitStageData;
    const collapse = { type: 'collapse', building: 75, panels: [...new Set(stages.flat())], seed: 39 };
    for (const mod of game.modules) mod.events?.([collapse], ctx);
  }
  predictor.current = null;
  predictor.answer(hero);
  view.yaw = Math.atan2(p[0] - target[0], p[2] - target[2]);
  view.pitch =
    pitch ?? Math.atan2(target[1] - p[1] - (boat ? 2.1 : 1.66), Math.hypot(p[0] - target[0], p[2] - target[2]));
  render.snapWeather();
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
};
