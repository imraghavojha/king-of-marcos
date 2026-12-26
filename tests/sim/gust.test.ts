import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CourseDef } from '../../src/shared/course.ts';
import { gait } from '../../src/shared/gait.ts';
import { arrives, lasts, reached, shoves, type Front } from '../../src/shared/gust.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { spawn } from '../../src/sim/army.ts';
import { choked, THICK } from '../../src/sim/gust.ts';
import { Game } from '../../src/sim/index.ts';
import { HOLD } from '../../src/sim/nerve.ts';
import { arena, building, config, wall } from './arenas.ts';

const front: Front = { t: 1, at: [0, 0, 0], far: 14, speed: 9, high: 5, push: 1.5 };
/** A slab 30 m away in the air whose front starts at the middle of the yard. */
const course = (f: Front): CourseDef => ({ pieces: [{ id: 'roof', at: [0, 0, 0], blocks: [{ at: [0, 30, 0], half: [2, 0.2, 2] }], keys: [{ t: 1, move: [0, -1, 0] }], fronts: [f] }] });
function yard(start: Vec3, f = front, panels: Parameters<typeof building> = []) {
  const g = new Game(config(5, 1), { mission: arena({ start, course: course(f) }), buildings: panels.length ? [building(...panels)] : [] });
  return { g, run(ticks: number, each: (t: number) => void = () => {}) { for (let t = 1; t <= ticks; t++) { g.tick(); each(t); } } };
}
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);

test('the front runs out at 8 to 12 m/s, gets slower and ends where it says', () => {
  assert.equal(reached(front, -0.1), -1);
  assert.equal(reached(front, 0), 0);
  let last = 0, before = Infinity;
  for (let s = 0.1; s < lasts(front); s += 0.1) { const r = reached(front, s), step = r - last; assert(step > 0 && step < before + 1e-9); [last, before] = [r, step]; }
  assert(Math.abs(reached(front, lasts(front)) - front.far) < 1e-6);
  assert(shoves(front, 1) > 1.2 && shoves(front, 13) < 0.6);
});

for (const on of [true, false])
  test(`a player is shoved as far as it says, keeps his health and his view, and stands again (${on ? 'new' : 'old'} walk)`, () => {
    const was = gait.on; gait.on = on;
    try {
      for (const away of [2, 4, 8, 12]) {
        const { g, run } = yard([away, 0, 0]); run(5);
        const p = g.s.players[0], at = [...p.position], health = p.health, yaw = p.yaw, due = shoves(front, away), hit = 30 + arrives(front, away) * 30;
        g.world.course!.state.starts[0] = g.s.time;
        let first = -1; run(125, (t) => { if (first < 0 && flat(p.position, at) > 0.02) first = t; });
        const far = flat(p.position, at);
        console.log(`# ${on ? 'new' : 'old'} walk, ${away} m off: ${far.toFixed(2)} m of ${due.toFixed(2)}, tick ${first} of ${hit.toFixed(0)}`);
        assert(far > due * 0.7 && far < due * 1.45, `${far} m`);
        assert(p.position[0] > at[0] && Math.abs(p.position[2] - at[2]) < 0.15, 'away from it');
        assert(Math.abs(first - hit) <= 3, `tick ${first}`);
        assert.equal(p.health, health); assert.equal(p.yaw, yaw);
        assert(Math.hypot(p.velocity[0], p.velocity[2]) < 0.1);
      }
    } finally { gait.on = was; }
  });

test('behind a wall nobody feels it, and outside its reach neither', () => {
  for (const [start, panels] of [[[4, 0, 0], [wall([2.5, 1.5, 0], [0.09, 1.5, 3])]], [[15, 0, 0], []]] as [Vec3, Parameters<typeof building>][]) {
    const { g, run } = yard(start, front, panels);
    if (panels.length) assert((g.world.ray(0, 1.9, 0, 1, 0, 0, 3.6), Math.abs(g.world.distance - 2.41) < 0.05), 'the wall is there');
    run(5); const p = g.s.players[0], at = [...p.position];
    g.world.course!.state.starts[0] = g.s.time; run(110);
    assert(flat(p.position, at) < 0.05, `${flat(p.position, at)}`);
  }
});

test('soldiers stagger away from it and none is hurt', () => {
  const { g, run } = yard([0, 0, -40], { ...front, t: 0.1 }); run(2);
  for (const at of [[3, 0, 5], [-4, 0, 6]] as Vec3[]) spawn(g, { unit: 'manAtArms', at, fixed: true, yaw: 0 });
  const a = g.s.army, b = a.view, hp = [a.hp[0], a.hp[1]];
  assert.equal(b.count, 2);
  g.world.course!.state.starts[0] = g.s.time;
  const reeled = new Set<number>(); const least = [0, 0], was: number[][] = [];
  run(40, () => [0, 1].forEach((n) => { if (a.stun[n]) { if (!reeled.has(n)) was[n] = [b.x[n], 0, b.z[n]]; reeled.add(n); least[n] = Math.max(least[n], flat([b.x[n], 0, b.z[n]], was[n])); } }));
  console.log('# soldiers', least.map((v) => v.toFixed(2)).join(' '));
  assert.equal(reeled.size, 2); assert.deepEqual([a.hp[0], a.hp[1]], hp);
  assert(least.every((v) => v > 0.3 && v < 1.5), least.join(' '));
});

test('it pushes nobody over an edge, and on the same floor away from the edge it does push', () => {
  const was = gait.on;
  try {
    for (const on of [true, false]) for (const [x, moves] of [[4.2, false], [2, true]] as const) {
      gait.on = on;
      const { g, run } = yard([x, 3.1, 0], front, [wall([1.6, 3, 0], [3, 0.1, 3], { kind: 'floor' })]); run(5);
      const p = g.s.players[0], at = [...p.position];
      assert(Math.abs(at[1] - 3.1) < 0.05, `he stands on the floor, at ${at[1]}`);
      g.world.course!.state.starts[0] = g.s.time; run(125);
      assert(Math.abs(p.position[1] - at[1]) < 0.05, `he fell to ${p.position[1]}`);
      assert.equal(flat(p.position, at) > 0.3, moves, `${x}: ${flat(p.position, at)} m`);
    }
  } finally { gait.on = was; }
});

test('in the thickest part nobody begins a blow, and afterwards they come for him again', () => {
  const { g, run } = yard([6, 0, 0], { ...front, t: 0.1, push: 0 }); run(2);
  const a = g.s.army, b = a.view, p = g.s.players[0];
  for (const z of [1.6, -1.6, 3]) spawn(g, { unit: 'manAtArms', at: [7.6, 0, z] });
  g.world.course!.state.starts[0] = g.s.time;
  const due = 3 + arrives(front, 6) * 30;
  let inside = 0, held = 0, after = 0;
  run(300, (t) => {
    p.health = 100;
    const winding = [0, 1, 2].filter((n) => a.wind[n] > 0).length, thick = choked(g, p.position);
    if (t > due + 10 && t < due + THICK * 30 - 2) { assert(thick, `tick ${t}`); inside += winding; held += [0, 1, 2].filter((n) => a.hold[n] === HOLD.dust).length; }
    if (t > due + THICK * 30 + 2) { assert(!thick, `tick ${t}`); after += winding; }
  });
  console.log(`# blows begun in it ${inside}, ticks they grope ${held}, winding up afterwards ${after}, alive ${b.count}`);
  assert.equal(inside, 0); assert(held > 60, `${held}`); assert(after > 0);
});

test('the same holds in the dust of a house that the players shot down, in that of one the mission brings down, and not after a few boards', () => {
  for (const [many, staged] of [[16, false], [16, true], [6, false]] as const) {
    // The panels stand ten metres away from him: what stands of the house must not lie in between.
    const panels = Array.from({ length: many }, (_, i) => wall([-6 + (i % 4) * 0.4, 1.5 + Math.floor(i / 4) * 0.4, 0], [0.15, 0.15, 0.05]));
    const g = new Game(config(5, 1), { mission: arena({ start: [6, 0, 0] }), buildings: [building(...panels)] }), a = g.s.army, p = g.s.players[0];
    g.tick(); g.tick();
    for (const z of [1.6, -1.6, 3]) spawn(g, { unit: 'manAtArms', at: [7.6, 0, z] });
    g.s.falls.push({ at: g.s.time + 1, building: g.world.boxes[0].b, panels: panels.map((_, i) => i), seed: 1, ...(staged && { staged }) });
    let hidden = 0, inside = 0, held = 0, after = 0;
    for (let t = 1; t <= 300; t++) {
      g.tick(); p.health = 100;
      const winding = [0, 1, 2].filter((n) => a.wind[n] > 0).length;
      if (choked(g, p.position)) { if (++hidden > 10) inside += winding; held += [0, 1, 2].filter((n) => a.hold[n] === HOLD.dust).length; } else if (hidden) after += winding;
    }
    console.log(`# ${many} panels${staged ? ', by the mission' : ''}: hidden ${hidden} ticks, blows begun in it ${inside}, ticks they grope ${held}, winding up afterwards ${after}`);
    if (many < 14) { assert.equal(hidden, 0); assert.equal(g.s.dust.length, 0); continue; }
    assert(Math.abs(hidden - THICK * 30) < 4, `${hidden}`); assert.equal(inside, 0); assert(held > 40, `${held}`); assert(after > 0); assert.equal(g.s.dust.length, 0);
  }
});
