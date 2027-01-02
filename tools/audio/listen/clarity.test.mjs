import assert from 'node:assert/strict';
import test from 'node:test';
import { stage } from './bench.mjs';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';

function crew() {
  const g = stage(), { scene, ctx, me, clock } = g;
  ctx.snapshot.players.push({ ...me, id: 1, character: 'aadin', position: [1, 0, -2] });
  scene.voices.pick = group => 'player:' + group.slice(7);
  const frame = (time, what) => {
    clock.currentTime = time;
    scene.mixer.frame(0, 1.6, 0, 0, 0, -1);
    ctx.snapshot.players[1].reloading = what === 'reload';
    if (what) scene.friends.say(what, 1);
    scene.friends.update(0.033);
  };
  return { ...g, frame };
}

test('a routine reload yields to danger but two warnings cannot compete', () => {
  const g = crew();
  g.frame(1, 'reload'); g.frame(1.12, 'down'); g.frame(1.26, 'collapse');
  assert.deepEqual(g.heard.map(h => h.id), ['player:aadin.reload', 'player:aadin.down']);
  assert.equal(g.cuts.length, 1);
  const c = crew();
  c.frame(1, 'reload'); c.frame(2, 'collapse');
  assert.equal(c.heard.at(-1).id, 'player:aadin.collapse');
});
test('a late decoded reload cannot restart after an interruption', async () => {
  const { scene, heard } = crew();
  let ready = false;
  scene.bank.pick = () => ready ? { slot: 1, seconds: 1, bytes: 1 } : null;
  scene.bank.decode = async () => { ready = true; };
  scene.mixer.play('player:aadin.reload');
  scene.mixer.cut('player:', 0.04);
  await Promise.resolve();
  assert.equal(heard.length, 0);
});
test('two takes of one sentence share a cooldown, a different sentence can still be heard', () => {
  const { scene } = stage();
  scene.bank.manifest.voice = { first: { group: 'charge', text: 'Go!' }, second: { group: 'charge', text: 'Go.' }, third: { group: 'order', text: 'Wait.' } };
  scene.voices.open();
  assert.ok(scene.voices.pick('charge'));
  assert.equal(scene.voices.pick('charge'), null);
  assert.equal(scene.voices.pick('order'), 'third');
  scene.mixer.now = 8;
  assert.ok(scene.voices.pick('charge'));
});
test('mission shouts wait their turn and the mechanic gets two seconds after his last word', () => {
  const { scene, frame, heard } = crew();
  scene.bank.seconds = () => 1.4;
  frame(1, 'behind');
  for (const id of ['Move!', 'Look!', 'That was my kitchen.']) scene.cues.line({ type: 'line', speaker: 'mechanic', id });
  scene.cues.update();
  const times = heard.map(h => h.at);
  assert.ok(times[1] >= times[0] + 0.5);
  assert.ok(times[2] >= times[1] + 1.4);
  assert.ok(times[3] >= times[2] + 1.4);
  frame(times[3] + 3.35, 'reload'); assert.equal(scene.cues.duck, 15); assert.equal(heard.length, 4);
  frame(times[3] + 3.5); assert.equal(scene.cues.duck, 0);
});
test('an order cuts a routine call and ordinary talk, and never a warning, another order or the mechanic', () => {
  const at = (first, then = 'Run!') => {
    const g = crew(), { scene, frame, heard, cuts } = g;
    scene.bank.seconds = () => 2;
    if (first.say) frame(1, first.say); else { frame(1); scene.cues.line({ type: 'line', speaker: 'mechanic', id: first.line }); scene.cues.update(); }
    frame(1.4);
    scene.cues.line({ type: 'line', speaker: 'dhruv', id: then, must: first.must }); scene.cues.update();
    return { at: heard.at(1)?.at, cuts };
  };
  assert.ok(at({ say: 'reload' }).at < 1.7);
  const warned = at({ say: 'behind' }); assert.ok(warned.at > 1.6); assert.deepEqual(warned.cuts, []);
  assert.ok(at({ line: 'The room is full of books.' }).at < 1.7);
  // Behind another order a shout would be too late, unless somebody cannot go on without it.
  assert.equal(at({ line: 'Get down!' }).at, undefined);
  assert.ok(at({ line: 'Get down!', must: true }).at > 3.2);
  assert.equal(at({ line: 'That was my kitchen.' }).at, undefined);
  assert.ok(at({ line: 'That was my kitchen.', must: true }).at > 5.2);
});
test('a horse is never a car crash on a sudden stop', () => {
  const { scene, ctx, heard } = stage();
  const v = { kind: 'horse', id: 1, position: [0,0,0], velocity: [0,0,-12], occupants: [0], health: 100 };
  ctx.snapshot.vehicles = [v];
  scene.garage.update(0.1); v.velocity[2] = 0; scene.garage.update(0.1);
  assert.ok(!heard.some(h => h.id.startsWith('car.')));
});
test('a displaced mount loses its old speed immediately', () => {
  const { scene, s, heard } = stage(1);
  s.unit[0] = UNITS.indexOf('cavalry'); s.anim[0] = ANIMS.indexOf('mountedCharge'); s.z[0] = -8;
  scene.riders.update(0.1); s.z[0] += 1; scene.riders.update(0.1);
  assert.equal(scene.riders.count, 1);
  const n = heard.length;
  s.z[0] += 5; scene.riders.update(0.1);
  assert.equal(scene.riders.count, 0); assert.equal(heard.length, n);
});
test('snow stays outside a covered ground floor and a close fall carries the surface', () => {
  const { scene, ctx, heard } = stage();
  ctx.environment.snow = 1;
  ctx.level = { world: { boxes: [{ panel: { storey: 0, surface: 'wood' } }], ray: () => 0 } };
  assert.equal(scene.ground(0,0,0), 'foot.wood');
  ctx.level.world.ray = (_x,_y,_z,_dx,dy) => dy > 0 ? -1 : 0;
  assert.equal(scene.ground(0,0,0), 'foot.snow');
  scene.touch.landed('body', 1, 0, -2, 9);
  assert.deepEqual(heard.map(h => h.id), ['body.slam', 'foot.snow']);
});

test('the board gives way after a dip and the first attack is clear', () => {
  const { scene, frame } = crew();
  scene.mission = '06-home-court';
  frame(2); scene.picture.update(); // It drops 2.4 s after the second cable (T in content/missions/06-home-court/board.ts).
  scene.picture.signal('board/cable', [0,5,-6]); scene.picture.signal('board/tears', [0,5,-6]);
  frame(3.4); assert.equal(scene.cues.duck, 15);
  frame(4.3); assert.equal(scene.cues.duck, 0);
  scene.picture.signal('board/runs', [0,5,-6]);
  frame(5.6); assert.equal(scene.cues.duck, 15);
  scene.cues.reset(); assert.equal(scene.cues.duck, 0);
});
test('the diner goes quiet on the knock and the breach honours its silence', () => {
  const { scene, frame, heard } = crew();
  scene.mission = '03-dine-in';
  frame(1); scene.picture.update(); scene.picture.signal('big/knock');
  const n = heard.length;
  for (let t = 2; t < 25; t++) { frame(t); scene.picture.update(); }
  assert.ok(!heard.slice(n).some(h => h.id === 'spoon'));
  scene.mission = '16-first-day'; scene.picture.update(); scene.picture.signal('big/silence');
  assert.equal(scene.cues.duck, 15);
});
test('vertical motion in the street cannot turn the sky into a stairwell', () => {
  const { scene } = stage(), { space } = scene;
  const world = { boxes: [{ b: 0, panel: { surface: 'concrete' } }], distance: 3, ray: (_x, _y, _z, _dx, dy) => dy > 0 ? -1 : 0 };
  space.open(world, '16-first-day');
  for (let i = 0; i < 120; i++) space.update(1/30, 0, 1.6, 0, i / 30);
  assert.equal(space.place, 'street');
  world.ray = () => 0;
  for (let i = 120; i < 240; i++) space.update(1/30, 0, 1.6, 0, i / 30);
  assert.equal(space.place, 'stair');
});
test('the bridge and its mission marker share a single impact', () => {
  const { scene, frame, heard } = crew();
  scene.mission = '13-bus-loop'; frame(3); scene.picture.update();
  scene.picture.signal('bridge/tips', [2,0,-5]); scene.picture.signal('big/tips', [2,0,-5]);
  assert.equal(heard.filter(h => h.id === 'moment.hit').length, 1);
  frame(4); scene.picture.signal('big/falls', [2,0,-5]); scene.picture.signal('tower/falls', [2,0,-5]);
  assert.equal(heard.filter(h => h.id === 'moment.finish').length, 1);
});
test('mission one keeps dropped gear and the moving torch, without a second neigh', async () => {
  const { toldAs } = await import('../../../src/client/audio/signals.ts');
  const rider = toldAs('01-quiet-hours', 'flow/rider').told;
  assert.equal(rider.bed[0], 'torch.flutter');
  assert.ok(!rider.hits.some(h => h[0] === 'horse.neigh'));
  assert.ok(toldAs('01-quiet-hours', 'flow/breaks').told.hits.some(h => h[0] === 'drop.shield'));
});
test('the crowd flood and the scoreboard throw are dry, the river wave is wet', () => {
  for (const [mission, id, wet] of [['04-new-year', 'flood', false], ['06-home-court', 'thrown', false], ['07-high-water', 'wave', true]]) {
    const { scene, ctx, me, heard } = stage();
    scene.mission = mission;
    ctx.level = { world: { boxes: [], course: { def: { lines: [{id}] }, top: () => -100 } } };
    me.stunt = { kind: 'swept', on: 0, t: 0, u: 0 };
    scene.stunts.update(1/30);
    me.stunt.kind = 'rise'; scene.stunts.update(1/30);
    assert.equal(heard.some(h => h.id === 'splash.big'), wet, id);
    assert.equal(heard.some(h => h.id === 'water.rise'), wet, id);
  }
});
test('each lightning signal has its own decreasing delay and does not start the next stroke', () => {
  for (const [i, delay] of [0.55,0.35,0.12].entries()) {
    const { scene, heard } = stage();
    scene.mission = '07-high-water';
    scene.cues.signal('storm/strikes/' + i, [2,1,3]);
    assert.deepEqual(heard, [{id:'thunder.close',at:delay}]);
  }
});
test('the forge answers only its own signal and stays at the anvil when the listener moves', () => {
  const { scene, ctx, clock } = stage();
  scene.mission = '14-office-hours';
  const center = [-20, 1, 7];
  ctx.level = { mission: { areas: { forge: { center } } } };
  const strikes = [];
  scene.mixer.play = (id, x, y, z, db, flags, rate, delay) => {
    if (id === 'forge.hammer') strikes.push([x,y,z,delay]);
    return 1;
  };
  for (let t = 0; t < 30; t++) {
    clock.currentTime = t;
    scene.mixer.frame(t, 1.6, 0, 0, 0, -1);
    scene.picture.update();
    if (t === 1 || t === 22) scene.cues.signal('forge/hammer');
  }
  const pair = [[...center, 0], [...center, 0.44]];
  assert.deepEqual(strikes, [...pair, ...pair]);
});
test('a file carried away makes one near splash, while a fall on the bank still lands', () => {
  const { scene, ctx, heard } = stage();
  scene.mission = '07-high-water';
  ctx.snapshot.flood = { crest: 2.7, startZ: 42, frontZ: 93 };
  scene.ground = x => x > 0 ? 'foot.water' : 'foot.grass';
  const fall = x => ({ type: 'soldierDeath', unit: 'levy', position: [x,0,0], cause: 'fall', look: 0 });
  scene.fight.events([fall(18), fall(5), fall(6), fall(-4)]);
  assert.deepEqual(heard.map(h => h.id).filter(id => id === 'splash.big' || id === 'body.fall'), ['splash.big','body.fall']);
});
test('three storeys falling together share one long collapse, and a later storey gets its own', () => {
  const { scene, frame, heard } = crew();
  scene.mission = '09-top-down';
  for (const [n, t] of [4.87, 5.23, 5.23, 55.63].entries()) {
    frame(t); scene.cues.signal('kellam/fall/' + n, [1,1,-3]);
  }
  for (const id of ['collapse.start','collapse.fall','collapse.settle']) {
    assert.equal(heard.filter(h => h.id === id).length, 2, id);
  }
});
test('a hard landing recovers through the existing breath cycle after the impact', () => {
  const { scene, me, clock, heard } = stage();
  scene.lungs.land(9);
  for (let i = 1; i <= 240; i++) {
    clock.currentTime = i / 30;
    scene.mixer.frame(0, 1.6, 0, 0, 0, -1);
    scene.lungs.update(1 / 30, me);
  }
  const breaths = heard.filter(h => h.id.startsWith('breath.'));
  assert.ok(breaths.length >= 3 && breaths.length <= 6);
  assert.ok(breaths[0].at >= 0.26 && breaths.at(-1).at < 5);
  assert.equal(scene.lungs.effort, 0);
});
test('a random rumble yields to the visible storm and stays out of the last echo', () => {
  const { scene, ctx, clock, heard } = stage();
  scene.mission = '07-high-water';
  ctx.environment.weather = 'storm';
  scene.mixer.play('thunder.far');
  for (const [t, phase] of [[5.9,'storm/strikes/0'],[7,'storm/strikes/1'],[9,'storm/strikes/2'],[13,'storm/last']]) {
    clock.currentTime = t;
    scene.mixer.frame(0, 1.6, 0, 0, 0, -1);
    scene.around.flood(phase);
    scene.cues.signal(phase, [0,1,-4]);
    scene.around.update(0.2);
  }
  assert.deepEqual(heard.filter(h => h.id.startsWith('thunder.')).map(h => h.id),
    ['thunder.far','thunder.close','thunder.close','thunder.close','thunder.far']);
});
test('a second file swept out of hearing leaves room for breath, and a fall on the bank still cries out', () => {
  const { scene, ctx } = stage(), cries = [];
  scene.mission = '07-high-water';
  ctx.snapshot.flood = { crest: 2.7, startZ: 42, frontZ: 93 };
  scene.ground = x => x > 0 ? 'foot.water' : 'foot.grass';
  scene.voices.pain = x => cries.push(x);
  const fall = (time, x) => {
    scene.mixer.now = time;
    scene.fight.events([{ type: 'soldierDeath', unit: 'levy', position: [x,0,0], cause: 'fall', look: 0 }]);
  };
  fall(1, 18); fall(1.1, 2); fall(1.5, 3); fall(2, -3); fall(3, 5);
  scene.fight.reset(); fall(3.1, 4);
  assert.deepEqual(cries, [2, -3, 5, 4]);
});
