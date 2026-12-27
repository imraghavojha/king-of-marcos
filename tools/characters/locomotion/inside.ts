// Indoors: how calm is the lens? Somebody walks a way through real rooms as people do, with the hand on the mouse always a little behind his steps, and
// every picture is asked how much larger or smaller he has become since the last one, whether a wall hides him and whether he is in the frame.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/inside.ts [arba|2|9|12 ...] [--camera other/camera.ts] [--trace]
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { ChaseCamera as Chase } from '../../../src/client/core/camera.ts';
import { solidRay } from '../../../src/client/core/aim.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { gait } from '../../../src/shared/gait.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import type { World } from '../../../src/sim/world.ts';
import { levelFor } from '../../lab/level.ts';
import { route } from '../../lab/route.ts';
import { HOME, REAL, Walker, type Leg } from './course.ts';

const dt = 1 / 60;
export const WAYS: Record<string, string> = { arba: '01-quiet-hours', '2': '02-toll-road', '9': '09-top-down', '12': '12-quiet-floor' };
/** A step in size of more than this from one picture to the next, at 30 pictures a second, is a leap. */
export const LEAP = 0.05;
export interface Calm { seconds: number; /** Leaps, how many of them because he turned the view, and the largest step in size at 30 pictures a second. */ leaps: number; worst: number; at: string; /** Seconds a wall is between the lens and his head, and seconds his head is not in the frame. */ hidden: number; /** The longest of these moments. */ longest: number; lost: number; /** Seconds a wall between them was left out of the picture or hid him. */ thin: number; /** Metres from the lens to him: mean, and between which nine tenths of the pictures lie. */ mean: number; range: [number, number]; list: string[] }

function named(thing: unknown, out: Vec3[] = [], seen = new Set<unknown>()): Vec3[] {
  if (!thing || typeof thing !== 'object' || seen.has(thing) || ArrayBuffer.isView(thing)) return out; seen.add(thing);
  if (Array.isArray(thing) && thing.length === 3 && thing.every((v) => typeof v === 'number')) { if (Math.hypot(thing[0], thing[2]) > 5) out.push(thing as unknown as Vec3); return out; }
  for (const v of Object.values(thing)) named(v, out, seen); return out;
}
/** Places under a roof, and a way through them that can be walked: the same for everybody who asks. */
function indoors(world: World, places: Vec3[], metres = 110): { at: Vec3; legs: Leg[] } {
  let dice = 4711; const roll = () => (dice = (dice * 16807) % 2147483647) / 2147483647, roof = (p: Vec3) => solidRay(world, [p[0], p[1] + 1.5, p[2]], [0, 1, 0], 5, true) < 3.2;
  const near = (p: Vec3) => { let n = 0; for (let k = 0; k < 8; k++) if (solidRay(world, [p[0], p[1] + 1.3, p[2]], [Math.cos(k * 0.785), 0, Math.sin(k * 0.785)], 5, true) < 5) n++; return n; };
  const spots = new Map<string, { p: Vec3; n: number }>(); for (const q of places) for (const up of [0.8, 3, 6]) { const p: Vec3 = [q[0], world.groundHeight(q[0], q[2], q[1] + up), q[2]], key = p.map((v) => Math.round(v / 6)).join(); if (Math.abs(p[1] - q[1]) > 7 || spots.has(key) || !roof(p) || world.blocked(p[0], p[1] + 0.05, p[2], 0.34, 1.7)) continue; const n = near(p); if (n > 3) spots.set(key, { p, n }); }
  // From the narrowest rooms on.
  const starts = [...spots.values()].sort((a, b) => b.n - a.n || a.p[0] - b.p[0]).map((s) => s.p);
  let best: { at: Vec3; legs: Leg[]; long: number } | null = null;
  for (const at of starts.slice(0, 16)) {
    const legs: Leg[] = []; let here = at, long = 0;
    for (let n = 0; n < 90 && long < metres; n++) {
      const to: Vec3 = [at[0] + (roll() * 2 - 1) * 24, at[1], at[2] + (roll() * 2 - 1) * 24]; to[1] = world.groundHeight(to[0], to[2], at[1] + 1.2 + roll() * 3); if (Math.abs(to[1] - at[1]) > 5 || !roof(to) || Math.hypot(to[0] - here[0], to[2] - here[2]) < 5 || world.blocked(to[0], to[1] + 0.05, to[2], 0.34, 1.7)) continue;
      const r = route(world, here, to, 0.8, 14000), points = (r as unknown as { points?: Vec3[]; path?: Vec3[]; legs?: Vec3[] }); const way = (points.points ?? points.path ?? points.legs ?? []) as Vec3[]; if (!r.reached || !way.length || way.filter((p) => !roof(p)).length > way.length * 0.2) continue;
      let was = here; const now: Leg[] = way.map((p) => { long += Math.hypot(p[0] - was[0], p[2] - was[2]); was = p; return { name: `way ${n}`, move: [0, 1], to: [p[0] - at[0], at[2] - p[2], 0.55], time: 6 }; }); legs.push(...now); here = way.at(-1)!; if (n % 3 === 0) legs.push({ name: `looks ${n}`, flick: [(roll() - 0.5) * 3, 0.7], time: 1.1 });
    }
    if (!best || long > best.long) best = { at, legs, long }; if (best.long >= metres) break;
  }
  if (!best || best.long < 25) throw new Error('no way through these rooms'); return best;
}
/** Whoever would begin on a table or on the stairs begins on the first level floor of his way: the walk is there for the lens in rooms, and a fall at its start only shifts every step after it by a hair, until he goes round some corner the other way. */
function grounded(world: World, { at, legs }: { at: Vec3; legs: Leg[] }): { at: Vec3; legs: Leg[] } {
  const spots: Vec3[] = [at]; let y = at[1]; for (const { to } of legs.slice(0, 24)) { if (!to) break; const x = at[0] + to[0], z = at[2] - to[1]; y = world.groundHeight(x, z, y + 0.4); spots.push([x, y, z]); }
  const n = spots.findIndex((p, i) => spots.slice(i, i + 5).every((q) => Math.abs(q[1] - p[1]) < 0.06)); if (n < 1) return { at, legs };
  const from = spots[n], dx = from[0] - at[0], dz = from[2] - at[2];
  return { at: from, legs: legs.slice(n).map((l) => (l.to ? { ...l, to: [l.to[0] - dx, l.to[1] + dz, l.to[2]] as Leg['to'] } : l)) };
}
const known = new Map<string, Promise<{ world: World; at: Vec3; legs: Leg[] }>>();
export function way(name: string) {
  const make = async () => { const mission = WAYS[name] ?? name, game = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))()), { world } = game; if (name === 'arba') { const at: Vec3 = [...HOME]; at[1] = world.groundHeight(at[0], at[2], at[1] + 1); return { world, at, legs: REAL }; } return { world, ...grounded(world, indoors(world, [game.s.players[0].position, ...named(game.mission)])) }; };
  if (!known.has(name)) known.set(name, make()); return known.get(name)!;
}
class Lens { p: Vec3 = [0, 0, 0]; r = [0, 0]; fov = 60; near = 0.08; position = { fromArray: (a: number[]) => { this.p = [a[0], a[1], a[2]]; } }; rotation = { set: (x: number, y: number) => { this.r = [x, y]; } }; updateProjectionMatrix() {} updateMatrixWorld() {} }
export async function calm(name: string, Camera?: new () => Chase, trace = false): Promise<Calm> {
  gait.on = true; settings.fov ||= 60; const C = Camera ?? (await import('../../../src/client/core/camera.ts')).ChaseCamera, { world, at, legs } = await way(name), w = new Walker([...at], 'raghav', 'carbine', legs, world as never), cam = new C(), lens = new Lens(), sizes: number[] = [], far: number[] = [], out: Calm = { seconds: 0, leaps: 0, worst: 0, at: '', hidden: 0, longest: 0, lost: 0, thin: 0, mean: 0, range: [0, 0], list: [] }; let last = -9, gone = 0;
  while (!w.done && w.seen.time < 150) {
    const s = w.step(dt), t = s.time; cam.yaw = s.yaw; cam.pitch = s.pitch; cam.update(dt, s.state, s.position, world, lens as never); if (t < 0.7) { sizes.push(0); continue; }
    const [px, py] = lens.r, tan = Math.tan((lens.fov * Math.PI) / 360), look = (h: number) => { const x = s.position[0] - lens.p[0], y = s.position[1] + h - lens.p[1], z = s.position[2] - lens.p[2], f = -(x * Math.sin(py) + z * Math.cos(py)), side = x * Math.cos(py) - z * Math.sin(py), deep = f * Math.cos(px) + y * Math.sin(px); return { deep, x: side / Math.max(0.05, deep) / tan / 1.78, y: (y * Math.cos(px) - f * Math.sin(px)) / Math.max(0.05, deep) / tan }; };
    const chest = look(1.3), head = look(1.6), size = 1 / (Math.max(0.08, chest.deep) * tan), was = sizes.at(-2) ?? 0, step = was ? Math.abs(size / was - 1) : 0, d: Vec3 = [s.position[0] - lens.p[0], s.position[1] + 1.6 - lens.p[1], s.position[2] - lens.p[2]], l = Math.hypot(...d); sizes.push(size); far.push(l);
    const e: Vec3 = [-d[0] / l, -d[1] / l, -d[2] / l], back = solidRay(world, [s.position[0], s.position[1] + 1.6, s.position[2]], e, l, true), wall = Math.min(back, l) < l - 0.12 || solidRay(world, lens.p, [d[0] / l, d[1] / l, d[2] / l], l, true) < l - 0.12, there = solidRay(world, lens.p, [d[0] / l, d[1] / l, d[2] / l], l, true), hidden = wall && (back < l - 0.12 ? head.deep * (1 - back / l) : head.deep * there / l + 0.15) > lens.near; if (wall) out.thin += dt; out.seconds += dt; if (hidden) { out.hidden += dt; gone += dt; out.longest = Math.max(out.longest, gone); } else gone = 0; if (head.deep < 0.09 || Math.abs(head.x) > 0.98 || Math.abs(head.y) > 0.98) out.lost += dt;
    if (step > out.worst) { out.worst = step; out.at = `${t.toFixed(2)} s ${s.leg.name}`; } if (step > LEAP) { if (t - last > 0.35) { out.leaps++; out.list.push(`${t.toFixed(2)} ${s.leg.name} ${(step * 100).toFixed(0)}% at ${l.toFixed(2)} m ${(cam as unknown as { cut?: string }).cut ?? ''}`); } last = t; }
    if (trace && (process.argv.includes('--hidden') ? hidden || lens.near > 0.081 : Math.round(t * 60) % 4 === 0)) console.log(t.toFixed(2), s.leg.name.padEnd(13), 'far', l.toFixed(2), 'step', (step * 100).toFixed(1).padStart(5), 'fov', lens.fov.toFixed(0), 'head', head.x.toFixed(2), head.y.toFixed(2), hidden ? 'HIDDEN' : '', lens.near > 0.081 ? `from ${lens.near.toFixed(2)}` : '');
  }
  const order = [...far].sort((a, b) => a - b); out.mean = far.reduce((a, b) => a + b, 0) / far.length; out.range = [order[Math.floor(order.length * 0.05)], order[Math.floor(order.length * 0.95)]]; return out;
}
export const told = (name: string, c: Calm) => `${name.padEnd(5)} ${c.seconds.toFixed(0)} s: ${c.leaps} leaps, largest step ${(c.worst * 100).toFixed(1)} % (${c.at}), hidden ${c.hidden.toFixed(2)} s (longest ${c.longest.toFixed(2)}), a wall between ${c.thin.toFixed(2)} s, out of the frame ${c.lost.toFixed(2)} s, lens ${c.mean.toFixed(2)} m (${c.range.map((v) => v.toFixed(2)).join(' to ')})`;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), k = args.indexOf('--camera'), other = k < 0 ? undefined : ((await import(pathToFileURL(args[k + 1]).href)) as { ChaseCamera: new () => Chase }).ChaseCamera, names = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--camera');
  for (const name of names.length ? names : Object.keys(WAYS)) try { const c = await calm(name, other, args.includes('--trace')); console.log(told(name, c)); console.log('      ' + c.list.join('\n      ')); } catch (e) { console.log(name, String(e)); }
}
