// Bodies that nobody leads (src/shared/bodies.ts): thrown, down stairs, against a rail, on ground that moves, in a stream. With the host and his own machine side by side.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Predictor } from '../../src/client/core/predict.ts';
import { quantizeInput } from '../../src/shared/codec.ts';
import { Course, type Block, type CourseDef, type CourseState } from '../../src/shared/course.ts';
import type { InputFrame, PlayerState, Vec3 } from '../../src/shared/types.ts';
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
  const step = wired(g), men = starts.map(() => { const w = new World(buildings); w.course = new Course(course); return { w, guess: new Predictor(w), up: [] as InputFrame[], down: [] as { me: PlayerState; course: CourseState }[], worst: 0, at: 0, path: [] as Step[] }; });
  for (let t = 1; t <= ticks; t++) {
    act(g, t);
    men.forEach((m, id) => { const f = quantizeInput({ ...still, ...keys(t, id, g.s.players[id]), seq: t }); m.guess.step(f); m.up.push(f); if (m.up.length > 2) g.input(id, m.up.shift()!); });
    const packet = step();
    men.forEach((m, id) => {
      m.down.push(structuredClone({ me: packet.players[id], course: packet.world.course! }));
      if (m.down.length > 2) { const d = m.down.shift()!; m.w.course!.state = d.course; m.guess.answer(d.me); if (t > 8 && m.guess.lastError > m.worst) [m.worst, m.at] = [m.guess.lastError, t]; }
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
test('who is still towed: only the lines that were there on 26 December, and fewer from now on', () => {
  const found: string[] = [], look = (dir: string) => { for (const e of readdirSync(dir, { withFileTypes: true })) if (e.isDirectory()) look(`${dir}/${e.name}`); else if (e.name.endsWith('.ts')) { const n = readFileSync(`${dir}/${e.name}`, 'utf8').match(/kind: 'sweep'/g)?.length ?? 0; if (n) found.push(`${dir.replace('content/missions/', '')}/${e.name} ${n}`); } };
  look('content/missions'); say(found);
  const most: Record<string, number> = { '04-new-year/moment.ts': 3, '05-still-water/house.ts': 1, '05-still-water/room.ts': 2, '05-still-water/walk.ts': 1, '06-home-court/board.ts': 7, '06-home-court/ladder.ts': 2, '07-high-water/course.ts': 2, '09-top-down/places.ts': 2, '10-epiphany/mast.ts': 3, '12-quiet-floor/well.ts': 2, '16-first-day/breach.ts': 2, 'yard/tower.ts': 1 };
  for (const f of found) { const [file, n] = f.split(' '); assert.ok(+n <= (most[file] ?? 0), `${file} tows somebody along ${n} lines, ${most[file] ?? 0} are allowed: use { throw } or a stream, src/shared/bodies.ts`); }
});
