import type { Course } from '../../shared/course.ts';
import { lasts, OVER, reached, runs, starts, type Front } from '../../shared/gust.ts';
import type { Vec3 } from '../../shared/types.ts';
import { combatFor } from '../combat/index.ts';
import type { ClientContext } from '../core/context.ts';

// The wall of dust of src/shared/gust.ts, for the eye. It is a front and not a ring: thick at its edge and as high as it says, filled
// up behind it, and stopped by walls, where it climbs. Whoever it reaches sees nothing for a moment: `veil` asks for that.

const WAYS = 28, TINTS = [0xf0dcc0, 0xd8c4a6, 0xe5d1b3];
interface Run { from: Vec3; walls: number[]; next: number; hit: boolean }
export class Gusts {
  private readonly running = new Map<string, Run>();
  /** The way it can run in each direction. Walls of houses stop it, as in the simulation. Cars do not, nor the wreck it comes from. */
  private begin(f: Front, from: Vec3, ctx: ClientContext): Run {
    const way = (_: unknown, k: number) => {
      const a = (k / WAYS) * 2 * Math.PI, dir: Vec3 = [Math.cos(a), 0, Math.sin(a)];
      let gone = 0;
      for (let tries = 0; tries < 8 && gone < f.far; tries++) {
        const hit = ctx.world.raycast([from[0] + dir[0] * gone, from[1] + OVER, from[2] + dir[2] * gone], dir, f.far - gone);
        if (!hit) break;
        gone += hit.distance;
        if (hit.building >= 0) return gone;
        gone += 0.1;
      }
      return f.far;
    };
    return { from, next: 0, hit: false, walls: Array.from({ length: WAYS }, way) };
  }
  /** `age` in seconds since piece `i` began. `veil` is called once, when it reaches the lens. */
  update(course: Course, i: number, fronts: readonly Front[], age: number, ctx: ClientContext, veil: () => void) {
    const haze = combatFor(ctx)?.fx.haze, random = combatFor(ctx)?.fx.particles.random;
    fronts.forEach((f, n) => {
      const key = `${i}/${n}`, s = age - f.t, end = lasts(f);
      // Joined late, or gone back to a save: what has run is over, and what is still to come may run again.
      if (s < 0 || s > end + 1) { this.running.delete(key); return; }
      let run = this.running.get(key);
      if (!run) { if (s > 0.7) return; this.running.set(key, (run = this.begin(f, starts(course, i, f), ctx))); }
      const { from, walls } = run, r = reached(f, s), high = f.high ?? 4, eye = ctx.camera.position;
      const dx = eye.x - from[0], dz = eye.z - from[2], d = Math.hypot(dx, dz), way = ((Math.round((Math.atan2(dz, dx) / (2 * Math.PI)) * WAYS) % WAYS) + WAYS) % WAYS;
      if (!run.hit && r >= d - 0.6 && d < f.far && walls[way] > d - 1.2 && eye.y < from[1] + high + 1.5 && eye.y > from[1] - 1) { run.hit = true; veil(); }
      if (!haze || !random || s < run.next || r >= f.far) return;
      // Four times a second a new edge, and behind it what fills the place up. All of it hangs for eight seconds, as after a fallen house
      // (stays: combat/haze.ts would otherwise thin it out just when it covers the picture), so the whole run has to fit in at once: a hundred and ten at most.
      run.next = s + 0.25;
      const speed = runs(f, r), few = ctx.tier === 'low' ? 0.5 : ctx.tier === 'high' ? 1 : 0.7, edge = Math.round(Math.min(7, 4 + r * 0.25) * few), count = edge + Math.round(2 * few), rain = ctx.environment.weather === 'rain' || ctx.environment.weather === 'storm' ? 0.45 : 1;
      for (let k = 0; k < count; k++) {
        const behind = k >= edge, u = behind ? random.next() : (k + random.next()) / edge, a = u * 2 * Math.PI, way = Math.floor(u * WAYS), wall = Math.min(walls[way % WAYS], walls[(way + 1) % WAYS]), out = Math.min(r * (behind ? 0.3 + random.next() * 0.45 : 1), wall - 0.4), against = !behind && r > wall, c = Math.cos(a), q = Math.sin(a);
        // At a wall it goes up instead of on, and that for a moment only.
        if (r > wall + 4) continue;
        const up = against ? 2.2 + random.next() * 1.6 : 0.2 + random.next() * 0.5, on = against ? 0.4 : speed * (behind ? 0.45 : 0.9);
        const puff = haze.puff([from[0] + c * out, from[1] + 0.8 + random.next() * high * (against ? 0.75 : 0.5), from[2] + q * out], [c * on, up, q * on], 2.4 + high * 0.3 + random.next() * 0.9, 7.5 + random.next() * 2, TINTS[k % 3], (0.66 + 0.16 * random.next()) * rain, 3.4 + high * 0.6, 1.3);
        puff.drag = against ? 1.1 : 0.75; puff.wind = 0.08;
        // Such a cloud takes half a second to come up. Without a start the front would run four metres ahead of its own dust.
        if ('stays' in puff) { puff.stays = true; puff.age = 0.35; }
      }
    });
  }
}
