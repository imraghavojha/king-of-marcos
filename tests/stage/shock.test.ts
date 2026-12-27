// Somebody dies, something blows up, something comes down: what the people next to it do. Without a graphics chip.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Course } from '../../src/shared/course.ts';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';
import type { Pose } from '../../src/client/stage/folk/mind.ts';
import type { Frame, Note } from '../../src/client/stage/score.ts';
import { Shock, type Level } from '../../src/client/stage/shock.ts';

const open: Level = { covered: () => false, blocked: () => false, groundHeight: () => 0, panelBase: () => undefined, boxes: [] };
const death = (at: Vec3) => ({ type: 'soldierDeath', position: at }) as unknown as SimEvent, bang = (at: Vec3, kind = 'grenade') => ({ type: 'explosion', position: at, kind }) as unknown as SimEvent;
type Extra = Partial<Note> & { nerve_?: Frame['nerve'] };
const person = (key: string, at: Vec3, pose: Pose, extra: Extra = {}): Note => ({ key, model: 'actor', role: 'student', position: [...at], yaw: 0, pose, ...extra });
/** Plays a scene at 30 steps a second and keeps what was drawn of everybody. */
function play(people: () => Note[], events: Record<number, SimEvent[]>, seconds = 30, level: Level = open, nerve?: Frame['nerve']) {
  const shock = new Shock(), out: (Map<string, Note> & { eyes?: Set<string> })[] = [];
  for (let k = 0; k <= seconds * 30; k++) {
    const f = { t: 10 + k / 30, notes: people(), s: { players: [], people: [] }, nerve } as unknown as Frame;
    if (events[k]) shock.events(events[k]);
    shock.apply(f, level);
    out.push(Object.assign(new Map(f.notes.map((n) => [n.key, n])), { eyes: new Set(shock.eyes.keys()) }));
  }
  return out;
}
const many = (pose: Pose, n = 40, extra: Extra = {}) => () => Array.from({ length: n }, (_, i) => person('p' + i, [Math.cos(i * 0.7) * (3 + (i % 5)), 0, Math.sin(i * 0.7) * (3 + (i % 5))], pose, { yaw: i * 0.9, ...extra }));
const AT: Vec3 = [0, 0, 0], T0 = 30;
const differs = (a: Note, b: Note) => a.pose !== b.pose || Math.abs(Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw))) > 0.02 || Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]) > 0.02;

test('whoever stands or sits there does something within a second and a half, each in their own time', () => {
  for (const pose of ['wait', 'sit', 'talk', 'work', 'kerb', 'floor'] as Pose[]) {
    const all = many(pose), out = play(all, { [T0]: [death(AT)] }), starts = all().map((n) => out.findIndex((m, k) => k >= T0 && differs(m.get(n.key)!, n)));
    const idle = starts.filter((k) => k < 0).length;
    assert.ok(idle <= 40 * 0.1, `${pose}: ${idle} of 40 show nothing`);
    for (const k of starts) if (k >= 0) assert.ok(k >= T0 + 8 && k <= T0 + 45, `${pose}: after ${((k - T0) / 30).toFixed(2)} s`);
    assert.ok(new Set(starts).size > 8, `${pose}: only ${new Set(starts).size} different moments`);
  }
});
test('whoever looks there already shows it in another way', () => {
  const all = () => Array.from({ length: 30 }, (_, i) => person('q' + i, [i * 0.7 - 10, 0, 9], 'wait')).map((n) => ({ ...n, yaw: Math.atan2(n.position[0], n.position[2]) }));
  for (const at of [T0, T0 + 400]) { const out = play(all, { [T0]: [death(AT)], [T0 + 400]: [death(AT)] }, 20), idle = all().filter((n) => n.position[0] ** 2 + 81 < 144 && out.slice(at, at + 60).every((m) => m.get(n.key)!.pose === 'wait')).length; assert.ok(idle <= 2, `${idle} show nothing`); }
});
test('they do not all do the same, and afterwards they are not at once as they were', () => {
  for (const pose of ['wait', 'sit'] as Pose[]) {
    const all = many(pose), out = play(all, { [T0]: [death(AT)] }), poses = new Map<string, number>();
    for (const n of all()) { const p = out[T0 + 40].get(n.key)!.pose!; poses.set(p, (poses.get(p) ?? 0) + 1); }
    assert.ok(poses.size >= 3 && Math.max(...poses.values()) < 28, `${pose}: ${[...poses].join(' ')}`);
    const later = all().filter((n) => differs(out[T0 + 150].get(n.key)!, n)).length;
    assert.ok(later > 30, `${pose}: after five seconds only ${later} of 40 still show it`);
    assert.equal(all().filter((n) => differs(out[T0 + 28 * 30].get(n.key)!, n)).length, 0, 'and at last it is over');
  }
});
test('whoever is on the way keeps the direction and the way of the script', () => {
  for (const pose of ['walk', 'run', 'urge', 'bag', 'child', 'film'] as Pose[]) {
    let k = 0;
    const all = () => { const z = -(k++ * 2.4) / 30; return Array.from({ length: 12 }, (_, i) => person('w' + i, [i - 6, 0, 3 + z], pose)); };
    play(all, { [T0]: [death([3, 0, -6])] }, 4).forEach((m, t) => m.forEach((n, key) => { assert.ok(Math.abs(n.yaw) < 0.01 && Math.abs(n.position[2] - 3 + (t * 2.4) / 30) < 0.01, `${pose}, ${key} at ${(t / 30).toFixed(1)} s`); if (pose !== 'walk' && pose !== 'run') assert.equal(n.pose, pose); }));
  }
});
test('nobody jumps or spins', () => {
  const out = play(many('wait'), { [T0]: [bang(AT)], [T0 + 100]: [death([3, 0, 1])] });
  for (let k = 1; k < out.length; k++) for (const [key, n] of out[k]) {
    const o = out[k - 1].get(key)!, way = Math.hypot(n.position[0] - o.position[0], n.position[2] - o.position[2]), turn = Math.abs(Math.atan2(Math.sin(n.yaw - o.yaw), Math.cos(n.yaw - o.yaw)));
    assert.ok(way < 0.12 && turn < 0.95, `${key} at ${(k / 30).toFixed(2)} s: ${way.toFixed(2)} m, ${turn.toFixed(2)} rad`);
  }
});
test('nobody steps into a wall, over an edge or onto somebody else', () => {
  const moved = (level: Level) => { const all = many('wait'), out = play(all, { [T0]: [death(AT)] }, 5, level), last = out[T0 + 60]; return all().filter((n) => { const p = last.get(n.key)!.position; return Math.hypot(p[0] - n.position[0], p[2] - n.position[2]) > 0.1; }).length; };
  assert.ok(moved(open) >= 5, 'with room some take a step');
  assert.equal(moved({ ...open, blocked: () => true }), 0);
  assert.equal(moved({ ...open, groundHeight: (x, z) => (Math.hypot(x, z) % 1 < 0.5 ? 0 : -3) }) < moved(open), true);
  assert.equal(moved({ ...open, covered: (x, _, z, X, __, Z) => Math.hypot(x - X, z - Z) < 1 }), 0);
  // On something that drives there is no step either: a metre and a half a second.
  let k = 0;
  const ride = () => { const x = (k++ * 1.5) / 30; return Array.from({ length: 20 }, (_, i) => person('r' + i, [x + (i % 5), 0, 3 + (i >> 2)], 'wait')); };
  play(ride, { [T0]: [death(AT)] }, 5).forEach((m, t) => m.forEach((n, key) => { const i = +key.slice(1); assert.ok(Math.abs(n.position[0] - (t * 1.5) / 30 - (i % 5)) < 0.01, `${key} steps on something that drives`); }));
  const pair = () => [person('front', [2, 0, 0], 'wait'), person('behind', [2.52, 0, 0], 'wait')];
  for (const m of play(pair, { [T0]: [death(AT)] }, 5)) assert.ok(m.get('behind')!.position[0] - m.get('front')!.position[0] > 0.3);
});
test('a wall hides a death, but not a bang; fireworks frighten nobody; far away nothing happens', () => {
  const wall: Level = { ...open, covered: () => true }, some = (e: SimEvent, level = open) => { const all = many('wait'), out = play(all, { [T0]: [e] }, 4, level); return all().filter((n) => out.some((m) => differs(m.get(n.key)!, n))).length; };
  assert.equal(some(death(AT), wall), 0);
  assert.ok(some(bang(AT), wall) > 34);
  assert.equal(some(bang(AT, 'firework')), 0);
  assert.equal(some(death([60, 0, 0])), 0);
});
test('whoever cannot moves the eyes only, and a scene can ask for quiet while it lasts', () => {
  for (const pose of ['lie', 'hug', 'comfort', 'tend'] as Pose[]) {
    const all = many(pose, 10), out = play(all, { [T0]: [death(AT)] }, 5);
    for (const m of out) for (const n of all()) assert.ok(!differs(m.get(n.key)!, n), `${pose} moved`);
    assert.equal(out[T0 + 60].eyes!.size, 10, `${pose} looks there`);
  }
  assert.equal(play(many('asleep', 10), { [T0]: [death(AT)] }, 5)[T0 + 60].eyes!.size, 0);
  const all = many('wait', 10), eyes = play(all, { [T0]: [death(AT)] }, 5, open, 'eyes'), still = play(all, { [T0]: [death(AT)] }, 5, open, 'still');
  for (const n of all()) assert.ok(!differs(eyes[T0 + 60].get(n.key)!, n) && !differs(still[T0 + 60].get(n.key)!, n));
  assert.equal(eyes[T0 + 60].eyes!.size, 10);
  assert.equal(still[T0 + 60].eyes!.size, 0);
});
test('the third time says less than the first', () => {
  const all = many('wait'), out = play(all, { [T0]: [death(AT)], [T0 + 660]: [death(AT)], [T0 + 1320]: [death(AT)] }, 75), ducks = (k: number) => all().filter((n) => [40, 50].some((d) => out[k + d].get(n.key)!.pose === 'startle')).length;
  assert.ok(ducks(T0) > ducks(T0 + 1320), `${ducks(T0)} ${ducks(T0 + 660)} ${ducks(T0 + 1320)}`);
});
test('the same on every screen', () => {
  const [a, b] = [0, 1].map(() => play(many('sit'), { [T0]: [bang(AT)] }, 6));
  assert.deepEqual(a.map((m) => [...m.values()]), b.map((m) => [...m.values()]));
});

// ---- Chairs, neighbours and ways out ----

test('some take hold of whoever stands next to them, and both go down, one after the other', () => {
  const people = () => Array.from({ length: 24 }, (_, i) => person('n' + i, [(i >> 1) % 6 * 2.4 - 6 + (i & 1) * 0.9, 0, 3 + Math.floor(i / 12) * 2], 'wait'));
  const shock = new Shock(), held = new Map<string, string>(), down = new Map<string, number>(), apart = new Map<string, number>();
  for (let k = 0; k <= 240; k++) {
    const f = { t: 10 + k / 30, notes: people(), s: { players: [], people: [] } } as unknown as Frame, was = people();
    if (k === T0) shock.events([bang(AT)]);
    shock.apply(f, open);
    for (const [key, e] of shock.eyes) if (e.hand) held.set(key, e.hand);
    f.notes.forEach((n, i) => { if (n.pose !== was[i].pose && !down.has(n.key)) down.set(n.key, k); });
    for (const [a, b] of held) { const [p, q] = [a, b].map((x) => f.notes.find((n) => n.key === x)!.position); apart.set(a, Math.min(apart.get(a) ?? 9, Math.hypot(p[0] - q[0], p[2] - q[2]))); }
  }
  assert.ok(held.size >= 2 && held.size <= 8, `${held.size} of 12 pairs`);
  for (const [a, b] of held) {
    assert.ok(!held.has(b), 'nobody pulls and is pulled');
    assert.ok(down.get(b)! > down.get(a)! && down.get(b)! - T0 <= 27 + 1, `${a} at ${down.get(a)! - T0}, ${b} at ${down.get(b)! - T0}`);
    assert.ok(apart.get(a)! < 0.7 && apart.get(a)! > 0.5, `${a} and ${b}: ${apart.get(a)!.toFixed(2)} m, an arm's length`);
  }
});
/** A house of ten metres with nobody in it, to the right. Behind it nobody is seen from the left. */
const house = (x: number, z: number, r = 0) => x > 4 - r && x < 6 + r && z > -5 - r && z < 5 + r;
const town: Level = { ...open, blocked: (x, _y, z, r) => house(x, z, r), covered: (x, _y, z, X, _Y, Z) => { for (let k = 0; k <= 60; k++) if (house(x + ((X - x) * k) / 60, z + ((Z - z) * k) / 60)) return true; return false; } };
const few = () => Array.from({ length: 10 }, (_, i) => person('l' + i, [0.5 + (i % 5) * 0.8, 0, 3 + (i >> 2) * 1.2], 'wait'));
test('whoever has a free way to a corner goes there, round the house and not through it, and comes back', () => {
  const at: Vec3 = [-3, 0, 0], out = play(few, { [T0]: [death(at)] }, 150, town);
  const gone = few().filter((n) => out.some((m) => Math.hypot(m.get(n.key)!.position[0] - n.position[0], m.get(n.key)!.position[2] - n.position[2]) > 2));
  assert.ok(gone.length >= 2 && gone.length < 10, `${gone.length} of 10 leave`);
  for (const n of gone) {
    let far = 0;
    out.forEach((m, k) => {
      const p = m.get(n.key)!, was = k ? out[k - 1].get(n.key)! : p, way = Math.hypot(p.position[0] - was.position[0], p.position[2] - was.position[2]), turn = Math.abs(Math.atan2(Math.sin(p.yaw - was.yaw), Math.cos(p.yaw - was.yaw)));
      assert.ok(!house(p.position[0], p.position[2], 0.2), `${n.key} is in the wall at ${(k / 30).toFixed(1)} s`);
      assert.ok(way < 0.16 && turn < 0.95, `${n.key} jumps at ${(k / 30).toFixed(1)} s: ${way.toFixed(2)} m, ${turn.toFixed(2)}`);
      if (Math.hypot(p.position[0] - n.position[0], p.position[2] - n.position[2]) > 2 && town.covered(at[0], 1.3, at[2], p.position[0], 0.8, p.position[2])) far++;
    });
    assert.ok(far > 30 * 30, `${n.key} is hidden for ${(far / 30).toFixed(0)} s`);
    const last = out.at(-1)!.get(n.key)!;
    assert.ok(Math.hypot(last.position[0] - n.position[0], last.position[2] - n.position[2]) < 0.05 && last.pose === 'wait', `${n.key} is back`);
  }
});
test('two who leave at the same time do not walk through each other, there or back', () => {
  let through = 0, both = 0;
  for (const x of [-3, -2, -1, 0]) for (const z of [-2, 0, 1, 2]) {
    const out = play(few, { [T0]: [death([x, 0, z])] }, 130, town);
    for (let k = 1; k < out.length; k++) {
      const all = [...out[k].values()].map((n) => ({ n, step: Math.hypot(n.position[0] - out[k - 1].get(n.key)!.position[0], n.position[2] - out[k - 1].get(n.key)!.position[2]) })).filter((q) => q.step > 0.012);
      for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { both++; if (Math.hypot(all[i].n.position[0] - all[j].n.position[0], all[i].n.position[2] - all[j].n.position[2]) < 0.35) through++; }
    }
  }
  assert.ok(both > 2000, `${both} steps of two at once`);
  assert.ok(through <= both * 0.002, `${through} of ${both} steps through each other`);
});
test('nobody leaves through a fight, from an open field, or who belongs to the game itself', () => {
  const leave = (people: () => Note[], level: Level, soldiers?: [number, number][], players: Vec3[] = []) => {
    const shock = new Shock(); let most = 0;
    for (let k = 0; k <= 1200; k++) {
      const a = soldiers ?? [], f = { t: 10 + k / 30, notes: people(), s: { players: players.map((position) => ({ position })), people: [], soldiers: { count: a.length, x: a.map((m) => m[0]), y: a.map(() => 0), z: a.map((m) => m[1]), anim: a.map(() => 0) } } } as unknown as Frame;
      if (k === T0) shock.events([death([-3, 0, 0])]);
      shock.apply(f, level);
      f.notes.forEach((n, i) => (most = Math.max(most, Math.hypot(n.position[0] - people()[i].position[0], n.position[2] - people()[i].position[2]))));
    }
    return most;
  };
  assert.ok(leave(few, town) > 3, 'the way is free');
  assert.ok(leave(few, open) < 1, 'nowhere to hide');
  assert.ok(leave(few, town, [[5, 9]]) < 1, 'a soldier stands at the corner');
  assert.ok(leave(() => few().map((n) => ({ ...n, key: 'person:' + n.key })), town) < 1, 'the game knows where they are');
  assert.ok(leave(() => few().map((n) => ({ ...n, pose: 'help' as Pose })), town) < 1, 'whoever wants something stays');
});
test('whoever is leaving stops before a soldier with the hands up, and goes on once he has passed', () => {
  let stopped = 0;
  // He runs past the corner of the house, each time a little later, once and for all or to stand there for a while.
  for (const [late, stands] of [[-3, 0], [-2.5, 0], [-2, 0], [-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [1, 0], [-2, 12], [-1, 12]]) {
    const shock = new Shock(), was = new Map<string, Vec3>(), top = new Map<string, number>(), up = new Set<string>(), start = few();
    for (let k = 0; k <= 55 * 30; k++) {
      const t = k / 30 - 1 - late, there = 26 / 3.4, x = 30 - 3.4 * (t < there ? Math.max(0, t) : Math.max(there, t - stands)), z = 6.4;
      const f = { t: 10 + k / 30, notes: few(), s: { players: [], people: [], soldiers: { count: 1, id: [7], x: [x], y: [0], z: [z], anim: [0] } } } as unknown as Frame;
      if (k === T0) shock.events([death([-3, 0, 0])]);
      shock.apply(f, town);
      f.notes.forEach((n, i) => {
        const p = n.position, w = was.get(n.key) ?? p, step = Math.hypot(p[0] - w[0], p[2] - w[2]), now = Math.hypot(p[0] - x, p[2] - z), then = Math.hypot(w[0] - x, w[2] - z), out = Math.hypot(p[0] - start[i].position[0], p[2] - start[i].position[2]);
        was.set(n.key, [...p]);
        if (out > 1 && n.pose === 'frozen' && shock.eyes.get(n.key)) up.add(n.key);
        if (out > 1) assert.ok(step < 0.03 || now > then - 1e-6 || now > 1.7, `${n.key} walks up to him: ${now.toFixed(2)} m at ${(k / 30).toFixed(1)} s, he came at ${late}`);
        top.set(n.key, Math.max(top.get(n.key) ?? 0, out));
        assert.ok(out > 1.5 || top.get(n.key)! < 2.5, `${n.key} is back in the crowd at ${(k / 30).toFixed(1)} s`);
      });
    }
    stopped += up.size;
    for (const key of up) { const p = was.get(key)!; assert.ok(town.covered(-3, 1.3, 0, p[0], 0.8, p[2]), `${key} gets there in the end`); }
  }
  assert.ok(stopped >= 6, `${stopped} have stopped`);
});

test('whoever pushes a car that rolls ducks behind it and goes on, and one that stands moves the eyes only', () => {
  for (const speed of [0.55, 1.25]) {
    let k = -1;
    const out = play(() => (k++, Array.from({ length: 12 }, (_, i) => person('pushes' + i, [(speed * k) / 30, 0, i], 'push', { yaw: -Math.PI / 2 }))), { [T0]: [bang([11, 0, 6])] }, 12);
    for (let i = 0; i < 12; i++) {
      const down = out.flatMap((m, t) => (m.get('pushes' + i)!.pose === 'startle' ? [t - T0] : [])), n = out.at(-1)!.get('pushes' + i)!;
      assert.ok(down.length > 30 && down.length < 66 && down[0] >= 8 && down[0] < 28, `${i} at ${speed} m/s: ${down.length} pictures from ${down[0]}`);
      assert.equal(n.pose, 'push'); assert.ok(out.every((m, t) => Math.abs(m.get('pushes' + i)!.position[0] - (speed * t) / 30) < 1e-6), 'stays behind the car');
    }
  }
  const out = play(many('push'), { [T0]: [bang(AT)] }, 8);
  assert.ok(out.every((m) => [...m.values()].every((n) => n.pose === 'push')));
});
test('something large is on its way: they look up before it strikes, and the blow still comes on top of it', () => {
  const course = new Course({ pieces: [{ id: 'slab', at: [0, 10, 0], blocks: [{ at: [0, 0, 0], half: [3, 0.2, 2] }], keys: [{ t: 0.1 }, { t: 1.5, move: [0, -9.8, 0], ease: 'fall' }], cues: [{ t: 1.5, what: 'hit', energy: 0.8 }] }] });
  course.state.starts[0] = T0;
  const all = many('wait', 30), shock = new Shock(), level = { ...open, course }, hit = T0 + 45, before = new Set<string>(), after = new Set<string>();
  for (let k = 0; k < hit + 60; k++) {
    const f = { t: 10 + k / 30, notes: all(), s: { players: [], people: [] } } as unknown as Frame, calm = all();
    course.now = k;
    if (k === hit) shock.events([{ type: 'heave', piece: 'slab', what: 'hit', position: [0, 0, 0], energy: 0.8 } as unknown as SimEvent]);
    shock.apply(f, level);
    f.notes.forEach((n, i) => { if (differs(n, calm[i])) (k < hit ? before : after).add(n.key + (k < hit ? '' : n.pose)); });
  }
  assert.ok(before.size >= 15, `${before.size} of 30 show something before it strikes`);
  assert.ok([...after].some((k) => k.endsWith('startle') || k.endsWith('cower')), 'and some go down when it does');
});

test('after the blast standing bystanders come up separately by four seconds and do not duck again', () => {
  const all = many('wait'), out = play(all, { [T0]: [bang(AT)] }, 8);
  const rises = [];
  for (const { key } of all()) {
    const low = out.map(m => ['startle', 'cower'].includes(m.get(key)!.pose!));
    if (!low.includes(true)) continue;
    const up = low.lastIndexOf(true) + 1;
    assert.ok(up >= T0 + 60 && up <= T0 + 120, key + ' up at ' + (up - T0) / 30);
    assert.ok(low.slice(low.indexOf(true), up).every(Boolean));
    rises.push(up);
  }
  assert.ok(rises.length > 10 && new Set(rises).size >= 8);
});
