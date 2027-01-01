// Same rig and ball of the shoe as tools/characters/locomotion/measure.ts. This is the
// player animator before the client physical hook, not the final ragdoll or the film camera.
import { readFileSync } from 'node:fs';
import { Animator, type Shown } from '../../src/client/characters/players/animator.ts';
import { Rig } from '../../src/client/characters/players/skeleton.ts';
import { B, grips } from '../../src/client/characters/players/data.ts';
import { qmul, rotate } from '../../src/client/characters/players/maths.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';
import { played } from '../characters/locomotion/recorded.ts';
const read = (name: string) => readFileSync(new URL('../../assets/built/characters/players/' + name, import.meta.url));
const json = (name: string) => JSON.parse(read(name).toString());
const ints = (name: string) => { const b = read(name); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
export function rig() {
  const info = json('motion.json');
  return new Rig({ ...played(), frames: ints('motion.bin'),
    clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents,
    rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(json('grips.json')));
}
export const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
export class Picture {
  a: Animator;
  hips?: Vec3;
  rot?: Float32Array;
  feet: (Vec3 | undefined)[] = [];
  constructor(r: Rig) { this.a = new Animator(r); }
  step(p: PlayerState, last: Vec3, world: World, yaw: number, pitch: number, stand: boolean) {
    const a = this.a, shown: Shown = { state: p, position: [...last], yaw, pitch, zoom: +!!p.aiming, shoulder: 1,
      seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
    let metres = 0, degrees = 0, slide = 0;
    for (const k of [0.5, 1]) {
      for (let j = 0; j < 3; j++) shown.position[j] = last[j] + (p.position[j] - last[j]) * k;
      a.update(1 / 60, shown, world, null);
      const { p: xyz, q } = a.pose, c = Math.cos(a.yaw), s = Math.sin(a.yaw);
      const at = (b: number, y = 0): Vec3 => {
        const offset = new Float32Array(3);
        rotate(offset, 0, q, b * 4, 0, y, 0);
        const x = xyz[b*3] + offset[0], z = xyz[b*3+2] + offset[2];
        return [shown.position[0] + c*x + s*z, shown.position[1] + xyz[b*3+1] + offset[1], shown.position[2] + c*z - s*x];
      };
      const hip = at(B.pelvis), rot = new Float32Array(4);
      qmul(rot, 0, Float32Array.of(0,Math.sin(a.yaw/2),0,Math.cos(a.yaw/2)), 0, q, B.pelvis*4);
      if (this.hips && this.rot) {
        metres = Math.max(metres, dist(hip, this.hips));
        const dot = rot.reduce((v, x, j) => v + x * this.rot![j], 0);
        degrees = Math.max(degrees, 360 / Math.PI * Math.acos(Math.min(1, Math.abs(dot))));
      }
      this.hips = hip; this.rot = rot;
      for (const b of [B.toeL, B.toeR]) {
        if (!stand || p.deck !== undefined) { this.feet[b] = undefined; continue; }
        const foot = at(b, -0.0084), ground = world.groundHeight(foot[0], foot[2], shown.position[1] + 0.45);
        if (Math.abs(foot[1] - ground) > 0.025) { this.feet[b] = undefined; continue; }
        const start = this.feet[b] ??= foot;
        slide = Math.max(slide, Math.hypot(foot[0] - start[0], foot[2] - start[2]));
      }
    }
    return { metres, degrees, slide };
  }
}
