// Thrown over a low wall in many random ways, through the game's own hook: how long he hangs over it, and whether it ever goes through his chest.
import { gait, thrownBy } from '../../../src/shared/gait.ts';
import { Body } from '../../../src/client/characters/physical/body.ts';
import { closest, type Thing } from '../../../src/client/characters/physical/ground.ts';
import { GameGround } from '../../../src/client/characters/physical/hook.ts';
import { CASES, hook } from './check.ts';

export interface Over { /** Seconds with the hips on the wall and the head below them. */ hang: number; /** Seconds, and metres at most, in which the wall is inside of his chest. */ inside: number; deep: number; /** In the air after he has touched the ground. */ floats: number; past: boolean; /** On which side he ends, metres from the middle of the wall. */ side: number }
export async function over(seed: number, count: number, folder = 'assets/built/characters/players'): Promise<Over[]> {
  gait.on = true; let past = false, wall: Thing | null = null, now: Over = { hang: 0, inside: 0, deep: 0, floats: 0, past: false, side: 0 }, went = false, touched = false, air = 0; const rows: Over[] = [], real = GameGround.prototype.near, show = Body.prototype.show, warn = console.warn;
  GameGround.prototype.near = function (x, y, z, r, out) { let n = real.call(this, x, y, z, r, out); if (wall && n < out.length && closest(wall, x, wall.y, z).d < r) Object.assign(out[n++], wall); return n; };
  Body.prototype.show = function (pose) {
    show.call(this, pose); if (!wall || this.state === 'off') return; const p = this.out.p, top = wall.y + wall.hy, hips = p[1], head = p[16]; if (this.log.some((l) => l.what.startsWith('goes over')) || (past && this.state === 'down')) went = true; if (!went) return; /* Thrown by the game he is off his feet at once: every throw that takes him past the wall counts. */
    if (this.state === 'down' && hips > head + 0.15 && hips > top - 0.12) now.hang += this.dt; let deep = 0; for (const j of [2, 3, 4]) if (p[j * 3 + 1] < top) deep = Math.max(deep, -closest(wall, p[j * 3], p[j * 3 + 1], p[j * 3 + 2]).d); if (deep > 0.01) now.inside += this.dt; now.deep = Math.max(now.deep, deep);
    let low = 9; for (let j = 1; j < p.length; j += 3) low = Math.min(low, p[j]); now.side = (p[0] - wall.x) * Math.sin(wall.yaw) + (p[2] - wall.z) * Math.cos(wall.yaw); if (low < 0.17) touched = true; air = touched && low > 0.2 && (Math.abs(now.side) > wall.hz + 0.12 || hips < top - 0.1) ? air + this.dt : 0; now.floats = Math.max(now.floats, air);
  };
  let n = 7 + 131 * seed; const r = () => (n = (n * 16807) % 2147483647) / 2147483647; console.warn = () => {};
  try {
    for (let i = 0; i < count; i++) {
      const a = (r() - 0.5) * 0.9, h = 0.35 + r() * 0.2, d = 0.55 + r() * 0.5, speed = 2.6 + r() * 2.4; wall = { kind: 'rail', x: 0, y: h, z: -d, hx: 3, hy: h, hz: 0.1 + r() * 0.08, yaw: a * 0.6, vx: 0, vz: 0 }; went = touched = false; air = 0; past = i % 10 < 6; now = { hang: 0, inside: 0, deep: 0, floats: 0, past, side: 0 };
      const go = thrownBy((past ? d + wall.hz + 0.36 + r() * 0.4 : Math.max(0.05, d - wall.hz - 0.34)) / Math.cos(a), 0.3); /* As far as the game takes him. */ CASES.over = { seconds: 4, yaw: r() * 6.28, reel: [Math.sin(a) * go, 0, -Math.cos(a) * go], floored: 55, blow: { what: 'fall', part: 'torso', cause: 'hands', push: [Math.sin(a) * speed, 0.3, -Math.cos(a) * speed], ticks: 55, metres: 0.5 } }; await hook('over', folder); if (went) rows.push(now);
    }
  } finally { GameGround.prototype.near = real; Body.prototype.show = show; console.warn = warn; delete CASES.over; }
  return rows;
}
