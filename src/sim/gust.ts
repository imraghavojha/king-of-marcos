import { TICK_RATE } from '../shared/constants.ts';
import { gait } from '../shared/gait.ts';
import { toWorld } from '../shared/course.ts';
import { arrives, lasts, OVER, shoves, starts, type Front } from '../shared/gust.ts';
import { strike } from '../shared/movement.ts';
import type { Vec3 } from '../shared/types.ts';
import { contact, contactPlayer, reel } from './body.ts';
import type { Game } from './index.ts';
import { hold, HOLD } from './nerve.ts';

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
const safe = (g: Game, at: Vec3, x: number, z: number, far: number) => [0.5, 1].every((k) => g.world.groundHeight(at[0] + x * far * k, at[2] + z * far * k, at[1] + 0.41) > at[1] - 0.6);

/** Seconds after its edge has passed in which one sees two or three metres. As long as the picture hides everything (`pall`, client/combat/wear.ts). */
export const THICK = 1.5;
/** The dust of a part of a house that breaks on the ground, as the picture draws it: `collapse` in client/combat/haze.ts. It shoves nobody. */
const HOUSE = { far: 22, speed: 12, high: 8, push: 0 }, WIDE = 4;
/** Seconds after which nobody is hidden in the dust of a house any more, wherever he stands. */
const HANGS = 5;
/** So many panels that come down at once are half a house: the picture fills the street with dust (`collapse` in client/combat/index.ts), and the same rule holds in it. */
const HALF = 14;
/** A house has come down, shot down or brought down by the mission: the picture draws the same dust for both, and whoever it hides is hidden. Two falls at one place in less than a second are one, as in the picture. */
export function houseDust(g: Game, building: number, panels: readonly number[]) {
  const base = g.world.panelBase(building), { dust, time } = g.s;
  if (base === undefined || panels.length < HALF) return;
  let x = 0, z = 0, low = Infinity, wide = 0, n = 0;
  for (const id of panels) { const [a, b, c] = g.world.boxes[base + id].panel.center; x += a; z += c; n++; low = Math.min(low, b); wide = Math.max(wide, Math.hypot(a - x / n, c - z / n)); }
  x /= n; z /= n;
  if (dust.some((o) => time - o.since < 0.9 * TICK_RATE && Math.hypot(o.at[0] - x, o.at[2] - z) < 16)) return;
  dust.push({ at: [x, g.world.groundHeight(x, z, low + 0.5), z], wide: Math.min(9, wide), since: time });
}
/** Every tick while such dust hangs. Where a mission has pieces of its own, gustTick already looks who stands in it. */
export function dustTick(g: Game) {
  const { s } = g;
  s.dust = s.dust.filter((o) => s.time - o.since < HANGS * TICK_RATE);
  if (s.time % 6 === 0 && !g.world.course?.def.pieces?.length) gropes(g);
}
/** Whether the edge of a front, or of the dust of a fallen part of a house, passed there less than `THICK` seconds ago. */
export function choked(g: Game, at: ArrayLike<number>) {
  const c = g.world.course, now = g.s.time;
  const thick = (from: Vec3, f: Front, s: number, wide: number) => {
    const d = Math.hypot(at[0] - from[0], at[2] - from[2]), past = s - arrives(f, Math.max(0, d - wide));
    return d < f.far + wide && past >= 0 && past < THICK && at[1] > from[1] - 2 && at[1] < from[1] + (f.high ?? 4) && open(g, from, [at[0], at[1], at[2]]);
  };
  if (g.s.dust.some((o) => { const s = (now - o.since) / TICK_RATE; return s >= 0 && s < HANGS && thick(o.at, { t: 0, at: [0, 0, 0], ...HOUSE }, s, o.wide); })) return true;
  return !!c?.def.pieces?.some((piece, i) => {
    const age = c.state.starts[i] > 0 ? c.age(i, now) : 0;
    if (age <= 0) return false;
    for (const f of piece.fronts ?? []) { const s = age - f.t; if (s >= 0 && s < lasts(f) + THICK && thick(starts(c, i, f), f, s, 0)) return true; }
    if (piece.from) for (const cue of piece.cues ?? []) {
      const s = age - cue.t;
      if (cue.what !== 'break' || (cue.dust ?? cue.energy ?? 0.5) < 0.7 || s < 0 || s > 5) continue;
      const p = toWorld(c.poseAt(i, c.state.starts[i] + Math.round(cue.t * 30)), cue.at ?? [0, 0, 0]);
      if (thick([p[0], g.world.groundHeight(p[0], p[2], p[1] + 0.5), p[2]], { t: cue.t, at: [0, 0, 0], ...HOUSE }, s, WIDE)) return true;
    }
    return false;
  });
}
/** Whoever stands in it shields his face, coughs, or turns about and looks for the player. For as long as he sees nothing, and each a little longer than the next. */
function gropes(g: Game) {
  const a = g.s.army, b = a.view;
  for (let n = 0; n < b.count; n++)
    if (a.hp[n] > 0 && !b.pose[n] && !a.stun[n] && !a.thrown[n] && !a.climb[n] && !a.special[n] && !a.boss[n] && !b.engine[n] && !(a.hold[n] === HOLD.dust && a.holdTicks[n] > 12) && choked(g, [b.x[n], b.y[n], b.z[n]])) {
      a.wind[n] = 0;
      hold(g, n, HOLD.dust, 18 + (b.look[n] % 16));
    }
}

/** Every tick: whoever the edge of a front passes staggers away from where it began. No harm, and nobody turns his view. */
export function gustTick(g: Game) {
  const c = g.world.course!, now = g.s.time, a = g.s.army, b = a.view;
  if (now % 6 === 0) gropes(g);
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
