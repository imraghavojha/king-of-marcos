import type { PlayerState, Vec3 } from '../../shared/types.ts';
import { clamp, type Frame } from './score.ts';
/** Seconds without coming nearer after which he does not know where to go, metres that count as nearer, and how far off a place may be that is lit for him. */
const LOST = 10, NEARER = 3, REACH = 60;
/** What the eye takes for a lit place, by day and by night alike: candela times the exposure of the picture. */
const SEEN = 0.2, LEAST = 120, MOST = 9000;
/** Three metres round him it stays dark: there it would light him and not the way. It hangs low, so that the ground has a pool of light and the walls round it have next to none: at two metres it lit the whole front of a house in mission 7, and its door looked like the way. */
const HANGS = 1.15, FADE = 1.1;
interface Spot { at: Vec3; on: number; cd: number; from: number }
/**
 * The next door, corner or stair on his way is lit while somebody has just been given something to do, or stands about and comes no nearer.
 * It is the light of the place and no sign: nothing is drawn, and it goes out behind whoever is on his way.
 */
export class WayLight {
  private goal = ''; private best = Infinity; private since = 0; private last = 0; private gone = 0;
  private readonly spots: Spot[] = [];
  read(f: Frame, me: PlayerState | undefined, exposure: number) {
    const dt = Math.max(0, Math.min(0.1, f.t - this.last)), o = f.s.objective, target = o?.target;
    // Begun again or read from a saved state: time runs backwards.
    if (f.t < this.last) { this.goal = ''; this.spots.length = 0; }
    this.last = f.t;
    let at: Vec3 | null = null;
    if (me && o && target && me.vehicle === null && !me.swimming && !me.under && me.stance !== 'downed') {
      const p = me.position, straight = Math.hypot(target[0] - p[0], target[2] - p[2]), far = me.way ? me.far ?? straight : straight;
      if (this.goal !== o.id + o.goal) { this.goal = o.id + o.goal; this.best = far; this.gone = 0; this.since = f.t; }
      // Nearer than ever before: he has found it. The whole way he comes nearer it stays dark.
      if (far < this.best - NEARER) { this.gone += this.best - far; this.best = far; this.since = f.t; }
      const asks = this.gone < NEARER * 2 || f.t - this.since > LOST, feet = !!me.way && Math.hypot(me.way[0] - p[0], me.way[2] - p[2]) < 3;
      // The next turn can be at his very feet. Then it is the goal that is lit, if it is on his floor and not far: that is where he will look.
      const next = feet ? target : me.way ?? target, off = Math.hypot(next[0] - p[0], next[2] - p[2]), high = Math.abs(next[1] - p[1]);
      if (asks && straight > 3 && off > 3 && off < (feet ? 30 : REACH) && high < (feet ? 3 : 8)) at = next;
    } else this.goal = '';
    const same = at && this.spots.find((s) => Math.hypot(s.at[0] - at![0], s.at[1] - at![1], s.at[2] - at![2]) < 1.5);
    if (at && !same && this.spots.length < 3) this.spots.push({ at: [...at], on: 0, cd: 0, from: f.t });
    for (const s of this.spots) s.on = clamp(s.on + (at && (same ? s === same : s === this.spots.at(-1)) ? dt : -dt) / FADE);
    for (let i = this.spots.length - 1; i >= 0; i--) if (!this.spots[i].on && !(at && i === this.spots.length - 1)) this.spots.splice(i, 1);
    for (const s of this.spots) {
      // The picture settles first, then the lamp stays as it is: its own light changes the exposure too, and the two would chase each other.
      if (f.t - s.from < 3) s.cd = Math.max(LEAST, Math.min(MOST, SEEN / Math.max(1e-6, exposure)));
      f.light('way/' + s.at.map((v) => v.toFixed(0)).join(), f.at(s.at, 0, HANGS), s.cd * s.on * s.on, 6, 0xffb469, 90);
    }
  }
}
