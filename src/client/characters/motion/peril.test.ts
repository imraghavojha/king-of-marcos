// The hero in danger: arm up against heat, a look back, a duck, half a step lost. Never twice the same within twenty seconds, and never anything about where he goes.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Vec3 } from '../../../shared/types.ts';
import { heatOf, heavesOf, type Alarm } from '../players/alarm.ts';
import { AGAIN, Peril, type Danger, type Fear } from './peril.ts';

const calm = (more: Partial<Danger> = {}): Danger => ({ heat: 0, heatAt: 0, chased: false, chaseAt: 0, chaseUp: 0, quake: 0, runs: true, free: true, ...more });
let seed = 1; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
interface Seen { kind: Fear; from: number; to: number }
function lives(seconds: number, danger: (t: number) => Danger, blasts: [t: number, far: number, at: number][] = []) {
  const p = new Peril(chance), seen: Seen[] = [], most = { drop: 0, tip: 0, arm: 0, back: 0, jump: 0 }; let was = [0, 0, 0, 0, 0], open: Seen | null = null, looks: Seen | null = null;
  for (let t = 0, i = 0; t < seconds; t += 1 / 60, i++) {
    const d = danger(t); for (const b of blasts) if (Math.abs(b[0] - t) < 1 / 120) p.blast(b[1], 6, b[2], d.free); p.step(1 / 60, d);
    const note = (now: Fear | undefined, last: Seen | null) => { if (now && last?.kind !== now) { last = { kind: now, from: t, to: t }; seen.push(last); } else if (now && last) last.to = t; return now ? last : null; }; open = note(p.now?.kind, open); looks = note(p.look?.kind, looks);
    const is = [p.drop / 0.17, p.tip / 0.38, p.arm, p.back, p.away / 0.5]; if (t > 0) most.jump = Math.max(most.jump, ...is.map((v, k) => Math.abs(v - was[k]))); was = is;
    most.drop = Math.max(most.drop, p.drop); most.tip = Math.max(most.tip, p.tip); most.arm = Math.max(most.arm, p.arm); most.back = Math.max(most.back, Math.abs(p.back));
  }
  return { p, seen, most };
}
const apart = (seen: Seen[]) => { for (const [i, a] of seen.entries()) for (const b of seen.slice(i + 1)) if (a.kind === b.kind) assert.ok(b.from - a.from >= AGAIN - 0.02, `${a.kind} at ${a.from.toFixed(1)} and again at ${b.from.toFixed(1)}`); };

test('all of it at once for two minutes: nothing comes twice within twenty seconds, and it is not always the same', () => {
  const { seen } = lives(120, (t) => calm({ heat: t % 7 < 2 ? 0.8 : 0, heatAt: Math.sin(t), chased: true, chaseAt: 2.9 * Math.sign(Math.sin(t * 0.7)), quake: t % 11 < 0.6 ? 0.7 : 0 }), [10, 14, 33, 52, 71, 90].map((t) => [t, 8, 1]));
  apart(seen); assert.ok(new Set(seen.map((s) => s.kind)).size >= 6, `only ${[...new Set(seen.map((s) => s.kind))]}`); assert.equal(AGAIN, 20);
});
test('somebody after him: over one shoulder and later over the other, less than a second each', () => {
  const { seen, most } = lives(19, () => calm({ chased: true, chaseAt: 3 })); assert.deepEqual(seen.map((s) => s.kind), ['over left', 'over right']); assert.ok(seen[0].from > 0.6 && seen[0].from < 1.2, `after ${seen[0].from}`); for (const s of seen) assert.ok(s.to - s.from < 1, `${s.to - s.from} s`); assert.ok(most.back > 0.98);
  assert.equal(lives(10, () => calm({ chased: true, chaseAt: 3, runs: false })).seen.length, 0, 'only while he runs'); assert.equal(lives(10, () => calm({ chased: true, chaseAt: 3, free: false })).seen.length, 0, 'never while he aims');
});
test('what comes down high above him he looks up to', () => { const { seen } = lives(4, () => calm({ chased: true, chaseAt: 2.5, chaseUp: 0.8 })); assert.equal(seen[0].kind, 'glance up'); });
test('fire beside him: the arm is up within a third of a second, stays while it is hot but no longer than two and a half, and comes down', () => {
  let up = 0, last = 0; const p = new Peril(chance); for (let t = 0; t < 6; t += 1 / 60) { p.step(1 / 60, calm({ heat: t < 1.6 ? 0.8 : 0, heatAt: 1.2 })); if (p.arm > 0.85 && !up) up = t; if (p.arm > 0.05) last = t; if (p.arm > 0.5) assert.ok(p.away < 0, 'the face goes away from it'); }
  assert.ok(up > 0.1 && up < 0.36, `up after ${up}`); assert.ok(last > 1.5 && last < 2.3, `down after ${last}`); const long = lives(9, () => calm({ heat: 0.9, heatAt: -1 })).seen; assert.ok(long[0].kind === 'shield' && long[0].to - long[0].from < 3.2, `${long[0].to - long[0].from}`); apart(long);
});
test('a blast: he is down within a fifth of a second and no sooner than 0.15 s, up again within one, and the second one looks different', () => {
  const p = new Peril(chance); p.blast(5, 6, 1, true); let deep = 0, at = 0, t = 0; for (; t < 2 && (t < 0.2 || p.now); t += 1 / 60) { p.step(1 / 60, calm()); if (p.drop > deep + 1e-4) { deep = p.drop; at = t; } } assert.ok(deep > 0.12 && deep <= 0.17, `${deep} m`); assert.ok(at > 0.13 && at < 0.2, `deepest after ${at}`); assert.ok(t < 0.95, `over after ${t}`);
  const { seen } = lives(12, () => calm(), [[1, 6, 1], [5, 6, 1], [9, 6, 1]]); assert.deepEqual(seen.map((s) => s.kind), ['duck', 'flinch']); assert.equal(lives(3, () => calm(), [[1, 60, 1]]).seen.length, 0, 'not for one far away');
});
test('who aims keeps his aim: a blast moves him a third as much', () => { const deep = (free: boolean) => { const p = new Peril(chance); p.blast(4, 6, 1, free); let d = 0; for (let t = 0; t < 1; t += 1 / 60) { p.step(1 / 60, calm({ free })); d = Math.max(d, p.drop); } return d; }; assert.ok(Math.abs(deep(false) / deep(true) - 0.35) < 0.02); });
test('the ground shakes: half a step lost, over within 0.7 s; a tremble does nothing', () => {
  const { seen, most } = lives(3, (t) => calm({ quake: t > 0.5 ? 0.8 : 0 })); assert.deepEqual(seen.map((s) => s.kind), ['stumble']); assert.ok(seen[0].to - seen[0].from < 0.7, `${seen[0].to - seen[0].from} s`); assert.ok(most.tip > 0.2 && most.tip < 0.33 && most.drop <= 0.121, `${most.tip} ${most.drop}`);
  assert.equal(lives(3, () => calm({ quake: 0.2 })).seen.length, 0); assert.equal(lives(3, () => calm({ quake: 0.8, runs: false })).seen[0].kind, 'stagger');
});
test('nothing jumps: from picture to picture never more than a quarter of the way', () => { const { most } = lives(60, (t) => calm({ heat: t % 5 < 1 ? 0.9 : 0, heatAt: 1, chased: t % 9 > 3, chaseAt: 3, quake: t % 13 < 0.4 ? 0.9 : 0, free: t % 17 < 15 }), [[7, 4, 1], [30, 4, -1]]); assert.ok(most.jump < 0.26, `${most.jump}`); });

const none = (): Alarm => ({ heat: 0, fire: [0, 0, 0], quake: 0, chase: null }), fire = (x: number, size: number, candela = 900) => ({ position: { x, y: 1, z: 0 }, fire: size, candela });
test('heat: nothing at five metres from the flames, all of it at one; torches and fires that are out do not count', () => {
  const hot = (...f: ReturnType<typeof fire>[]) => { const a = none(); heatOf(f, [0, 0, 0], a); return a; }; assert.equal(hot(fire(6.5, 2)).heat, 0); assert.ok(hot(fire(2.4, 2)).heat > 0.95); assert.equal(hot(fire(1, 0.1)).heat, 0); assert.equal(hot(fire(2, 2, 0)).heat, 0); const two = hot(fire(4, 1), fire(-2, 1)); assert.equal(two.fire[0], -2, 'the hotter one');
});
test('a wall that comes down near him shakes the ground and is what he looks back at; far away or at rest it is not', () => {
  const at = (z: number, moves: boolean) => { const a = none(), eye = [1, 0, 0, 0, 1, 0, 0, 0, 1], tips = (t: number) => { const c = Math.cos(t * 0.03), s = Math.sin(t * 0.03); return [1, 0, 0, 0, c, s, 0, -s, c]; };
    heavesOf({ def: { pieces: [0] }, state: { gaze: { on: 'wing' }, gone: [] }, moving: () => moves, piece: () => 0, poseAt: (_i, t) => ({ r: moves ? tips(t) : eye, p: [0, 0, z] }) }, 10, [0, 0, 0], a, () => [0, 6, z] as Vec3); return a; };
  const near = at(12, true); assert.ok(near.quake > 0.25, `${near.quake}`); assert.deepEqual(near.chase, [0, 6, 12]); assert.equal(at(12, false).quake, 0); assert.equal(at(12, false).chase, null); assert.ok(at(300, true).quake < 0.1);
});
test('a spear at his chest: he leans back and away from it within a fifth of a second, aiming too, once to each side in twenty seconds', () => {
  for (const [free, least] of [[true, 0.19], [false, 0.13]] as const) for (const at of [0.4, -0.4]) { const p = new Peril(chance); let back = 0, when = 0, side = 0; for (let t = 0; t < 1; t += 1 / 60) { p.step(1 / 60, calm({ runs: false, free, point: 2, pointAt: at })); if (p.tip < back - 1e-4) { back = p.tip; when = t; side = p.roll; } } assert.ok(-back > least, `${back} radians`); assert.ok(when < 0.21, `after ${when} s`); assert.ok(side * at < 0, `the point is at ${at}, he leans ${side}`); }
  const { seen } = lives(19, () => calm({ runs: false, point: 2, pointAt: 0.3 })); assert.deepEqual(seen.map((s) => s.kind), ['dodge right', 'dodge left']); assert.equal(lives(5, () => calm({ point: 3.4 })).seen.length, 0, 'not from three metres'); assert.equal(lives(5, () => calm({ point: 2, pointAt: 2.6 })).seen.length, 0, 'not when it is behind him');
});
