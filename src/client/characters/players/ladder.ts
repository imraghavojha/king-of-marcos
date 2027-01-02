// Up a ladder of a climbing line, and over its end. His hands and boots are on the rungs that are drawn there, and where they end his hands go over to
// the rails, one boot steps over onto the floor and the other one follows it. Everything hangs on where he is and nothing on time: he can stop on it, and back down it is the same way.
import { toLocal, toWorld, type Course } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { World } from '../../../sim/world.ts';
import { B } from './data.ts';
import { clamp, mix, qeuler, qturn, rotate, smooth } from './maths.ts';
import type { Pose, Rig } from './skeleton.ts';
import type { Stunts } from './stunts.ts';

const q = new Float32Array(4), r = new Float32Array(4), v = new Float32Array(3);
/** In the middle of a hold: the rung under a boot over his feet as the game has them, and the rung in his hand over that one. */
const BOOT = 0.29, HAND = 1.21;
/** The share of a beat in which a limb holds. Then it goes two rungs up. */
const HOLDS = 0.62;
/** Metres beyond the rungs at which the first boot comes down. */
const OVER = 0.42;

export class Ladder {
  /** Metres: him over its foot, and before its rungs. */
  private high = 0; private ahead = 0;
  /** Metres he has gone over the edge, and all of the way to where the line ends. */
  private gone = 0; private way = 1;
  private first = 0; private step = 0.3; private last = 0; private wide = 0.3; private rails = 0; private floor = 0;

  read(course: Course, on: number, position: Vec3, world: World, tick = course.now): this | undefined {
    const def = course.def.lines?.[on], l = def?.ladder;
    if (!l || !def.out) return undefined;
    const frame = def.on === undefined ? null : course.poseAt(course.piece(def.on), tick);
    // It lies over with the tower: from there on it is no ladder any more.
    if (frame && frame.r[4] < 0.97) return undefined;
    const at = frame ? toLocal(frame, position) : position, long = Math.hypot(...def.out), ox = def.out[0] / long, oz = def.out[1] / long, { points } = def;
    let up = 1;
    for (let i = 2; i < points.length; i++) if (points[i][1] - points[i - 1][1] > points[up][1] - points[up - 1][1]) up = i;
    const corner = points[up], end = points[points.length - 1], out = (a: Vec3, b: Vec3) => (a[0] - b[0]) * ox + (a[2] - b[2]) * oz;
    const floor = frame ? toWorld(frame, end) : end, ground = world.groundHeight(floor[0], floor[2], floor[1] + 0.3);
    this.high = at[1] - l.foot[1]; this.ahead = out(at, l.foot); this.gone = at[1] > corner[1] - 0.3 ? Math.max(0, out(corner, at)) : 0; this.way = Math.max(0.6, out(corner, end));
    this.first = l.rung[0]; this.step = l.rung[1]; this.wide = l.wide; this.rails = l.rails;
    this.floor = end[1] - l.foot[1] + (Math.abs(ground - floor[1]) < 0.2 ? ground - floor[1] : 0);
    this.last = Math.floor((this.floor + 0.02 - this.first) / this.step);
    return this;
  }

  show(stunts: Stunts, rig: Rig, pose: Pose, /** How much of his right hand has gone to the pistol. */ armed: number, /** Metres a second. */ pace: number) {
    const { high, ahead, gone, way, first, step, last, wide, rails, floor } = this, beat = 2 * step;
    const begins = BOOT + 0.3 * beat - first, from = Math.round(begins / step), phase = (high + begins - from * step) / beat, above = Math.round(HAND / step);
    /** Which rung a limb is on or comes from, and how far it is on its way to the one after next. */
    const limb = (half: number) => { const t = phase + half, n = Math.floor(t); return [2 * n + from - 2 * half, smooth(HOLDS, 1, t - n)] as const; };
    const edge = ahead + gone, lands = edge + OVER, follows = Math.max(lands - 0.02, way + 0.05);
    const steps = { R: smooth(0, edge, gone), L: smooth(edge + 0.04, way, gone) };
    // Over the last rungs he bends over the rails, the more the shorter they are, and comes up with the second boot.
    const top = clamp((high - (first + last * step) + 0.25) / 0.45), bows = top * (1 - smooth(0.45, 1, gone / way)) * (0.34 + clamp(1 - rails + floor, 0, 0.6) * 0.5);
    const sways = Math.sin(phase * Math.PI * 2) * clamp(Math.abs(pace) / 0.4) * (1 - top); stunts.effort = 0.35 + clamp(Math.abs(pace) / 0.4) * 0.4 + armed * 0.2;
    pose.root[0] = sways * 0.045; pose.root[1] = 0; pose.root[2] = 0.02 + bows * 0.12;
    qeuler(q, 0, sways * 0.1 + armed * 0.5, -0.05 - bows * 0.7, sways * 0.06); pose.local.set(q, 0);
    qeuler(r, 0, -sways * 0.045, 0.02 - bows * 0.16, -sways * 0.05); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4);
    rig.solve(pose, 0, B.chest + 1); rig.joint(pose, B.thighL); rig.joint(pose, B.thighR);
    const leg = rig.length.thighL + rig.length.calfL - 0.025, boots = [] as [number, number, number, number, number][];
    let sinks = 0;
    for (const S of ['L', 'R'] as const) {
      const s = S === 'L' ? -1 : 1, [rung, goes] = limb(S === 'L' ? 0 : 0.5), a = clamp(rung, -1, last), b = clamp(rung + 2, -1, last), k = steps[S];
      const place = (n: number) => n < 0 ? 0.02 : first + n * step, swing = a === b ? 0 : Math.sin(Math.PI * goes), over = Math.sin(Math.PI * k);
      // The ball of the boot is on the rung, and then all of the sole on the floor.
      const y = mix(mix(place(a), place(b), goes) + 0.055, floor + 0.078, smooth(0, 0.6, k)) - high + over * (S === 'R' ? 0.13 : 0.1), z = mix(-ahead + 0.13 + swing * 0.07, gone - (S === 'R' ? lands : follows), k);
      boots.push([s * mix(0.15, 0.11, k), y, z, k, swing]);
      const hip = (S === 'L' ? B.thighL : B.thighR) * 3, flat = Math.min(0.5, Math.hypot(boots[boots.length - 1][0] - pose.p[hip], z - pose.p[hip + 2]));
      sinks = Math.min(sinks, y + Math.sqrt(leg * leg - flat * flat) + over * 0.3 - pose.p[hip + 1]);
    }
    pose.root[1] += sinks; rig.solve(pose, 0, B.chest + 1);
    for (const S of ['L', 'R'] as const) {
      const s = S === 'L' ? -1 : 1, foot = S === 'L' ? B.footL : B.footR, [x, y, z, k, swing] = boots[S === 'L' ? 0 : 1];
      rig.joint(pose, foot - 2); rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, x, y, z, s * mix(0.7, 0.2, k), 0.4, -0.9);
      qeuler(q, 0, -s * mix(0.3, 0.12, k), mix(0.2, 0, k) - Math.sin(Math.PI * k) * 0.35 - swing * 0.15, 0); rig.place(pose, foot, q, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
      // Left hand with right boot. Above the last rung there are only the rails.
      const [rung, goes] = limb(S === 'L' ? 0.5 : 0), h = stunts.hands[S], hold = (n: number) => first + Math.max(1, n) * step, a = rung + above, b = a + 2, on = (n: number) => n > last ? 1 : 0;
      const lift = Math.sin(Math.PI * goes) * (1 - top), rail = mix(on(a), on(b), goes), Y = Math.min(mix(hold(a), hold(b), goes), rails - 0.07) - high + lift * 0.03;
      qturn(h.q, 0, rig.forward[S], rig.fist[S], -s * 0.15 * rail, mix(0.72, 0.12, rail), mix(-0.7, -1, rail), -s * (1 - rail), rail, 0);
      rotate(v, 0, h.q, 0, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]); h.p[0] = s * mix(0.2, wide, rail) - v[0]; h.p[1] = Y - v[1]; h.p[2] = gone - edge + lift * 0.09 - v[2];
      h.fist = 0.78 - lift * 0.5; h.wall = 0; h.pole[0] = s * 0.75; h.pole[1] = -0.6; h.pole[2] = 0.3; h.on = (S === 'R' ? 1 - armed : 1) * (1 - smooth(0.45, 0.85, gone / way));
    }
  }
}
