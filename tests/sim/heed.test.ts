import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CourseDef } from '../../src/shared/course.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { spawn } from '../../src/sim/army.ts';
import { dread, dreads } from '../../src/sim/dread.ts';
import { glance } from '../../src/sim/glance.ts';
import { heeds } from '../../src/sim/heed.ts';
import { Game } from '../../src/sim/index.ts';
import { shock } from '../../src/sim/shock.ts';
import { anim as A } from '../../src/sim/state.ts';
import { arena, config } from './arenas.ts';

// A slab comes down among men, and no mission has said a word about it.

/** 6 x 4 m, on the way for a second and a half, from ten metres. It strikes 1.5 s after it starts. */
const drops: CourseDef = { pieces: [{ id: 'slab', at: [0, 10, 0], blocks: [{ at: [0, 0, 0], half: [3, 0.2, 2] }], keys: [{ t: 0.1 }, { t: 1.5, move: [0, -9.8, 0], ease: 'fall' }], cues: [{ t: 1.5, what: 'hit', energy: 0.8 }] }] };
const START = 20, HIT = START + 45, FAR: Vec3 = [0, 0, -45];
type Man = { at: Vec3; pose?: string; group?: string; unit?: string };
function stage(men: Man[], { seed = 1, more = {}, falls = true }: { seed?: number; more?: object; falls?: boolean } = {}) {
  const g = new Game(config(seed), { capacity: men.length + 10, mission: arena({ weapons: ['pistol'], start: FAR, course: structuredClone(drops), ...more }) } as ConstructorParameters<typeof Game>[1]);
  g.tick();
  for (const { at, pose, group, unit = 'levy' } of men) spawn(g, { unit, at, fixed: true, yaw: 0, ...(pose && { pose }), ...(group && { group }) } as Parameters<typeof spawn>[1]);
  if (falls) g.world.course!.state.starts[0] = START;
  return g;
}
const tick = (g: Game) => { g.s.players[0].health = 100; g.tick(); };
const until = (g: Game, t: number, each?: () => void) => { while (g.s.time < t) { tick(g); each?.(); } };
const v = (g: Game) => g.s.army.view, all = (g: Game) => [...Array(v(g).count).keys()];
const inside = (g: Game, i: number) => Math.abs(v(g).x[i]) < 3 && Math.abs(v(g).z[i]) < 2;
const under = (pose?: string): Man[] => [-2.4, -1.2, 0, 1.2, 2.4].flatMap((x) => [-1.4, 0, 1.4].map((z) => ({ at: [x, 0, z] as Vec3, pose })));
const ring = (far: number, n: number, pose?: string): Man[] => Array.from({ length: n }, (_, i) => ({ at: [Math.sin(i * 2.4) * (far + (i % 4)), 0, Math.cos(i * 2.4) * (far + (i % 4))] as Vec3, pose }));

for (const pose of [undefined, 'guard']) test(`${pose ? 'who stands guard' : 'who fights'} under it runs aside, a few are too slow, and nobody is dead before it strikes`, () => {
  let out = 0, dead = 0, ran = 0, of = 0;
  for (let seed = 1; seed <= 5; seed++) {
    const g = stage(under(pose), { seed }), n = v(g).count, fled = new Set<number>();
    const flees = () => { for (const i of all(g)) if (v(g).anim[i] === A.flee) fled.add(i); };
    // Three ticks before it lies on the ground it is on their heads, and there it strikes them.
    until(g, HIT - 4, flees);
    assert.ok(all(g).every((i) => g.s.army.hp[i] > 0), 'it kills nobody on the way');
    until(g, HIT - 1, flees);
    out += all(g).filter((i) => !inside(g, i)).length; ran += fled.size; of += n;
    until(g, HIT + 4);
    dead += all(g).filter((i) => !(g.s.army.hp[i] > 0)).length;
  }
  assert.ok(ran > of * 0.6, `${ran} of ${of} ran`);
  assert.ok(out > of * 0.4, `${out} of ${of} were out of it in time`);
  assert.ok(dead >= 1 && dead <= of * 0.45, `${dead} of ${of} were killed`);
});
test('further off they look up, some point, each at his own moment, and two seconds later they are back at it', () => {
  const g = stage(ring(7, 24, 'guard')), was = all(g).map((i) => [v(g).x[i], v(g).z[i], v(g).yaw[i]]), did = new Map<number, number>(), pointed = new Set<number>();
  until(g, HIT - 2, () => { for (const i of all(g)) { if ([A.spot, A.point].includes(v(g).anim[i] as never) && !did.has(i)) did.set(i, g.s.time); if (v(g).anim[i] === A.point) pointed.add(i); } });
  assert.ok(did.size >= 18, `${did.size} of 24 looked`); assert.ok(new Set(did.values()).size >= 6, 'not at a command'); assert.ok(pointed.size >= 1 && pointed.size <= 6, `${pointed.size} pointed`);
  until(g, HIT + 330);
  for (const i of all(g)) { assert.equal(v(g).pose[i], 3); assert.ok(Math.hypot(v(g).x[i] - was[i][0], v(g).z[i] - was[i][1]) < 0.08, `man ${i} is ${Math.hypot(v(g).x[i] - was[i][0], v(g).z[i] - was[i][1]).toFixed(2)} m from his place`); }
});
test('a second fright in the middle of the first does not carry anybody away from his place', () => {
  const g = stage(ring(5, 16, 'guard')), was = all(g).map((i) => [v(g).x[i], v(g).z[i]]);
  until(g, START - 14); glance(g, [0, 0, 0]);
  until(g, HIT + 420);
  for (const i of all(g)) { assert.equal(v(g).pose[i], 3, `man ${i}`); assert.ok(Math.hypot(v(g).x[i] - was[i][0], v(g).z[i] - was[i][1]) < 0.08, `man ${i}`); }
});
test('it staggers whoever is near and never empties a fight: nobody is led two seconds after it', () => {
  const g = stage(ring(6, 16)); let stunned = 0;
  until(g, HIT + 4); for (const i of all(g)) if (g.s.army.stun[i]) stunned++;
  assert.ok(stunned >= 4, `${stunned} staggered`);
  until(g, HIT + 60);
  assert.ok(all(g).every((i) => !heeds(g, i) && !g.s.army.stun[i] && g.s.army.hp[i] > 0));
});
test('a mission that has its own scene for this moment keeps every man it wants for it', () => {
  // The slab strikes and the mission calls shock() in the same tick, as in mission 3 when the roof comes in.
  const g = stage(ring(6, 16));
  until(g, HIT); shock(g, { at: [0, 0, 0], reach: 14 });
  // Whoever has walked out of its reach is not in it, and feels the ground like everybody.
  const has = (g.s as { shock?: { slot: number }[] }).shock!.map((m) => m.slot);
  assert.ok(has.length >= 12, `${has.length} of 16`);
  until(g, HIT + 12, () => { for (const i of has) assert.ok(!g.s.army.stun[i], `man ${i} is staggered out of it`); });
});
for (const pose of [undefined, 'guard']) test(`an officer who is buried ${pose ? 'in his pose' : 'while he fights'} does not take the others out of theirs`, () => {
  for (let seed = 1; seed <= 6; seed++) {
    const g = stage([...[-1.6, 0, 1.6].map((x) => ({ at: [x, 0, 0] as Vec3, pose, unit: 'sergeant' })), ...ring(5, 16, 'guard')], { seed });
    // A guard may be physically bowled over. On seed 2 a living officer
    // hits him four ticks after impact. The death alone must wake nobody.
    const struck = new Set<number>();
    until(g, HIT + 40, () => {
      const b = v(g);
      for (const e of g.events) if (e.type === 'tumble' && e.what === 'struck') {
        const by = b.id.indexOf(e.by), hit = b.id.indexOf(e.soldier);
        assert.ok(by >= 0 && hit >= 0 && g.s.army.thrown[hit]);
        // The swept contact in kick.ts has a 0.7 m radius. The bodies
        // can each finish one more step before this snapshot.
        const speed = (i: number) => Math.hypot(g.s.army.vx[i], g.s.army.vz[i]);
        assert.ok(Math.hypot(b.x[by] - b.x[hit], b.z[by] - b.z[hit]) <= 0.7 + (speed(by) + speed(hit)) / 30);
        struck.add(e.soldier);
      }
      for (const i of all(g)) if (i > 2 && g.s.army.hp[i] > 0 && !struck.has(b.id[i]))
        assert.ok(b.pose[i], `man ${i} lets go at ${g.s.time - HIT}, seed ${seed}`);
    });
  }
  // The fighting officers can all escape. Also send one in too late
  // to dodge, with the guards already in place when the slab drops.
  const late = stage(ring(8, 16, 'guard'));
  until(late, HIT - 7);
  const officer = v(late).count;
  spawn(late, { unit: 'sergeant', at: [0, 0, 0], fixed: true, ...(pose && { pose: 'guard' as const }) });
  until(late, HIT - 4);
  assert.ok(late.s.army.hp[officer] > 0);
  until(late, HIT + 40, () => {
    for (let i = 0; i < officer; i++) assert.ok(v(late).pose[i], `guard ${i} woke at ${late.s.time}`);
  });
  assert.ok(!(late.s.army.hp[officer] > 0), 'the late arrival was buried');
});
test('who fights a player before him goes on, unless it comes down on him', () => {
  const g = stage(ring(6, 12), { more: { start: [0, 0, 7] } }); let led = 0;
  until(g, HIT - 1, () => { for (const i of all(g)) if (heeds(g, i) && Math.hypot(v(g).x[i] - g.s.players[0].position[0], v(g).z[i] - g.s.players[0].position[2]) < 5) led++; });
  assert.equal(led, 0);
});
test('whom a mission leads with dread is left alone from heed until the last is retired, also while he slides and in the water', () => {
  const led = (falls: boolean) => {
    const g = stage(under('guard').map((m) => ({ ...m, at: [m.at[0] * 2.2, 0, m.at[2] + 7] as Vec3, group: 'choir' })), { falls }), path: number[] = [];
    until(g, START - 4); dread(g, { dread: 'heed', at: [0, 0, 0], reach: 30, groups: ['choir'] });
    until(g, HIT + 90, () => {
      if (g.s.time === HIT - 20) dread(g, { dread: 'breaks', at: [0, 0, 0], reach: 30, groups: ['choir'] });
      const a = g.s.army;
      if (g.s.time > START && g.s.time < HIT + 20) { a.slid[2] = 1; v(g).water[4] = 1; } else v(g).water[4] = 0;
      for (const i of all(g)) { assert.ok(dreads(g, i) && !heeds(g, i), `man ${i} at ${g.s.time - HIT}`); path.push(v(g).x[i], v(g).z[i], v(g).yaw[i], v(g).anim[i], a.hp[i], a.stun[i]); }
    });
    return path;
  };
  assert.deepEqual(led(true), led(false), 'as if nothing had come down');
});
test('letsGo: held in a pose until the warning, then they run, fall and hold on, and do not kneel down again', () => {
  const men = ring(4, 12, 'guard').map((m) => ({ ...m, group: 'choir' })), g = stage(men, { more: { letsGo: ['choir'] } }), did = new Set<number>();
  until(g, HIT + 40, () => { for (const i of all(g)) did.add(v(g).anim[i]); });
  assert.ok(did.has(A.flee) && did.has(A.knockdown) && (did.has(A.grab) || did.has(A.cower)), [...did].join());
  until(g, HIT + 120); assert.ok(!(g.s as { dreading?: object }).dreading, 'and it ends by itself');
});
test('unmoved groups know the play, and a game in which nothing falls is the same game', () => {
  const g = stage(ring(6, 12, 'guard').map((m) => ({ ...m, group: 'actors' })), { more: { unmoved: ['act*'] } });
  until(g, HIT + 10, () => assert.ok(all(g).every((i) => ![A.spot, A.point, A.flee, A.stagger].includes(v(g).anim[i] as never))));
  const dice = (falls: boolean) => { const h = stage(ring(6, 6, 'guard'), { falls }); until(h, HIT - 1); return h.s.seed; };
  assert.equal(dice(true), dice(false), 'nothing is taken from the shared dice');
  const calm = stage(ring(6, 6), { falls: false }); until(calm, 200);
  assert.ok(!('heeds' in calm.s) && !('heeded' in calm.s));
});
test('every machine and every replay sees the same', () => {
  const run = () => { const g = stage([...under(), ...ring(7, 10, 'guard')], { seed: 7 }), out: number[] = []; until(g, HIT + 80, () => { for (const i of all(g)) out.push(v(g).x[i], v(g).z[i], v(g).yaw[i], v(g).anim[i], g.s.army.hp[i]); }); return out; };
  assert.deepEqual(run(), run());
});

test('a strong landing pushes a nearby player through the body solver, once, without taking aim', () => {
  const g = stage([]), p = g.s.players[0];
  p.position = [4, 0, 0];
  let steps = 0;
  for (let t = 0; t < HIT + 20; t++) {
    g.input(0, { seq: t + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: Button.aim, weaponSlot: 0 });
    for (const e of g.tick().events) if (e.type === 'body' && e.player && e.what === 'stagger') {
      assert.ok(e.push[0] > 0 && e.metres > 0.1);
      steps++;
    }
    if (t > HIT) assert.ok(p.aiming);
  }
  assert.equal(steps, 1);
  assert.ok(p.position[0] > 4.1);
});
