// Bodies that nobody leads (src/shared/bodies.ts): thrown, down stairs, against a rail, on ground that moves, in a stream. With the host and his own machine side by side.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Predictor } from '../../src/client/core/predict.ts';
import { quantizeInput } from '../../src/shared/codec.ts';
import { Course, type Block, type CourseDef, type CourseState } from '../../src/shared/course.ts';
import { Button, type InputFrame, type PlayerState, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { World } from '../../src/sim/world.ts';
import { arena, building, config, wall } from './arenas.ts';
import { wired } from './wire.ts';

const still: InputFrame = { seq: 0, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 }, say = (...x: unknown[]) => { if (process.env.SAY) console.log('#', ...x); };
interface Step { p: Vec3; v: Vec3; floored: number; stunt?: string }
type Act = (g: Game, t: number) => void;
/** `n` people play it, each with a machine of his own that predicts, 75 ms away. Acts are given by the host. */
function play(def: CourseDef, starts: Vec3[], ticks: number, act: Act, keys: (t: number, id: number, p: PlayerState) => Partial<InputFrame> = () => ({}), panels: ReturnType<typeof wall>[] = []) {
  const course: CourseDef = { ...def }, buildings = panels.length ? [building(...panels)] : [], g = new Game(config(5, starts.length), { mission: arena({ start: starts[0], course }), buildings });
  g.s.players.forEach((p, i) => { p.position = [...starts[i]]; });
  const step = wired(g), men = starts.map(() => { const w = new World(buildings); w.course = new Course(course); return { w, guess: new Predictor(w), up: [] as InputFrame[], down: [] as { me: PlayerState; course: CourseState; crew: PlayerState[] }[], worst: 0, at: 0, path: [] as Step[] }; });
  for (let t = 1; t <= ticks; t++) {
    act(g, t);
    men.forEach((m, id) => { const f = quantizeInput({ ...still, ...keys(t, id, g.s.players[id]), seq: t }); m.guess.step(f); m.up.push(f); if (m.up.length > 2) g.input(id, m.up.shift()!); });
    const packet = step();
    men.forEach((m, id) => {
      m.down.push(structuredClone({ me: packet.players[id], course: packet.world.course!, crew: packet.players }));
      if (m.down.length > 2) { const d = m.down.shift()!; m.w.course!.state = d.course; m.w.crew = d.crew; m.guess.answer(d.me); if (t > 8 && m.guess.lastError > m.worst) [m.worst, m.at] = [m.guess.lastError, t]; }
      const p = g.s.players[id]; m.path.push({ p: [...p.position], v: [...p.velocity], floored: p.floored ?? 0, stunt: p.stunt?.kind });
    });
  }
  return { g, men };
}
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** In seconds and metres: in the air, on the ground while moving, down altogether, how far, and the highest he was over his start. */
function tale(path: Step[]) {
  const from = path.findIndex((s) => s.floored), end = path.findIndex((s, i) => i > from && !s.floored), part = path.slice(from, end < 0 ? undefined : end), air = part.filter((s) => s.v[1] !== 0).length;
  let slid = 0; part.forEach((s, i) => { if (i && s.v[1] === 0) slid += flat(s.p, part[i - 1].p); });
  return { from, end, air: air / 30, down: part.length / 30, slid, far: flat(part[0].p, part.at(-1)!.p), top: Math.max(...part.map((s) => s.p[1])) - path[Math.max(0, from - 1)].p[1], part };
}
const told = (t: ReturnType<typeof tale>) => `air ${t.air.toFixed(2)} s, slid ${t.slid.toFixed(2)} m, far ${t.far.toFixed(2)} m, down ${t.down.toFixed(2)} s, up ${t.top.toFixed(2)} m`;
const slab = (at: Vec3, half: Vec3, more: Partial<Block> = {}): Block => ({ at, half, ...more });
const ground = { id: 'ground', at: [0, 0, 0] as Vec3, blocks: [slab([0, -0.5, 0], [60, 0.5, 60])], keys: [] };
/** Twelve steps down towards -z, 17 by 28 cm, from 2.04 m at z 0. */
const stairs = { id: 'stairs', at: [0, 0, 0] as Vec3, keys: [], blocks: [slab([0, 1.02, 3], [3, 1.02, 3]), ...Array.from({ length: 11 }, (_, k) => { const top = 2.04 - 0.17 * (k + 1); return slab([0, top / 2, -0.14 - 0.28 * k], [3, top / 2, 0.14]); })] };
const slab_ = (id: string, at: Vec3, half: Vec3) => ({ id, at, keys: [], blocks: [slab([0, 0, 0], half)] });
const never = (path: Step[], name: string) => path.forEach((s, i) => { if (i && s.floored && path[i - 1].v[1] === 0 && s.v[1] === 0) assert.ok(s.p[1] <= path[i - 1].p[1] + 0.02, `${name}: lifted by ${(s.p[1] - path[i - 1].p[1]).toFixed(2)} m at ${i}`); });

test('a push on the flat: he falls with 9.81, slides, lies, and is up again', () => {
  for (const [push, hurry] of [[[0, 0, -4], false], [[0, 3, -7], false], [[0, 3, -7], true]] as [Vec3, boolean][]) {
    const { men: [m] } = play({ pieces: [ground] }, [[0, 0, 0]], 200, (g, t) => { if (t === 10) g.runtime.act({ throw: push }); }, (t) => (hurry && t > 24 ? { moveY: 1 } : {})), r = tale(m.path);
    say('flat', push, hurry, told(r), 'worst', m.worst.toFixed(3), 'at', m.at);
    assert.ok(r.from > 0 && r.end > 0); if (push[1]) assert.ok(Math.abs(r.air - 6 / 9.81) < 0.1, `${r.air} s in the air`);
    for (let i = 1; i < r.part.length; i++) if (r.part[i].v[1] && r.part[i - 1].v[1]) assert.ok(Math.abs((r.part[i - 1].v[1] - r.part[i].v[1]) * 30 - 9.81) < 0.3, 'gravity');
    assert.ok(m.worst < 0.1, `corrected by ${m.worst} m at ${m.at}`); never(m.path, 'flat');
  }
});
test('a throw with an aim brings him down there whatever he did a moment before, by falling alone, and his own machine knows it too', () => {
  const aim: Vec3 = [3, 0, -4];
  for (const [moveX, moveY] of [[0, 0], [1, 0], [-1, 0], [0, 1]]) {
    const { men } = play({ pieces: [ground] }, [[0, 0, 0]], 120, (g, t) => { if (t === 10) g.runtime.act({ throw: [0, 5.7, 0], aim, player: 0 }); }, (t) => (t < 24 ? { moveX, moveY } : {})), t = tale(men[0].path), down = t.part.find((s, i) => i > 5 && s.v[1] === 0)!;
    assert.ok(flat(down.p, aim) < 0.35, `${moveX} ${moveY}: he comes down at ${down.p.map((v) => v.toFixed(2))}. ${told(t)}`);
    // In the air nothing pulls him: along the ground he keeps the speed he left with.
    const air = t.part.filter((s, i) => i > 1 && s.v[1] !== 0).slice(0, -1), fast = air.map((s) => Math.hypot(s.v[0], s.v[2]));
    assert.ok(Math.max(...fast) - Math.min(...fast) < 0.05, `${fast.map((v) => v.toFixed(2))}`);
    assert.ok(men[0].worst < 0.05, `off by ${men[0].worst} at ${men[0].at}`);
  }
  // Too far for a throw: he falls short, with 7 metres a second and no more.
  const { men } = play({ pieces: [ground] }, [[0, 0, 0]], 120, (g, t) => { if (t === 10) g.runtime.act({ throw: [0, 5.7, 0], aim: [0, 0, -40], player: 0 }); });
  assert.ok(Math.max(...men[0].path.map((s) => Math.hypot(s.v[0], s.v[2]))) < 7.01);
});
test('the measure itself: what only the host knows shows as a correction', () => {
  const { men: [m] } = play({ pieces: [ground] }, [[0, 0, 0]], 60, (g, t) => { if (t === 20) g.s.players[0].velocity[0] = 5; }); say('control', m.worst); assert.ok(m.worst > 0.1, `${m.worst}`);
});
test('down the stairs he goes down and not up, and up the stairs the steps stop him', () => {
  for (const [name, start, push] of [['down', [0, 2.04, 0.5], [0, 0, -4]], ['down, thrown', [0, 2.04, 1], [0, 2.5, -6]], ['up', [0, 0, -4.5], [0, 0, 6]], ['up, thrown', [0, 0, -4.5], [0, 3, 5]]] as [string, Vec3, Vec3][]) {
    const { men: [m] } = play({ pieces: [ground, stairs] }, [start], 240, (g, t) => { if (t === 10) g.runtime.act({ throw: push }); }), r = tale(m.path);
    say(name, told(r), 'from', start, 'to', r.part.at(-1)!.p.map((n) => +n.toFixed(2)), 'worst', m.worst.toFixed(3)); if (process.env.SAY === '2') r.part.forEach((s, i) => say(i, s.p.map((n) => n.toFixed(2)).join(' '), s.v.map((n) => n.toFixed(2)).join(' '), s.floored));
    never(m.path, name); assert.ok(r.end > 0, name); assert.ok(m.worst < 0.1, `${name}: corrected by ${m.worst}`);
    if (name.startsWith('down')) assert.ok(r.part.at(-1)!.p[1] < 1.9, name); if (name === 'up') assert.ok(r.part.at(-1)!.p[1] < 0.05 && r.part.at(-1)!.p[2] < -2.9, name);
  }
});
test('who lies and slides over a rim gets hold of its lip, each in his own place; too fast he does not, and where there is no lip he falls', () => {
  const roof = { id: 'roof', at: [0, 6, 0] as Vec3, keys: [], blocks: [slab([0, -0.2, 0], [4, 0.2, 3])] }, lip = { id: 'lip', on: 'roof', a: [-4, 0, -3] as Vec3, b: [4, 0, -3] as Vec3, out: [0, -1] as [number, number] };
  const over = (speed: number, edges: unknown[], z: number) => play({ pieces: [ground, roof], edges } as never, [[0, 6, z], [0.15, 6, z]], 130, (g, t) => { if (t === 10) g.runtime.act({ throw: [0, 0, -speed] }); });
  const { g, men } = over(4, [lip], -2), [a, b] = g.s.players; say('lip', men.map((m) => [m.path.find((s) => s.stunt)?.v.map((v) => v.toFixed(1)).join(), m.worst.toFixed(3)]), a.position, b.position);
  for (const m of men) { assert.ok(m.path.some((s) => s.floored) && m.path.some((s) => s.stunt === 'hang'), 'he catches it'); assert.ok(Math.min(...m.path.map((s) => s.p[1])) > 3.5, 'and does not fall'); assert.ok(m.worst < 0.1, `corrected by ${m.worst} at ${m.at}`); }
  assert.ok(Math.abs(a.position[0] - b.position[0]) > 0.55, `side by side: ${a.position[0]} ${b.position[0]}`);
  for (const m of [...over(4, [], -2).men, ...over(11, [lip], -2).men]) assert.ok(!m.path.some((s) => s.stunt === 'hang' && s.floored) && m.path.at(-1)!.p[1] < 0.6, `he falls: ${m.path.at(-1)!.p}`);
});
test('no rail and no wall lets him through, however thin and however fast', () => {
  const rail = { id: 'rail', at: [0, 0, -3] as Vec3, keys: [], blocks: [0.35, 0.7, 1.05].map((y) => slab([0, y, 0], [6, 0.02, 0.02])) };
  for (const speed of [3, 6, 10, 14]) for (const side of [0, 5]) {
    const { men: [m] } = play({ pieces: [ground, rail] }, [[0, 0, 0]], 150, (g, t) => { if (t === 10) g.runtime.act({ throw: [side, 0, -speed] }); }), r = tale(m.path);
    say('rail', speed, side, told(r), 'z', Math.min(...m.path.map((s) => s.p[2])).toFixed(2), 'worst', m.worst.toFixed(3)); assert.ok(Math.min(...m.path.map((s) => s.p[2])) > -2.8, `${speed}`); assert.ok(m.worst < 0.1);
    const w = play({ pieces: [ground] }, [[0, 0, 0]], 100, (g, t) => { if (t === 10) g.runtime.act({ throw: [side, 0, -speed] }); }, undefined, [wall([0, 1.5, -3], [9, 1.5, 0.05], { health: 1e9 })]).men[0]; assert.ok(Math.min(...w.path.map((s) => s.p[2])) > -2.8, `wall ${speed}`);
  }
});
test('a floor that tips lets him slide down it, one that stops dead throws him on, and one that jerks makes him stumble', () => {
  const tips: CourseDef = { pieces: [ground, { id: 'floor', at: [0, 6, 0], blocks: [slab([0, -0.2, 0], [4, 0.2, 8], { surface: 'wood' })], keys: [{ t: 2, turn: [0, 0.6, 0] }] }] };
  const a = play(tips, [[0, 6, 0]], 240, (g, t) => { if (t === 5) { g.runtime.act({ piece: 'floor', do: 'start' }); g.runtime.act({ throw: [0, 0, 1.5], in: 0.8 }); } }).men[0], r = tale(a.path);
  say('tips', told(r), 'end', a.path.at(-1)!.p.map((n) => +n.toFixed(2)), 'worst', a.worst.toFixed(3), a.at); assert.ok(a.path.at(-1)!.p[1] < 0.1 && a.path.at(-1)!.p[2] > 6, `${a.path.at(-1)!.p}`); assert.ok(a.worst < 0.15, `${a.worst}`);
  const runs = (v: number): CourseDef => ({ pieces: [ground, { id: 'car', at: [0, 1, 0], blocks: [slab([0, -0.2, 0], [3, 0.2, 6], { surface: 'wood' })], keys: [{ t: 2, move: [0, 0, -v], ease: 'fall' }] }] });
  for (const v of [1.5, 8]) {
    const m = play(runs(v), [[0, 1, 0]], 200, (g, t) => { if (t === 5) g.runtime.act({ piece: 'car', do: 'start' }); }).men[0], stop = 5 + 12 + 60, far = -v - m.path[stop + 80].p[2];
    say('stops dead from', v, 'on by', far.toFixed(2), 'floored', Math.max(...m.path.map((s) => s.floored)), 'worst', m.worst.toFixed(3), 'at', m.at, m.path.some((s) => s.floored) ? told(tale(m.path)) : '');
    assert.equal(m.path.some((s) => s.floored), v > 4); assert.ok(far > 0.15 && far < 1 + (v * v) / 7, `${far}`); assert.ok(m.worst < 0.15, `${m.worst} at ${m.at}`);
  }
});
test('the piece that meets him throws him by its speed, and one that is not named only pushes him', () => {
  const beam = (v: number): CourseDef => ({ pieces: [ground, { id: 'beam', at: [0, 0.9, 9], blocks: [slab([0, 0, 0], [3, 0.5, 0.2])], keys: [{ t: 16 / v, move: [0, 0, -16], ease: 'linear' }] }] }), far: number[] = [];
  for (const v of [3, 6, 9]) {
    const m = play(beam(v), [[0, 0, 0]], 260, (g, t) => { if (t === 5) { g.runtime.act({ piece: 'beam', do: 'start' }); g.runtime.act({ throw: 'beam', lasts: 6 }); } }).men[0], r = tale(m.path), fast = Math.max(...r.part.map((s) => Math.hypot(...s.v)));
    say('beam', v, told(r), 'fast', fast.toFixed(1), 'worst', m.worst.toFixed(3), 'at', m.at); assert.ok(r.from > 0 && fast > v * 0.9 && fast < v * 1.5, `${fast}`); assert.ok(m.worst < 0.15, `${m.worst}`); far.push(fast);
  }
  assert.ok(far[0] < far[1] && far[1] < far[2]);
});
/** A channel with water that stands 2.5 m over its bed, and runs towards -z. The ground of the arena is at 0, so it lies above it. */
const channel = (speed: number, more: object = {}): CourseDef => ({
  pieces: [{ id: 'bed', at: [0, 4, 0], keys: [], blocks: [slab([0, -3, -20], [6, 0.5, 40]), slab([-6, 0, -20], [0.5, 3.5, 40]), slab([6, 0, -20], [0.5, 3.5, 40])] }],
  streams: [{ id: 'river', kind: 'water', points: [[0, 4, 12], [0, 4, -50]], width: 6, speed, level: 0, ...more }],
});
test('a stream takes him slowly at first, never faster than it is, he can steer, and it brings him nowhere', () => {
  const go: Act = (g, t) => { if (t === 5) g.runtime.act({ stream: 'river', do: 'start' }); };
  const run = (id: string, keys: Partial<InputFrame>) => { const m = play(channel(5), [[0, 2.76, 8]], 150, go, () => keys).men[0], v = m.path.map((s) => -s.v[2]), top = Math.max(...v), begin = m.path.findIndex((s) => s.stunt === 'borne'), half = v.findIndex((n) => n > 2.5); say('river', id, 'taken at', begin, 'half its speed after', ((half - begin) / 30).toFixed(2), 'most', top.toFixed(2), 'end', m.path.at(-1)!.p.map((n) => +n.toFixed(2)), 'high', Math.max(...m.path.slice(begin).map((s) => s.p[1])).toFixed(2), 'low', Math.min(...m.path.slice(begin).map((s) => s.p[1])).toFixed(2), 'worst', m.worst.toFixed(3), 'at', m.at); return { m, top, half: (half - begin) / 30 }; };
  const a = run('lets go', {}), b = run('to the side', { moveX: 1 }), c = run('against it', { moveY: -1 });
  assert.ok(a.top < 6.5 && a.half > 0.15 && a.half < 1.2, `${a.top} ${a.half}`); assert.ok(b.m.path.at(-1)!.p[0] > a.m.path.at(-1)!.p[0] + 1.5); assert.ok(c.m.path.at(-1)!.p[2] > a.m.path.at(-1)!.p[2] + 2);
  for (const r of [a, b, c]) assert.ok(r.m.worst < 0.15, `${r.m.worst} at ${r.m.at}`);
  const stops = play(channel(5), [[0, 2.76, 8]], 200, (g, t) => { go(g, t); if (t === 60) g.runtime.act({ stream: 'river', do: 'stop' }); }).men[0]; assert.equal(stops.path.at(-1)!.stunt, undefined);
});
test('four at once, thrown, and in the water: every machine has each of them where the host has him, and twice the same is the same', () => {
  const both = () => play({ ...channel(6), pieces: [...channel(6).pieces!, { id: 'pier', at: [0, 4.4, 9], keys: [], blocks: [slab([0, -0.2, 0], [5, 0.2, 3])] }] }, [[-2, 4.4, 8], [-0.7, 4.4, 8.5], [0.7, 4.4, 9], [2, 4.4, 9.5]], 200, (g, t) => { if (t === 5) g.runtime.act({ stream: 'river', do: 'start' }); if (t === 20) g.runtime.act({ throw: [0, 2.5, -6], near: [0, 4.4, 9], radius: 5 }); }, (t, id) => ({ moveX: id % 2 ? 0.5 : -0.5, yaw: t * 0.01 }));
  const a = both(), b = both(); a.men.forEach((m, i) => { say('four', i, told(tale(m.path)), 'end', m.path.at(-1)!.p.map((n) => +n.toFixed(2)), m.path.at(-1)!.stunt, 'worst', m.worst.toFixed(3), 'at', m.at); assert.deepEqual(m.path, b.men[i].path); assert.ok(m.path.some((s) => s.stunt === 'borne')); assert.ok(m.worst < 0.3, `${i}: ${m.worst} at ${m.at}`); });
});
test('two on one ladder: the lower one waits under the shoes of the other, and takes hold only when there is room', () => {
  const ladder: CourseDef = { pieces: [ground, slab_('wall', [0, 5, -0.6], [2, 5, 0.3])], lines: [{ id: 'up', kind: 'climb', points: [[0, 0.02, 0], [0, 9, 0]], out: [0, 1] }] };
  const { g, men } = play(ladder, [[0, 0, 0.1], [0.3, 0, 0.3]], 260, () => {}, () => ({ moveY: 1 })), both = men[0].path.map((s, i) => (s.stunt === 'climb' && men[1].path[i].stunt === 'climb' ? Math.abs(s.p[1] - men[1].path[i].p[1]) : Infinity));
  say('ladder', 'nearest', Math.min(...both).toFixed(2), 'worst', men.map((m) => m.worst.toFixed(3)).join(), g.s.players.map((p) => p.position.map((n) => +n.toFixed(2)))); assert.ok(both.some((n) => n < 5) && Math.min(...both) > 1.75, `${Math.min(...both)}`); for (const m of men) assert.ok(m.worst < 0.35, `${m.worst} at ${m.at}`);
});
test('a shoulder in passing makes him reel and he keeps his feet', () => {
  const { men: [m] } = play({ pieces: [ground] }, [[0, 0, 0]], 90, (g, t) => { if (t === 10) g.runtime.act({ throw: [2.2, 0, 0], stands: true }); }); say('shoulder', m.path.at(-1)!.p, m.worst); assert.ok(!m.path.some((s) => s.floored)); assert.ok(m.path.at(-1)!.p[0] > 0.25 && m.path.at(-1)!.p[0] < 1.6, `${m.path.at(-1)!.p}`); assert.ok(m.worst < 0.1);
});
test('off an edge he falls like everything else, and a jump of his own is what it was', () => {
  const roof = { id: 'roof', at: [0, 0, 0] as Vec3, keys: [], blocks: [slab([0, 3, 3], [3, 3, 3])] };
  for (const jumps of [false, true]) {
    const { men: [m] } = play({ pieces: [ground, roof] }, [[0, 6, 0.6]], 120, () => {}, (t) => ({ moveY: 1, ...(jumps && t >= 6 && t < 9 && { buttons: Button.jump }) })), air = m.path.map((s, i) => ({ i, a: i ? (s.v[1] - m.path[i - 1].v[1]) * 30 : 0, s })).filter(({ i, s }) => i && s.v[1] !== 0 && m.path[i - 1].v[1] !== 0);
    say('edge', jumps, air.length, 'ticks', air.map(({ a }) => a.toFixed(1)).join(' ')); assert.ok(air.slice(-8).every(({ a }) => Math.abs(a + 9.81) < 0.2)); assert.ok(m.worst < 0.1, `${m.worst}`);
  }
  const { men: [f] } = play({ pieces: [ground] }, [[0, 0, 0]], 60, () => {}, (t) => (t >= 6 && t < 9 ? { buttons: Button.jump } : {})), up = f.path.filter((s) => s.v[1] !== 0).length, top = Math.max(...f.path.map((s) => s.p[1])); say('jump on the flat', up, top); assert.ok(up === 20 || up === 19, `${up}`);
});
test('who is still towed: only the lines that were there on 26 December, and fewer from now on', () => {
  const found: string[] = [], look = (dir: string) => { for (const e of readdirSync(dir, { withFileTypes: true })) if (e.isDirectory()) look(`${dir}/${e.name}`); else if (e.name.endsWith('.ts')) { const n = readFileSync(`${dir}/${e.name}`, 'utf8').match(/kind: 'sweep'/g)?.length ?? 0; if (n) found.push(`${dir.replace('content/missions/', '')}/${e.name} ${n}`); } };
  look('content/missions'); say(found);
  const most: Record<string, number> = { '05-still-water/house.ts': 1, '05-still-water/room.ts': 2, '05-still-water/walk.ts': 1, '06-home-court/board.ts': 7, '06-home-court/ladder.ts': 2, '07-high-water/course.ts': 2, '09-top-down/places.ts': 2, '10-epiphany/mast.ts': 3, '12-quiet-floor/well.ts': 2, '16-first-day/breach.ts': 2, 'yard/tower.ts': 1 };
  for (const f of found) { const [file, n] = f.split(' '); assert.ok(+n <= (most[file] ?? 0), `${file} tows somebody along ${n} lines, ${most[file] ?? 0} are allowed: use { throw } or a stream, src/shared/bodies.ts`); }
});

test('by a script: he lies as long as it says, and sooner up when his player wants to; an old tow ends in a fall and not in a crouch', () => {
  for (const [still, hurry] of [[undefined, false], [1.1, false], [1.1, true]] as [number | undefined, boolean][]) {
    const { men: [m] } = play({ pieces: [ground] }, [[0, 0, 0]], 160, (g, t) => { if (t === 10) g.runtime.act({ throw: [0, 0, 0], still }); }, (t) => (hurry && t > 40 ? { moveY: 1 } : {})), r = tale(m.path);
    say('script', still, hurry, told(r), 'worst', m.worst.toFixed(3));
    const most = Math.max(...r.part.map((s) => s.floored)), lies = r.part.filter((s, i) => i > 0 && s.floored > 36 && s.floored < most).length / 30;
    assert.ok(r.far < 0.02 && m.worst < 0.02, `moved ${r.far} m, corrected by ${m.worst} m`);
    // From the back to standing he takes at least 0.8 s, however much his player wants: nothing of it is left out.
    if (hurry) { const ups = r.part.filter((s) => s.floored <= 36).length / 30; assert.ok(r.down <= 2.1 && ups >= 0.8 && ups <= 1.2 && r.part.every((s, i) => !i || s.floored > r.part[i - 1].floored - 3 || s.floored === 35), `${r.down} s, ${ups} s of it getting up`); } else if (still) assert.ok(Math.abs(lies - still) < 0.1, `lies ${lies} s`); else assert.ok(r.down > 1 && r.down < 1.5, `${r.down} s`);
  }
  const { men: [m] } = play({ pieces: [ground], lines: [{ id: 'drag', kind: 'sweep', points: [[0, 0, 0], [0, 0, -12]], speed: 7 }] }, [[0, 0, 0.5]], 200, (g, t) => { if (t === 10) g.runtime.act({ sweep: 'drag' }); }), r = tale(m.path);
  say('towed', told(r), 'worst', m.worst.toFixed(3)); assert.ok(m.path.some((s) => s.stunt === 'swept') && !m.path.some((s) => s.stunt === 'rise')); assert.ok(r.down > 1 && r.slid < 0.6 && m.worst < 0.1, `${told(r)}, ${m.worst}`);
});

test('down from a height: from one metre he stands, from three he rolls, from nearly five he goes down', () => {
  for (const high of [1, 3.3, 4.8]) {
    const { men: [m] } = play({ pieces: [ground, { id: 'box', at: [0, high / 2, 0], keys: [], blocks: [slab([0, 0, 0], [2, high / 2, 2])] }] }, [[0, high, 0]], 130, () => {}, (t) => (t > 5 && t < 45 ? { moveY: 1 } : {})), low = m.path.findIndex((s) => s.p[1] < 0.02), down = m.path.filter((s) => s.floored).length / 30, fast = Math.max(...m.path.map((s) => -s.v[1]));
    say('height', high, 'lands with', fast.toFixed(1), 'down', down.toFixed(2), 'worst', m.worst.toFixed(3), 'at', m.at, 'lands at', low);
    assert.ok(low > 0 && m.worst < 0.1, `corrected by ${m.worst} m`); if (high > 4) assert.ok(down > 1 && down < 2, `${down} s`); else assert.equal(down, 0);
  }
});

test('now: a blade that has him already throws him in the next tick, an order without it 0.4 seconds later', () => {
  for (const now of [true, undefined] as (true | undefined)[]) {
    const { men: [m] } = play({ pieces: [ground] }, [[0, 0, 0]], 120, (g, t) => { if (t === 10) g.runtime.act({ throw: [4, 0, 0], ...(now && { now }) }); }), at = m.path.findIndex((s) => s.floored) + 1;
    say('now', now, 'given in 10, down in', at, 'worst', m.worst.toFixed(3));
    // His own machine hears of it 75 ms later and has to put him right once: by what he has gone meanwhile, and no more.
    if (now) assert.ok(at <= 11 && m.worst < 0.75, `down in ${at}, corrected by ${m.worst} m`); else assert.ok(at >= 21 && at <= 23 && m.worst < 0.1, `down in ${at}, corrected by ${m.worst} m`);
  }
});
test('a blade at the height of his head: whoever stands is thrown in the tick it reaches him, whoever has ducked is not touched', () => {
  const blade: CourseDef = { pieces: [ground, { id: 'blade', at: [0, 1.6, 9], blocks: [slab([0, 0, 0], [3, 0.12, 0.2])], keys: [{ t: 2, move: [0, 0, -16], ease: 'linear' }] }] };
  const run = (buttons: number) => play(blade, [[0, 0, 0]], 160, (g, t) => { if (t === 5) { g.runtime.act({ piece: 'blade', do: 'start' }); g.runtime.act({ throw: 'blade', lasts: 3 }); } }, () => ({ buttons })).men[0];
  const stands = run(0), ducks = run(Button.crouch), down = stands.path.findIndex((s) => s.floored);
  say('blade', 'down in', down, 'z', stands.path[down]?.p[2], 'worst', stands.worst.toFixed(3), 'ducks', ducks.path.at(-1)!.p, ducks.worst.toFixed(3));
  assert.ok(down > 0 && stands.worst < 0.15, `${down} ${stands.worst}`); assert.ok(!ducks.path.some((s) => s.floored)); assert.ok(Math.hypot(ducks.path.at(-1)!.p[0], ducks.path.at(-1)!.p[2]) < 0.2);
});

test('a push on the flat stops within the metres that asphalt allows, also out of a run: his feet drag while he goes down', () => {
  const road = { ...ground, blocks: [slab([0, -0.5, 0], [60, 0.5, 60], { surface: 'asphalt' })] };
  for (const [push, least, most] of [[4.6, 1, 2], [8.4, 3, 5.2]]) { const { men: [m] } = play({ pieces: [road] }, [[0, 0, 0]], 120, (g, t) => { if (t === 10) g.runtime.act({ throw: [0, 0, -push] }); }), r = tale(m.path); say('road', push, told(r)); assert.ok(r.far > least && r.far < most && m.worst < 0.05, `${push} m/s: ${told(r)}, ${m.worst}`); }
});
test('thrown in the tick in which the boards under him start to rise he keeps his way to the side, and the next board is no wall', () => {
  const boards = (blocks: Block[]): CourseDef => ({ pieces: [{ ...ground, at: [0, -0.02, 0] }, { id: 'boards', at: [0, 0, 0], blocks, keys: [{ t: 0.4, move: [0, 1.5, 0], turn: [0, 0.3, 0], ease: 'linear' }, { t: 1.2, move: [0, 0, 0], ease: 'fall' }] }] });
  for (const blocks of [[slab([0, -0.1, 0], [3, 0.1, 3])], Array.from({ length: 7 }, (_, k) => slab([0, -0.1, -3 + k], [3, 0.1, 0.48]))]) for (const z of [0, -2.7]) {
    const { men: [m] } = play(boards(blocks), [[0, 0, z]], 120, (g, t) => { if (t === 10) { g.runtime.act({ throw: [0, 2.5, -5] }); g.runtime.act({ piece: 'boards', do: 'start' }); } }), r = tale(m.path), early = m.path.slice(r.from, r.from + 25); say('boards', blocks.length, z, told(r), m.worst.toFixed(3));
    assert.ok(early.every((s) => s.v[1] === 0 || s.v[2] < -4.5) && r.far > 4 && m.worst < 0.15, `${blocks.length} boards, from ${z}: ${told(r)}, ${m.worst}`);
  }
});
test('whoever jumps on a load that drives aslant keeps all of its speed, however near its rail he stands', () => {
  for (const side of [-1, 1]) for (const [x, z] of [[1.05, 1.05], [-1.05, 1.05], [1.05, -1.05], [-1.05, -1.05]]) {
    const rail = (at: Vec3, half: Vec3): Block => ({ at, half, surface: 'metal' });
    const load: CourseDef = { pieces: [{ id: 'load', at: [0, 60, 0], keys: [{ t: 1, move: [0, 0, 0] }, { t: 9, move: [70.7 * side, -24, -63], ease: 'linear' }], blocks: [
      { at: [0, -0.1, 0], half: [1.5, 0.1, 1.5], surface: 'wood' }, rail([1.45, 0.3, 0], [0.05, 0.3, 1.5]), rail([-1.45, 0.3, 0], [0.05, 0.3, 1.5]), rail([0, 0.3, 1.45], [1.5, 0.3, 0.05]), rail([0, 0.3, -1.45], [1.5, 0.3, 0.05])] }] };
    const { g, men: [m] } = play(load, [[x, 60, z]], 150, (g, t) => { if (t === 5) g.runtime.act({ piece: 'load', do: 'start' }); }, (t) => (t > 110 && t < 113 ? { buttons: Button.jump } : {}));
    const air = m.path.slice(113, 125).map((s) => Math.hypot(s.v[0] - 8.84 * side, s.v[2] + 7.875)), last = m.path.slice(-12), slid = Math.hypot(...[0, 2].map((i) => last.at(-1)!.p[i] - last[0].p[i] - [70.7 * side, 0, -63][i] / 8 * 11 / 30)); say('aslant', side, x, z, 'slides', slid.toFixed(2), air.map((n) => n.toFixed(1)).join(' '), m.path.at(-1)!.p, m.worst);
    assert.ok(slid < 0.25, `he slides ${slid.toFixed(2)} m after he has landed`); assert.ok(Math.max(...air) < 1.5, `he loses ${Math.max(...air).toFixed(1)} m/s of the speed of his load`);
    assert.equal(g.world.course!.under(g.s.players[0].position, g.s.time), 0, 'he does not come down on it'); assert.ok(m.worst < 0.1, `${m.worst}`);
  }
});
test('whoever leaves a deck that drives and sinks by a few centimetres gets its speed once', () => {
  // Mission 4: a deck at 7.4 m/s was still "under him" up to 12 cm below his feet, and gave him its speed again in every step he took to fall through them: he flew on with 14.
  const GO: Vec3 = [7.2, -1.2, 1.7], T = 7, seen = new Set<number>(), way = (t: number): Vec3 => [GO[0] * t, GO[1] * t, GO[2] * t];
  for (const [how, highs] of [['jump', [1]], ['over', [0.06, 0.08, 0.11]], ['level', [0.06, 0.08, 0.11]], ['bump', [0.05, 0.1, 0.2, 0.45, 0.6]], ['drops', [0.05, 0.1, 0.2]]] as const) for (const high of highs) {
    const go = how === 'level' ? [GO[0], 0, GO[2]] as Vec3 : GO, at = (t: number): Vec3 => [go[0] * t, go[1] * t, go[2] * t], down = how === 'drops' ? high : 0, end = way(T); if (how === 'level') end[1] = 0;
    const keys = how === 'drops' ? [{ t: 3.6, move: at(3.6), ease: 'linear' as const }, { t: 3.634, move: [at(3.634)[0], at(3.634)[1] - down, at(3.634)[2]] as Vec3, ease: 'linear' as const }, { t: T, move: [end[0], end[1] - down, end[2]] as Vec3, ease: 'linear' as const }] : [{ t: T, move: end, ease: 'linear' as const }];
    const deck: CourseDef = { pieces: [{ id: 'deck', at: [0, 60, 0], keys, blocks: [slab([0, -0.2, 0], [12, 0.2, 4]), ...(how === 'bump' ? [slab([-9.5, high / 2, 0], [2.5, high / 2, 4])] : [])] }] };
    const { g, men: [m] } = play(deck, [[how === 'bump' ? -7.5 : 0, 60 + (how === 'bump' ? high : 0), 0]], 185, (g, t) => { if (t === 5) g.runtime.act({ piece: 'deck', do: 'start' }); if (t === 110 && (how === 'over' || how === 'level')) g.s.players[0].position[1] += high; }, (t) => (how === 'bump' && t > 90 && t < 135 ? { moveX: 1, yaw: 0 } : how === 'jump' && t > 109 && t < 112 ? { buttons: Button.jump } : {}));
    const speed = Math.hypot(go[0], go[2]); let most = 0, air = 0, longest = 0, slid = 0;
    m.path.forEach((s, i) => { if (i < 95 || !i) return; const b = m.path[i - 1], over = Math.hypot(s.p[0] - b.p[0], s.p[2] - b.p[2]) * 30; most = Math.max(most, over); longest = Math.max(longest, air = s.v[1] !== 0 ? air + 1 : 0); if (air) assert.ok(Math.hypot(s.v[0] - go[0], s.v[2] - go[2]) < (how === 'bump' ? 6.2 : 0.4), `${how} ${high}: in the air his speed is ${s.v.map((n) => n.toFixed(1))} at ${i}, the deck's ${go}`); });
    if (longest) seen.add(longest); const rel = (i: number) => { const t = (i - 95) / 30, q = m.path[i].p, z = m.path[95].p; return [q[0] - z[0] - go[0] * t, q[2] - z[2] - go[2] * t]; }, last = rel(m.path.length - 1); slid = Math.hypot(last[0], last[1]);
    say('deck', how, high, 'stands at', (m.path[95].p[0] - go[0] * 91 / 30).toFixed(2), 'air', longest, 'most', most.toFixed(2), 'deck', speed.toFixed(2), 'moved over it', slid.toFixed(3), 'worst', m.worst.toFixed(3));
    if (how === 'jump' || how === 'over' || how === 'level') assert.ok(longest >= 1, `${how} ${high}: he never left it`);
    if (how !== 'bump') { assert.ok(most < speed + 0.4, `${how} ${high}: ${most.toFixed(1)} m/s over ground on a deck at ${speed.toFixed(1)}`); assert.ok(slid < 0.06, `${how} ${high}: he comes down ${slid.toFixed(2)} m from where he stood`); }
    else assert.ok(most < speed + 6.2, `${how} ${high}: ${most.toFixed(1)} m/s over ground on a deck at ${speed.toFixed(1)}`);
    assert.equal(g.world.course!.under(g.s.players[0].position, g.s.time), 0, `${how} ${high}: he is not on it any more`);
  }
  assert.ok(seen.size >= 3, `different times in the air: ${[...seen]}`);
});
test('whoever is pushed up off a deck that drives takes its speed along; whoever comes down on one from elsewhere has nothing of it before his feet touch, and then it pulls them away', () => {
  // Mission 4, step 1341: a push of 2 m/s up on a deck at 3.8 lost him the deck's speed, and 9.7 cm above it he got 7.3 m/s in one step.
  const deck = (go: Vec3): CourseDef => ({ pieces: [{ id: 'deck', at: [0, 60, 0], keys: [{ t: 7, move: [go[0] * 7, go[1] * 7, go[2] * 7], ease: 'linear' }], blocks: [slab([0, -0.2, 0], [14, 0.2, 14])] }] });
  const start = (g: Game, t: number) => { if (t === 5) g.runtime.act({ piece: 'deck', do: 'start' }); };
  { const go: Vec3 = [7.2, -1.2, 1.7], { g, men: [m] } = play(deck(go), [[0, 60, 0]], 185, (g, t) => { start(g, t); if (t === 110) g.s.players[0].velocity[1] = 2; }), air = m.path.slice(110).filter((s) => s.v[1] !== 0), rel = (i: number) => m.path[i].p.map((n, k) => n - go[k] * i / 30), a = rel(105), b = rel(184);
    say('pushed', 'air', air.length, 'moved over it', Math.hypot(b[0] - a[0], b[2] - a[2]).toFixed(3), 'worst', m.worst.toFixed(3));
    assert.ok(air.length >= 8 && air.every((s) => Math.hypot(s.v[0] - go[0], s.v[2] - go[2]) < 0.1), 'in the air he has not the speed of the deck'); assert.ok(Math.hypot(b[0] - a[0], b[2] - a[2]) < 0.06); assert.equal(g.world.course!.under(g.s.players[0].position, g.s.time), 0); }
  for (const [fast, what] of [[7.4, 'falls'], [2.5, 'reels'], [0.8, 'stands']] as const) {
    const { g, men: [m] } = play(deck([fast, -0.5, 0]), [[0, 61.5, 0]], 60, start), at = m.path.findIndex((s, i) => i > 8 && s.v[1] === 0), before = Math.max(...m.path.slice(6, at).map((s) => Math.hypot(s.v[0], s.v[2]))), down = m.path.some((s) => s.floored), one = m.path.slice(at - 1, at + 20).map((s, i, a) => i ? Math.hypot(s.p[0] - a[i - 1].p[0]) * 30 : 0);
    say('meets', fast, 'touches at', at, 'speed before', before.toFixed(2), 'down', down, 'then over ground', one.map((n) => n.toFixed(1)).join(' '), 'worst', m.worst.toFixed(3));
    assert.ok(at > 12 && before < 0.05, `${what}: ${before} m/s before he touches it`); assert.equal(down, what === 'falls', what); assert.ok(Math.max(...one) < fast + 0.5, what); assert.equal(g.world.course!.under(g.s.players[0].position, g.s.time), 0, `${what}: he is not on it any more`);
    if (what !== 'stands') assert.ok(one[2] < fast * 0.6, `${what}: dragged along at once, ${one[2]}`);
  }
});
test('whoever jumps on a load that sinks fast sinks with it and lands on it again', () => {
  const load: CourseDef = { pieces: [ground, { id: 'load', at: [0, 60, 0], blocks: [slab([0, -0.2, 0], [2, 0.2, 2])], keys: [{ t: 2, move: [10, -10, 0], ease: 'fall' }, { t: 5, move: [40, -40, 0], ease: 'linear' }] }] };
  const { g, men: [m] } = play(load, [[0, 60, 0]], 135, (g, t) => { if (t === 5) g.runtime.act({ piece: 'load', do: 'start' }); }, (t) => (t > 90 && t < 93 ? { buttons: Button.jump } : {})), over = m.path.map((s) => s.p[1] + s.p[0] - 60);
  const at = m.path.at(-1)!.p, high = Math.max(...over.slice(88)); say('load', at, 'over it', high.toFixed(2), 'worst', m.worst.toFixed(3)); assert.ok(high > 0.5 && high < 1.6, `he rises ${high} m over it`); assert.ok(g.world.course!.under(at, g.world.course!.now) === 1 || Math.abs(over.at(-1)!) < 0.3, `he is at ${at}`);
});
