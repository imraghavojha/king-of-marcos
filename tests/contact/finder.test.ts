// The finder itself (tools/lab/contact.ts), on a small ground where everybody knows the right answer. Real missions: missions.test.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { CompiledBuilding } from '../../src/shared/city.ts';
import type { CourseDef } from '../../src/shared/course.ts';
import type { InputFrame, SimEvent, Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import { CLIMBS } from '../../content/missions/16-first-day/places.ts';
import type { Mission } from '../../src/sim/index.ts';
import { aboard, afloat, bridged, cause, Contact, handed, Seats, table, Tracer, type Being, type Case, type Played } from '../../tools/lab/contact.ts';

const still: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
const mission = (): Mission => ({ id: 'lab-contact', start: [0, 0, 0], objectives: [], areas: { here: { center: [0, 0, 0], radius: 90 } }, acts: [{ id: 'one', region: ['here'], beacon: null, quiet: true, done: () => false }] });
/** One wall, 6 m wide and 30 cm thick, ten metres in front of the player. `up`: half its height, `from`: how high above the ground it begins. */
const wall = (up = 1.5, from = 0): CompiledBuilding => ({ id: 1, hero: false, name: null, enterable: true, min: [-4, 0, -11], max: [4, 3, -9], panels: [{ kind: 'wall', center: [0, from + up, -10], half: [3, up, 0.15], yaw: 0, pitch: 0, storey: 0, surface: 'concrete', build: 'studStone', health: 1e6, mass: 600, supports: [], need: 0, outline: null, opening: null }] }) as unknown as CompiledBuilding;
type At = { at: Vec3; yaw?: number };
/** Somebody is put where `where` says after every step, and the finder looks at it. */
function watch(unit: 'levy' | 'cavalry', where: (t: number) => At, steps = 60, { more, player, up, from, dives }: { from?: number; /** The player lies flat under water. */ dives?: boolean; up?: number; more?: (t: number, s: Session) => SimEvent[] | void; player?: (t: number) => Vec3 | undefined } = {}): Case[] {
  const s = new Session({ mission: 'lab-contact', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission(), buildings: [wall(up, from)] }), { game } = s;
  game.runtime.act({ spawn: { unit, at: [0, 0, -6], fixed: true, count: 1, passive: true, group: 'one' } });
  const look = new Contact(game, null, {}, new Tracer(game)), v = game.s.army.view;
  for (let t = 1; t <= steps; t++) {
    const { snapshot, events } = s.step([still]), { at, yaw = 0 } = where(t), extra = more?.(t, s) ?? [], to = player?.(t);
    [v.x[0], v.y[0], v.z[0]] = at; v.yaw[0] = yaw; game.s.army.vy[0] = 0;
    if (to) snapshot.players[0].position = [...to];
    if (dives) snapshot.players[0].under = true;
    look.after(s.tick, snapshot, [...events, ...extra], [[0, 0]]);
  }
  look.end(s.tick);
  return look.cases;
}
const only = (list: Case[], kind: Case['kind']) => list.filter((c) => c.kind === kind);
const says = (list: Case[]) => JSON.stringify(list);

test('a man in a wall is severe and seen, a man with his back to it is nothing', () => {
  const [c, ...more] = only(watch('levy', () => ({ at: [1, 0, -10] })), 'wall');
  assert.ok(c?.severe, says([c])); assert.equal(more.length, 0); assert.match(c.what, /wall \(studStone\) of 1/); assert.ok(c.deep > 0.27 && c.seen > 30, says([c]));
  assert.deepEqual(only(watch('levy', () => ({ at: [1, 0, -9.5] })), 'wall'), []);
});
test('a diver lies flat: what begins a metre above him is over him, and he stands in it when he stands', () => {
  // The wall of this one begins at 0.95 m.
  const inside = (dives: boolean) => only(watch('levy', () => ({ at: [5, 0, -5] }), 60, { up: 1, from: 0.95, dives, player: () => [0, 0, -10] }), 'wall').filter((c) => c.shape === 'player');
  assert.ok(inside(false)[0]?.severe); assert.deepEqual(inside(true), []);
});
test('a wall at his hip is a wall, a kerb is a step', () => {
  assert.ok(only(watch('levy', () => ({ at: [1, 0, -10] }), 60, { up: 0.4 }), 'wall')[0]?.severe, 'a wall of 80 cm was not found');
  assert.deepEqual(only(watch('levy', () => ({ at: [1, 0, -10] }), 60, { up: 0.12 }), 'wall'), []);
});
test('a man who walks through the wall is found though no step ends in it', () => {
  const [c] = only(watch('levy', (t) => ({ at: [1, 0, -9.6 - (t > 30 ? 0.65 : 0)] })), 'wall');
  assert.ok(c?.severe); assert.match(c.what, /from one side to the other/);
});
/** A load of 6 m by 6 m that flies to the right at 13 m/s, with a rail 6 cm thick along its left side: what stands still on it is 0.44 m further in every step. `at`: a man's place on it, from its middle. */
function aboardLoad(at: (t: number) => Vec3, moves = true): Case[] {
  const course: CourseDef = { pieces: [{ id: 'load', at: [-30, 4, -5], blocks: [{ at: [0, -0.1, 0], half: [3, 0.1, 3] }, { at: [-2.5, 0.7, 0], half: [0.03, 0.7, 3] }], keys: [{ t: 5, move: [moves ? 66 : 0, 0, 0], ease: 'linear' }] }] };
  const s = new Session({ mission: 'lab-contact', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: { ...mission(), course }, buildings: [] }), { game } = s, v = game.s.army.view;
  game.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -6], fixed: true, count: 1, passive: true, group: 'one' } }); game.runtime.act({ piece: 'load', do: 'start' });
  const look = new Contact(game, null, {}, new Tracer(game));
  for (let t = 1; t <= 60; t++) {
    const { snapshot, events } = s.step([still]), { r, p } = game.world.course!.pose(0), a = at(t); assert.ok(Math.abs(r[0] - 1) < 1e-9);
    [v.x[0], v.y[0], v.z[0]] = [p[0] + a[0], p[1] + a[1], p[2] + a[2]]; v.yaw[0] = 0; game.s.army.vy[0] = 0; look.after(s.tick, snapshot, events, [[0, 0]]);
  }
  look.end(s.tick); return look.cases.filter((c) => c.shape === 'man' && (c.kind === 'wall' || c.kind === 'piece'));
}
test('who stands still beside the rail of a flying load goes through nothing, who stands in it or walks through it does', () => {
  // 0.44 m in a step, and his old place lies on the other side of the rail as it stands now.
  assert.deepEqual(aboardLoad(() => [-2.2, 0, 0]), []); assert.deepEqual(aboardLoad(() => [-2.32, 0, 0]), []);
  const [stands] = aboardLoad(() => [-2.5, 0, 0]); assert.ok(stands?.severe, 'he stands in the rail and is not counted'); assert.match(stands.what, /piece load/);
  const [walks] = aboardLoad((t) => [t > 30 ? -2.75 : -2.2, 0, 0]); assert.ok(walks?.severe, 'he went through the rail and is not counted'); assert.match(walks.what, /piece load, from one side to the other/);
  assert.ok(aboardLoad((t) => [t > 30 ? -2.75 : -2.2, 0, 0], false)[0]?.severe, 'the same on a load at rest');
});
test('a horse is measured from its nose to its croup, not at its middle', () => {
  const [nose] = only(watch('cavalry', () => ({ at: [0, 0, -9] })), 'wall');
  assert.ok(nose?.severe, 'the head in the wall was not found'); assert.ok(Math.abs(nose.deep - 0.6) < 0.1, says([nose]));
  const [croup] = only(watch('cavalry', () => ({ at: [0, 0, -9.2], yaw: Math.PI })), 'wall');
  assert.ok(croup?.severe, 'the croup in the wall was not found');
  assert.deepEqual(only(watch('cavalry', () => ({ at: [0, 0, -9.05], yaw: Math.PI / 2 })), 'wall'), [], 'along the wall with 40 cm between them');
});
test('a jump is a step unlike the one before it, not a fast gallop', () => {
  const [c] = only(watch('cavalry', (t) => ({ at: [-3 + (t > 30 ? 3 : 0), 0, -5] })), 'jump');
  assert.ok(c?.severe); assert.equal(c.deep, 3);
  // It gathers speed to 27 m/s, as beside a lorry.
  assert.deepEqual(only(watch('cavalry', (t) => ({ at: [-20 + 0.006 * Math.min(t, 100) ** 2, 0, -5], yaw: -Math.PI / 2 }), 80), 'jump'), []);
  // It starts at 24 m/s and keeps to it, as the riders beside the truck of mission 1. Not so from place to place, two metres in every step.
  const from = (step: number) => only(watch('cavalry', (t) => ({ at: [-20 + step * Math.max(0, t - 20), 0, -5], yaw: -Math.PI / 2 }), 40), 'jump');
  assert.deepEqual(from(0.8), []); assert.equal(from(2).length, 1);
});
test('a jump of the player is a case unless the mission says that it puts him there', () => {
  const away = (t: number): Vec3 => [t > 30 ? 33 : 0, 0, 0], run = (type: 'moved' | 'brought') => only(watch('levy', () => ({ at: [5, 0, -5] }), 60, { player: away, more: (t) => (t === 31 ? [(type === 'moved' ? { type, player: 0 } : { type, player: 0, yaw: 0 }) as SimEvent] : undefined) }), 'jump').filter((c) => c.shape === 'player');
  // The simulation's own word for a jump that nobody announced is no excuse.
  const [said] = run('moved'); assert.ok(said?.severe, says([said])); assert.ok(Math.abs(said.deep - 33) < 0.5);
  const [put] = run('brought'); assert.equal(put?.severe, false); assert.match(put.what, /by the mission/);
});
test('while the mission puts the player somewhere his picture is black and he sees nobody jump', () => {
  const seen = (black: boolean) => only(watch('levy', (n) => ({ at: [n > 30 ? 2 : 0, 0, -5] }), 60, { more: (n) => (black && n === 31 ? [{ type: 'brought', player: 0, yaw: 0 } as SimEvent] : undefined) }), 'jump').find((c) => c.shape === 'man')?.seen;
  assert.equal(seen(false), 1); assert.equal(seen(true), 0);
});
test('soles off the ground', () => {
  const [c] = only(watch('levy', () => ({ at: [2, 0.3, -5] })), 'floats'); assert.ok(c?.severe); assert.ok(Math.abs(c.deep - 0.3) < 0.02);
  assert.deepEqual(only(watch('levy', () => ({ at: [2, 0.04, -5] })), 'floats'), []);
  // Over a ditch and down again in a second: a leap has no floor under it.
  assert.deepEqual(only(watch('cavalry', (t) => ({ at: [-3, t > 20 && t < 50 ? 1.5 * Math.sin(((t - 20) / 30) * Math.PI) : 0, -5] })), 'floats').filter((c) => c.severe), []);
});
test('a man who takes the place of another in the same step neither appears nor vanishes', () => {
  const run = (off: number) => watch('levy', (t) => ({ at: [1 + (t >= 40 ? off : 0), 0, -5] }), 60, { more: (t, s) => { if (t === 40) s.game.s.army.view.id[0] = 999; } }).filter((c) => c.kind === 'appears' || c.kind === 'vanishes').map((c) => c.kind).sort();
  assert.deepEqual(run(0.5), []);
  assert.deepEqual(run(5), ['appears', 'vanishes'], 'five metres away he is somebody else');
});
test('height 1000000 is counted for itself and is in no other number', () => {
  const list = watch('levy', () => ({ at: [2, 1e6, -5] })); assert.equal(only(list, 'lost').length, 1); assert.equal(list.filter((c) => c.kind !== 'lost' && c.kind !== 'jump').length, 0, says(list));
});
test('one body in another', () => {
  const inHim = (gap: number) => only(watch('levy', () => ({ at: [gap, 0, 0] })), 'bodies');
  assert.ok(inHim(0.1)[0]?.severe); assert.equal(inHim(0.3)[0]?.severe, false); assert.deepEqual(inHim(0.6), []);
});
test('who rides in a vehicle is not a man in a car, who stands where it drives through is', () => {
  const car = (kind: string, go?: Vec3): Being => ({ key: 'v0', shape: 'car', who: kind, at: [0, 0, 0], yaw: 0, high: 2.5, box: [1.2, 5], free: {}, go });
  const man = (x: number, y: number, go?: Vec3): Being => ({ key: 'adriver', shape: 'person', who: 'somebody', at: [x, y, -3], yaw: 0, high: 1.7, free: {}, go });
  assert.ok(aboard(man(0, 0.6), car('driven bus'))); assert.equal(aboard(man(3, 0.6), car('driven bus')), false);
  assert.ok(aboard(man(0, 0.6, [0, 0, 3]), car('driven pickup', [0, 0, 1])));
  assert.equal(aboard(man(0, 0, [0, 0, 0.1]), car('driven pickup', [0, 0, 1])), false); assert.equal(aboard(man(0, 0, [0, 0, 0]), car('pickup')), false);
});
test('a passenger keeps his seat while the car stands, who gets up or was never in it has none', () => {
  const car = (x: number, go: Vec3 = [0, 0, 0]): Being => ({ key: 'v0', shape: 'car', who: 'suburban', at: [x, 0, 0], yaw: 0, high: 1.9, box: [1, 2.6], free: {}, go });
  const man = (x: number, z = -1, who = 'guard (wait)'): Being => ({ key: 'aguard', shape: 'person', who, at: [x, -0.35, z], yaw: 0, high: 1.7, free: {}, go: [0, 0, 0] });
  const seats = new Seats(); assert.equal(seats.rides(man(0), car(0)), false);
  assert.ok(seats.rides(man(0, -1, 'guard (sit)'), car(0))); assert.ok(seats.rides(man(0), car(0))); assert.ok(seats.rides(man(5), car(5)));
  assert.equal(seats.rides(man(5, 0.5), car(5)), false); assert.equal(seats.rides(man(5), car(5)), false);
});
test('a man handed from the army to the stage two steps later is neither gone nor new, two of them for one are', () => {
  const one = (kind: Case['kind'], worst: number, x: number) => ({ kind, worst, at: [x, 0, 0] }) as Case;
  assert.deepEqual(handed([one('vanishes', 10, 0), one('appears', 12, 0)]), []);
  assert.equal(handed([one('vanishes', 10, 0), one('appears', 12, 0), one('appears', 12, 0.5)]).length, 1);
  assert.equal(handed([one('vanishes', 10, 0), one('appears', 40, 0)]).length, 2); assert.equal(handed([one('vanishes', 10, 0), one('appears', 12, 3)]).length, 2);
});
test('in deep water and on a raft nobody floats in the air, over a puddle and over dry land he does', () => {
  assert.ok(afloat(0, -5, -1)); assert.ok(afloat(0, -5, 0.4)); assert.ok(afloat(0, -5, 1.7)); assert.equal(afloat(0, -5, 4), false);
  assert.equal(afloat(0, -0.2, 1), false); assert.equal(afloat(-Infinity, 0, 0.5), false);
});
test('a man on the bridge of a siege tower has a floor that only the picture draws, on a ladder and after the bridge he has not', () => {
  const bridge = CLIMBS.findIndex((c) => c.bridge), ladder = CLIMBS.findIndex((c) => !c.bridge);
  assert.ok(bridged({ 'up/7': 1, 'up/7/w': bridge }, 7)); assert.equal(bridged({ 'up/7': 500, 'up/7/w': bridge }, 7), false);
  assert.equal(bridged({ 'up/7': 1, 'up/7/w': ladder }, 7), false); assert.equal(bridged({ 'up/7': 1, 'up/7/w': bridge }, 8), false);
});
test('the table counts by class and names the cause that was seen', () => {
  const cases = watch('levy', () => ({ at: [1, 0, -10] })), g: Played = { mission: '01-quiet-hours', seed: 1, crew: 1, ticks: 1800, finished: true, acts: [], cases: [...cases, { ...cases[0], kind: 'lost', key: 's9' }], ways: { men: '', horses: '', cars: '' }, stage: 'yes', seconds: 1 } as Played;
  const text = table([g]); assert.match(text, /\*\*01-quiet-hours\*\* \| \*\*all\*\* \| \*\*1\*\* \| 1 \| 0 \| 0 \| 1 \|/); assert.match(text, /soldiers in a wall/); assert.ok(cause(cases[0]).length > 5);
});

test('Last Mile follows the same woman between the street and her seat, including a real jump', () => {
  const id = '11-last-mile', s = new Session({ mission: id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: { ...mission(), id } });
  let tick = 0;
  const look = new Contact(s.game, f => {
    if (tick <= 9 || tick === 18) f.actor('person:ybarra', 'shawl', [0, 0, -6], 'wave', 0);
    if (tick >= 12) f.actor('ybarra', 'shawl', [tick < 15 ? 0.5 : 3.5, 0.5, -6], 'sit', 0);
  }, {}, new Tracer(s.game));
  for (tick = 1; tick <= 18; tick++) {
    const { snapshot, events } = s.step([still]);
    look.after(tick, snapshot, events, [[0, 0]]);
    if (tick === 12) assert.match(look.raw(tick, 'aperson:ybarra'), /ybarra \(sit\).*moved 0.71/);
    if (tick === 18) {
      assert.match(look.raw(tick, 'aperson:ybarra'), /ybarra \(wave\)/);
      assert.match(look.raw(tick, 'aybarra'), /ybarra \(sit\)/);
    }
  }
  look.end(18);
  // The second jump is longer, so the finder groups both and reports its peak at 18.
  const jumps = look.cases.filter(c => c.kind === 'jump');
  assert.deepEqual(jumps.map(c => [c.key, c.from, c.first, c.worst, c.n, c.severe]), [['aperson:ybarra', 15, 15, 18, 2, true]]);
});

test('a driver belongs in his own pickup, the same position in somebody else’s cab is a collision', () => {
  function inCab(other: boolean, slot: number, x = -0.46, leaving = false) {
    return only(watch('levy', () => ({ at: [x, 0.2, -6.4] }), 40, {
      more(t, { game: g }) {
        if (t === 1) g.runtime.act({ vehicle: 'pickup', at: [0, 0, -6], yaw: 0, tag: 'rival' });
        const car = g.runtime.vehicle('rival')!, { army, counters } = g.s, id = army.view.id[0];
        const mine = car.id + 1 + Number(other);
        army.deck[0] = counters['on/' + id] = mine;
        counters['on/' + id + '/s'] = slot;
        if (leaving) counters['on/' + id + '/off'] = 1;
      },
    }), 'bodies');
  }
  assert.equal(inCab(false, 0).length, 0);
  assert.ok(inCab(false, 0, 0.46).some(c => c.what.includes('pickup') && c.severe));
  assert.ok(inCab(false, 0, -0.46, true).some(c => c.what.includes('pickup') && c.severe));
  assert.ok(inCab(true, 0).some(c => c.what.includes('pickup') && c.severe));
  assert.ok(inCab(false, 2).some(c => c.what.includes('pickup') && c.severe));
});

test('a led horse stays in view when released, and is watched while held', () => {
  const s = new Session({ mission: 'lab-contact', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission(), buildings: [] });
  const look = new Contact(s.game, null, {}, new Tracer(s.game));
  s.game.runtime.act({ vehicle: 'horse', at: [-2, 0, -6] });
  const h = s.game.s.vehicles[0];
  h.held = 0;
  for (let t = 1; t <= 50; t++) {
    if (t === 35) h.position = [2, 0, -6];
    if (t === 40) delete h.held;
    const { snapshot, events } = s.step([still]);
    look.after(s.tick, snapshot, events, [[0, 0]]);
  }
  look.end(s.tick);
  assert.deepEqual(only(look.cases, 'appears'), []);
  assert.deepEqual(only(look.cases, 'jump').map(c => [c.from, c.deep]), [[36, 4]]);
});

test('a thrown rider leaves the same horse, but a second or misplaced horse still appears', () => {
  const s = new Session({ mission: 'lab-contact', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission(), buildings: [] });
  const g = s.game, look = new Contact(g, null, {}, new Tracer(g)), v = g.s.army.view;
  g.runtime.act({ spawn: { unit: 'cavalry', at: [0, 0, -6], fixed: true, passive: true, group: 'line' } });
  for (let t = 1; t <= 40; t++) {
    if (t === 35) {
      v.flags[0] &= ~8;
      v.unit[0] = 5;
      for (const [k, x] of [0.25, -2.5, 2.5].entries()) {
        const tag = 'line/horse/' + k;
        if (k !== 1) g.s.counters[tag + '/rider'] = v.id[0];
        g.runtime.act({ vehicle: 'horse', at: [x, 0, -6], tag });
      }
    }
    const { snapshot, events } = s.step([still]);
    look.after(s.tick, snapshot, events, [[0, 0]]);
  }
  look.end(s.tick);
  assert.deepEqual(only(look.cases, 'appears').map(c => c.key), ['v1', 'v2']);
});
