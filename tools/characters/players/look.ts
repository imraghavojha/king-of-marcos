// The player as the game draws him now, on the CPU: real movement code, real animator with its recordings, real body. No browser and no graphics chip.
// Keys as in tools/play: "wait 0.5; w 1; w+shift 1.5 turn 90 0; rmb 1". See look.mjs.
import { readFileSync } from 'node:fs';
import { newMotion, stepMovement } from '../../../src/shared/movement.ts';
import { Button as K, type PlayerState, type Vec3 } from '../../../src/shared/types.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B, BONES, grips, type Clip, type Motion } from '../../../src/client/characters/players/data.ts';
import { Database } from '../../../src/client/characters/mover/database.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { World } from '../../../src/sim/world.ts';
import { building, wall } from '../../../tests/sim/arenas.ts';
import { dressed, Picture } from './stunts.ts';

const BUTTONS: Record<string, number> = { shift: K.sprint, space: K.jump, c: K.crouch, x: K.dive, rmb: K.aim, lmb: K.fire, e: K.use }, WAYS: Record<string, [number, number]> = { w: [0, 1], s: [0, -1], a: [-1, 0], d: [1, 0] };
/** Sets to stand in: solid boxes, middle and half. The way he looks at first is -z. */
type Box = [Vec3, Vec3];
const stair = (n: number, rise: number, tread: number, z: number): Box[] => Array.from({ length: n }, (_, i) => [[0, (rise * (i + 1)) / 2, z - tread * (i + 0.5)], [1.2, (rise * (i + 1)) / 2, tread / 2]] as Box);
export const SETS: Record<string, Box[]> = {
  flat: [], kerb: [[[0, 0.075, -4], [3, 0.075, 2]]],
  door: [[[-1.5, 1.2, -2], [1.05, 1.2, 0.1]], [[1.5, 1.2, -2], [1.05, 1.2, 0.1]]],
  wall: [[[0, 1.4, -2.2], [4, 1.4, 0.15]]], beside: [[[-0.6, 1.4, -4], [0.1, 1.4, 6]]],
  stairs: [...stair(8, 0.175, 0.28, -1.5), [[0, 0.7, -5.24], [1.2, 0.7, 1.5]]],
  table: [[[0, 0.45, -2], [0.9, 0.45, 0.45]]], crate: [[[0, 0.75, -2.4], [1, 0.75, 0.6]]],
  low: [[[0, 2.1, -3], [2, 0.7, 1]]],
};
export function look(o: { folder: string; who: string; say: string; set: string; views: string[]; size: number; tiles: number; weapon: string; bare: boolean; lowered: boolean; stroll: boolean; from: number }) {
  const { folder } = o, info = JSON.parse(readFileSync(`${folder}/motion.json`, 'utf8')), bin = readFileSync(`${folder}/motion.bin`), f = readFileSync('src/client/characters/mover/poses.bin');
  const motion: Motion = { clean: new Database(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer), frames: new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), clips: Object.fromEntries((info.clips as Clip[]).map((c) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips };
  const rig = new Rig(motion, grips(JSON.parse(readFileSync(`${folder}/grips.json`, 'utf8')))), a = new Animator(rig), boxes = SETS[o.set], world = new World(boxes.length ? [building(...boxes.map(([at, half]) => wall(at, half)))] : []);
  let p: PlayerState = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: o.weapon as PlayerState['weapon'], ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), ...(o.bare && { unarmed: true }), ...(o.stroll && { stroll: true }) };
  const s: Shown = { state: p, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: o.lowered, safe: o.lowered, cold: false, friend: null, watched: false };
  const steps = o.say.split(';').map((part) => { const w = part.trim().split(/\s+/), i = w.indexOf('turn'), by = i < 0 ? [0, 0] : w.splice(i, 3).slice(1).map(Number), keys = !w[0] || w[0] === 'wait' ? [] : w[0].split('+'); for (const k of keys) if (!(k in WAYS || k in BUTTONS || k === 'r')) throw new Error(`no key "${k}"`); return { keys, seconds: Number(w[1] ?? 0.12), by }; });
  const whole = steps.reduce((n, q) => n + q.seconds, 0), pics: { pic: Picture; row: number; col: number }[] = [], last = new Float32Array(BONES * 3), old = new Float32Array(BONES * 3), shoes: ([number, number] | null)[] = [null, null];
  let tick = 0, yaw = 0, pitch = 0, t = 0, frame = 0, row = 0; const rows = o.tiles, seen: string[] = [], jolts: { at: number; jump: number; joint: number }[] = [], worst = { jump: 0, jumpAt: 0, joint: 0, slip: 0, slipAt: 0 };
  for (const q of steps) for (let n = Math.max(1, Math.round(q.seconds * 30)), i = 0; i < n; i++) {
    const before = [...p.position], yawWas = yaw; yaw -= (q.by[0] * Math.PI) / 180 / n; pitch += (q.by[1] * Math.PI) / 180 / n;
    let x = 0, y = 0, buttons = 0; for (const k of q.keys) { x += WAYS[k]?.[0] ?? 0; y += WAYS[k]?.[1] ?? 0; buttons |= BUTTONS[k] ?? 0; }
    p = structuredClone(stepMovement(p, { seq: tick++, moveX: x, moveY: y, yaw, pitch, buttons, weaponSlot: 0 }, world)); if (o.bare) p.unarmed = true; if (o.stroll) p.stroll = true;
    for (const k of [0.5, 1]) {
      t += 1 / 60; frame++; s.state = p; s.position = before.map((v, j) => v + (p.position[j] - v) * k) as Vec3; s.yaw = yawWas + (yaw - yawWas) * k; s.pitch = pitch; s.zoom += ((p.aiming ? 1 : 0) - s.zoom) * 0.2; if (buttons & K.fire && frame % 8 === 0) a.shot(0.02);
      a.update(1 / 60, s, world as never, null); rig.sleeves(a.pose);
      const c = Math.cos(a.yaw), n_ = Math.sin(a.yaw), P = a.pose.p;
      for (let j = 0; j < 28; j++) { const at = [s.position[0] + P[j * 3] * c + P[j * 3 + 2] * n_, s.position[1] + P[j * 3 + 1], s.position[2] - P[j * 3] * n_ + P[j * 3 + 2] * c]; let jump = 0; for (let r = 0; r < 3; r++) { const o_ = j * 3 + r; jump = Math.max(jump, Math.abs(at[r] - 2 * last[o_] + old[o_])); old[o_] = last[o_]; last[o_] = at[r]; } if (frame > 6 && jump > worst.jump) { worst.jump = jump; worst.jumpAt = t; worst.joint = j; } if (frame > 6 && jump > 0.05) { const near = jolts.find((e) => e.at > t - 0.12); if (!near) jolts.push({ at: t, jump, joint: j }); else if (jump > near.jump) { near.jump = jump; near.joint = j; } } }
      for (const n0 of [0, 1]) { const b = (n0 ? B.toeR : B.toeL) * 3, now: [number, number] = [last[b], last[b + 2]], was = shoes[n0]; if (a.going.down[n0] && was && frame > 6) { const d = Math.hypot(now[0] - was[0], now[1] - was[1]) * 60; if (d > worst.slip) { worst.slip = d; worst.slipAt = t; } } shoes[n0] = a.going.down[n0] ? now : null; }
      if (row < rows && t >= o.from + ((whole - o.from) * (row + 1)) / rows - 1 / 90) {
        const r = dressed(folder, o.who, rig, a, s), skip = new Set(['under', 'rig', 'extras', 'pack']);
        o.views.forEach((v, col) => {
          const [turn, up, far] = v.split(',').map(Number), pic = new Picture(o.size, Math.round(o.size * 1.25), [s.position[0], s.position[1] + 0.95, s.position[2]], [yaw + turn, up, far]);
          const g = 12, floor = new Float32Array(12); [[-g, -g], [g, -g], [g, g], [-g, g]].forEach(([u, w], i) => floor.set([u, -0.001, w], i * 3)); pic.sheet(floor, 0, 3, 6, 9);
          const box = new Float32Array(24); for (const [at, half] of boxes) { for (let m = 0; m < 8; m++) for (let e = 0; e < 3; e++) box[m * 3 + e] = at[e] + (m & [4, 2, 1][e] ? 1 : -1) * half[e]; if (o.set === 'beside' || o.set === 'door' || o.set === 'low') if (at[1] + half[1] > 1.5) continue; for (const [A, B_, C, D] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) pic.sheet(box, A * 3, B_ * 3, C * 3, D * 3); }
          for (const k of r.kinds) r.groups.forEach((name, i) => { if (skip.has(name)) return; const T = k.levels[i][1] ?? k.levels[i][0]; for (let m = 0; m < T.length; m += 3) pic.soft(k.v, k.w, k.c, T[m], T[m + 1], T[m + 2]); });
          pics.push({ pic, row, col });
        });
        const v = Math.hypot(p.velocity[0], p.velocity[2]); seen.push(`${row}: ${t.toFixed(2)} s, ${p.stance}${p.motion?.action ? ` ${p.motion.action}` : ''}, ${v.toFixed(2)} m/s, at ${p.position.map((q_) => q_.toFixed(2)).join(' ')}`); row++;
      }
    }
  }
  const named = (joint: number) => Object.keys(B).find((k) => B[k as keyof typeof B] === joint);
  const list = jolts.sort((g, h) => h.jump - g.jump).slice(0, 6).map((e) => `${(e.jump * 100).toFixed(0)} cm ${named(e.joint)} ${e.at.toFixed(2)} s`).join(', ');
  // Without tiles only the numbers.
  if (!pics.length) return { pixels: null, width: 0, height: 0, seen, worst: `jolts: ${list || 'none above 5 cm'}; a shoe that carries slides at most ${(worst.slip * 100).toFixed(0)} cm/s (${worst.slipAt.toFixed(2)} s)` };
  // Moments go to the right, views down.
  const W = pics[0].pic.w, H = pics[0].pic.h, wide = W * rows, tall = H * o.views.length, pixels = Buffer.alloc(wide * tall * 3); for (const { pic, row: r, col } of pics) for (let y = 0; y < H; y++) pixels.set(pic.rgb.subarray(y * W * 3, (y + 1) * W * 3), ((col * H + y) * wide + r * W) * 3);
  return { pixels, width: wide, height: tall, seen, worst: `jolts: ${list || 'none above 5 cm'}; a shoe that carries slides at most ${(worst.slip * 100).toFixed(0)} cm/s (${worst.slipAt.toFixed(2)} s)` };
}
