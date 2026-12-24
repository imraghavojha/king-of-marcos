// Somebody dies, something blows up, something comes down: what the people next to it do. Without a graphics chip.
import assert from 'node:assert/strict';
import test from 'node:test';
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
