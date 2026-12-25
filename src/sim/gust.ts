import { gait } from '../shared/gait.ts';
import { arrives, lasts, OVER, shoves, starts } from '../shared/gust.ts';
import { strike } from '../shared/movement.ts';
import type { Vec3 } from '../shared/types.ts';
import { contact, contactPlayer, reel } from './body.ts';
import type { Game } from './index.ts';

/** Seconds the wind behind its edge pushes a player, so that he is leant on and not thrown. */
const BLOWS = 0.3;
/** Seconds of its speed that he covers while it blows and until he stands again. On ground that holds his feet it is less. Measured. */
const goes = () => (gait.on ? 0.39 : 0.185);
/** How long a soldier staggers in the wind of it, in ticks. One more and he lies down. */
const REELS = 8;

/** Behind a wall of a house nobody feels it. Only what stands counts here, not the pieces: what it comes from lies in between. */
function open(g: Game, from: Vec3, to: Vec3) {
  const dx = to[0] - from[0], dz = to[2] - from[2], d = Math.hypot(dx, dz);
  if (d < 1) return true;
  g.world.ray(from[0], from[1] + OVER, from[2], dx / d, 0, dz / d, d - 0.3);
  return g.world.distance >= d - 0.35;
}
/** As far as he can go that way without falling off anything. */
const safe = (g: Game, at: Vec3, x: number, z: number, far: number) => [0.5, 1].every((k) => g.world.groundHeight(at[0] + x * far * k, at[2] + z * far * k, at[1] + 0.4) > at[1] - 0.6);

/** Every tick: whoever the edge of a front passes staggers away from where it began. No harm, and nobody turns his view. */
export function gustTick(g: Game) {
  const c = g.world.course!, now = g.s.time, a = g.s.army, b = a.view;
  c.def.pieces?.forEach(({ fronts }, i) => {
    if (!fronts?.length || !(c.state.starts[i] > 0) || c.age(i, now) <= 0) return;
    for (const f of fronts) {
      const s = c.age(i, now) - f.t;
      if (s < 0 || f.push === 0 || s > lasts(f) + BLOWS) continue;
      const from = starts(c, i, f);
      // Seconds since its edge passed there, or -1 if it has not, or never will.
      const passed = (at: ArrayLike<number>, d = Math.hypot(at[0] - from[0], at[2] - from[2])) => (d < f.far && at[1] > from[1] - 2 && at[1] < from[1] + (f.high ?? 4) ? s - arrives(f, d) : -1);
      for (const p of g.s.players) {
        const past = passed(p.position);
        if (past < 0 || past >= BLOWS || p.health <= 0 || p.vehicle !== null || p.stunt || p.swimming || p.stance === 'downed' || !open(g, from, p.position)) continue;
        const d = Math.max(0.1, Math.hypot(p.position[0] - from[0], p.position[2] - from[2])), x = (p.position[0] - from[0]) / d, z = (p.position[2] - from[2]) / d;
        const far = shoves(f, d), speed = far / goes();
        if (far > 0.1 && p.stance !== 'air' && safe(g, p.position, x, z, 0.6)) strike(p, x * speed, z * speed);
        if (past < 1 / 30) contactPlayer(g, p, { what: 'stagger', part: 'torso', cause: 'blast', push: [x * 4, 0.4, z * 4], ticks: 11, metres: far });
      }
      for (let n = 0; n < b.count; n++) {
        const at: Vec3 = [b.x[n], b.y[n], b.z[n]], past = a.hp[n] > 0 ? passed(at) : -1;
        // Once each. Else he would ride out on its edge.
        if (past < 0 || past >= 1 / 15 || a.stun[n] || a.thrown[n] || a.climb[n] || a.special[n] || a.boss[n] || !open(g, from, at)) continue;
        const d = Math.max(0.1, Math.hypot(at[0] - from[0], at[2] - from[2])), x = (at[0] - from[0]) / d, z = (at[2] - from[2]) / d, far = shoves(f, d), speed = Math.min(9, far / reel(1, REELS)), stays = !!b.pose[n] || !safe(g, at, x, z, far + 0.3);
        if (!b.pose[n]) { a.stun[n] = Math.max(a.stun[n], REELS); a.wind[n] = 0; }
        if (!stays) { a.vx[n] = x * speed; a.vz[n] = z * speed; }
        contact(g, n, { what: 'stagger', cause: 'blast', push: [x * speed, 0.4, z * speed], ticks: b.pose[n] ? 0 : REELS, metres: stays ? 0 : reel(speed, REELS) });
      }
    }
  });
}
