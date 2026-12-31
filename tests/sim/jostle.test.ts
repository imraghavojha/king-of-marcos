// Who pushes a player, how far, and what it leaves him.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Button as B, type BodyEvent, type InputFrame } from '../../src/shared/types.ts';
import { reels } from '../../src/shared/gait.ts';
import { Game } from '../../src/sim/index.ts';
import { explode } from '../../src/sim/combat.ts';
import { gives, jostle, lasts, shove, spareHim } from '../../src/sim/jostle.ts';
import { arena, building, config, wall } from './arenas.ts';

/** A game with somebody at 0, 0 who looks along -z, and whoever else there is. */
function yard(setup: object[] = [], n = 1, panels: ReturnType<typeof wall>[] = []) {
  const g = new Game(config(3, n), { mission: arena({ setup: setup as never }), buildings: panels.length ? [building(...panels)] : [] });
  g.s.players.forEach((p, i) => { p.position = [i * 6, 0, 0]; });
  g.tick();
  return g;
}
let seq = 10;
function run(g: Game, ticks: number, keys: (t: number, i: number) => Partial<InputFrame> = () => ({}), each: (t: number) => void = () => {}) {
  const told: BodyEvent[] = [];
  for (let t = 0; t < ticks; t++) {
    g.s.players.forEach((_, i) => g.input(i, { seq: ++seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...keys(t, i) }));
    each(t);
    for (const e of g.tick().events) if (e.type === 'body' && e.player) told.push(structuredClone(e));
  }
  return told;
}
const far = (g: Game, i = 0, from = [0, 0]) => Math.hypot(g.s.players[i].position[0] - from[0], g.s.players[i].position[2] - from[1]);

test('mass and speed decide: a light push is half a step, a heavy one at most two, and none lasts longer than 0.4 s', () => {
  for (const [speed, least, most] of [[2, 0.2, 0.45], [3.5, 0.55, 1], [5.5, 0.95, 1.06], [30, 0.95, 1.06]]) {
    const g = yard(); run(g, 2);
    assert.ok(jostle(g, g.s.players[0], { x: speed, z: 0, cause: 'body' }));
    let reeling = 0; run(g, 40, undefined, () => { if (g.s.players[0].motion?.thrown) reeling++; });
    assert.ok(far(g) > least && far(g) < most, `${speed} m/s: ${far(g).toFixed(2)} m`); assert.ok(reeling <= 12, `${reeling}`);
  }
  assert.ok(gives(560, 5) > 1.8 * gives(80, 5) && gives(120, 5) > gives(80, 5));
});
test('what is told is what happens', () => {
  const g = yard(); run(g, 2); jostle(g, g.s.players[0], { x: 0, z: 4, cause: 'hands' });
  const told = structuredClone(g.events.at(-1)) as BodyEvent; run(g, 40); assert.equal(told.what, 'stagger'); assert.ok(Math.abs(told.metres - far(g)) < 0.12, `${told.metres} ${far(g)}`);
});
test('the aim waits for his balance and comes back by itself, and he can go where he wants all the time', () => {
  const g = yard(); run(g, 5, () => ({ buttons: B.aim })); const p = g.s.players[0]; assert.ok(p.aiming);
  jostle(g, p, { x: 5, z: 0, cause: 'body' });
  const aims: boolean[] = []; run(g, 25, () => ({ buttons: B.aim }), () => aims.push(p.aiming));
  assert.ok(aims.slice(1, 4).every((a) => !a)); assert.ok(aims.slice(5).every((a) => a), aims.map(Number).join(''));
  const q = yard(); run(q, 5, () => ({ buttons: B.aim })); jostle(q, q.s.players[0], { x: 2, z: 0, cause: 'body' }); assert.ok(run(q, 12, () => ({ buttons: B.aim }), () => assert.ok(q.s.players[0].aiming)));
  // Against the push he is on his way again before it is over.
  const r = yard(); run(r, 2); jostle(r, r.s.players[0], { x: 5.5, z: 0, cause: 'body' }); run(r, 18, () => ({ moveX: -1 })); assert.ok(r.s.players[0].velocity[0] < 0);
});
test('nobody is passed on from one to the next', () => {
  const g = yard(); run(g, 2); const p = g.s.players[0];
  let was = 0; for (let t = 0; t < 120; t++) { jostle(g, p, { x: 5.5, z: 0, cause: 'hands' }); run(g, 1); was = p.position[0]; }
  assert.ok(was < 4.5, `${was.toFixed(1)} m in four seconds with a push in every tick`);
});
test('a wall, a man and an edge end the way', () => {
  const g = yard([], 1, [wall([1.2, 1.5, 0], [0.1, 1.5, 3], { health: 1e9 })]); run(g, 2); jostle(g, g.s.players[0], { x: 5.5, z: 0, cause: 'hands' }); run(g, 30);
  assert.ok(g.s.players[0].position[0] < 0.85, `${g.s.players[0].position[0]}`);
  const h = yard([{ spawn: { unit: 'levy', count: 1, at: [1.2, 0, 0], fixed: true } }]); const b = h.s.army.view, p = h.s.players[0]; b.x[0] = 1.2; b.z[0] = 0; h.s.army.stun[0] = 200; jostle(h, p, { x: 5.5, z: 0, cause: 'hands' }); run(h, 25); assert.ok(p.position[0] < 0.95, `${p.position[0]}`);
  const e = yard([], 1, [wall([0, 2.9, 0], [1, 0.1, 3], { kind: 'floor' as never, health: 1e9 })]); e.s.players[0].position = [0, 3, 0]; run(e, 3); const y = e.s.players[0].position[1]; assert.ok(y > 2.8, `he stands up there: ${y}`);
  jostle(e, e.s.players[0], { x: 5.5, z: 0, cause: 'hands' }); run(e, 40); assert.ok(e.s.players[0].position[1] > 2.8, `pushed off a roof to ${e.s.players[0].position}`);
});
test('held, on the floor, in a dive or in a car nobody is pushed', () => {
  for (const [name, set] of [['net', { netTicks: 90 }], ['floor', { floored: 30 }], ['car', { vehicle: 0 }], ['stunt', { stunt: { kind: 'hang', on: 0, t: 0, n: 0, u: 0, face: 0 } }]] as const) {
    const g = yard(); run(g, 2); const p = Object.assign(g.s.players[0], structuredClone(set)); assert.equal(jostle(g, p, { x: 5, z: 0, cause: 'body' }), false, name);
  }
});
test('a shield shoves further than bare hands', () => {
  const by = (unit: string, shield: number) => { const g = yard([{ spawn: { unit, count: 1, at: [0, 0, -1.6], fixed: true } }]); run(g, 1); g.s.army.view.shield[0] = shield; g.s.army.stun[0] = 200; shove(g, g.s.players[0], 0, 0, 1); run(g, 30); return far(g); };
  const hands = by('levy', 0), shield = by('manAtArms', 1); if (process.env.SAY) console.log({ hands, shield });
  assert.ok(hands > 0.2 && hands < 0.5, `${hands}`); assert.ok(shield > 0.55 && shield < 1.1, `${shield}`);
});
test('somebody who runs for his life runs into him', () => {
  const at = (unit: string, speed: number, side: number, pose: number) => {
    // The army decides where he goes. Here he is led, so that it is the same with every seed.
    const h = yard([{ spawn: { unit, count: 1, at: [side, 0, -6], fixed: true } }]), v = h.s.army.view, out: BodyEvent[] = []; let z = -6, led = -1;
    // Within the tick: whoever is moved between two ticks has no speed.
    Object.defineProperty(h.s, 'falls', { get: () => { if (led !== h.s.time) { led = h.s.time; v.x[0] = side; v.z[0] = z += speed / 30; v.yaw[0] = Math.PI; } return []; } });
    for (let t = 0; t < 60; t++) { v.x[0] = side; v.z[0] = z; h.s.army.herd[0] = 0; v.pose[0] = pose; h.s.army.stun[0] = 0; h.s.army.coast[0] = 0; for (const e of h.tick().events) if (e.type === 'body' && e.player) out.push(structuredClone(e)); }
    return { far: far(h), told: out };
  };
  const man = at('levy', 5, 0.3, 7); if (process.env.SAY) console.log({ man: man.far, n: man.told.length });
  assert.ok(man.told.some((e) => e.what === 'stagger' && e.cause === 'body') && man.far > 0.2 && man.far < 1, `${man.far}`);
});
test('the wave of a blast throws him back in the open and not behind a wall, and a fire throws nobody', () => {
  const at = (d: number, kind: string, panels: ReturnType<typeof wall>[] = []) => { const g = yard([], 1, panels); run(g, 2); explode(g, [0, 1, -d], 6, kind as never, 0); const told = g.events.filter((e): e is BodyEvent => e.type === 'body').map((e) => structuredClone(e)); run(g, 40); return { far: far(g), told }; };
  const near = at(3, 'grenade'), edge = at(9.5, 'grenade'), off = at(14, 'grenade'); if (process.env.SAY) console.log(near.far, edge.far, off.far);
  assert.ok(near.far > 0.95 && near.far < 1.06 && edge.far > 0.1 && edge.far < 0.6 && off.far < 0.01, `${near.far} ${edge.far} ${off.far}`); assert.ok(near.told[0].push[2] > 0);
  assert.ok(at(3, 'grenade', [wall([0, 1.5, -1.5], [3, 1.5, 0.2], { health: 1e9 })]).far < 0.05); assert.ok(at(3, 'firePot').far < 0.05);
});
/** The first runs from z = 4 at the second, for two seconds. */
function meet({ apart = 0, comes = false, online = false, walls = [] as ReturnType<typeof wall>[] } = {}) {
  const g = yard([], 2, walls), [p, q] = g.s.players, told: BodyEvent[] = []; let aimed = 0, nearest = Infinity;
  if (online) g.lag = { depth: () => 0, rewind: () => false };
  p.position = [0, 0, 4]; q.position = [apart, 0, comes ? -4 : 0];
  for (let n = 0; n < 60; n++) {
    told.push(...run(g, 1, (_t, i) => (i ? (comes ? { moveY: 1, yaw: Math.PI, buttons: B.sprint } : { buttons: B.aim }) : { moveY: 1, buttons: B.sprint })));
    if (q.aiming) aimed++;
    nearest = Math.min(nearest, Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]));
  }
  return { told, aimed, nearest, places: g.s.players.map((x) => [...x.position]) };
}
// Turns red when nobody is told: the two contactPlayer() taken out of mates() in src/sim/jostle.ts.
test('two friends who really run into each other both feel it, each away from the other, and neither staggers nor loses his aim', () => {
  // A passage too narrow to go round each other, and the open field online, where nobody is led round a friend (steerCrew in src/sim/players.ts).
  const passage = [wall([-0.7, 1.5, 0], [0.1, 1.5, 8], { health: 1e9 }), wall([0.7, 1.5, 0], [0.1, 1.5, 8], { health: 1e9 })], alone = meet({ apart: 9 });
  for (const [name, how] of [['passage, he stands', { walls: passage }], ['passage, he comes', { walls: passage, comes: true }], ['online, he stands', { online: true }], ['online, he comes', { online: true, comes: true }]] as const) {
    const { told, aimed, nearest } = meet(how);
    assert.ok(nearest < 0.66, `${name}: they do not touch, ${nearest.toFixed(2)} m`);
    for (const who of [0, 1]) {
      const felt = told.find((e) => e.who === who && e.what === 'shove');
      assert.ok(felt?.push, `${name}: ${who} feels nothing`);
      assert.ok(felt.push[2] * (who ? -1 : 1) > 0.4, `${name}: ${who} is pushed ${felt.push}`);
    }
    assert.ok(!told.some((e) => e.what === 'stagger'), `${name}: somebody staggers`);
    if (!('comes' in how)) assert.equal(aimed, alone.aimed, `${name}: his aim goes down`);
  }
});
// Turns red when nobody is led round a friend: `if (w.steerCrew && w.crew)` never true in past(), src/shared/movement.ts.
test('where there is room one goes round the other: he does not touch him, loses no way and leaves him where he stands', () => {
  const free = meet({ apart: 9 });
  for (const apart of [0, 0.1, 0.35]) {
    const { told, nearest, places, aimed } = meet({ apart });
    assert.equal(told.length, 0, `${apart}: ${told.map((e) => e.what)}`);
    assert.ok(nearest > 0.66, `${apart}: ${nearest.toFixed(2)} m`);
    assert.ok(places[0][2] < -2.9, `${apart}: he comes to ${places[0][2].toFixed(2)}`);
    assert.equal(places[1][2], free.places[1][2]); assert.equal(aimed, free.aimed);
  }
  const h = yard([], 2); h.s.players[0].position = [0, 0, 0]; h.s.players[1].position = [0.5, 0, 0]; assert.equal(run(h, 60, () => ({ moveY: 1 })).length, 0, 'side by side at a walk nobody feels anything');
});
test('after a hard push nobody begins a blow for 0.7 s, and the next push does not make it longer', () => {
  const g = yard(), p = g.s.players[0]; run(g, 2); assert.ok(jostle(g, p, { x: 4, z: 0, cause: 'body' })); assert.ok(spareHim(g, p));
  run(g, 10); p.motion = undefined; for (const k of ['', 'hard/']) g.s.counters[`jostle/${k}${p.id}`] = -99;
  assert.ok(jostle(g, p, { x: 0, z: 4, cause: 'body' })); run(g, 10); assert.ok(spareHim(g, p)); run(g, 1); assert.ok(!spareHim(g, p));
  const h = yard(); run(h, 2); assert.ok(jostle(h, h.s.players[0], { x: 1.5, z: 0, cause: 'body' })); assert.ok(!spareHim(h, h.s.players[0]), 'a light one gives nothing');
});
test('the same twice', () => {
  const one = () => { const g = yard([{ spawn: { unit: 'manAtArms', count: 6, at: [0, 0, -5] } }]); run(g, 1); seq = 100; const told = run(g, 300, () => ({})); return [g.s.players[0].position, told.length]; };
  assert.deepEqual(one(), one()); assert.ok(reels(3, lasts(3)) > 0);
});
test('running into somebody takes no speed from him', () => {
  const past = (side: number) => { const g = yard([{ spawn: { unit: 'levy', count: 1, at: [side, 0, -6], fixed: true, passive: true } }]), told = run(g, 60, () => ({ moveY: 1, buttons: B.sprint })); return { z: g.s.players[0].position[2], told }; }, near = past(0.4), far_ = past(6);
  assert.ok(!near.told.some((e) => e.what === 'stagger')); assert.ok(near.z < -7 && Math.abs(near.z - far_.z) < 0.1, `${near.z} ${far_.z}`);
});
test('whoever he runs into gives way with a step to the side, and he is slower meanwhile', () => {
  for (const unit of ['levy', 'manAtArms', 'knight']) for (const off of [0.05, 0.3, -0.3]) {
    const g = yard([{ spawn: { unit, count: 1, at: [off, 0, -6], fixed: true } }]), p = g.s.players[0], b = g.s.army.view, from = b.x[0]; let told: BodyEvent | undefined, least = 9, slow = 9, past = 0;
    for (let t = 0; t < 70 && !past; t++) {
      g.input(0, { seq: ++seq, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); for (const e of g.tick().events) if (e.type === 'body' && !e.player && e.what === 'shove') told ??= structuredClone(e);
      least = Math.min(least, Math.hypot(b.x[0] - p.position[0], b.z[0] - p.position[2])); if (told) slow = Math.min(slow, Math.hypot(p.velocity[0], p.velocity[2])); if (p.position[2] < b.z[0] - 0.8) past = t;
    }
    const what = `${unit} at ${off}: `; assert.ok(told, `${what}he is told nothing`); assert.equal(told.cause, 'body'); assert.ok(Math.hypot(told.push[0], told.push[2]) > 1.5, `${what}${told.push}`); assert.ok(told.push[0] * off > 0, `${what}he goes to the wrong side`);
    assert.ok(Math.abs(b.x[0] - from) > 0.3, `${what}he moved ${Math.abs(b.x[0] - from).toFixed(2)} m`); assert.ok(least > 0.5, `${what}${least.toFixed(2)} m apart`); assert.ok(slow < 2.6, `${what}never slower than ${slow.toFixed(1)}`); assert.ok(past, `${what}he never got past`);
  }
});

test('a bystander sees the line of a sprint and steps clear without throwing the runner', () => {
  const g = yard(), p = g.s.players[0];
  g.s.people.push({ id: 'student', kind: 'student', mode: 'wait', position: [0, 0, -6] });
  const pos = g.s.people[0].position;
  let closest = Infinity;
  const hits = run(g, 80, () => ({ moveY: 1, buttons: B.sprint }), () => {
    closest = Math.min(closest, Math.hypot(p.position[0] - pos[0], p.position[2] - pos[2]));
    assert.ok(!p.floored);
  });
  assert.ok(closest > 0.5 && closest < 0.8, String(closest));
  assert.ok(p.position[2] < -8);
  assert.equal(hits.length, 0);
});

test('a shove from behind cannot add a second sprint or lift the runner', () => {
  const g = yard(), p = g.s.players[0];
  p.velocity[2] = -4.8;
  assert.ok(jostle(g, p, { x: 1, z: -9, cause: 'hands' }));
  assert.ok(Math.hypot(...p.velocity) <= 5.20001);
  assert.equal(p.velocity[1], 0);
  assert.ok(!p.floored);
  assert.ok(lasts(9) <= 12);
});

test('someone crossing the corridor clears a stationary player, then finishes the errand', () => {
  for (const pace of ['walk', 'run', 'hide'] as const) {
    const g = yard();
    g.runtime.act({ person: 'passing', kind: 'student', at: [0, 0, 4] });
    if (pace === 'hide') g.runtime.act({ person: 'passing', to: [0, 0, -4], pace: 'run' });
    else g.s.errands.passing = { way: [0, 0, 4, 0, 0, -4], done: 0, run: pace === 'run' };
    let nearest = Infinity;
    run(g, 230, undefined, () => {
      const [x, , z] = g.s.people[0].position;
      nearest = Math.min(nearest, Math.hypot(x, z));
    });
    assert.ok(nearest >= 0.45, pace + ' closest ' + nearest);
    assert.ok(g.s.people[0].position[2] < -3.4, pace + ' ' + g.s.people[0].position);
  }
});

test('two people approaching down a corridor leave the runner room to pass', () => {
  const g = yard(), p = g.s.players[0];
  for (const [id, z] of [['one', -5], ['two', -10]] as const) {
    g.runtime.act({ person: id, kind: 'student', at: [0, 0, z] });
    g.s.errands[id] = { way: [0, 0, z, 0, 0, 5], done: 0, run: false };
  }
  let nearest = Infinity;
  run(g, 112, () => ({ moveY: 1, buttons: B.sprint }), () => {
    for (const { position: [x, , z] } of g.s.people)
      nearest = Math.min(nearest, Math.hypot(x - p.position[0], z - p.position[2]));
    assert.ok(!p.floored);
  });
  assert.ok(nearest >= 0.45, String(nearest));
  assert.ok(p.position[2] < -10, String(p.position));
});

test('a runner keeps clear of a jumping friend through the top of the arc', () => {
  for (const side of [-1,1]) {
    const g = yard([],2), [jumper,runner] = g.s.players;
    jumper.position = [0,0,0];
    runner.position = [side*.1,0,2.8];
    let nearest = Infinity, top = 0;
    run(g,56,(t,i)=>i ? { moveY:1, buttons:B.sprint } : { buttons:t===15 ? B.jump : 0 },()=>{
      const [x,y,z] = jumper.position, [a,,b] = runner.position;
      top = Math.max(top,y);
      nearest = Math.min(nearest,Math.hypot(x-a,z-b));
    });
    assert.ok(top>.8 && runner.position[2]<-2);
    // Each of them is 27 cm to the side, so this leaves more than a hand between them.
    assert.ok(nearest>.65, String(nearest));
  }
});
