// Beside a boat and not aboard: does the picture show him, from outside her? The real mission plays; only the hand is written down.
//   node --experimental-strip-types --no-warnings tools/characters/locomotion/hull.ts [--trace]
import { PerspectiveCamera } from 'three/webgpu';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import { solidRay } from '../../../src/client/core/aim.ts';
import { Session } from '../../../src/lab/session.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { levelFor } from '../../lab/level.ts';

/** Shares of the pictures in which the lens stands in her, and in which she or a wall is between it and his head; the largest step of the lens against him; the nearest it comes. */
export interface Hulls { frames: number; within: number; hidden: number; step: number; near: number; rows: string[] }
type Step = readonly [x: number, y: number, keys: number, seconds: number, right?: number];
/** Between her side and the jetty, where the lens stood in her cabin for five seconds (31 December). */
export const GAP = [[873.17, -39.59, -520.26], 2.05] as const satisfies readonly [Vec3, number];
/** He waits and walks on, and a slow turn once round on the spot. */
export const ORDER: readonly Step[] = [[0, 0, 0, 4], [0, 1, 0, 4]], ROUND: readonly Step[] = [[0, 0, 0, 0.7], [0, 0, 0, 4, 360], [0, 0, 0, 0.5]];
export async function hull(keys: readonly Step[], out = 2.4, along = 0, side = -1, place?: readonly [at: Vec3, yaw: number], shoulder: 1 | -1 = 1): Promise<Hulls> {
  const mission = '05-still-water', game = new Session({ mission, act: 'coats', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))()), world = game.game.world;
  const boat = game.game.s.vehicles.find((v) => v.kind === 'glassBoat')!, yaw = 2 * Math.atan2(boat.rotation[1], boat.rotation[3]), x = Math.cos(yaw), z = -Math.sin(yaw), [X, Y, Z] = boat.position;
  const at: Vec3 = place ? [...place[0]] : [X + side * x * out + Math.sin(yaw) * along, Y + 0.1, Z + side * z * out + Math.cos(yaw) * along]; if (!place) at[1] = Math.max(at[1], world.groundHeight(at[0], at[2], Y + 0.6)); game.do({ do: 'god', on: true }); game.do({ do: 'teleport', player: 0, to: at });
  const view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 500); view.yaw = place?.[1] ?? yaw + side * (Math.PI / 2); view.shoulder = shoulder;
  const r: Hulls = { frames: 0, within: 0, hidden: 0, step: 0, near: 9, rows: [] }; let seq = 0, was: Vec3 | null = null;
  for (const [mx, my, buttons, seconds, right = 0] of keys) for (let n = Math.round(seconds * 30), i = 0; i < n; i++) {
    view.turn((-right * Math.PI) / 180 / n, 0);
    const { snapshot: s } = game.step([{ seq: ++seq, moveX: mx, moveY: my, buttons, yaw: view.yaw + view.glance, pitch: view.pitch - view.tip, weaponSlot: 0 }]), me = s.players[0], v = s.vehicles.find((q) => q.id === boat.id)!;
    view.others = s as never; view.army = s.soldiers; view.update(1 / 30, me, me.position, world, lens); if (seq < 15) continue;
    const eye = lens.position.toArray() as Vec3, h = 2 * Math.atan2(v.rotation[1], v.rotation[3]), c = Math.cos(h), sn = Math.sin(h);
    const inside = (p: Vec3) => { const a = p[0] - v.position[0], b = p[2] - v.position[2], up = p[1] - v.position[1]; return up > -0.4 && up < 2.55 && Math.abs(a * c - b * sn) < 1.5 && Math.abs(a * sn + b * c) < 4.7; };
    const head: Vec3 = [me.position[0], me.position[1] + (me.stance === 'crouch' ? 1.05 : 1.55), me.position[2]], d = eye.map((q, k) => q - head[k]) as Vec3, l = Math.hypot(...d), aboard = me.vehicle !== null || me.deck === v.id || inside([me.position[0], me.position[1] + 0.6, me.position[2]]) || inside(head);
    let through = solidRay(world, head, d.map((q) => q / l) as Vec3, l, true) < l - 0.05; for (let k = 1; k < 30 && !through; k++) through = inside(head.map((q, j) => q + (d[j] * k) / 30) as Vec3);
    const within = inside(eye); r.near = Math.min(r.near, l); if (!aboard) { r.frames++; if (within) r.within++; if (through) r.hidden++; }
    const off: Vec3 = [eye[0] - me.position[0], eye[1] - me.position[1], eye[2] - me.position[2]]; if (was && !aboard) r.step = Math.max(r.step, Math.hypot(off[0] - was[0], off[1] - was[1], off[2] - was[2])); was = off;
    r.rows.push(`${(seq / 30).toFixed(2)} at ${me.position.map((q) => q.toFixed(2))} ${me.stance}${me.swimming ? ' swims' : ''}${aboard ? ' ABOARD' : ''}${within ? ' LENS IN HER' : ''}${through ? ' HIDDEN' : ''} back ${l.toFixed(2)} lens ${eye.map((q) => q.toFixed(2))}`);
  }
  world.rest(); r.within /= r.frames || 1; r.hidden /= r.frames || 1; return r;
}
if (process.argv[1]?.endsWith('hull.ts')) {
  const pc = (v: number) => `${(v * 100).toFixed(0)} %`, say = (name: string, r: Hulls) => console.log(`${name}: ${r.frames} pictures · lens in her ${pc(r.within)} · he is hidden ${pc(r.hidden)} · step ${r.step.toFixed(2)} m · nearest ${r.near.toFixed(2)} m`);
  const r = await hull(ORDER, 0, 0, 0, GAP, -1); if (process.argv.includes('--trace')) r.rows.forEach((q, i) => { if (i % 6 === 0) console.log(q); }); say('gap, left shoulder', r); say('gap, right shoulder', await hull(ORDER, 0, 0, 0, GAP)); say('gap, round', await hull(ROUND, 0, 0, 0, GAP));
  for (const side of [-1, 1]) for (const along of [-3, 0, 3]) say(`round, side ${side}, along ${along}`, await hull(ROUND, 2, along, side));
}
