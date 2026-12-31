import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS } from '../../src/shared/constants.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import type { BodyEvent, SimEvent, UnitId, Vec3 } from '../../src/shared/types.ts';
import { Game, type Spawn } from '../../src/sim/index.ts';
import { HAND, KNEE, LEGS, reel, SHIELD, slips } from '../../src/sim/body.ts';
import { melee, shoot, wound } from '../../src/sim/combat.ts';
import { arena, building, config, wall } from './arenas.ts';

const stage = (spawns: Partial<Spawn>[], walls: ReturnType<typeof wall>[] = [], seed = 5) => {
  const g = new Game(config(seed), {
    capacity: 60,
    buildings: walls.length ? [building(...walls)] : [],
    mission: arena({ weapons: ['pistol'], setup: spawns.map((x) => ({ spawn: { unit: 'levy' as UnitId, count: 1, fixed: true, at: [0, 0, -12] as Vec3, ...x } })) }),
  });
  g.tick();
  return g;
};
const bodies = (g: Game) => g.events.filter((e): e is BodyEvent => e.type === 'body');
const run = (g: Game, n: number, each?: () => void) => { for (let t = 0; t < n; t++) { g.s.players[0].health = 100; g.tick(); each?.(); } };
/** A shot from the front at this height, so many metres to his right. He looks at the shooter. */
function hit(g: Game, i: number, h: number, right: number) {
  const { view: b, armour, hp, max } = g.s.army;
  b.yaw[i] = 0; b.shield[i] = 0; armour[i] = 0; hp[i] = max[i] = 200;
  g.events.length = 0;
  shoot(g, 'pistol', [b.x[i] + right, b.y[i] + h, b.z[i] - 4], [0, 0, 1]);
}

test('a shot tells which limb it was, how hard, and how far he goes', () => {
  const g = stage([{ unit: 'manAtArms' }]), b = g.s.army.view;
  for (const [h, right, part] of [[0.4, 0.1, 'legR'], [0.4, -0.1, 'legL'], [1.2, 0.33, 'armR'], [1.2, -0.33, 'armL'], [1.2, 0, 'torso']] as const) {
    g.s.army.maimed[0] = 0; g.s.army.stun[0] = 0; g.s.army.vx[0] = g.s.army.vz[0] = 0;
    hit(g, 0, h, right);
    const e = bodies(g).find((x) => x.what === 'stagger')!;
    assert.equal(e.part, part);
    assert.equal(e.cause, 'bullet');
    assert.ok(e.push[2] > 1 && e.ticks > 4, JSON.stringify(e));
    assert.ok(Math.abs(e.at![1] - b.y[0] - h) < 0.02);
  }
  // And that is how far he really goes.
  g.s.army.maimed[0] = 0; g.s.army.stun[0] = 0; g.s.army.vx[0] = g.s.army.vz[0] = 0;
  const from = b.z[0];
  hit(g, 0, 1.2, 0);
  const e = bodies(g)[0];
  run(g, e.ticks);
  assert.ok(Math.abs(b.z[0] - from - e.metres) < 0.08, `${b.z[0] - from} told ${e.metres}`);
  assert.ok(Math.abs(e.metres - reel(Math.hypot(e.push[0], e.push[2]), e.ticks)) < 1e-9);
});
test('shot in the leg he limps or kneels, and still throws', () => {
  let kneels = 0, limps = 0, thrown = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const g = stage([{ unit: 'spearman', at: [0, 0, -14] }], [], seed), a = g.s.army, b = a.view;
    run(g, seed);
    hit(g, 0, 0.4, 0.1);
    assert.ok(a.maimed[0] & LEGS);
    if (a.maimed[0] & KNEE) {
      kneels++;
      run(g, 20);
      const from = [b.x[0], b.z[0]];
      run(g, 150, () => { thrown += g.events.filter((e) => e.type === 'projectile').length; });
      assert.ok(Math.hypot(b.x[0] - from[0], b.z[0] - from[1]) < 0.3, 'on his knee he stays where he is');
    } else limps++;
  }
  assert.ok(kneels >= 2 && limps >= 2, `${kneels} kneel, ${limps} limp`);
  assert.ok(thrown >= 2, `${thrown} thrown`);
});
test('a limp costs him half his pace', () => {
  const way = (maimed: number) => {
    const g = stage([{ at: [0, 0, -40] }]), a = g.s.army;
    a.maimed[0] = maimed;
    const from = a.view.z[0];
    run(g, 60);
    return a.view.z[0] - from;
  };
  const whole = way(0), lame = way(1);
  assert.ok(lame < whole * 0.65 && lame > whole * 0.35, `${lame} of ${whole}`);
});
test('shot in the arm he drops what he holds, and an archer shoots no more', () => {
  const g = stage([{ unit: 'longbowman', at: [0, 0, -14] }]), a = g.s.army;
  hit(g, 0, 1.2, 0.33);
  assert.ok(a.maimed[0] & HAND);
  const drop = bodies(g).find((e) => e.what === 'drop')!;
  assert.equal(drop.part, 'armR');
  let arrows = 0;
  run(g, 400, () => { arrows += g.events.filter((e) => e.type === 'projectile').length; });
  assert.equal(arrows, 0);
  const h = stage([{ unit: 'manAtArms' }]);
  const { view: b, armour, hp, max } = h.s.army;
  // From behind, into the arm that carries the shield. The sword stays in the other hand.
  b.yaw[0] = Math.PI; b.shield[0] = 15; armour[0] = 0; hp[0] = max[0] = 200;
  shoot(h, 'pistol', [b.x[0] + 0.33, b.y[0] + 1.2, b.z[0] - 4], [0, 0, 1]);
  assert.equal(b.shield[0], 0);
  assert.ok(h.s.army.maimed[0] & SHIELD && !(h.s.army.maimed[0] & HAND));
});
test('somebody who is pushed into others takes them along', () => {
  const g = stage([{ at: [0, 0, -12] }, { at: [0, 0, -12.55] }]), a = g.s.army, b = a.view;
  b.x[0] = b.x[1] = 0; b.z[0] = -12; b.z[1] = -12.55;
  g.events.length = 0;
  wound(g, 0, 20, [0, 0, -7], 'melee');
  let taken: BodyEvent | undefined;
  const from = b.z[1];
  run(g, 8, () => { taken ??= bodies(g).find((e) => e.what === 'shove' && !e.player); });
  assert.ok(taken && taken.who === b.id[1] && taken.by === b.id[0] && taken.cause === 'body', JSON.stringify(taken));
  assert.ok(b.z[1] < from - 0.15, `${from - b.z[1]} m`);
});
// Mission 15 beside the vending machine, 31 December: hit twice, and he did not move a finger's breadth.
test('a shove slantwise into a wall sends him along it, whichever way the wall stands', () => {
  for (const turn of [0, 0.5, 1.1]) {
    const c = Math.cos(turn), s = Math.sin(turn), across = 0.42, at: Vec3 = [s * across, 0, -12 + c * across];
    const g = stage([{ at }], [wall([0, 1.5, -12], [4, 1.5, 0.09], { yaw: turn, health: 1e9 })]), b = g.s.army.view;
    b.x[0] = at[0]; b.z[0] = at[2];
    // Half into the wall, half along it.
    wound(g, 0, 20, [(c - s) * 5.6, 0, (-s - c) * 5.6], 'melee');
    run(g, 6);
    const along = (b.x[0] - at[0]) * c - (b.z[0] - at[2]) * s;
    assert.ok(along > 0.4, `wall turned ${turn}: ${along.toFixed(2)} m along it`);
  }
});
test('a shove sends him away from who shoves, also beside the cross', () => {
  const g = stage([{ at: [0.95, 0, -0.95] }]), b = g.s.army.view, p = g.s.players[0];
  p.position = [0, 0, 0]; p.yaw = 0; b.x[0] = 0.95; b.z[0] = -0.95;
  g.events.length = 0;
  assert.ok(melee(g, p, false));
  const e = bodies(g).find((x) => x.what === 'stagger')!;
  assert.ok(e.push[0] > 2 && e.push[2] < -5, JSON.stringify(e.push));
  run(g, 6);
  assert.ok(Math.hypot(b.x[0], b.z[0]) > 1.95, `${Math.hypot(b.x[0], b.z[0]).toFixed(2)} m from him`);
});
test('at an edge and on stairs a push is a fall, for soldiers', () => {
  // A platform four metres up, and he stands at its rim.
  const g = stage([{ unit: 'manAtArms', at: [0, 4.1, -12] }], [wall([0, 4, -12], [2, 0.1, 2], { kind: 'floor', health: 1e9 })]), a = g.s.army, b = a.view;
  b.x[0] = 0; b.y[0] = 4.1; b.z[0] = -13.6; a.vy[0] = 0;
  g.events.length = 0;
  wound(g, 0, 20, [0, 0, -5], 'melee');
  const what: string[] = [];
  run(g, 60, () => { for (const e of bodies(g)) what.push(e.what); });
  assert.ok(what.includes('fall'), what.join());
  assert.ok(b.y[0] < 1 && !(a.hp[0] > 0), `at ${b.y[0]} m with ${a.hp[0]}`);
  // On flat ground the same push is only a stagger.
  const h = stage([{ unit: 'manAtArms' }]);
  wound(h, 0, 20, [0, 0, -5], 'melee');
  const flat: string[] = [];
  run(h, 60, () => { for (const e of bodies(h)) flat.push(e.what); });
  assert.ok(!flat.includes('fall'), flat.join());
});
test('a car that brushes a player tells it, from the right side, and takes nothing from him', () => {
  const g = stage([{ at: [0, 0, -60] }]), p = g.s.players[0], told: BodyEvent[] = [];
  g.runtime.act({ vehicle: 'sedan', at: [-1.35, 0, 12], tag: 'car' });
  const car = g.s.vehicles[0];
  for (let t = 0; t < 60; t++) {
    p.health = 100;
    // Past his left, along -z, at 9 m/s.
    Object.assign(car, { position: [-1.35, 0, 12 - t * 0.3], velocity: [0, 0, -9], rotation: [0, 0, 0, 1], speed: 9, yaw: 0 });
    g.tick();
    told.push(...bodies(g).filter((e) => e.player));
  }
  assert.ok(told.length >= 1 && told.length <= 3, JSON.stringify(told));
  assert.ok(told.every((e) => e.cause === 'vehicle' && e.ticks === 0 && e.push[0] > 0.5 && e.push[2] < -1), JSON.stringify(told));
  assert.equal(p.health, 100);
});
test('guns are as deadly as before: nobody survives a shot that used to kill', () => {
  for (const unit of ['levy', 'manAtArms', 'spearman'] as const) {
    const g = stage([{ unit }]), a = g.s.army;
    a.armour[0] = 0; a.view.shield[0] = 0; a.view.yaw[0] = 0;
    shoot(g, 'huntingRifle', [a.view.x[0], a.view.y[0] + 1.2, a.view.z[0] - 4], [0, 0, 1]);
    assert.equal(a.hp[0], 0);
  }
});
test('it goes over the wire, with the list for whoever joins late, and never more than two dozen at once', () => {
  const g = stage([{ count: 40, at: [0, 0, -14] }]), a = g.s.army;
  for (let i = 0; i < 40; i++) wound(g, i, 10, [0, 0, -3], 'blast');
  a.maimed[3] = KNEE | 1;
  const keep = g.events.slice();
  // The tick clears the events of the one before, so they are put back in the middle of it.
  const settle = g.world.settle;
  g.world.settle = () => { g.world.settle = settle; g.events.push(...keep); };
  g.s.falls.push({ at: g.s.time + 1, building: 0, panels: [], seed: 0 });
  a.kneeUntil[3] = 1e6;
  const { snapshot, events } = g.tick();
  const told = events.filter((e) => e.type === 'body');
  assert.ok(told.length > 10 && told.length <= 24, `${told.length}`);
  assert.ok(snapshot.maimed!.some((m) => m.id === a.view.id[3] && m.what & KNEE));
  const wire = new WorldFrame();
  wire.update(snapshot);
  const { events: e2, world: s2 } = new SnapshotDecoder(1).decode(new SnapshotEncoder(1).encode(wire, { tolerance: new Float32Array(64), budget: 1e4, events, ref: [0, 0, 0], stamp: 0, echo: null })) as unknown as { events: SimEvent[]; world: { maimed: unknown } };
  assert.deepEqual(s2.maimed, snapshot.maimed);
  const first = e2.find((e): e is BodyEvent => e.type === 'body')!, was = told[0] as BodyEvent;
  assert.equal(first.what, was.what);
  assert.equal(first.who, was.who);
  assert.ok(Math.abs(first.push[2] - was.push[2]) < 0.1 && Math.abs(first.metres - was.metres) < 0.05);
  assert.ok(ANIMS.length < 64);
});

test('who is off his feet for a second gets up alive, and a real fall still kills', () => {
  const g = stage([{}, { at: [4, 0, -12] }]), a = g.s.army;
  a.stun[0] = 40;
  a.stun[1] = 60;
  a.view.y[1] = 14;
  run(g, 50);
  assert.equal(a.stun[0], 0);
  assert.ok(a.hp[0] > 0, 'he lay on level ground');
  assert.ok(!(a.hp[1] > 0), 'and he fell fourteen metres');
});
test('on a floor that tips he is told to fall once, and to get up once he stands again', () => {
  const course = { pit: -60, pieces: [{ id: 'floor', at: [0, 20, 0] as Vec3, blocks: [{ at: [0, -0.2, 0] as Vec3, half: [16, 0.2, 14] as Vec3 }], keys: [{ t: 1, turn: [0, 0, 0] as Vec3 }, { t: 3, turn: [0, 0, 0.35] as Vec3 }, { t: 4, turn: [0, 0, 0] as Vec3 }] }] };
  const g = new Game(config(5), { capacity: 30, mission: arena({ start: [0, 20, 4], course, setup: Array.from({ length: 12 }, (_, i) => ({ spawn: { unit: 'levy' as UnitId, count: 1, fixed: true, at: [(i % 4) * 1.5 - 3, 20, -4 - Math.floor(i / 4) * 2] as Vec3 } })) }) }), a = g.s.army;
  g.tick();
  g.runtime.act({ piece: 'floor', do: 'start' });
  const said = new Map<number, string>(), slid = new Set<number>(), was: number[] = [];
  run(g, 200, () => {
    // Whoever slides is stunned anew in every tick.
    for (let i = 0; i < 12; i++) {
      if (a.stun[i] === 7 && was[i] === 7) { slid.add(a.view.id[i]); slips(g, i, [-1.2, 0, 0]); }
      was[i] = a.stun[i];
    }
    for (const e of bodies(g)) if (!e.player && (e.what === 'fall' || e.what === 'up')) said.set(e.who, `${said.get(e.who) ?? ''}${e.what} `);
  });
  assert.ok(slid.size >= 4, `${slid.size} lost their footing`);
  assert.equal(a.hp.slice(0, 12).filter((h) => h > 0).length, 12, 'the floor came back in time for all of them');
  for (const id of slid) assert.equal(said.get(id), 'fall up ');
});
