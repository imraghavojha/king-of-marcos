import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Act, type Mission } from '../../src/sim/index.ts';
import { PASTIMES, pastimeOf, type Pastime } from '../../src/sim/pastime.ts';
import { gestureOf, GESTURES, slowness, type Gestured } from '../../src/sim/gesture.ts';
import { wound } from '../../src/sim/combat.ts';
import { polygon } from '../../src/sim/region.ts';
import type { Group } from '../../src/sim/mission.ts';
import { arena, config } from './arenas.ts';

// One player who stands still 60 m away and is looked at by nobody.
const areas: Mission['areas'] = { yard: polygon([[-40, -100], [40, -100], [40, 40], [-40, 40]], 0, 2), gate: { center: [0, 0, 300], radius: 2 } };
const act = (population: Group[]): Act => ({ id: 'yard', goal: 'Wait', beacon: 'gate', region: ['yard'], quiet: true, population, done: () => false });
const game = (population: Group[], seed = 5, parked?: NonNullable<ConstructorParameters<typeof Game>[1]>['parked']) =>
  new Game(config(seed), { mission: arena({ start: [0, 0, 30], areas, acts: [act(population)] }), buildings: [], capacity: 60, ...(parked && { parked }) });
const camp: Group = { kind: 'camp', at: [0, 0, -40], count: 5 },
  guard: Group = { kind: 'guard', at: [20, 0, -40], count: 2 },
  looters: Group = { kind: 'looters', at: [-20, 0, -40], count: 3 };
const alive = (g: Game) => [...g.s.army.hp.subarray(0, g.s.army.view.count)].map((hp, i) => (hp > 0 ? i : -1)).filter((i) => i >= 0);
/** Until a group does this. The dice are weighted, so the others are taken away. */
function until(g: Game, what: Pastime, ticks = 9000) {
  for (let t = 0; t < ticks; t++) {
    g.tick();
    const q = g.s.acts.squads.find((o) => pastimeOf(g, o) === what);
    if (q) return q;
  }
  assert.fail(`nobody ever does this: ${what}`);
}

test('whoever waits does something, not always the same, and never for long nothing', () => {
  const g = game([camp, guard, looters]),
    seen = g.s.acts.squads.map(() => new Set<string>()),
    nothing = g.s.acts.squads.map(() => 0),
    most = nothing.slice();
  assert.equal(seen.length, 3);
  for (let t = 0; t < 30 * 240; t++) {
    g.tick();
    g.s.acts.squads.forEach((q, n) => {
      const now = pastimeOf(g, q);
      if (now) seen[n].add(now);
      nothing[n] = now ? 0 : nothing[n] + 1;
      most[n] = Math.max(most[n], nothing[n]);
    });
  }
  for (const s of seen) assert.ok(s.size >= 2, [...s].join());
  assert.ok(Math.max(...most) < 30 * 14, `${Math.max(...most) / 30} s`);
  assert.equal(alive(g).filter((i) => !g.s.army.view.pose[i]).length, 0, 'nobody has woken from it');
  for (const i of alive(g)) for (const j of alive(g)) if (j < i) assert.ok(Math.hypot(g.s.army.view.x[i] - g.s.army.view.x[j], g.s.army.view.z[i] - g.s.army.view.z[j]) > 0.4, 'nobody stands inside somebody else');
});

test('the fire: one feeds it, the others stand round it at arm\'s length with their faces to it', () => {
  const g = game([camp]),
    q = until(g, 'fire');
  for (let t = 0; t < 200; t++) g.tick();
  const v = g.s.army.view,
    does = alive(g).map((i) => gestureOf(g, i)),
    keeper = alive(g)[does.indexOf('stoke')],
    at = [v.x[keeper] - Math.sin(v.yaw[keeper]) * 0.95, v.z[keeper] - Math.cos(v.yaw[keeper]) * 0.95];
  assert.ok(does.filter((d) => d === 'warm').length >= 2, does.join());
  alive(g).forEach((i, k) => {
    if (does[k] !== 'warm') return;
    const far = Math.hypot(v.x[i] - at[0], v.z[i] - at[1]),
      ahead = Math.hypot(v.x[i] - Math.sin(v.yaw[i]) * far - at[0], v.z[i] - Math.cos(v.yaw[i]) * far - at[1]);
    assert.ok(far > 0.9 && far < 1.7, `${far} m from the fire`);
    assert.ok(ahead < 0.2, 'looks into it');
  });
  assert.equal(q.awake, false);
});

test('the chest goes over the ground, both keep their distance, and it moves as fast as their feet', () => {
  const g = game([looters]);
  until(g, 'chest');
  const v = g.s.army.view;
  while (!(alive(g).some((i) => (v as Gestured).gesture![i] === 59) && alive(g).some((i) => (v as Gestured).gesture![i] === 60))) g.tick();
  const a = alive(g).find((i) => gestureOf(g, i) === 'drag')!,
    b = alive(g).find((i) => gestureOf(g, i) === 'push')!,
    from = [v.x[a], v.z[a]];
  for (let t = 0; t < 90; t++) {
    g.tick();
    const gap = Math.hypot(v.x[a] - v.x[b], v.z[a] - v.z[b]);
    assert.ok(Math.abs(gap - 1.86) < 0.12, `${gap}`);
  }
  const went = Math.hypot(v.x[a] - from[0], v.z[a] - from[1]);
  assert.ok(Math.abs(went - 0.45 * 3) < 0.06, `${went} m in 3 s`);
  // He looks at the chest and goes away from it.
  assert.ok((v.x[a] - from[0]) * Math.sin(v.yaw[a]) + (v.z[a] - from[1]) * Math.cos(v.yaw[a]) > 1, 'backwards');
});

test('the one who pushes stands behind the chest, and neither of the two goes through whoever looks on', () => {
  for (let seed = 1; seed < 13; seed++) {
    const g = game([looters], seed), v = g.s.army.view as Gestured;
    until(g, 'chest');
    let t = 0;
    while (t++ < 200 && !(alive(g).some((i) => v.gesture![i] === 59) && alive(g).some((i) => v.gesture![i] === 60))) g.tick();
    const a = alive(g).find((i) => gestureOf(g, i) === 'drag')!, b = alive(g).find((i) => gestureOf(g, i) === 'push')!, from = [v.x[a], v.z[a]];
    for (let k = 0; k < 150; k++) {
      g.tick();
      for (const i of alive(g)) for (const j of alive(g)) if (j < i) assert.ok(Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) > 0.6, `seed ${seed}: ${i} in ${j}`);
    }
    const dx = v.x[a] - from[0], dz = v.z[a] - from[1];
    assert.ok(Math.hypot(dx, dz) > 1.5, `seed ${seed}: nothing moves`);
    assert.ok((v.x[a] - v.x[b]) * dx + (v.z[a] - v.z[b]) * dz > 0, `seed ${seed}: the one who pushes goes ahead`);
  }
});

test('a car: he stands at its window and looks in, and nobody looks into the same one twice', () => {
  const g = game([guard], 5, { models: ['midsize00'], cars: [[0, 23, -42, 0.4, 1, 0], [0, 500, 500, 0, 1, 0]] });
  until(g, 'car');
  for (let t = 0; t < 240; t++) g.tick();
  const v = g.s.army.view,
    i = alive(g).find((j) => gestureOf(g, j) === 'peek')!;
  assert.ok(i !== undefined);
  // The side of the car is right in front of his face.
  const w = g.world;
  assert.ok(!w.blocked(v.x[i], v.y[i], v.z[i], 0.25, 1.7));
  assert.ok(w.blocked(v.x[i] - Math.sin(v.yaw[i]) * 0.6, v.y[i], v.z[i] - Math.cos(v.yaw[i]) * 0.6, 0.1, 1.2));
  let again = 0;
  for (let t = 0; t < 3000; t++) {
    const was = pastimeOf(g, g.s.acts.squads[0]);
    g.tick();
    if (was !== 'car' && pastimeOf(g, g.s.acts.squads[0]) === 'car') again++;
  }
  assert.equal(again, 0);
});

test('between two attacks somebody kneels beside the one who fell', () => {
  const g = game([guard, { ...guard, at: [17, 0, -42], id: 'gone' }]);
  const code = g.s.army.groups.indexOf('gone'),
    dead = alive(g).filter((i) => g.s.army.group[i] === code);
  // They lie there from before. Whoever hears them fall has other things to do.
  for (const i of dead) g.s.army.hp[i] = 0;
  const q = until(g, 'fallen');
  for (let t = 0; t < 150; t++) g.tick();
  const v = g.s.army.view,
    i = alive(g).find((j) => j >= q.first && ['kneel', 'pray'].includes(gestureOf(g, j)))!;
  assert.ok(dead.some((j) => Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 1.4), 'beside him');
});

test('one of them is hurt: all are up and awake, no later than their hands allow', () => {
  const longest = Math.max(...GESTURES.map((n) => (n === 'nap' || n === 'sleep' ? 0 : slowness(n)[1])));
  for (const what of ['fire', 'argue', 'dice'] as const) {
    const g = game([camp], 7);
    until(g, what);
    for (let t = 0; t < 90; t++) g.tick();
    wound(g, alive(g)[0], 5, [0, 0, 0], 'bullet');
    for (let t = 0; t < longest + 45; t++) g.tick();
    for (const i of alive(g)) {
      assert.equal((g.s.army.view as Gestured).gesture![i], 0, `${what}: his hands are free`);
      assert.equal(g.s.army.view.pose[i], 0, `${what}: he is awake`);
    }
    assert.equal(pastimeOf(g, g.s.acts.squads[0]), '');
  }
});

test('a group the mission calls by name is left alone, unless it says so', () => {
  for (const pastime of [undefined, true]) {
    const g = game([{ ...camp, id: 'cooks', pastime }]);
    let any = false;
    for (let t = 0; t < 1200; t++) {
      g.tick();
      any ||= !!pastimeOf(g, g.s.acts.squads[0]);
    }
    assert.equal(any, !!pastime);
  }
});

test('whoever his mission holds is left alone, and gets nothing to do while it does', () => {
  const g = game([camp]);
  until(g, 'fire');
  const { army } = g.s,
    i = alive(g)[0];
  // As a mission does it: life.ts of 14, the queue for the stamp.
  army.steady[i] = 4e9;
  for (let t = 0; t < 90; t++) g.tick();
  assert.equal(gestureOf(g, i), '', 'his hands are free');
  for (let t = 0; t < 1500; t++) {
    g.tick();
    assert.equal(pastimeOf(g, g.s.acts.squads[0]), '');
  }
});

// docs/GAMEPLAY.md: whoever sneaks past has to be able to rely on a back.
test('a back stays a back: nobody turns round and round again within a few seconds', () => {
  const least: number[] = [];
  let turns = 0,
    minutes = 0;
  for (const seed of [5, 6, 7]) {
    const g = game([camp, guard, looters], seed),
      men = alive(g),
      { yaw, pose } = g.s.army.view,
      off = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))),
      // The way he faced when he last stood still in it, and when he last turned his back on that.
      held = men.map((i) => ({ yaw: yaw[i], still: yaw[i], since: 0, turned: -9999 }));
    for (let t = 0; t < 30 * 180; t++) {
      g.tick();
      men.forEach((i, k) => {
        const h = held[k];
        // On his way to a chest he looks where he goes, and that is plain to see.
        if (off(yaw[i], h.still) > 0.15 || pose[i] === 8) [h.still, h.since] = [yaw[i], t];
        if (t - h.since !== 15 || off(yaw[i], h.yaw) < Math.PI / 2) return;
        turns++;
        least.push((t - h.turned) / 30);
        [h.yaw, h.turned] = [yaw[i], t];
      });
    }
    minutes += men.length * 3;
  }
  least.sort((a, b) => a - b);
  assert.ok(turns / minutes < 2, `${(turns / minutes).toFixed(2)} times a minute`);
  assert.ok(least[0] > 5, `again after ${least.slice(0, 6).map((s) => s.toFixed(1)).join()} s`);
});

test('the same seed gives the same evening', () => {
  const play = () => {
    const g = game([camp, guard, looters], 11),
      out: string[] = [];
    for (let t = 0; t < 2400; t++) {
      g.tick();
      if (t % 60 === 0) out.push(g.s.acts.squads.map((q) => pastimeOf(g, q)).join() + alive(g).map((i) => g.s.army.view.x[i].toFixed(3)).join());
    }
    return out;
  };
  assert.deepEqual(play(), play());
  assert.equal(new Set(PASTIMES).size, PASTIMES.length);
});
