// Somebody alive is knocked down by a car, a horse or a blast, in the real game, and the real Body of players/index.ts draws him: the one that is on the screen, not the solver
// by itself (physical/course.ts measures that one). No graphics chip.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/knocked.ts [car blast horse] [--turns 0,90,180,270] [--rhythm 1,3] [--recorded] [--sheet /tmp/name]
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three/webgpu';
import { readyEngine } from '../../../src/client/characters/physical/hook.ts';
import { Body } from '../../../src/client/characters/players/index.ts';
import { B, BONES } from '../../../src/client/characters/players/data.ts';
import { cars } from '../../../src/shared/solid.ts';
import type { PlayerState, SimEvent, Vec3 } from '../../../src/shared/types.ts';
import { handling, vehicleHeight } from '../../../src/shared/vehicle.ts';
import { explode } from '../../../src/sim/combat.ts';
import { Game } from '../../../src/sim/index.ts';
import type { World } from '../../../src/sim/world.ts';
import { arena, config } from '../../../tests/sim/arenas.ts';
import { Crew, rig } from '../contact/crew.ts';
import { dice } from '../physical/course.ts';
import { load, Picture, sheet } from '../physical/picture.ts';
import { recorded } from './recorded.ts';

export type Cause = 'car' | 'blast' | 'horse';
export interface Knocked {
  /** Seconds the game kept him down; how low his hips came, metres. */ down: number; hips: number;
  /** Centimetres the deepest joint was under the ground, and inside the car that hit him, and when. */ sunk: number; sunkAt: number; inCar: number; inCarAt: number;
  /** Fastest any joint went against his hips, metres a second; the hardest break in its way between two pictures, cm. */ fast: number; fastAt: number; jump: number; jumpAt: number; joint: number; jumps: number;
  /** Pictures in which the physical body had him. */ physical: number;
}
/** Flesh and shoe round a joint, metres. */ const THICK = (j: number) => (j === B.toeL || j === B.toeR ? 0.012 : j === B.footL || j === B.footR ? 0.06 : 0.02);
/** Without the fingers: they are loose. */ const JOINTS = [0, 1, 2, 3, 4, 5, 7, 8, 9, 14, 15, 16, 20, 21, 22, 23, 24, 25, 26, 27];

export async function knocked(cause: Cause, from: number, o: { rhythm?: number[]; /** With the recorded falls only, as from 27 to 31 December. */ recorded?: boolean; sheet?: string; speed?: number; /** Every picture from the first push that the game tells of, whether he falls or not: seconds since. */ each?: (b: Body, since: number, p: PlayerState) => void; /** How he walks meanwhile, 0 to 1. */ goes?: number } = {}): Promise<Knocked | null> {
  await readyEngine(); dice(); rig.motion.clean = recorded(); const had = cars.on; cars.on = true;
  const a = (from * Math.PI) / 180, dx = Math.sin(a), dz = -Math.cos(a), START = 14, rhythm = o.rhythm ?? [1];
  const g = new Game(config(1), { mission: arena({ setup: (cause === 'car' ? [{ vehicle: 'sedan', at: [dx * START, 0, dz * START], tag: 'car' }] : []) as never }), capacity: 32 } as never); g.tick();
  if (cause === 'horse') g.runtime.act({ spawn: { unit: 'cavalry', at: [dx * START, 0, dz * START], fixed: true, group: 'a' } });
  const world = g.world as World, crew = new Crew(), local = { state: null, position: [0, 0, 0], yaw: 0, pitch: 0, aim: [0, 1.45, -20], zoom: 0, shoulder: 1, depth: -Infinity, seen: [0, 0, 0], shake() {} };
  const ctx = { renderer: { backend: {} }, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(56, 16 / 9, 0.05, 900), tier: 'high', environment: { weather: 'clear', hour: 12, day: 363, wetness: 0, snow: 0, wind: [0, 0, 0] }, assets: {}, transport: { playerId: 0 }, params: new URLSearchParams(''), alpha: 1, snapshot: null, previous: null, level: { world, mission: {} }, local,
    world: { groundHeight: (x: number, z: number) => world.groundHeight(x, z), floorBelow: (x: number, z: number, y: number) => world.groundHeight(x, z, y), raycast: () => null } } as any;
  const out: Knocked = { down: 0, hips: 9, sunk: 0, sunkAt: 0, inCar: 0, inCarAt: 0, fast: 0, fastAt: 0, jump: 0, jumpAt: 0, joint: 0, jumps: 0, physical: 0 };
  const skin = o.sheet ? load('assets/built/characters/players', 'raghav') : null, tiles: Picture[] = [], bones = new Float32Array(BONES * 16);
  let told = -1, went = START, hit = -1, drives = o.speed ?? 40 / 3.6, tick = 0, t = 0, due = 0, shown = 0, now: any = null, last: number[][] | null = null, older: number[][] | null = null, took = 0;
  const takes = o.recorded ? (b: Body) => { (b as any).flesh.takes = () => false; } : () => {};
  for (let n = 0; t < (cause === 'horse' ? 9 : 6) && (hit < 0 || t < hit + 4.5); n++) {
    const dt = rhythm[n % rhythm.length] / 60; t += dt;
    for (due += dt; due > 1e-6; due -= 1 / 30) {
      tick++; const v = g.s.vehicles[0];
      if (cause === 'car' && v) {
        if (tick === 1) { v.occupants = [9]; g.s.counters['car/off/0'] = -60; } if ((hit >= 0 && t > hit + 0.1) || (o.each && told >= 0 && t > told + 0.25)) drives = Math.max(0, drives - 7 / 30); went -= drives / 30;
        const settle = g.world.settle; g.world.settle = () => { g.world.settle = settle; }; const yaw = Math.atan2(dx, dz);
        Object.assign(v, { position: [dx * (went + drives / 30), 0, dz * (went + drives / 30)], yaw, rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], velocity: [-dx * drives, 0, -dz * drives], speed: drives });
      }
      if (cause === 'blast' && tick === 24) explode(g, [dx * 2.6, 0.1, dz * 2.6], 6, 'grenade' as never, 210, false, -1);
      if (g.s.players[0].health > 0) g.s.players[0].health = 100;
      g.input(0, { seq: tick + 2, moveX: 0, moveY: o.goes ?? 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); const early = g.events.slice(), r = g.tick(), events = [...(cause === 'blast' && tick === 24 ? early : []), ...r.events] as SimEvent[];
      ctx.previous = now ?? r.snapshot; now = structuredClone(r.snapshot); ctx.snapshot = now; if (hit < 0 && now.players[0].floored) hit = t; for (const e of events) { crew.event(e); if (told < 0 && e.type === 'body' && e.player) told = t; }
    }
    const p = now.players[0], w = ctx.previous.players[0].position, k = 1 + due * 30; ctx.alpha = k; p.motion ??= g.s.players[0].motion; local.state = p; local.position = w.map((q: number, i: number) => q + (p.position[i] - q) * k); local.seen = local.position; local.aim = [local.position[0], local.position[1] + 1.45, local.position[2] - 20];
    // Crew takes steps of the game; here the place between two of them is ours.
    const put = { ...p, position: local.position }; local.state = put; crew.update(dt, ctx, { ...now, players: [put] }); const b = crew.bodies.get(0)!; if (n === 0) takes(b); if (told >= 0) o.each?.(b, t - told, p);
    if (hit < 0) { last = older = null; took = dt; if (t < 1) continue; }
    const at = JOINTS.map((j) => Crew.at(b, j)), v = cause === 'car' ? now.vehicles[0] : null, S = t - Math.max(0, hit), hips = at[0]; if (p.floored) out.down += dt; if ((b as any).flesh.falls) out.physical++; if (hit >= 0) out.hips = Math.min(out.hips, hips[1] - world.groundHeight(hips[0], hips[2]));
    JOINTS.forEach((j, n) => {
      const q = at[n], deep = (world.groundHeight(q[0], q[2]) + THICK(j) - q[1]) * 100; if (deep > out.sunk) { out.sunk = deep; out.sunkAt = S; }
      if (v) { const h = handling[v.kind as 'sedan'], yaw = Math.atan2(dx, dz), X = q[0] - v.position[0], Z = q[2] - v.position[2], u = Math.abs(X * Math.cos(yaw) - Z * Math.sin(yaw)), f = Math.abs(X * Math.sin(yaw) + Z * Math.cos(yaw)), low = Math.min(h.width - u, h.length - f, vehicleHeight[v.kind as 'sedan'] * (f > h.length * 0.45 ? 0.6 : 1) - q[1]) * 100; if (low > out.inCar) { out.inCar = low; out.inCarAt = S; } }
      if (last) { const s = Math.hypot(...q.map((c, i) => c - last![n][i] - hips[i] + last![0][i])) / dt; if (s > out.fast) { out.fast = s; out.fastAt = S; out.joint = j; } if (older) { const e = Math.hypot(...q.map((c, i) => (c - last![n][i]) - (last![n][i] - older![n][i]) * dt / took)) * 100; if (e > out.jump) { out.jump = e; out.jumpAt = S; out.jumps = j; } } }
    }); older = last; last = at; took = dt;
    if (skin && hit >= 0 && S >= shown * 0.13 && tiles.length < 30) { shown++; const pic = new Picture(170, 196, [hips[0], 0.8, hips[2]], [1.2 + a, 0.2, 5]); pic.floor((x, z) => world.groundHeight(x, z), hips[0], hips[2], 4); if (v) { const h = handling[v.kind as 'sedan'], H = vehicleHeight[v.kind as 'sedan']; pic.box(v.position[0], H * 0.3, v.position[2], h.width, H * 0.3, h.length, Math.atan2(dx, dz), [150, 60, 50]); }
      for (let i = 0, e = now.soldiers; i < e.count; i++) pic.box(e.x[i], 0.9, e.z[i], 0.25, 0.7, 1.1, e.yaw[i], [120, 90, 60]);
      rig.write(b.animator.pose, bones); pic.skin(skin, bones, b.group.position.toArray() as Vec3, b.animator.yaw); tiles.push(pic); }
  }
  cars.on = had;
  if (o.sheet && tiles.length) { const q = sheet(tiles, 10); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${q.width}x${q.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '3', `${o.sheet}-${cause}-${from}.jpg`], { input: q.pixels }); }
  return hit < 0 ? null : out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), opt = (k: string, or: string) => { const i = args.indexOf(`--${k}`); return i < 0 ? or : args[i + 1]; }, causes = args.filter((c) => ['car', 'blast', 'horse'].includes(c)) as Cause[];
  for (const cause of causes.length ? causes : (['car', 'blast', 'horse'] as Cause[])) for (const from of opt('turns', '0,90,180,270').split(',').map(Number)) {
    const r = await knocked(cause, from, { rhythm: opt('rhythm', '1').split(',').map(Number), recorded: args.includes('--recorded'), sheet: args.includes('--sheet') ? opt('sheet', '') : undefined }); console.log(cause, from, r ? JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(2)]))) : 'never fell');
  } process.exit(0);
}
