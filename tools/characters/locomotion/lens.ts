// Is he in the picture? Somebody walks about in real rooms with the game's own movement and chase camera, looks round as people do, and every
// picture is asked: are his head and a shoulder in the frame, with no wall between them and the lens, and does the lens stand in the open?
// No browser. node --experimental-strip-types --no-warnings tools/characters/locomotion/lens.ts [--place toproom] [--seconds 60] [--seeds 3] [--worst]
import type * as THREE from 'three/webgpu';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import { solidRay } from '../../../src/client/core/aim.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { gait } from '../../../src/shared/gait.ts';
import { newMotion, stepMovement, type MovementWorld } from '../../../src/shared/movement.ts';
import { Button as K, type PlayerState, type Vec3 } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import type { World } from '../../../src/sim/world.ts';
import { levelFor } from '../../lab/level.ts';
import { Walker } from './course.ts';

const args = process.argv.slice(2), opt = (k: string, or = '') => { const i = args.indexOf(`--${k}`); return i < 0 ? or : args[i + 1] ?? ''; };
gait.on = true;
export interface Place { mission?: string; at: Vec3; /** Metres he may stray. */ within: number }
export const PLACES: Record<string, Place> = {
  course: { at: [0, 0, 0], within: 99 },
  arba: { mission: '01-quiet-hours', at: [0, 0, 0], within: 25 }, toproom: { mission: '11-last-mile', at: [-163, -25.39, 660], within: 9 }, library: { mission: '12-quiet-floor', at: [-394.2, 3.2, 28], within: 25 },
};
const dt = 1 / 60, WIDE = 16 / 9;
export interface Count { frames: number; seen: number; partly: number; inWall: number; longest: number; worst: string; near: number; why: Record<string, number>; /** Pictures in which the lens jumps back the way it came: a flicker. */ flips: number; flipped: string }

/** One picture. `head` and `shoulders` in the world; the lens as the camera left it. */
export function judge(world: World | null, position: Vec3, yaw: number, pitch: number, fov: number, foot: Vec3, body: number, low: boolean) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), tan = Math.tan((fov * Math.PI) / 360), h = low ? 0.62 : 0;
  const on = (p: Vec3, slack = 1) => { const x = p[0] - position[0], y = p[1] - position[1], z = p[2] - position[2], X = x * cy - z * sy, f = -(x * sy + z * cy), depth = f * cp + y * sp, Y = y * cp - f * sp; return depth > 0.09 && Math.abs(X) < depth * tan * WIDE * slack && Math.abs(Y) < depth * tan * slack; };
  const clear = (p: Vec3) => { const d: Vec3 = [p[0] - position[0], p[1] - position[1], p[2] - position[2]], l = Math.hypot(...d); return solidRay(world, position, [d[0] / l, d[1] / l, d[2] / l], l, true) > l - 0.12; };
  const c = Math.cos(body), s = Math.sin(body), head: Vec3 = [foot[0], foot[1] + 1.64 - h, foot[2]], right: Vec3 = [foot[0] + c * 0.19, foot[1] + 1.42 - h, foot[2] - s * 0.19], left: Vec3 = [foot[0] - c * 0.19, foot[1] + 1.42 - h, foot[2] + s * 0.19];
  const shoulder = (on(right) && clear(right)) || (on(left) && clear(left));
  const why = on(head) && clear(head) && shoulder ? '' : !on(head) ? (Math.abs((head[1] - position[1])) > 0.7 ? 'too high or low' : 'beside the picture') : !clear(head) ? 'behind a wall' : 'only the head';
  return { why, seen: on(head) && clear(head) && shoulder, partly: (on(head, 1.12) && clear(head)) || shoulder };
}
class Lens { p: Vec3 = [0, 0, 0]; r = [0, 0, 0]; fov = 60; position = { fromArray: (a: number[]) => { this.p = [a[0], a[1], a[2]]; } }; rotation = { set: (x: number, y: number, z: number) => { this.r = [x, y, z]; } }; updateProjectionMatrix() {} updateMatrixWorld() {} }

export async function measure(name: string, seconds = 60, seed = 1, only: { aim?: boolean } = {}): Promise<Count> {
  const place = PLACES[name], count: Count = { frames: 0, seen: 0, partly: 0, inWall: 0, longest: 0, worst: '', near: 9, why: {}, flips: 0, flipped: '' }, chase = new ChaseCamera(), lens = new Lens(); let gone = 0, dice = seed * 7919, was: Vec3 | null = null, went: Vec3 = [0, 0, 0];
  const roll = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
  const look = (w: World | null, p: PlayerState, shown: Vec3, yaw: number, pitch: number, t: number, indoors: boolean, leg = '') => {
    chase.yaw = yaw; chase.pitch = pitch; chase.update(dt, p, shown, w, lens as unknown as THREE.PerspectiveCamera); 
    { // The way of the lens against him, picture by picture. More than 5 cm one way and at once more than 5 cm the other way is seen as a flicker.
      const now: Vec3 = [lens.p[0] - shown[0], lens.p[1] - shown[1], lens.p[2] - shown[2]], go: Vec3 = was ? [now[0] - was[0], now[1] - was[1], now[2] - was[2]] : [0, 0, 0], a = Math.hypot(...go), b = Math.hypot(...went), dot = go[0] * went[0] + go[1] * went[1] + go[2] * went[2];
      if (t > 1 && a > 0.05 && b > 0.05 && dot < -0.5 * a * b) { count.flips++; count.flipped ||= `${t.toFixed(2)} s ${leg} at ${shown.map((v) => v.toFixed(2)).join(' ')}, looks ${(yaw * 57.3 % 360).toFixed(0)}`; } was = now; went = go; }
    if (!indoors || t < 1) return;
    const { seen, partly, why } = judge(w, lens.p, lens.r[1], lens.r[0], lens.fov, shown, yaw, p.stance === 'crouch'), far = Math.hypot(lens.p[0] - shown[0], lens.p[2] - shown[2]); count.frames++; if (why) { const k = `${why}${p.aiming ? ', aiming' : p.stance === 'crouch' ? ', crouched' : ''}${far < 0.4 ? ', wall at his back' : ''}`; count.why[k] = (count.why[k] ?? 0) + 1; } count.near = Math.min(count.near, far); if (seen) count.seen++; if (partly) count.partly++; if (w?.blocked(lens.p[0], lens.p[1] - 0.05, lens.p[2], 0.06, 0.1, false, true)) count.inWall++;
    gone = partly ? 0 : gone + dt; if (gone > count.longest) { count.longest = gone; count.worst = `${t.toFixed(1)} s ${leg} at ${shown.map((v) => v.toFixed(1)).join(' ')}, looks ${(yaw * 57.3 % 360).toFixed(0)}, lens ${far.toFixed(2)} m off`; }
  };
  if (!place.mission) {
    const walker = new Walker([0, 0, 0]), { seen } = walker, w = { distance: Infinity, blocked: walker.world.blocked, groundHeight: walker.world.groundHeight, terrainRay: () => Infinity,
      ray(this: { distance: number }, x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number) { this.distance = Infinity; for (let t = 0.03; t < limit; t += 0.03) if (walker.world.blocked!(x + dx * t, y + dy * t - 0.02, z + dz * t, 0.01, 0.04) || walker.world.groundHeight(x + dx * t, z + dz * t, y + 1.2) > y + dy * t) { this.distance = t; break; } } } as unknown as World;
    while (!walker.done && seen.time < 200) { walker.step(dt); look(w, seen.state, seen.position, seen.yaw, seen.pitch - 0.05, seen.time, true, seen.leg.name); }
    return count;
  }
  const game = new Game({ mission: place.mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(place.mission))()), { world } = game, start = place.at.some(Boolean) ? place.at : game.s.players[0].position, walls = world as unknown as MovementWorld;
  let p: PlayerState = { ...structuredClone(game.s.players[0]), position: [...start], velocity: [0, 0, 0], motion: newMotion(), yaw: 0 }, before = p, yaw = roll() * 6.28, goal = yaw, pitch = -0.05, tilt = -0.05, until = 0, keys = 0, mx = 0, my = 1, stuck = 0, tick = 0;
  for (let t = 0; t < seconds; t += dt) {
    // A glance somewhere else every second or two, small ones more often than turning right round; strolling, jogging, standing, stepping aside, aiming.
    if (t > until) { until = t + 0.5 + roll() * 2.2; const a = roll(); goal += (roll() - 0.5) * (a < 0.6 ? 1.2 : a < 0.85 ? 3.2 : 6.3); tilt = -0.05 + (roll() - 0.5) * 0.5; const b = roll(); keys = b < 0.2 ? K.sprint : b < 0.42 || only.aim ? K.aim : b < 0.5 ? K.crouch : 0; const c = roll(); mx = c < 0.12 ? 1 : c < 0.24 ? -1 : 0; my = c > 0.86 ? 0 : c > 0.76 ? -1 : c < 0.24 ? 0 : 1; }
    yaw += Math.max(-7 * dt, Math.min(7 * dt, (goal - yaw) * (1 - Math.exp(-9 * dt)))); pitch += (tilt - pitch) * (1 - Math.exp(-6 * dt));
    while (tick < t * 30) { tick++; before = p; p = stepMovement(p, { seq: tick, moveX: mx, moveY: my, yaw, pitch, buttons: keys, weaponSlot: 0 }, walls); }
    const k = Math.max(0, Math.min(1, 1 - (tick - t * 30))), shown = before.position.map((v, i) => v + (p.position[i] - v) * k) as Vec3; stuck = (mx || my) && Math.hypot(p.velocity[0], p.velocity[2]) < 0.3 ? stuck + dt : 0;
    if (stuck > 0.9) { goal += 1.7; stuck = 0; } if (Math.hypot(p.position[0] - start[0], p.position[2] - start[2]) > place.within || Math.abs(p.position[1] - start[1]) > 6) { p = { ...p, position: [...start], velocity: [0, 0, 0], motion: newMotion() }; before = p; }
    look(world, p, shown, yaw, pitch, t, solidRay(world, [shown[0], shown[1] + 1.7, shown[2]], [0, 1, 0], 7, true) < 6.5);
  }
  return count;
}
export const add = (a: Count, b: Count): Count => ({ frames: a.frames + b.frames, seen: a.seen + b.seen, partly: a.partly + b.partly, inWall: a.inWall + b.inWall, longest: Math.max(a.longest, b.longest), worst: a.longest > b.longest ? a.worst : b.worst, near: Math.min(a.near, b.near), flips: a.flips + b.flips, flipped: a.flipped || b.flipped, why: Object.fromEntries([...new Set([...Object.keys(a.why), ...Object.keys(b.why)])].map((k) => [k, (a.why[k] ?? 0) + (b.why[k] ?? 0)])) });
if (process.argv[1]?.endsWith('lens.ts')) {
  settings.fov ||= 60; const rows: Record<string, object> = {};
  for (const name of opt('place') ? opt('place').split(',') : Object.keys(PLACES)) {
    let all: Count | null = null; for (let s = 1; s <= (name === 'course' ? 1 : Number(opt('seeds', '3'))); s++) { const c = await measure(name, Number(opt('seconds', '40')), s); all = all ? add(all, c) : c; }
    const share = (n: number) => `${((100 * n) / Math.max(1, all!.frames)).toFixed(1)} %`; rows[name] = { pictures: all!.frames, 'head and shoulder': share(all!.seen), 'some of him': share(all!.partly), 'lens in a wall': share(all!.inWall), 'gone at most s': +all!.longest.toFixed(2), 'nearest m': +all!.near.toFixed(2), 'jumps back': all!.flips }; if (all!.flipped) console.log(name, 'first jump back', all!.flipped); if (args.includes('--worst')) console.log(name, all!.worst, JSON.stringify(Object.entries(all!.why).sort((a, b) => b[1] - a[1])));
  }
  console.table(rows);
}
