// How high his feet go above his hips while he is thrown, lies and gets up, through the game's own hook: metres, at most, on the pose that is drawn.
import { PlayerBody } from '../../../src/client/characters/physical/player.ts';
import { CASES, hook } from './check.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';

export interface Feet { to: string; /** The higher ankle above the hips, and both of them (the lower one), metres. */ one: number; both: number; at: number; /** Whether he was still falling or already getting up then. */ when: string; seat: number; /** Which way his chest looks 0.15 s after his hips are down, up is 1, and the most it turns from there until he gets up: from his belly on to his back is 2. */ lies: number; over: number; /** Metres between where the game has him and his hips at the end of the fall. */ off: number }
export async function feet(n: number, seed: number, folder = 'assets/built/characters/players', only = -1): Promise<Feet[]> {
  let k = 11 + 137 * seed; const r = () => (k = (k * 16807) % 2147483647) / 2147483647, rows: Feet[] = [], after = PlayerBody.prototype.after;
  for (let i = 0; i < n; i++) {
    const a = (i + r()) / n * 2 * Math.PI, speed = 3.4 + 3.6 * r(), up = 0.3 + 1.6 * r(), ticks = 26 + Math.floor(r() * 20), x = Math.sin(a) * speed, z = Math.cos(a) * speed; if (only >= 0 && only !== i) continue;
    const now: Feet = { to: `${(a * 57.3).toFixed(0)}° ${speed.toFixed(1)} up ${up.toFixed(1)}`, one: -9, both: -9, at: 0, when: '', seat: -1, lies: 9, over: 0, off: 0 }; let t = 0, last = 9;
    PlayerBody.prototype.after = function (this: PlayerBody, pose) {
      after.call(this, pose); const rises = this.rising >= 0; if (this.body.state !== 'down' && !rises) return; const p = rises ? this.up.out.p : this.body.out.p, l = p[J.footL * 3 + 1] - p[1], m = p[J.footR * 3 + 1] - p[1]; t += 1 / 60;
      if (!rises) { const q = this.body.out.q, o = J.chest * 4, up = -2 * (q[o + 1] * q[o + 2] - q[o + 3] * q[o]); last = up; if (now.seat > 0 && t > now.seat + 0.15) { if (now.lies === 9) now.lies = up; now.over = Math.max(now.over, up - now.lies); } now.off = Math.hypot(p[0] - this.truth.x, p[2] - this.truth.z); } if (now.seat < 0 && p[1] < 0.28) now.seat = t; now.both = Math.max(now.both, Math.min(l, m)); if (Math.max(l, m) > now.one) { now.one = Math.max(l, m); now.at = t; now.when = rises ? 'rises' : 'falls'; }
    };
    const log = console.log, warn = console.warn; console.log = console.warn = () => {};
    CASES.feet = { seconds: 4.4, at: 0.6, go: [0, 0], reel: [x * 0.5, 0, z * 0.5], floored: ticks, blow: { what: 'fall', part: 'torso', cause: 'hands', push: [x, up, z], ticks, metres: speed * 0.15 } };
    try { await hook('feet', folder); } finally { console.log = log; console.warn = warn; PlayerBody.prototype.after = after; delete CASES.feet; }
    if (now.lies === 9) now.lies = last; /* Up again so soon: as he lay when he began to rise. */ for (const q of ['one', 'both', 'at', 'seat', 'lies', 'over', 'off'] as const) now[q] = +now[q].toFixed(2); rows.push(now);
  }
  return rows;
}
