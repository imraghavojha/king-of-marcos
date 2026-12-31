import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game, type Act, type Mission } from '../../src/sim/index.ts';
import type { Big } from '../../src/sim/mission.ts';
import { polygon } from '../../src/sim/region.ts';
import { Button as B, type InputFrame, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

const still: InputFrame = { seq: 0, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 };
const big: Big = {
  place: 'spot',
  late: [[2, 0, 3]],
  steps: [
    { id: 'warning', matters: { on: 'mast', at: [0, 8, 0] }, stand: [[0, 0, 0], [2, 0, 0]], actions: [{ signal: 'creak' }] },
    { id: 'hit', after: 3, matters: { on: 'mast', at: [0, 8, 0] }, stand: [[0, 0, -2], [2, 0, -2]], actions: [{ piece: 'mast', do: 'start' }], men: 'busy' },
    { id: 'finish', after: 2, faces: true, atMost: 20, matters: { at: [0, 1, -20], half: [2, 2, 10] }, stand: [[0, 0, -4], [2, 0, -4]], behind: 'closed' },
    { id: 'back', after: 2, matters: { at: 'spot' }, lasts: 3 },
  ],
};
const act = (b: Big, more: Partial<Act> = {}): Act => ({ id: 'one', region: ['field'], beacon: null, quiet: true, big: b, done: () => true, ...more });
const mission = (b: Big = big, more: Partial<Mission> = {}): Mission => arena({
  start: [0, 0, 30],
  areas: { field: polygon([[-40, -40], [40, -40], [40, 40], [-40, 40]], 0, 2), beyond: polygon([[60, -10], [80, -10], [80, 10], [60, 10]], 0, 2), spot: { center: [0, 0, 0], radius: 4 }, closed: { center: [0, 0, 25], radius: 12 } },
  course: { pieces: [{ id: 'mast', at: [0, 0, -14], blocks: [{ at: [0, 8, 0], half: [0.5, 8, 0.5] }], keys: [{ t: 2, turn: [0, 1.4, 0], ease: 'fall' }] }] },
  acts: [act(b), { id: 'two', region: ['beyond'], beacon: null, quiet: true, done: () => false }],
  ...more,
});
type Hands = Record<number, Partial<InputFrame>>;
function run(g: Game, ticks: number, hands: Hands = {}, until?: () => boolean) {
  const log: SimEvent[] = [];
  for (let t = 0; t < ticks && !until?.(); t++) {
    for (const p of g.s.players) g.input(p.id, { ...still, seq: g.s.time + 1, ...hands[p.id] });
    log.push(...structuredClone(g.tick().events));
  }
  return log;
}
const put = (g: Game, i: number, at: Vec3) => (g.s.players[i].position = [...at]);
const phases = (log: SimEvent[]) => log.flatMap((e) => (e.type === 'mission' && e.phase.startsWith('big/') ? [e.phase.slice(4)] : []));

test('it waits until somebody stands there and looks, and leads the view to it', () => {
  const g = new Game(config(), { mission: mission() });
  run(g, 90);
  assert.equal(g.runtime.big, '');
  assert.equal(g.s.step, 0, 'done() is true, but nobody leaves before it is over');
  put(g, 0, [0, 0, 0]);
  run(g, 60, { 0: { yaw: Math.PI } });
  assert.equal(g.runtime.big, '', 'not behind his back');
  assert.ok(g.world.course!.state.gaze, 'but the view is pulled');
  run(g, 15);
  assert.equal(g.runtime.big, 'warning');
  assert.equal(g.s.director.enabled, false);
});

test('step after step, then the act may end', () => {
  const g = new Game(config(), { mission: mission() });
  put(g, 0, [0, 0, 0]);
  const log = run(g, 600);
  assert.deepEqual(phases(log), ['warning', 'hit', 'finish', 'back', 'over']);
  assert.equal(g.s.step, 1);
  assert.equal(g.world.course!.state.gaze, undefined);
});

test('a step that must be seen waits for eyes, but not for ever', () => {
  const g = new Game(config(), { mission: mission() });
  put(g, 0, [0, 0, 0]);
  run(g, 300, {}, () => g.runtime.big === 'hit');
  run(g, 300, { 0: { yaw: Math.PI } });
  assert.equal(g.runtime.big, 'hit');
  run(g, 330, { 0: { yaw: Math.PI } });
  assert.equal(g.runtime.big, 'finish');
});

test('the friend who is far away is brought in after a few seconds, facing it, and so is one behind the gate', () => {
  const g = new Game(config(5, 2), { mission: mission() });
  put(g, 0, [0, 0, 0]);
  put(g, 1, [30, 0, 30]);
  let log = run(g, 150);
  assert.equal(g.runtime.big, '', 'it waits for the crew');
  log = run(g, 90);
  assert.ok(log.some((e) => e.type === 'brought' && e.player === 1 && Math.abs(e.yaw) < 0.3), 'and then somebody pulls him in');
  assert.ok(Math.hypot(g.s.players[1].position[0] - 2, g.s.players[1].position[2] - 3) < 0.5);
  run(g, 400, {}, () => g.runtime.big === 'finish');
  put(g, 1, [0, 0, 22]);
  log = run(g, 120, {}, () => g.s.players[1].position[2] < 10);
  assert.ok(g.s.players[1].position[2] < 10, 'nobody stays behind the gate');
});

test('a moment one may walk out of brings nobody back, and gives back what it took', () => {
  const quiet: Big = { ...big, pass: true, steps: big.steps.map((s) => ({ ...s, truce: true as const })) }, away: Vec3 = [30, 0, 0], beyond: Vec3 = [70, 0, 0];
  const start = (b: Big) => {
    const m = mission(b, { acts: [act(b, { done: () => false }), { id: 'two', region: ['beyond'], beacon: null, done: () => false }] }), g = new Game(config(3, 2), { mission: m }), log: SimEvent[] = [];
    put(g, 0, [0, 0, 0]);
    put(g, 1, away);
    log.push(...run(g, 400, {}, () => g.runtime.big === 'warning'));
    assert.equal(g.runtime.big, 'warning', 'it waits for the friend, and then begins without him');
    return { g, log };
  };
  const { g, log } = start(quiet);
  assert.ok(g.s.weaponsLowered && !g.s.director.enabled);
  put(g, 0, away);
  put(g, 1, [0, 0, 25]);
  log.push(...run(g, 300));
  assert.ok(!log.some((e) => e.type === 'brought'), 'neither from far away nor from behind the gate');
  assert.equal(g.s.step, 0);
  put(g, 0, beyond);
  put(g, 1, beyond);
  run(g, 60);
  assert.equal(g.s.step, 1, 'the ground of the next act leads on, in the middle of it');
  assert.ok(!g.s.weaponsLowered && g.s.director.enabled && !g.world.course!.state.gaze && !g.s.acts.big);
  const other = start({ ...quiet, pass: undefined });
  assert.ok(other.log.some((e) => e.type === 'brought'), 'without it he is brought in');
});

test('dying costs one step, and the fallen friend is up again for the next', () => {
  const g = new Game(config(), { mission: mission() });
  put(g, 0, [0, 0, 0]);
  run(g, 400, {}, () => g.runtime.big === 'finish');
  // The save itself falls into a jump. That must not matter.
  const at = g.s.time;
  run(g, 20, { 0: { buttons: B.jump } });
  g.s.players[0].health = 0;
  g.s.players[0].stance = 'dead';
  run(g, 3);
  assert.equal(g.runtime.big, 'finish');
  assert.ok(g.s.time < at + 8, 'back at the beginning of this step');
  assert.ok(g.s.players[0].health >= 70 && Math.abs(g.s.players[0].position[2] + 4) < 0.6, g.s.players[0].position.join());
  assert.ok(g.world.course!.age(0) > 1, 'the mast has fallen already');
  const two = new Game(config(5, 2), { mission: mission() });
  put(two, 0, [0, 0, 0]);
  put(two, 1, [2, 0, 0]);
  run(two, 200, {}, () => two.runtime.big === 'warning');
  two.s.players[1].health = 0;
  two.s.players[1].stance = 'downed';
  two.s.kit[1].bleed = 600;
  run(two, 200, {}, () => two.runtime.big === 'hit');
  assert.ok(two.s.players[1].health > 0, 'nobody lies through it');
});

test('weapons are down: the others see the hand move, and then the scene answers', () => {
  const supper: Big = { place: 'spot', steps: [
    { id: 'supper', truce: true, drawn: 'blood', matters: { at: [0, 1, -5] }, stand: [[0, 0, 0], [1, 0, 0]] },
    { id: 'toast', after: 6, truce: true, drawn: 'blood', matters: { at: [0, 1, -5] } },
    { id: 'blood', onlyDrawn: true, matters: { at: [0, 1, -5] }, actions: [{ signal: 'knives' }] },
    { id: 'after', after: 3, matters: { at: [0, 1, -5] }, lasts: 2 },
  ] };
  const g = new Game(config(5, 2), { mission: mission(supper) });
  put(g, 0, [0, 0, 0]);
  put(g, 1, [1, 0, 0]);
  run(g, 60, {}, () => g.runtime.big === 'supper');
  run(g, 5, { 0: { buttons: B.fire } });
  assert.ok(g.s.weaponsLowered && g.s.players[0].reaching! > 0.2, 'his hand moves');
  run(g, 20);
  assert.equal(g.s.players[0].reaching, undefined, 'he thought better of it');
  assert.equal(g.runtime.big, 'supper');
  const log = run(g, 20, { 0: { buttons: B.fire } });
  assert.deepEqual(phases(log), ['blood']);
  assert.equal(g.s.weaponsLowered, false);
  const quiet = new Game(config(), { mission: mission(supper) });
  put(quiet, 0, [0, 0, 0]);
  assert.deepEqual(phases(run(quiet, 600)), ['supper', 'toast', 'after', 'over'], 'nobody drew');
});

test('a restart leaves him on the piece he stood on, above the ground', () => {
  const high: Mission['course'] = { pit: 2, pieces: [{ id: 'mast', at: [0, 0, -14], blocks: [{ at: [0, 8, 0], half: [0.5, 8, 0.5] }], keys: [] }, { id: 'roof', at: [0, 12, 0], blocks: [{ at: [0, -0.5, 0], half: [6, 0.5, 6] }], keys: [] }] };
  const on = { ...big, late: undefined, steps: big.steps.map((s) => ({ ...s, behind: undefined, actions: undefined, faces: undefined, stand: s.id === 'warning' ? [{ on: 'roof', at: [0, 0, 0] as Vec3 }] : undefined })) };
  const g = new Game(config(), { mission: mission(on, { course: high, start: [0, 12, 0] }) });
  run(g, 500, {}, () => g.runtime.big === 'back');
  g.s.players[0].stance = 'dead';
  g.s.players[0].health = 0;
  run(g, 3);
  assert.equal(g.runtime.big, 'warning', 'the last step that had a place to stand');
  assert.ok(g.s.players[0].health > 0 && g.s.players[0].position[1] === 12, g.s.players[0].position.join());
  run(g, 700, {}, () => g.s.step === 1);
  g.s.players[0].health = 0;
  g.s.players[0].stance = 'dead';
  run(g, 60);
  assert.ok(g.s.players[0].health > 0 && g.s.players[0].position[1] === 12, 'also when it is long over: ' + g.s.players[0].position);
});

test('nobody throws smoke in front of a big moment, though he stands still and shoots', () => {
  const crowd: Mission['setup'] = [{ spawn: { unit: 'levy', at: [0, 0, -16], count: 26, fixed: true } }, { alert: true }];
  const still: Big = { place: 'spot', steps: [{ id: 'one', matters: { at: [0, 1, -20] } }, { id: 'two', after: 40, matters: { at: [0, 1, -20] } }] };
  const smoke = (b: Big | undefined) => {
    const g = new Game(config(), { mission: mission(big, { setup: crowd, course: undefined, start: [0, 0, 0], acts: [{ ...act(big), big: b, done: () => false }] }) });
    let most = 0;
    for (let t = 0; t < 1000; t++) {
      g.s.players[0].health = 100;
      run(g, 1, { 0: { buttons: t % 30 < 3 ? B.fire : 0 } });
      most = Math.max(most, g.s.smoke.length);
    }
    return most;
  };
  assert.ok(smoke(undefined) > 0, 'in an ordinary fight they do');
  assert.equal(smoke(still), 0);
  const g = new Game(config(), { mission: mission(still, { start: [0, 0, 0] }) });
  run(g, 40);
  g.s.smoke.push({ soldier: 0, position: [0, 1, -5], radius: 3, ticks: 90 }, { soldier: 60007, position: [0, 1, -5], radius: 3, ticks: 90 });
  run(g, 2);
  assert.deepEqual(g.s.smoke.map((c) => c.soldier), [0], 'smoke the author wants stays');
});

test('the place it waits for may ride on a piece', () => {
  const lorry: Mission['course'] = { pieces: [...mission().course!.pieces!, { id: 'bed', at: [0, 1, 20], blocks: [{ at: [0, -0.1, 0], half: [1.2, 0.1, 2.5] }], keys: [{ t: 10, move: [0, 0, 20], ease: 'linear' }] }] };
  const g = new Game(config(), { mission: mission({ ...big, place: { on: 'bed', at: [0, 0, 0] } }, { course: lorry, setup: [{ piece: 'bed', do: 'start' }] }) });
  run(g, 150);
  const z = () => g.world.course!.pose(g.world.course!.piece('bed'), g.s.time).p[2];
  put(g, 0, [2, 0, z() + 1]);
  run(g, 20);
  assert.equal(g.runtime.big, '', 'not from the ground beside it');
  put(g, 0, [0, 1, z()]);
  run(g, 45);
  assert.ok(Math.abs(g.s.players[0].position[2] - z()) < 1, 'he rides along');
  assert.equal(g.runtime.big, 'warning');
  assert.throws(() => new Game(config(), { mission: mission({ ...big, place: { on: 'bad', at: [0, 0, 0] } }) }), /No such piece: bad/);
});

test('mistakes are named at load', () => {
  assert.throws(() => new Game(config(), { mission: mission({ ...big, place: 'nowhere' }) }), /no such area: nowhere/);
  assert.throws(() => new Game(config(), { mission: mission({ place: 'spot', steps: [big.steps[0]] }) }), /at least a warning and a finish/);
  assert.throws(() => new Game(config(), { mission: mission({ ...big, steps: [{ ...big.steps[0], matters: { on: 'mst', at: [0, 0, 0] } }, big.steps[1]] }) }), /No such piece: mst/);
});

test('the court gives late runners time to round the last turn and still gathers a split crew', async () => {
  const { big: court } = await import('../../content/missions/01-quiet-hours/run.ts');
  const start = () => {
    const g = new Game(config(5, 2), { mission: mission({ ...big, catchUp: court.catchUp }) });
    put(g, 0, [0, 0, 0]);
    put(g, 1, [0, 0, 29]);
    return g;
  };
  const g = start();
  run(g, 180);
  const moving = run(g, 40, { 1: { moveY: 1 } });
  const turn = run(g, 20);
  assert.equal(g.runtime.big, '');
  put(g, 1, [1, 0, 2]);
  const together = run(g, 3);
  assert.equal(g.runtime.big, 'warning');
  assert.ok(![...moving, ...turn, ...together].some((e) => e.type === 'brought'));

  const idle = start();
  assert.ok(run(idle, 220).some((e) => e.type === 'brought'));
  const away = start();
  const log: SimEvent[] = [];
  for (let t = 0; t < 17 && !away.runtime.big; t++) {
    put(away, 1, [0, 0, 29]);
    log.push(...run(away, 30, { 1: { moveY: 1 } }));
  }
  assert.ok(log.some((e) => e.type === 'brought'));
});

test('a friend walking the last metres is not picked up in front of the others, and one who only walks up and down holds nobody for ever', async () => {
  const { big: court } = await import('../../content/missions/01-quiet-hours/run.ts');
  const g = new Game(config(5, 2), { mission: mission({ ...big, catchUp: court.catchUp }) }), log: SimEvent[] = [];
  put(g, 0, [0, 0, 0]);
  put(g, 1, [0, 0, 29]);
  // On the way all the time, and at the end of the sixteen seconds eight metres off.
  for (let t = 0; t < 15; t++) {
    put(g, 1, [0, 0, 29]);
    log.push(...run(g, 30, { 1: { moveY: 1 } }));
  }
  for (let t = 0; t < 4; t++) {
    put(g, 1, [0, 0, 9]);
    log.push(...run(g, 15, { 1: { moveY: 0.4 } }));
  }
  assert.equal(g.runtime.big, '', 'they wait for him');
  assert.ok(!log.some((e) => e.type === 'brought'));
  for (let t = 0; t < 20 && !g.runtime.big; t++) {
    put(g, 1, [0, 0, 9]);
    log.push(...run(g, 15, { 1: { moveY: 0.4 } }));
  }
  assert.equal(g.runtime.big, 'warning', 'but not for ever');
  assert.ok(g.s.time < 27 * 30);
});

test('a missing scenery cue releases the step, a travel gate still waits', () => {
  for (const place of [undefined, 'beyond']) {
    const b = { ...big, steps: [big.steps[0], { ...big.steps[1], place, when: () => false }] };
    const g = new Game(config(),{mission: mission(b)});
    put(g,0,[0,0,0]);
    run(g,15);
    assert.equal(g.runtime.big,'warning');
    g.s.acts.big!.since -= 91*30;
    run(g,1);
    assert.equal(g.runtime.big,place ? 'warning' : 'hit');
  }
});

test('a rider 26 m from the rally point stays in the saddle at the half-second catch-up check', async () => {
  const { bigTick } = await import('../../src/sim/big.ts');
  const { addVehicle, enter } = await import('../../src/sim/vehicles.ts');
  for (const kind of ['horse','pickup'] as const) {
    const g = new Game(config(), { mission: mission({ ...big, steps: [big.steps[0], { ...big.steps[1], after: 13 }] }) });
    put(g,0,[0,0,0]);
    run(g,15);
    assert.equal(g.runtime.big,'warning');
    g.s.time = 720;
    g.s.acts.big!.since = 470;
    put(g,0,[26,0,0]);
    addVehicle(g,kind,[26,0,0]);
    const p = g.s.players[0];
    assert.ok(enter(g,p));
    const before = [...p.position];
    g.events.length = 0;
    bigTick(g);
    assert.equal(p.vehicle,0);
    assert.deepEqual(g.s.vehicles[0].occupants,[p.id]);
    assert.deepEqual(p.position,before);
    assert.ok(!g.events.some(e => e.type === 'brought'));
    g.world.rest();
  }
});
