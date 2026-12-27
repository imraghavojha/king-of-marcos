import { TICK_RATE } from '../../shared/constants.ts';
import { toWorld, type Course } from '../../shared/course.ts';
import { lasts, reached, runs, starts, type Front } from '../../shared/gust.ts';
import type { Vec3 } from '../../shared/types.ts';
import { combatFor } from '../combat/index.ts';
import { tongue, ways, WAYS } from '../combat/pall.ts';
import type { ClientContext } from '../core/context.ts';

// The wall of dust of src/shared/gust.ts, for the eye. The dust itself is the volume of combat/pall.ts: it rolls over whatever stands
// there and stops at houses. Here come the torn clouds at its edge, and on Low, which has no such volume, all of it as clouds, with `veil`
// for the moment in which it reaches the lens.

const TINTS = [0xdadce0, 0xc5c7cb, 0xd0d2d6], FOOT = [0xcdb48e, 0xbda37d, 0xd8c29e];
interface Run { from: Vec3; walls: number[]; next: number; hit: boolean; /** The volume is there. */ whole: boolean; /** Towards whoever looks. */ to: [number, number]; /** The side it goes to, in the world. */ cut?: [number, number] }
const sideOf = (course: Course, i: number, f: Front, from: Vec3): [number, number] => { const to = toWorld(course.poseAt(i, course.state.starts[i] + Math.round(f.t * TICK_RATE)), [f.at[0] + f.side![0], f.at[1], f.at[2] + f.side![1]]), x = to[0] - from[0], z = to[2] - from[2], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
export class Gusts {
  private readonly running = new Map<string, Run>();
  /** `age` in seconds since piece `i` began. `veil` is called once, when it reaches the lens, and only where the volume does not exist. */
  update(course: Course, i: number, fronts: readonly Front[], age: number, ctx: ClientContext, veil: () => void) {
    const haze = combatFor(ctx)?.fx.haze, random = combatFor(ctx)?.fx.particles.random;
    fronts.forEach((f, n) => {
      const key = `${i}/${n}`, s = age - f.t, end = lasts(f), high = f.high ?? 4;
      // Joined late, or gone back to a save: what has run is over, and what is still to come may run again.
      if (s < 0 || s > end + 1) { this.running.delete(key); return; }
      let run = this.running.get(key);
      if (!run) {
        if (s > 0.7) return;
        const from = starts(course, i, f), side = f.side && sideOf(course, i, f, from);
        const x = ctx.camera.position.x - from[0], z = ctx.camera.position.z - from[2], l = Math.hypot(x, z) || 1;
        run = { from, to: [x / l, z / l], next: 0, hit: false, walls: ways(from, f.far, ctx, side), cut: side, whole: !!haze?.roll(from, f.tongues ? { far: f.far, speed: f.speed ?? 10, high: high * 2.2, thick: 0.6, wide: 17, tongues: true, side } : { far: f.far, speed: f.speed ?? 10, high: high * 1.5, thick: 0.45, side }, s) };
        this.running.set(key, run);
      }
      const { from, walls, whole } = run, r = reached(f, s), eye = ctx.camera.position;
      const dx = eye.x - from[0], dz = eye.z - from[2], d = Math.hypot(dx, dz), way = ((Math.round((Math.atan2(dz, dx) / (2 * Math.PI)) * WAYS) % WAYS) + WAYS) % WAYS;
      if (!whole && !run.hit && !f.tongues && r >= d - 0.6 && d < f.far && walls[way] > d - 1.2 && eye.y < from[1] + high + 1.5 && eye.y > from[1] - 1) { run.hit = true; veil(); }
      if (!haze || !random || s < run.next || r >= f.far) return;
      // Four times a second a new edge, and where the clouds are all there is, behind it what fills the place up. They hang for eight
      // seconds, as after a fallen house (stays: combat/haze.ts would otherwise thin them out just when they cover the picture), so the
      // whole run has to fit in at once: a hundred and ten at most.
      run.next = s + 0.25;
      const speed = runs(f, r), few = ctx.tier === 'low' ? 0.5 : ctx.tier === 'high' ? 1 : 0.7, edge = Math.round(Math.min(7, 4 + r * 0.25) * few * (whole ? 0.7 : 1)), count = edge + (whole ? 0 : Math.round(2 * few)), rain = ctx.environment.weather === 'rain' || ctx.environment.weather === 'storm' ? 0.45 : 1;
      for (let k = 0; k < count; k++) {
        const behind = k >= edge, u = behind ? random.next() : (k + random.next()) / edge, a = u * 2 * Math.PI, way = Math.floor(u * WAYS), wall = Math.min(walls[way % WAYS], walls[(way + 1) % WAYS]), share = f.tongues ? tongue(Math.cos(a), Math.sin(a), run.to[0], run.to[1]) : 1, out = Math.min(r * share * (behind ? 0.3 + random.next() * 0.45 : 1), wall - 0.4), against = !behind && r * share > wall, c = Math.cos(a), q = Math.sin(a);
        // At a wall it goes up instead of on, and that for a moment only.
        if (r > wall + 4) continue;
        // Nor is there a wall on the side it does not go to: there it simply does not come.
        if (run.cut && c * run.cut[0] + q * run.cut[1] < 0.1) continue;
        const up = against ? 2.2 + random.next() * 1.6 : 0.2 + random.next() * 0.5, on = against ? 0.4 : speed * (behind ? 0.45 : 0.9);
        const puff = haze.puff([from[0] + c * out, from[1] + 0.8 + random.next() * high * (against ? 0.75 : 0.5), from[2] + q * out], [c * on, up, q * on], 2.4 + high * 0.3 + random.next() * 0.9, whole ? 4 + random.next() * 2 : 7.5 + random.next() * 2, (f.tongues ? FOOT : TINTS)[k % 3], (0.66 + 0.16 * random.next()) * rain * (whole ? 0.75 : 1), 3.4 + high * 0.6, 1.3);
        puff.drag = against ? 1.1 : 0.75; puff.wind = 0.08;
        // Such a cloud takes half a second to come up. Without a start the front would run four metres ahead of its own dust.
        if ('stays' in puff) { puff.stays = true; puff.earth = !!f.tongues; puff.age = 0.35; }
      }
    });
  }
}
