import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Mission } from '../../src/sim/index.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import { Button as B, type PlayerState, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import { polygon } from '../../src/sim/region.ts';
import { plain, word } from '../../src/client/ui/prompts.ts';
import { arena, building, config, wall } from './arenas.ts';

// What the key does is what the screen shows: src/sim/offers.ts.
const act: Partial<Mission> = { areas: { yard: polygon([[-40, -60], [40, -60], [40, 40], [-40, 40]], 1.5, 3) }, acts: [{ id: 'yard', region: ['yard'], beacon: null, population: [], quiet: true, done: () => false }] };
const world = (mission: Partial<Mission>, players = 1, panels = [wall([38, 1.5, 0], [0.1, 1.5, 2], { health: 1e9 })]) => new Game(config(3, players), { mission: arena({ start: [0, 0, 0], ...act, ...mission }), buildings: [building(...panels)] });
const turn = (g: Game, yaw: number, buttons = 0, id = 0, moveY = 0) => { g.input(id, { seq: g.s.time + 1, moveX: 0, moveY, yaw, pitch: 0, buttons, weaponSlot: 0 }); return g.tick(); };
/** The yaw with which he looks at a place. */
const to = (p: PlayerState, [x, , z]: Vec3) => Math.atan2(p.position[0] - x, p.position[2] - z);
const bell: Vec3 = [0, 1, -1.8];

test('a boat beside a bell: he gets what he looks at, whichever stands first in the list', () => {
  for (const look of ['bell', 'boat'] as const) {
    const g = world({ setup: [{ vehicle: 'glassBoat', at: [0, 0, 3] }], props: [{ id: 'bell', via: 'use', at: bell, repeat: true, says: 'Ring bell', actions: [] }] }), p = g.s.players[0];
    const yaw = look === 'bell' ? 0 : Math.PI;
    turn(g, yaw);
    assert.deepEqual([p.use, p.on], look === 'bell' ? ['work', ['prop', 0]] : ['drive', ['car', 0]], look);
    turn(g, yaw, B.use);
    // He walks along the deck to the wheel.
    for (let i = 0; i < 15 && look === 'boat'; i++) turn(g, yaw);
    assert.equal(p.vehicle, look === 'bell' ? null : 0);
    assert.equal(g.runtime.used('bell'), look === 'bell');
  }
});
test('from the deck of a boat he reaches whoever he faces, near or far, and gets to the wheel when he turns away', () => {
  for (const far of [1.5, 3, 4.5, 6]) {
    const at: Vec3 = [0, 1.2, -far], g = world({ setup: [{ vehicle: 'glassBoat', at: [0, 0, 0] }], props: [{ id: 'him', via: 'use', at, radius: 6.4, work: 1, actions: [] }] }), p = g.s.players[0];
    p.position = [0, 0.5, 0]; p.deck = g.s.vehicles[0].id;
    for (const [yaw, use] of [[0, 'work'], [0.5, 'work'], [-0.5, 'work'], [Math.PI, 'drive'], [2, 'drive']] as const) { turn(g, yaw); assert.equal(p.use, use, `${far} m, ${yaw}`); }
    turn(g, 0); turn(g, 0, B.use);
    assert.equal(p.vehicle, null);
  }
});
test('of two things in the same direction the nearer one, of two beside each other the one he faces', () => {
  const g = world({ props: [
    { id: 'far', via: 'use', at: [0, 1, -1.9], radius: 3, actions: [] }, { id: 'near', via: 'use', at: [0.1, 1, -1], radius: 3, actions: [] },
    { id: 'left', via: 'use', at: [-1.4, 1, 0.3], radius: 3, actions: [] },
  ] }), p = g.s.players[0];
  turn(g, 0); assert.deepEqual(p.on, ['prop', 1]);
  turn(g, to(p, [-1.4, 1, 0.3])); assert.deepEqual(p.on, ['prop', 2]);
});
test('the prompt never says one thing while the key does another: all round, in every direction', () => {
  const props = (): Mission['props'] => [0, 1, 2, 3, 4].map((i) => ({ id: `p${i}`, via: 'use' as const, at: [Math.sin(i * 1.3) * (0.8 + i * 0.25), 1, Math.cos(i * 1.3) * (0.8 + i * 0.25)] as Vec3, actions: [] }));
  for (let k = 0; k < 24; k++) {
    const g = world({ props: props() }), p = g.s.players[0], yaw = (k / 24) * Math.PI * 2 - Math.PI;
    turn(g, yaw);
    const on = p.on; assert.equal(on?.[0], 'prop');
    // What is farther off than his arm waits until he has walked up to it, and nothing else is used on the way.
    turn(g, yaw, B.use); for (let t = 0; t < 40; t++) turn(g, yaw);
    assert.deepEqual(g.s.used, [`p${on![1]}`], `yaw ${yaw.toFixed(2)}`);
  }
});
test('one press does one thing: held on after it, the key goes on to nothing else', () => {
  const g = world({ props: [{ id: 'note', via: 'use', at: [0, 1, -1], actions: [] }, { id: 'crank', via: 'use', at: [0, 1, -1.5], work: 0.5, actions: [] }] });
  for (let t = 0; t < 60; t++) turn(g, 0, B.use);
  assert.deepEqual(g.s.used, ['note']);
  turn(g, 0);
  for (let t = 0; t < 20; t++) turn(g, 0, B.use);
  assert.deepEqual(g.s.used, ['note', 'crank']);
});
test('held work: its ring fills, letting go breaks it off, and what he has hold of stays his although he looks away', () => {
  const g = world({ props: [{ id: 'crank', via: 'use', at: [0, 1, -1.5], work: 2, actions: [] }, { id: 'other', via: 'use', at: [1.6, 1, 0], work: 2, actions: [] }] }), p = g.s.players[0];
  turn(g, 0);
  assert.equal(p.holds, true); assert.equal(p.done, undefined);
  for (let t = 0; t < 30; t++) turn(g, t < 10 ? 0 : -Math.PI / 2, B.use);
  assert.ok(Math.abs(p.done! - 0.5) < 0.05, `${p.done}`);
  assert.deepEqual(p.on, ['prop', 0]);
  assert.equal(g.runtime.work('other'), 0, 'one pair of hands does one thing');
  turn(g, -Math.PI / 2); turn(g, -Math.PI / 2);
  assert.equal(p.done === undefined || p.on![1] === 1, true);
  assert.deepEqual(g.s.used, []);
});
test('what he has hold of goes away in the middle: the same press takes nothing else, whoever took it from him', () => {
  const props: Mission['props'] = [{ id: 'crate', via: 'use', at: [0, 1, -1.5], work: 2, actions: [] }, { id: 'door', via: 'use', at: [0.5, 1, -1.3], work: 0.5, actions: [] }];
  for (const how of ['broken', 'finished by a friend'] as const) {
    const g = world({ props }, 2), [p, q] = g.s.players; q.position = [0.4, 0, 0]; p.position = [-0.4, 0, 0];
    const yaw = to(p, [0, 1, -1.5]);
    const hold = (n: number) => { for (let t = 0; t < n; t++) { g.input(1, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: to(q, [0, 1, -1.5]), pitch: 0, buttons: how === 'broken' ? 0 : B.use, weaponSlot: 0 }); turn(g, yaw, B.use); } };
    turn(g, yaw); assert.deepEqual(p.on, ['prop', 0]);
    if (how === 'broken') { hold(2); g.s.props[0].active = false; hold(60); } else { hold(100); assert.ok(g.runtime.used('crate')); }
    assert.equal(g.runtime.work('door'), 0, `${how}: the held key goes on to the door`); assert.ok(!g.runtime.used('door'), `${how}: the held key opened the door`);
    // Let go and pressed anew he means it.
    turn(g, yaw); for (let t = 0; t < 30; t++) turn(g, yaw, B.use);
    assert.ok(g.runtime.used('door'), `${how}: a new press does nothing, ${p.use} ${p.on} ${g.runtime.work('door')}`);
  }
});
test('pushed half a step away he keeps hold of the same thing: nothing else is taken meanwhile, and back again he goes on', () => {
  const g = world({ props: [{ id: 'crank', via: 'use', at: [0, 1, -1.5], work: 1, actions: [] }, { id: 'other', via: 'use', at: [0, 1, 3], radius: 3, work: 0.3, actions: [] }] }), p = g.s.players[0];
  turn(g, 0); for (let t = 0; t < 10; t++) turn(g, 0, B.use);
  p.position = [0, 0, 1.6]; for (let t = 0; t < 20; t++) turn(g, Math.PI, B.use);
  assert.equal(g.runtime.work('other'), 0); assert.ok(!g.runtime.used('other'));
  p.position = [0, 0, 0]; for (let t = 0; t < 35; t++) turn(g, 0, B.use);
  assert.ok(g.runtime.used('crank')); assert.ok(!g.runtime.used('other'));
});
test('over the back of a chair he reaches the table, over a wall as high as himself he does not', () => {
  for (const [high, gets] of [[0.94, true], [2, false]] as const) {
    const g = world({ props: [{ id: 'cake', via: 'use', at: [0, 0.9, -1.1], actions: [] }] }, 1, [wall([0, high / 2, -0.4], [0.4, high / 2, 0.04], { health: 1e9 })]), p = g.s.players[0];
    turn(g, 0); assert.deepEqual(p.on, gets ? ['prop', 0] : undefined, `${high} m`);
    turn(g, 0, B.use); for (let t = 0; t < 20; t++) turn(g, 0); assert.equal(g.runtime.used('cake'), gets, `${high} m`);
  }
});
test('what lies behind his back is not meant, and nothing is through a wall', () => {
  const g = world({ props: [{ id: 'behind', via: 'use', at: [0, 1, 1.6], actions: [] }] }), p = g.s.players[0];
  turn(g, 0); assert.equal(p.use, null);
  turn(g, Math.PI); assert.equal(p.use, 'work');
  const shut = world({ props: [{ id: 'behind', via: 'use', at: [0, 1, -1.6], actions: [] }] }, 1, [wall([0, 1.5, -1], [2, 1.5, 0.05], { health: 1e9 })]);
  for (let t = 0; t < 6; t++) turn(shut, 0);
  assert.equal(shut.s.players[0].use, null); assert.equal(shut.s.players[0].around, undefined);
});
test('from a few steps away the usable ones have a mark, at most four, and a car nobody may take has none and says why', () => {
  const g = world({ setup: [{ vehicle: 'sedan', at: [0, 0, -12] }], props: Array.from({ length: 7 }, (_, i) => ({ id: `p${i}`, via: i === 6 ? 'shot' as const : 'use' as const, at: [i - 3, 1, -5] as Vec3, actions: [] })) }), p = g.s.players[0];
  for (let t = 0; t < 6; t++) turn(g, 0);
  assert.equal(p.use, null); assert.equal(p.around!.length, 4); assert.ok(!p.around!.some(([, id]) => id === 6));
  const car = world({ setup: [{ vehicle: 'sedan', at: [0, 0, -3.8] }] }), q = car.s.players[0];
  for (let t = 0; t < 6; t++) turn(car, 0);
  assert.deepEqual(q.around, [['car', 0]]);
  for (let t = 0; t < 7; t++) { car.s.counters['shut/0'] = car.s.time + 5; turn(car, 0, t === 6 ? B.use : 0); }
  assert.equal(q.around, undefined); assert.equal(q.vehicle, null); assert.equal(q.no, 'locked');
});
test('a friend on the ground comes before the gun beside him, and both see how far it is', () => {
  const g = world({ weapons: ['pistol'], setup: [{ reward: 'carbine', at: [0, 0, -0.8] }] }, 2), [p, q] = g.s.players;
  q.position = [0.3, 0, -1.6]; q.health = 0; q.stance = 'downed'; g.s.kit[1].bleed = 600;
  turn(g, 0); assert.deepEqual([p.use, p.on], ['help', ['player', 1]]);
  for (let t = 0; t < 21; t++) turn(g, 0, B.use);
  assert.ok(p.done! > 0.4 && p.done === q.done, `${p.done} ${q.done}`); assert.ok(q.bleeds! > 0.9);
  assert.ok(g.s.pickups.length === 1);
});
test('a friend on the ground is meant all round him, unless he squarely faces something else and the friend lies well aside', () => {
  const at = (deg: number, far: number): Vec3 => [-Math.sin(deg * Math.PI / 180) * far, 0, -Math.cos(deg * Math.PI / 180) * far];
  const says = (friend: number, thing: number, far = 1.9, what: 'rifle' | 'door' | 'car' = 'rifle') => {
    const [x, , z] = at(thing, what === 'car' ? 3 : 1.3), g = world(what === 'rifle' ? { weapons: ['pistol'], setup: [{ reward: 'carbine', at: [x, 0.9, z] }] } : what === 'car' ? { setup: [{ vehicle: 'suburban', at: [x, 0, z], yaw: Math.PI / 2 }] }
      : { props: [{ id: 'door', via: 'use', at: [x, 1, z], work: 1, actions: [] }] }, 2);
    const [p, q] = g.s.players;
    p.position = [0, 0, 0]; q.position = at(friend, far); q.health = 0; q.stance = 'downed'; g.s.kit[1].bleed = 600;
    turn(g, 0);
    const said = p.use, on = p.on;
    assert.ok(said === 'help' || said === { rifle: 'take', door: 'work', car: 'drive' }[what], `${what} at ${thing}, friend at ${friend}: ${said}`);
    // And the key does just that.
    turn(g, 0, B.use);
    if (said === 'help') assert.deepEqual(g.s.kit[0].grip, ['player', 1], `friend at ${friend}, ${what} at ${thing}`);
    else assert.notDeepEqual(g.s.kit[0].grip, ['player', 1], `friend at ${friend}, ${what} at ${thing}`);
    return said === 'help' ? on![0] : what;
  };
  // Over his shoulder he still sees him, lower down in the picture: he presses for his friend and gets a gun.
  for (const what of ['rifle', 'door'] as const) for (const friend of [115, 130, -115, -130]) assert.equal(says(friend, 60, 1.9, what), 'player', `${what}, friend at ${friend}`);
  // He looks straight at the thing, and the friend lies beside or behind him: he means the thing.
  for (const what of ['rifle', 'door'] as const) for (const friend of [75, 100, 180, -75, -100]) for (const thing of [0, 10, -10]) assert.equal(says(friend, thing, 1.9, what), what, `${what} at ${thing}, friend at ${friend}`);
  // In doubt the friend: both in front of him.
  for (const what of ['rifle', 'door', 'car'] as const) for (const friend of [0, 25, 40, -40]) assert.equal(says(friend, 0, 1.9, what), 'player', `${what} ahead, friend at ${friend}`);
  // A car fills half the view: it is meant before him only when he lies behind.
  assert.equal(says(90, 0, 1.9, 'car'), 'player');
  assert.equal(says(180, 0, 1.9, 'car'), 'car');
});
test('turning past a friend on the ground the prompt changes over once and does not flicker', () => {
  const g = world({ weapons: ['pistol'], setup: [{ reward: 'carbine', at: [0, 0.9, -1.3] }] }, 2), [p, q] = g.s.players;
  p.position = [0, 0, 0]; q.position = [1.9, 0, 0]; q.health = 0; q.stance = 'downed'; g.s.kit[1].bleed = 6000;
  const said: string[] = [];
  // From the friend to the rifle, with a hand that shakes by a degree and a half.
  for (let t = 0; t <= 180; t++) { turn(g, -Math.PI / 2 + (t / 180) * Math.PI / 2 + (t % 2 ? 0.026 : 0)); if (p.use !== said.at(-1)) said.push(p.use!); }
  assert.deepEqual(said, ['help', 'take']);
});
test('it all goes over the wire', () => {
  const g = world({ props: [{ id: 'crank', via: 'use', at: [0, 1, -1.5], work: 2, actions: [] }, { id: 'b', via: 'use', at: [0, 1, -6], actions: [] }] });
  let snapshot!: Snapshot; const sent = () => { const wire = new WorldFrame(); wire.update(snapshot); return new SnapshotDecoder(1).decode(new SnapshotEncoder(1).encode(wire, { budget: 8192, stamp: 0, events: [], ref: [0, 0, 0], echo: { held: 0, stamp: 0 }, tolerance: new Float32Array(0) }))!.players[0]; };
  for (let t = 0; t < 30; t++) { ({ snapshot } = turn(g, 0, B.use)); if (t === 4) { assert.deepEqual(snapshot.players[0].nears, [0, -1.5]); assert.deepEqual(sent().nears, [0, -1.5], 'on his way to it, and his own machine knows'); } }
  const wire = new WorldFrame(); wire.update(snapshot);
  const back = new SnapshotDecoder(1).decode(new SnapshotEncoder(1).encode(wire, { budget: 8192, stamp: 0, events: [], ref: [0, 0, 0], echo: { held: 0, stamp: 0 }, tolerance: new Float32Array(0) }))!.players[0], p = snapshot.players[0];
  assert.deepEqual([back.on, back.holds, back.around], [p.on, true, p.around]); assert.ok(p.around!.length === 2 && Math.abs(back.done! - p.done!) < 0.02);
});
test('the words: what the ring says already is left out, and there is always one', () => {
  assert.equal(plain('Hold: lift the bar'), 'Lift bar'); assert.equal(plain('Hold to pry'), 'Pry'); assert.equal(plain(undefined), 'Use'); assert.equal(plain('Hold the buzzer'), 'Hold buzzer');
  const g = world({ setup: [{ vehicle: 'horse', at: [0, 0, -1.6] }] }), p = g.s.players[0];
  const { snapshot } = turn(g, 0); assert.equal(word(p, snapshot, undefined), 'Ride');
  // One sits on a bike and not in it.
  for (const [vehicle, on, off] of [['dirtBike', 'Get on', 'Get off'], ['pickup', 'Get in', 'Get out']] as const) {
    const g = world({ setup: [{ vehicle, at: [0, 0, -2.6] }] }), p = g.s.players[0];
    p.position = [vehicle === 'pickup' ? -1.9 : -1.2, 0, -2.6];
    assert.equal(word(p, turn(g, -Math.PI / 2).snapshot, undefined), on);
    for (let t = 0; t < 90 && p.vehicle === null; t++) turn(g, -Math.PI / 2, t ? 0 : B.use);
    assert.equal(word(p, turn(g, 0).snapshot, undefined), off, vehicle);
  }
});
test('whoever lies thrown off his feet is offered nothing and sees no marks, and has it all again when he stands', () => {
  for (const what of ['bell', 'bike', 'friend'] as const) {
    const g = world({ setup: what === 'bike' ? [{ vehicle: 'dirtBike', at: [0, 0, -1.4] }] : [], props: [{ id: 'bell', via: 'use', at: [0, 1, what === 'bell' ? -1.5 : -5], repeat: true, actions: [] }] }, what === 'friend' ? 2 : 1), p = g.s.players[0];
    if (what === 'friend') Object.assign(g.s.players[1], { position: [0, 0, -1.4], health: 0, stance: 'downed' }), g.s.kit[1].bleed = 600;
    for (let t = 0; t < 6; t++) turn(g, 0);
    const use = p.use; assert.ok(use && p.around?.length, what);
    p.floored = 26;
    let lay = 0;
    // He tries it all the same, over and over, and stops a while before he stands: a press just before counts, as anywhere.
    for (let t = 0; p.floored; t++) { turn(g, 0, t % 6 < 3 && p.floored > 12 ? B.use : 0); if (p.floored) { lay++; assert.equal(g.runtime.used('bell'), false); assert.deepEqual([p.use, p.on, p.done, p.no], [null, undefined, undefined, undefined], what); if (t > 5) assert.equal(p.around, undefined, what); } }
    assert.ok(lay > 15);
    for (let t = 0; t < 12; t++) turn(g, 0);
    assert.equal(p.use, use, what);
  }
});
test('knocked down beside the friend he was helping up, he helps nobody while he lies there', () => {
  const g = world({}, 2), [p, q] = g.s.players;
  Object.assign(q, { position: [0, 0, -1.4], health: 0, stance: 'downed' }); g.s.kit[1].bleed = 600;
  for (let t = 0; t < 12; t++) turn(g, 0, B.use);
  assert.ok(p.done! > 0.1);
  p.floored = 26; for (let t = 0; t < 20; t++) turn(g, 0, B.use);
  assert.ok(p.floored && !g.s.kit[1].rescue, 'his ring goes on filling');
  for (let t = 0; t < 70; t++) turn(g, 0, B.use);
  assert.notEqual(q.stance, 'downed');
});
test('a bike that is broken for good is offered from no side, has no mark, and says why', () => {
  for (const [x, z] of [[1.2, 0], [-1.2, 0], [0, 1.7], [0, -1.7], [0.9, 1.3]]) {
    const g = world({ setup: [{ vehicle: 'dirtBike', at: [0, 0, 0] }] }), p = g.s.players[0], look = Math.atan2(x, z);
    p.position = [x, 0, z]; for (let t = 0; t < 6; t++) turn(g, look);
    assert.equal(p.use, 'drive');
    g.s.vehicles[0].health = 0;
    for (let t = 0; t < 40; t++) { turn(g, look, t === 20 ? B.use : 0); assert.notEqual(p.use, 'drive', `${x}, ${z}`); if (t > 5) assert.equal(p.around, undefined); if (t === 21) assert.equal(p.no, 'wreck', `${x}, ${z}`); }
    assert.equal(p.vehicle, null);
  }
});

test('alone on the ground he sees how long he has, and whoever begins in time and goes on gets up', () => {
  const g = world({}), p = g.s.players[0], k = g.s.kit[0];
  const fall = () => { p.health = 0; p.stance = 'downed'; k.bleed = k.self ? 240 : 60; };
  fall(); turn(g, 0); turn(g, 0);
  const seen = [p.bleeds!]; assert.ok(seen[0] > 0.95 && p.use === 'help');
  while (k.bleed > 12) { turn(g, 0); assert.ok(p.bleeds! < seen.at(-1)!); seen.push(p.bleeds!); }
  assert.ok(seen.at(-1)! < 0.12 && seen.length > 90);
  // Four tenths of a second before it is over.
  for (let t = 0; t < 70 && !p.health; t++) turn(g, 0, B.use);
  assert.equal(p.health, 57); assert.equal(p.bleeds, undefined);
  // The second time nobody comes, and no ring pretends that there is something to do.
  fall(); turn(g, 0); assert.deepEqual([p.use, p.bleeds], [null, undefined]);
});
test('letting go of it, the time runs on', () => {
  const g = world({}), p = g.s.players[0], k = g.s.kit[0];
  p.health = 0; p.stance = 'downed'; k.bleed = 240; turn(g, 0);
  for (let t = 0; t < 30; t++) turn(g, 0, B.use);
  const left = k.bleed; assert.ok(left > 110);
  for (let t = 0; t < 30; t++) turn(g, 0); assert.equal(k.bleed, left - 30);
});
test('a box that gives nothing says why to whoever tries the key at it, and to nobody else', () => {
  const g = world({ supplies: 'army' }, 2), p = g.s.players[0], k = g.s.kit[0];
  g.s.players[1].position = [20, 0, 20];
  const box = (reward: 'ammo' | 'heal', at: Vec3 = [0, 0, -1]) => { g.s.pickups = [{ reward, position: at }]; }, tries = () => { turn(g, 0); assert.equal(p.no, undefined, 'said unasked'); turn(g, 0, B.use); const no = p.no; for (let t = 0; t < 50; t++) turn(g, 0); assert.equal(p.no, undefined); return no; };
  box('heal'); assert.equal(tries(), 'well');
  p.reserve = 0; box('ammo'); turn(g, 0);
  assert.ok(p.reserve > 0 && g.s.pickups[0].had?.includes(0)); assert.equal(tries(), 'empty');
  p.reserve = 200; k.spare = k.spare.map(() => 200); box('ammo'); assert.equal(tries(), 'full');
  box('ammo', [0, 0, -6]); assert.equal(tries(), undefined);
});
test('half a step too far he takes the step himself; where he may not, it is said, and a whole room further off nothing is', () => {
  const g = world({ props: [{ id: 'bell', via: 'use', at: bell, radius: 2, repeat: true, actions: [] }] }), p = g.s.players[0], k = g.s.kit[0];
  // A shot just now: nobody is made to walk anywhere, and the word is there as before.
  const tries = (z: number, yaw = 0) => { p.position = [0, 0, z]; p.velocity = [0, 0, 0]; delete k.no; delete k.goes; delete p.nears; turn(g, yaw); k.fireTick = g.s.time; turn(g, yaw, B.use); const said = p.no; for (let i = 0; i < 12; i++) turn(g, yaw); return said; };
  assert.equal(tries(0.6), 'far'); assert.equal(tries(3), undefined); assert.equal(tries(0.6, 1.5), undefined, 'he looks past it');
  p.position = [0, 0, 0.6]; turn(g, 0); k.fireTick = g.s.time; turn(g, 0, B.use); turn(g, 0); assert.equal(p.no, 'far');
  p.position = [0, 0, -0.4]; turn(g, 0); assert.ok(p.use && !p.no);
  g.s.props[0].active = false; turn(g, 0); assert.equal(p.no, undefined, 'nothing is too far any more');
  // Nobody fights: from there he goes, and it rings when he is at it. With his own stick he goes elsewhere, and it has not rung from out there.
  for (const back of [false, true]) {
    const g = world({ props: [{ id: 'bell', via: 'use', at: bell, radius: 2, repeat: true, actions: [] }] }), p = g.s.players[0]; p.position = [0, 0, 0.6]; turn(g, 0); turn(g, 0, B.use);
    for (let i = 0; i < 50; i++) { assert.equal(p.no, undefined); turn(g, 0, 0, 0, back ? -1 : 0); }
    assert.equal(g.runtime.used('bell'), !back); assert.ok(back || Math.hypot(p.position[0] - bell[0], p.position[2] - bell[2]) < 0.8);
  }
});
test('what wants to be held he also gets from a step too far, as long as he keeps the key down', () => {
  for (const keeps of [true, false]) {
    const g = world({ props: [{ id: 'jack', via: 'use', at: bell, radius: 2, work: 1, actions: [] }] }), p = g.s.players[0]; p.position = [0, 0, 0.6]; turn(g, 0);
    for (let i = 0; i < 100; i++) turn(g, 0, keeps || i < 3 ? B.use : 0);
    assert.equal(g.runtime.used('jack'), keeps); assert.ok(keeps || p.position[2] > 0.2, `he goes on by himself, ${p.position[2]}`);
  }
});
test('a friend two and a third metres off is helped, and the rifle beside him is not taken instead', () => {
  const g = world({ setup: [{ reward: 'huntingRifle', at: [0.5, 0, -1.6] }] }, 2), [p, q] = g.s.players;
  p.position = [0, 0, 0]; q.position = [0, 0, -2.33]; Object.assign(q, { health: 0, stance: 'downed' }); g.s.kit[1].bleed = 600;
  turn(g, 0); assert.deepEqual([p.use, p.on], ['help', ['player', q.id]]);
});
test('a bag beside his foot answers only to who looks at it', () => {
  const g = world({ setup: [{ reward: 'heal', at: [1, 0, 0] }] }), p = g.s.players[0];
  p.position = [0, 0, 0]; turn(g, 0); turn(g, 0, B.use); turn(g, 0); assert.equal(p.no, undefined);
  turn(g, to(p, [1, 0, 0])); turn(g, to(p, [1, 0, 0]), B.use); turn(g, to(p, [1, 0, 0])); assert.equal(p.no, 'well');
});
test('half a step too soon is soon enough: a press on the run counts a quarter of a second, and not a whole one', () => {
  for (const [ahead, gets] of [[0.25, true], [2.5, false]] as const) {
    const g = world({ props: [{ id: 'bell', via: 'use', at: [0, 1, -8], repeat: true, actions: [] }] }), p = g.s.players[0];
    let t = 0;
    while (p.position[2] > -6.02 + ahead && t++ < 200) { turn(g, 0, 0, 0, 1); assert.equal(p.use, null); }
    turn(g, 0, B.use, 0, 1);
    for (let i = 0; i < 40; i++) turn(g, 0, 0, 0, 1);
    assert.equal(g.runtime.used('bell'), gets, `${ahead} m before`);
  }
});

test('one above the other: what his look goes through, and not always the same of the two', () => {
  // A shelf and what stands under it, the same way and as far. Only the height of his look tells them apart.
  const g = world({ props: [{ id: 'low', via: 'use', at: [0, 0.4, -1.6], radius: 3, actions: [] }, { id: 'high', via: 'use', at: [0, 1.7, -1.6], radius: 3, actions: [] }] }), p = g.s.players[0];
  for (const [pitch, on] of [[0.05, 1], [-0.62, 0], [0.05, 1], [-0.62, 0]] as const) {
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch, buttons: 0, weaponSlot: 0 }); g.tick();
    assert.deepEqual(p.on, ['prop', on], `pitch ${pitch}`);
  }
});

test('what lies on a car comes before the car, from both sides of it, and without it the car', () => {
  for (let k = 0; k < 6; k++) {
    const g = world({ setup: [{ vehicle: 'pickup', at: [0, 0, -12] }], props: [{ id: 'blanket', via: 'use', at: [0, 1, -12], radius: 2.6, actions: [] }] }), p = g.s.players[0];
    p.position = [k % 2 ? 1.7 : -1.7, p.position[1], -13 + (k >> 1)]; p.velocity = [0, 0, 0];
    turn(g, to(p, [0, 1, -12]));
    assert.deepEqual(p.on, ['prop', 0], `from ${k}`);
    // Once it is taken the key means the car again.
    g.s.props[0].active = false; turn(g, to(p, [0, 1, -12]));
    assert.deepEqual(p.on, ['car', 0]);
  }
});

test('at the hood of a truck the key means the hood, at its door the seat', () => {
  // As in mission 2: the engine boils, and he runs up to it from the front corner, not looking straight at it.
  const g = world({ setup: [{ vehicle: 'pickup', at: [0, 0, -12] }], props: [{ id: 'hood', via: 'use', at: [0, 1.1, -14], radius: 2.6, work: 2, actions: [] }] }), p = g.s.players[0];
  const stand = (x: number, z: number, yaw: number) => { p.position = [x, p.position[1], z]; p.velocity = [0, 0, 0]; turn(g, yaw); return p.on; };
  for (const [x, z] of [[1.5, -14.2], [-1.5, -14.2], [1.4, -13.6], [0.5, -15.1]]) assert.deepEqual(stand(x, z, to({ position: [x, 0, z] } as PlayerState, [x * 0.35, 1, -14 + (z + 14) * 0.3])), ['prop', 0], `${x} ${z}`);
  for (const x of [1.6, -1.6]) assert.deepEqual(stand(x, -11.6, x > 0 ? Math.PI / 2 : -Math.PI / 2), ['car', 0], `door ${x}`);
});
test('between two cars he walks to the door of the one he looks at, and on the way the screen offers nothing', () => {
  for (const side of [-1, 1]) {
    // The other one is nearer.
    const g = world({ setup: [{ vehicle: 'sedan', at: [side * 2.6, 0, 0] }, { vehicle: 'sedan', at: [side * -2.3, 0, 0] }] }), p = g.s.players[0], yaw = to(p, [side * 2.6, 0, 0]);
    turn(g, yaw); assert.deepEqual([p.use, p.on], ['drive', ['car', 0]]);
    turn(g, yaw, B.use); if (p.vehicle === null) assert.equal(p.boards?.car, 0);
    for (let t = 0; t < 180 && p.vehicle === null; t++) { turn(g, yaw, t < 4 ? B.use : 0); if (p.boards) assert.deepEqual([p.use, p.around, p.no], [null, undefined, undefined]); }
    assert.equal(p.vehicle, 0);
  }
});
test('the key on his way to a door changes nothing, and whoever walks away has let it be for good', () => {
  const g = world({ setup: [{ vehicle: 'bus', at: [-3, 0, 0] }] }), p = g.s.players[0], yaw = to(p, [-3, 0, 0]);
  p.position = [-5.4, 0, 0]; const back = to(p, [-3, 0, 0]);
  turn(g, back); assert.equal(p.use, 'drive', String(yaw));
  turn(g, back, B.use); assert.ok(p.boards, 'round it to the other side');
  for (let t = 0; t < 4; t++) turn(g, back);
  turn(g, back, B.use); assert.ok(p.boards, 'he goes on to the door');
  for (let t = 0; t < 14; t++) turn(g, back);
  turn(g, back, B.use); assert.ok(p.boards, 'and after the third press as well');
  turn(g, back, B.aim); assert.equal(p.boards, undefined, 'he wants his hands');
  for (let t = 0; t < 30; t++) { turn(g, back); assert.equal(p.boards, undefined, `${t}: the same press starts it again`); }
  assert.equal(p.vehicle, null);
});
test('at the wheel of what does not run the pedal says so, and only as long as he tries', () => {
  const g = world({ setup: [{ vehicle: 'pickup', at: [-1.7, 0, 0], tag: 'dead' }, { throttle: 'dead', enabled: false }] }), p = g.s.players[0], yaw = to(p, [-1.7, 0, 0]);
  turn(g, yaw); turn(g, yaw, B.use);
  for (let t = 0; t < 150 && (p.vehicle === null || g.s.vehicles[0].settles); t++) turn(g, yaw);
  assert.equal(p.vehicle, 0); assert.equal(p.no, undefined);
  turn(g, yaw, 0, 0, 1); assert.equal(p.no, 'dead');
  for (let t = 0; t < 40; t++) turn(g, yaw);
  assert.equal(p.no, undefined);
  // It runs again: at once there is nothing to say.
  turn(g, yaw, 0, 0, 1); g.runtime.act({ throttle: 'dead', enabled: true }); turn(g, yaw, 0, 0, 1);
  assert.equal(p.no, undefined);
  for (let t = 0; t < 30; t++) turn(g, yaw, 0, 0, 1);
  assert.ok(Math.abs(g.s.vehicles[0].speed) > 2);
});
test('a shut door that belongs to no house says so on both its halves, one that stands open and a mere board say nothing', () => {
  const pair = [-0.6, 0.6].map((x) => ({ at: [x, 1.08, 0] as Vec3, half: [0.59, 1.08, 0.06] as Vec3, look: 'wood' as const }));
  const at: Vec3 = [0, 0, -1.2], leaf = { at: [0.6, 1.05, 0] as Vec3, half: [0.6, 1.05, 0.05] as Vec3 };
  const pieces = { shut: { id: 'd', at, shut: true as const, keys: [], blocks: pair }, hinge: { id: 'd', at: [-0.6, 0, -1.2] as Vec3, hinge: -1.7, keys: [], blocks: [leaf] }, board: { id: 'd', at, keys: [], blocks: pair } };
  for (const [kind, halves, says] of [['shut', [-0.5, 0.5], 'locked'], ['hinge', [0], 'locked'], ['board', [-0.5, 0.5], undefined]] as const) for (const x of halves) {
    const g = world({ course: { pieces: [pieces[kind]] } }), p = g.s.players[0]; p.position = [x, 0, 0];
    turn(g, 0); assert.equal(p.no, undefined);
    turn(g, 0, B.use); assert.equal(p.no, says, `${kind} at ${x}`);
    // With his back to it he has not meant it.
    const h = world({ course: { pieces: [pieces[kind]] } }), q = h.s.players[0]; q.position = [x, 0, 0];
    turn(h, Math.PI, B.use); assert.equal(q.no, undefined);
  }
  const g = world({ course: { pieces: [pieces.hinge] } }), p = g.s.players[0];
  g.s.course!.opens = [[0, 1]];
  for (let k = -4; k <= 4; k++) { turn(g, k * 0.1); turn(g, k * 0.1, B.use); assert.equal(p.no, undefined, `open, ${k}`); }
});
test('a vehicle that a mission keeps shut says why: locked, or that it does not run', () => {
  for (const [setup, says] of [[[], 'locked'], [[{ throttle: 'car', enabled: false }], 'dead']] as const) {
    const g = world({ setup: [{ vehicle: 'pickup', at: [-1.9, 0, 0], tag: 'car' }, ...setup] }), p = g.s.players[0], yaw = to(p, [-1.9, 0, 0]);
    const shut = () => { g.s.counters['shut/' + g.s.vehicles[0].id] = g.s.time + 2; };
    shut(); turn(g, yaw); shut(); assert.equal(p.use, null); assert.equal(p.no, undefined);
    turn(g, yaw, B.use); assert.equal(p.no, says); assert.equal(p.vehicle, null);
    for (let t = 0; t < 40; t++) { shut(); turn(g, yaw); }
    assert.equal(p.no, undefined);
  }
});
test('with the key held he walks up to what he works at, until his hands reach it, and stands still there', () => {
  const crate = { id: 'crate', via: 'use' as const, at: [0, 0.8, -2] as Vec3, radius: 2.4, work: 3, actions: [] }, far = (p: PlayerState) => Math.hypot(p.position[0], p.position[2] + 2);
  for (const yaw of [0, 0.5, -0.5]) {
    const g = world({ props: [crate] }), p = g.s.players[0]; turn(g, yaw); assert.deepEqual(p.on, ['prop', 0]);
    let most = 0; for (let i = 0; i < 40; i++) { const was = far(p); turn(g, yaw, B.use); most = Math.max(most, was - far(p)); assert.ok(far(p) < was + 0.02, 'never away from it'); }
    assert.ok(far(p) < 0.72 && far(p) > 0.5, `${yaw}: ${far(p).toFixed(2)} m from it after 1.3 s`); assert.ok(most < 0.09, `${(most * 30).toFixed(1)} m/s`);
    const at = [...p.position]; for (let i = 0; i < 20; i++) turn(g, yaw, B.use); assert.ok(Math.hypot(at[0] - p.position[0], at[2] - p.position[2]) < 0.05, 'there he stands'); assert.ok(g.runtime.work('crate') > 0.5, 'and the work goes on all the while');
  }
});
test('the stick, letting go, a drop or a wall: none of them has him walk by himself', () => {
  const crate = { id: 'crate', via: 'use' as const, at: [0, 0.8, -2] as Vec3, radius: 2.4, work: 3, actions: [] };
  // Back with the stick, as he wants it.
  let g = world({ props: [crate] }), p = g.s.players[0]; turn(g, 0); for (let i = 0; i < 6; i++) turn(g, 0, B.use, 0, -1); assert.ok(p.position[2] > 0.1, `${p.position[2]}`);
  g = world({ props: [crate] }); p = g.s.players[0]; turn(g, 0); for (let i = 0; i < 8; i++) turn(g, 0, B.use); turn(g, 0); assert.equal(p.nears, undefined); const z = p.position[2]; for (let i = 0; i < 15; i++) turn(g, 0); assert.ok(z - p.position[2] < 0.15, 'he does not walk on');
  // Against a low wall he stops trying, and goes on working over it.
  g = world({ props: [{ ...crate, at: [0, 1.2, -2] }] }, 1, [wall([0, 0.4, -1], [2, 0.4, 0.1], { health: 1e9 })]); p = g.s.players[0]; turn(g, 0); for (let i = 0; i < 60; i++) turn(g, 0, B.use); assert.equal(p.nears, undefined, 'he pushes against the wall for ever'); assert.ok(g.runtime.work('crate') > 0.5);
});
test('nobody falls because he holds a key: he stays on a deck that ends just before the thing, and on a beam', () => {
  const walks = (solid: ReturnType<typeof wall>[]) => {
    const g = world({ start: [0, 1, 0], props: [{ id: 'drum', via: 'use', at: [0, 1.8, -2], radius: 2.6, work: 3, actions: [] }] }, 1, solid), p = g.s.players[0]; p.position = [0, 1, 0]; p.velocity = [0, 0, 0];
    turn(g, 0); let least = Infinity; for (let i = 0; i < 60; i++) { turn(g, 0, B.use); least = Math.min(least, p.position[1]); }
    assert.ok(g.runtime.work('drum') > 0.5, `he does not even work at it: ${JSON.stringify([p.position, p.on, p.no])}`); return { least, far: -p.position[2] };
  };
  const hard = { health: 1e9 }, deck = (half: number, to: number) => wall([0, 0.5, (to - 1) / -2], [half, 0.5, (to + 1) / 2], hard);
  // The same deck without an end, so that it is the end that keeps him.
  assert.ok(walks([deck(2, 4)]).far > 1.2, 'on a whole deck he walks up to it');
  let r = walks([deck(2, 1.3)]); assert.ok(r.least > 0.95, `over the end, ${r.least.toFixed(2)}`);
  // Mission 7: on a beam 25 cm wide, and the corner of something before the thing turns him aside.
  r = walks([deck(0.13, 4), wall([-0.35, 1.5, -1.3], [0.2, 0.5, 0.2], hard)]); assert.ok(r.least > 0.95, `off the beam, ${r.least.toFixed(2)}`);
});
const button = { id: 'button', via: 'use' as const, at: [0, 1, -2] as Vec3, radius: 2.4, actions: [] };
/** One short press at a button two metres off, and then what `then` does with his keys: in which tick it is done, and how far from it he is. */
function presses(more: Partial<Mission> = {}, then: (g: Game, t: number) => [buttons: number, forward: number] = () => [0, 0], solid?: ReturnType<typeof wall>[], before?: (g: Game) => void) {
  const g = world({ props: [button], ...more }, 1, solid), p = g.s.players[0]; turn(g, 0); before?.(g); assert.deepEqual(p.on, ['prop', 0]);
  let touched = 0; for (let t = 0; t < 90; t++) {
    const [buttons, forward] = t < 2 ? [B.use, 0] : then(g, t), e = turn(g, 0, buttons, 0, forward).events.filter((e) => e.type === 'touch');
    touched += e.length; if (g.runtime.used('button')) { const far = Math.hypot(p.position[0], p.position[2] + 2); for (let i = 0; i < 20; i++) touched += turn(g, 0).events.filter((e) => e.type === 'touch').length; assert.equal(touched, 1, 'once'); assert.equal(p.nears, undefined); return { t, far }; }
  }
  assert.fail('the press is lost');
}
test('one press at something farther off than his arm: he walks up to it without the key, and it waits for him', () => {
  const r = presses(); assert.ok(r.far < 0.76 && r.t > 10 && r.t < 36, JSON.stringify(r));
  // Standing before it there is nothing to wait for.
  const g = world({ props: [{ ...button, at: [0, 1, -0.7] }] }); turn(g, 0); turn(g, 0, B.use); assert.ok(g.runtime.used('button'));
});
test('the press is never lost: the stick, a second press, a wall or an edge, and it is done where he stands', () => {
  let r = presses({}, () => [0, -1]); assert.ok(r.t < 5, `he goes back, ${JSON.stringify(r)}`);
  r = presses({}, () => [0, 1]); assert.ok(r.far < 0.8, `by his own stick, ${JSON.stringify(r)}`);
  r = presses({}, (_, t) => [t === 6 ? B.use : 0, 0]); assert.equal(r.t, 6);
  r = presses({}, undefined, [wall([0, 0.4, -1], [2, 0.4, 0.1], { health: 1e9 })]); assert.ok(r.t < 25, JSON.stringify(r));
  // Along a slanting one he slides, and comes a little nearer all the time: round the pile of timber in 7 that took him two seconds.
  const slow = [0.1, 0.15, 0.2, 0.3, 0.4, 0.6, 0.8].map((yaw) => presses({}, undefined, [wall([0, 0.4, -1], [2, 0.4, 0.1], { health: 1e9, yaw })]).t); assert.ok(Math.max(...slow) < 36, slow.join());
});
test('in a fight nobody is held up: with an enemy within six metres or a shot in the last two seconds it is done at once', () => {
  const shot = (ago: number) => (g: Game) => { for (let i = 0; i < 90; i++) turn(g, 0); g.s.kit[0].fireTick = g.s.time - ago; };
  let r = presses({}, undefined, undefined, shot(50)); assert.equal(r.t, 0);
  r = presses({}, undefined, undefined, shot(70)); assert.ok(r.t > 10);
  // Behind him, so that nobody stands between him and the button: five metres off one is an enemy, nine metres off he is not yet, and who sits and suspects nothing never is.
  const man = (z: number, pose?: 'sit') => (g: Game) => g.runtime.act({ spawn: { unit: 'levy', at: [0, 0, z], count: 1, fixed: true, stays: true, ...(pose && { pose, wakes: 'hurt' as const }) } });
  assert.equal(presses({}, undefined, undefined, man(5)).t, 0); assert.ok(presses({}, undefined, undefined, man(5, 'sit')).t > 5);
  // And if it begins on the way, then there and then.
  r = presses({}, (g, t) => { if (t === 5) g.s.kit[0].fireTick = g.s.time; return [0, 0]; }); assert.ok(r.t <= 6, JSON.stringify(r));
});
test('what rolls on while he walks up to it he goes after, and not to where it was', () => {
  const g = world({ props: [{ id: 'drum', via: 'use', at: [0, 0.8, -1.8], radius: 2.6, work: 5, actions: [] }] }), p = g.s.players[0], drum = g.s.props[0]; turn(g, 0);
  for (let i = 0; i < 60; i++) { if (i < 25) drum.position = [drum.position[0] + 0.03, 0.8, -1.8]; turn(g, 0, B.use); }
  const far = Math.hypot(p.position[0] - drum.position[0], p.position[2] - drum.position[2]); assert.ok(far < 0.72, `${far.toFixed(2)} m from it`);
});
test('a gun on the ground he walks up to as well: once, also when the one before it on the list is taken meanwhile, and not at all when somebody else was faster', () => {
  const lies = (after?: (g: Game, t: number) => void) => {
    const g = world({}), p = g.s.players[0]; g.s.pickups.push({ reward: 'revolver', position: [0, 0, 40] }, { reward: 'crossbow', position: [0, 0.02, -1.8] }); turn(g, 0); turn(g, 0); assert.deepEqual(p.on, ['pickup', 1]);
    for (let t = 0; t < 60; t++) { after?.(g, t); turn(g, 0, t ? 0 : B.use); if (g.s.kit[0].guns.includes('crossbow')) return { g, t, far: Math.hypot(p.position[0], p.position[2] + 1.8) }; }
    return { g, t: -1, far: Math.hypot(p.position[0], p.position[2] + 1.8) };
  };
  let r = lies(); assert.ok(r.far < 0.78 && r.t > 5 && r.t < 36, `${r.far.toFixed(2)} m, tick ${r.t}`); assert.equal(r.g.s.pickups.length, 1);
  r = lies((g, t) => { if (t === 4) g.s.pickups.splice(0, 1); }); assert.ok(r.t > 5 && r.far < 0.78, `tick ${r.t}`); assert.equal(r.g.s.pickups.length, 0);
  r = lies((g, t) => { if (t === 4) g.s.pickups.splice(1, 1); }); assert.equal(r.t, -1); assert.equal(r.g.s.players[0].nears, undefined, 'he still goes there'); assert.equal(r.g.s.pickups.length, 1);
  r = lies((g, t) => { if (!t) g.s.kit[0].fireTick = g.s.time; }); assert.equal(r.t, 0, 'in a fight at once');
});
test('a horse is no car: a dead one is not "Wrecked", one that is held is not "Locked", and one that the mission leads does not say that it won’t start', () => {
  const at: Vec3 = [-1.5, 0, 0], beside = { vehicle: 'horse' as const, at, tag: 'mare' };
  const g = world({ setup: [beside] }), p = g.s.players[0], yaw = to(p, [-1.5, 0, 0]);
  g.s.vehicles[0].health = 0; turn(g, yaw);
  for (let t = 0; t < 20; t++) { turn(g, yaw, t === 1 ? B.use : 0); assert.ok(p.use !== 'drive' && p.no === undefined, `${t}: ${p.use} ${p.no}`); }
  // Held by the mission, as in 15 before the ride.
  const f = world({ setup: [beside] }), r = f.s.players[0]; f.s.counters['shut/' + f.s.vehicles[0].id] = 1e9; turn(f, yaw);
  for (let t = 0; t < 20; t++) { turn(f, yaw, t === 1 ? B.use : 0); assert.ok(r.use !== 'drive' && r.no === undefined && r.vehicle === null, `held, ${t}: ${r.use} ${r.no}`); }
  const h = world({ setup: [beside, { throttle: 'mare', enabled: false }] }), q = h.s.players[0];
  turn(h, yaw); turn(h, yaw, B.use);
  for (let t = 0; t < 150 && (q.vehicle === null || h.s.vehicles[0].settles); t++) turn(h, yaw);
  assert.equal(q.vehicle, 0);
  for (let t = 0; t < 10; t++) { turn(h, yaw, 0, 0, 1); assert.equal(q.no, undefined, 'W on a horse that goes its own way'); }
});
