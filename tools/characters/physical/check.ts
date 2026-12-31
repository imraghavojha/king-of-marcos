// What must stay true whatever anybody changes about the bodies. Two halves: the course by its numbers, and the game's own hook (hook.ts) with a stand-in game,
// an armed player, late news, long frames and people who come in when it is all over. Run by check.mjs and by tests/characters/physical.test.ts.
import { Object3D, PerspectiveCamera, Quaternion, Vector3 } from 'three/webgpu';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { Hook } from '../../../src/client/characters/physical/hook.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { newMotion, stepMovement, type MovementWorld } from '../../../src/shared/movement.ts';
import type { PlayerState, SimEvent, Vec3 } from '../../../src/shared/types.ts';
import { spawnSync } from 'node:child_process';
import { dice, ready, reels, run, strike, thrown } from './course.ts';
import { Picture, sheet } from './picture.ts';

type Blow = Omit<Extract<SimEvent, { type: 'body' }>, 'type' | 'who' | 'player'>;
interface Case { seconds: number; /** What the game does not let him through. */ blocked?: (x: number, y: number, z: number, radius: number, height: number) => boolean; /** Pushes as the simulation gives them (sim/jostle.ts): seconds after `at`, right and back, m/s. He keeps his feet. */ strikes?: [t: number, x: number, z: number][]; /** Out of strength when he is hit, and dead so many seconds later. */ out?: number; /** On the floor once more, so long after the first time. */ again?: number; aiming?: boolean; aimsFrom?: number; yaw?: number; /** Speed the game gives him, ticks on the floor, and when. */ at?: number; reel?: Vec3; floored?: number; dead?: boolean; blow?: Blow; /** And later ones, seconds after the first. */ more?: [number, Blow][]; /** The news comes this much later than the push. */ late?: number; frame?: (n: number) => number; drives?: number; joins?: number; go?: [number, number] }
const shove = (x: number, z: number): Blow => ({ what: 'shove', part: 'torso', cause: 'hands', push: [x, 0, z], ticks: 0, metres: Math.hypot(x, z) * 0.159 });
const fall = (x: number, z: number): Blow => ({ what: 'fall', cause: 'hands', push: [x, 1, z], ticks: 20, metres: Math.hypot(x, z) * 0.159 });
export const CASES: Record<string, Case> = {
  'shoved with a gun': { seconds: 5.8, reel: [0, 0, -2.4], blow: shove(0, -2.4) },
  'shoved while aiming': { seconds: 4.4, aiming: true, reel: [0, 0, -2.4], blow: shove(0, -2.4) },
  'shoved while aiming, other way': { seconds: 4.4, aiming: true, yaw: 2.2, reel: [2.4, 0, 0], blow: shove(2.4, 0) },
  'shoved while walking': { seconds: 5.8, go: [0, 1], reel: [1.8, 0, 0], blow: shove(1.8, 0) },
  'blast that throws nobody': { seconds: 5.8, reel: [2, 0, 0], blow: { what: 'shove', cause: 'blast', at: [-5, 0, 0], push: [2, 0.8, 0], ticks: 0, metres: 0.3 } },
  // As the yard told them: three men shove him with six metres a second within a second and his own grenade goes off between them. News of one tick comes together.
  'shoved by three and a grenade': { seconds: 7, go: [0, -1], reel: [0.5, 0, -1.3], blow: { ...shove(0.95, -5.92), metres: 0.21 }, more: [[0.35, { ...shove(-0.39, 5.99), metres: 0.21 }], [0.5, { what: 'shove', cause: 'blast', at: [0.6, 0.1, -0.7], push: [-2.21, 2.88, 6.84], ticks: 0, metres: 0 }], [0.5, { ...shove(-0.53, 5.98), metres: 0.21 }], [1.1, { ...shove(5.9, 0.4), metres: 0.21 }]] },
  'pushed again when it was over': { seconds: 10.5, reel: [0, 0, -2.4], blow: shove(0, -2.4), more: [[4, shove(2.4, 0)]] },
  'thrown down twice': { seconds: 9, reel: [0, 0, 4.5], floored: 34, blow: fall(0, 4.5), more: [[4, fall(-4, 0)]], again: 4 },
  'pushed again, then he aims': { seconds: 9, reel: [0, 0, -2.4], blow: shove(0, -2.4), more: [[4, shove(2.4, 0)]], aimsFrom: 3.6 },
  'hard blast, only seen': { seconds: 5.8, blow: { what: 'shove', cause: 'blast', at: [0, 0, 3], push: [0, 2.6, -6.5], ticks: 0, metres: 0 } },
  'hard blast while aiming': { seconds: 4.4, aiming: true, blow: { what: 'shove', cause: 'blast', at: [-3, 0, 1], push: [6, 2.6, -2], ticks: 0, metres: 0 } },
  'thrown down': { seconds: 4.5, reel: [0, 0, 4.5], floored: 34, blow: fall(0, 4.5) },
  'thrown down, news late': { seconds: 4.5, reel: [0, 0, 4.5], floored: 34, late: 0.12, blow: fall(0, 4.5) },
  'thrown down, long frames': { seconds: 4.5, reel: [0, 0, 4.5], floored: 34, blow: fall(0, 4.5), frame: (n) => (n % 7 ? 1 / 60 : 0.11) },
  'shoved into a car seat': { seconds: 4.4, reel: [0, 0, -2.4], blow: shove(0, -2.4), drives: 0.7 },
  'out of strength, then dead': { seconds: 7, out: 4, blow: { what: 'stagger', part: 'torso', cause: 'bullet', push: [0, 0, 1.6], ticks: 8, metres: 0.2 } },
  'out of strength, no news, crawls': { seconds: 5, out: 99, go: [0, 0.6] },
  'shot dead': { seconds: 5, dead: true, blow: { what: 'stagger', part: 'torso', cause: 'bullet', push: [1.6, 0, 0], ticks: 8, metres: 0.2 } },
  'shot dead, other side': { seconds: 5, dead: true, yaw: 1, blow: { what: 'stagger', part: 'torso', cause: 'bullet', push: [-1.2, 0, 1], ticks: 8, metres: 0.2 } },
  'joins while he lies there': { seconds: 3.5, floored: 40, joins: 0.4 },
};
export async function hook(name: string, folder: string) {
  const { rig, skin } = await ready(folder); dice(); const c = CASES[name], yaw = c.yaw ?? 0, hz = c.frame ?? (() => 1 / 60), at = c.at ?? 0.6, h = new Hook(0, rig), a = new Animator(rig), mount = new Object3D(), flat = { groundHeight: () => 0, ...(c.blocked && { blocked: c.blocked }) } as unknown as MovementWorld;
  let p: PlayerState = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw, pitch: 0, stance: 'stand', health: 100, weapon: ((c as { weapon?: string }).weapon ?? 'carbine') as 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: !!c.aiming, vehicle: null, ackSeq: 0, motion: newMotion() }, before: Vec3 = [0, 0, 0];
  const s: Shown = { state: p, position: [0, 0, 0], yaw, pitch: 0, zoom: c.aiming ? 1 : 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
  const ctx = { params: new URLSearchParams(''), camera: new PerspectiveCamera(), world: flat, environment: { wetness: 0, snow: 0 }, level: null, snapshot: (c as { men?: unknown }).men ?? null } as unknown as ClientContext;
  // The engine comes in its own time.
  for (let i = 0; i < 80 && !h.body; i++) { h.before(ctx, a, s); a.update(1 / 60, s, flat as never, null); h.draws(1 / 60, ctx, a, s, mount); await new Promise((r) => setTimeout(r, 5)); }
  if (!h.body) throw new Error('the engine never came');
  if (c.joins !== undefined) h.rest(); h.body.body.logging = true;
  let t = 0, tick = 0, rx = 0, rz = 0, hit = false, told = !c.blow, acts = 0, jump = 0, jumpAt = 0, aim = 0, turn = 0, hands = 0, busy = 0, lowest = 9, after = 0, rises = 0; const last = new Float32Array(84), old = new Float32Array(84), P0 = new Vector3(), Q0 = new Quaternion(), away = new Vector3(), grip = [0, 0];
  let pdt = 1 / 60; // a frame may be longer than the one before: the same speed then goes further, and that is no jump
  const film: string[] = [], tiles: Picture[] = [], draws = process.env.PICTURES, m16 = new Float32Array(76 * 16); let sunk = 0;
  for (let n = 0; t < c.seconds; n++) {
    const dt = hz(n); t += dt; if (!hit && t >= at) { hit = true; if (c.floored && !c.out && !c.dead) thrown(p, [c.reel?.[0] ?? 0, c.blow?.push[1] ?? 0, c.reel?.[2] ?? 0], c.floored); else { if (c.reel) { rx = c.reel[0]; rz = c.reel[2]; } if (c.floored) p = { ...p, floored: c.floored }; } if (c.dead) p = { ...p, stance: 'dead', health: 0 }; if (c.out) p = { ...p, stance: 'downed', health: 0 }; } if (c.out && t >= at + c.out && p.stance !== 'dead') p = { ...p, stance: 'dead' };
    if (!told && t >= at + (c.late ?? 0)) { told = true; h.event({ type: 'body', who: 0, player: true, ...c.blow! }); }
    if (c.again && t - dt < at + c.again && t >= at + c.again) thrown(p, c.more![0][1].push, c.floored!);
    for (const [after, e] of c.more ?? []) if (t - dt < at + after && t >= at + after) h.event({ type: 'body', who: 0, player: true, ...e });
    while (tick / 30 < t) { tick++; before = [...p.position]; for (const [after, x, z] of c.strikes ?? []) if (tick === Math.round((at + after) * 30)) { const l = Math.hypot(x, z), n = Math.min(18, Math.round(4 + l * 2.6)); strike(p, p.velocity[0] + x, p.velocity[2] + z, 0, n); h.event({ type: 'body', who: 0, player: true, what: 'stagger', part: 'torso', cause: 'hands', push: [x, 0, z], ticks: n, metres: reels(l, n) }); } if (p.stance !== 'dead') p = stepMovement(p, { seq: tick, moveX: c.go?.[0] ?? 0, moveY: c.go?.[1] ?? 0, yaw, pitch: 0, buttons: 0, weaponSlot: 0 }, flat); p.aiming = !!c.aiming || (c.aimsFrom !== undefined && t > c.aimsFrom); p.position[0] += rx / 30; p.position[2] += rz / 30; rx *= 0.79; rz *= 0.79; }
    const k = 1 - Math.max(0, tick / 30 - t) * 30; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k;
    if (c.aimsFrom !== undefined) s.zoom += ((p.aiming ? 1 : 0) - s.zoom) * 0.2;
    if (c.drives !== undefined && t > at + c.drives) p.vehicle = 1;
    h.before(ctx, a, s); a.update(dt, s, flat as never, null); mount.position.fromArray(a.mountPosition); mount.quaternion.fromArray(a.mountQuaternion); P0.copy(mount.position); Q0.copy(mount.quaternion); const g0 = grips(); if (c.joins !== undefined && t < at + c.joins) continue; const deep = deepest(); h.draws(dt, ctx, a, s, mount);
    if (h.lost) throw new Error(`${name}: the body was lost at ${t.toFixed(2)}`);
    const body = h.body!.body, q = a.pose.p, cs = Math.cos(a.yaw), sn = Math.sin(a.yaw); if (h.body!.busy) busy++; else if (hit && t > c.seconds - 0.3) after++;
    if (c.aiming) { aim = Math.max(aim, P0.distanceTo(mount.position)); turn = Math.max(turn, Q0.angleTo(mount.quaternion)); const g1 = grips(); for (let i = 0; i < 2; i++) hands = Math.max(hands, Math.abs(g1[i] - g0[i])); }
    if (!p.floored && p.stance !== 'dead' && p.stance !== 'downed' && body.state === 'up') acts = Math.max(acts, body.off); if (!p.floored && p.stance !== 'dead' && h.body!.rising >= 0) { let d = 9; for (let j = 0; j < 28; j++) d = Math.min(d, Math.hypot(q[j * 3], q[j * 3 + 2])); rises = Math.max(rises, d); } lowest = Math.min(lowest, q[16]);
    if (draws && n % 6 === 0 && t > at - 0.1) { const pic = new Picture(190, 150, [s.position[0], 0.6, s.position[2]], [2.2, 0.3, 3.6]); pic.floor(() => 0, s.position[0], s.position[2], 4.5); rig.write(a.pose, m16); pic.skin(skin, m16, s.position as never, a.yaw); tiles.push(pic); }
    sunk = Math.min(sunk, deepest() - deep); // what the body adds: some clips go into the ground by themselves
    if (process.env.TRACE && n % 12 === 0) film.push(`${t.toFixed(1)} ${p.stance} ${body.state} ${h.body!.rising >= 0 ? 'rises' : ''} head ${q[16].toFixed(2)} hips ${q[1].toFixed(2)} knees ${q[B.calfL * 3 + 1].toFixed(2)} ${q[B.calfR * 3 + 1].toFixed(2)} hands ${q[HAND_L * 3 + 1].toFixed(2)} ${q[HAND_R * 3 + 1].toFixed(2)} neck ${q[4 * 3 + 1].toFixed(2)} from hips to head ${(q[15] - q[0]).toFixed(2)} ${(q[17] - q[2]).toFixed(2)}`);
    let e = 0, who = 0; for (let j = 0; j < 28; j++) for (let r = 0; r < 3; r++) { const i = j * 3 + r, v = r === 1 ? s.position[1] + q[i] : r === 0 ? s.position[0] + q[j * 3] * cs + q[j * 3 + 2] * sn : s.position[2] - q[j * 3] * sn + q[j * 3 + 2] * cs; if (!Number.isFinite(v) || !Number.isFinite(mount.position.x + mount.quaternion.w)) throw new Error(`${name}: not a number at ${t.toFixed(2)}`); { const d = Math.abs(v - last[i] - (last[i] - old[i]) * Math.min(4, dt / pdt)) * Math.min(1, 1 / 60 / dt); if (d > e) { e = d; who = j; } } old[i] = last[i]; last[i] = v; } pdt = dt; if (process.env.TRACE && n % 20 === 0 && body.state !== 'off') console.log(name, t.toFixed(2), 'now', body.why()); if (process.env.TRACE && e > 0.12 && t > 0.3) console.log(name, t.toFixed(3), 'joint', who, (e * 100).toFixed(0), body.state, h.body!.rising.toFixed(2)); if (n > 8 && t > (c.joins ? at + c.joins + 0.06 : 0.3) && e > jump) { jump = e; jumpAt = t; }
  }
  function deepest() { let y = 0; for (let j = 0; j < 28; j++) y = Math.min(y, a.pose.p[j * 3 + 1]); return y; }
  /** How far each hand is from the gun. */
  function grips() { const q = a.pose.p, cs = Math.cos(a.yaw), sn = Math.sin(a.yaw); [27, 9].forEach((_, i) => { const b = (i ? HAND_R : HAND_L) * 3; away.set(s.position[0] + q[b] * cs + q[b + 2] * sn, s.position[1] + q[b + 1], s.position[2] - q[b] * sn + q[b + 2] * cs); grip[i] = away.distanceTo(mount.position); }); return [...grip]; }
  if (tiles.length) { const p = sheet(tiles, 14); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${p.width}x${p.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '3', `${draws}/${name.replace(/[ ,]+/g, '-')}.jpg`], { input: p.pixels }); }
  if (process.env.TRACE) console.log(name + '\n' + film.join('\n'));
  if (process.env.LOG) console.log(name, h.body.body.log.map((l) => `${l.t.toFixed(2)} ${l.what}`).join('; '));
  return { case: name, 'busy frames': busy, 'quiet at the end': after > 0, 'off cm': +(acts * 100).toFixed(1), 'getting up cm': +(rises * 100).toFixed(0), 'jump cm': +(jump * 100).toFixed(1), at: +jumpAt.toFixed(2), 'head low': +lowest.toFixed(2), 'lowest cm': +(sunk * 100).toFixed(0), 'head at the end': +a.pose.p[16].toFixed(2), 'gun moved mm': +(aim * 1000).toFixed(2), 'gun turned': +turn.toFixed(4), 'hand off gun mm': +(hands * 1000).toFixed(1) };
}
import { B } from '../../../src/client/characters/players/data.ts';
const HAND_L = B.handL, HAND_R = B.handR;
export { run };
