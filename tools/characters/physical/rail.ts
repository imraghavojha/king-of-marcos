// Thrown against a thin railing that the game does not let him over, in many random ways, through the game's own hook: whether he stays hanging across it, and on which side he comes down.
//   node --experimental-strip-types tools/characters/physical/rail.ts [seed] [count]
import { gait } from '../../../src/shared/gait.ts';
import { Body } from '../../../src/client/characters/physical/body.ts';
import { closest, type Thing } from '../../../src/client/characters/physical/ground.ts';
import { GameGround } from '../../../src/client/characters/physical/hook.ts';
import { CASES, hook } from './check.ts';

export interface Hung { how: string; /** Was his trunk ever beyond it. */ met: boolean; /** Seconds from the throw on in which his hips lie on it or his trunk is beyond it, later than 0.9 s after the throw. */ late: number; /** Metres his hips and his weight are beyond it at the end; less than nothing: on his own side. */ hips: number; weight: number; /** The largest step of his hips in one picture, metres. */ leap: number; /** Seconds at a time in the air, beside the railing, after he has touched the ground. */ floats: number }
const DT = 1 / 60;
export async function rail(seed: number, count: number, folder = 'assets/built/characters/players'): Promise<Hung[]> {
  gait.on = true; let wall: Thing | null = null, now: Hung | null = null, t = 0, touched = false, air = 0; const rows: Hung[] = [], last = [NaN, 0, 0], real = GameGround.prototype.near, show = Body.prototype.show, warn = console.warn;
  GameGround.prototype.near = function (x, y, z, r, out) { let n = real.call(this, x, y, z, r, out); if (wall && n < out.length && closest(wall, x, wall.y, z).d < r) Object.assign(out[n++], wall); return n; };
  Body.prototype.show = function (pose) {
    show.call(this, pose); if (!wall || !now || (this.state !== 'down' && t === 0)) return; t += DT; const p = this.out.p, s = Math.sin(wall.yaw), c = Math.cos(wall.yaw), at = (x: number, z: number) => -((x - wall!.x) * s + (z - wall!.z) * c), chest = at(p[6], p[8]), top = wall.y + wall.hy;
    now.hips = at(p[0], p[2]); now.weight = (now.hips + chest) / 2; if (chest > 0.05 || now.hips > 0.05) now.met = true; if (t > 0.9 && (chest > 0.05 || now.hips > 0.05 || (p[1] > top - 0.12 && now.hips > -0.2 && this.state === 'down'))) now.late += DT;
    let low = 9; for (let j = 1; j < p.length; j += 3) low = Math.min(low, p[j]); if (low < 0.17) touched = true; air = this.state === 'down' && touched && low > 0.2 && (now.hips < -0.2 || p[1] < top - 0.1) ? air + DT : 0; now.floats = Math.max(now.floats, air);
    if (Number.isFinite(last[0])) now.leap = Math.max(now.leap, Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2])); last[0] = p[0]; last[1] = p[1]; last[2] = p[2];
  };
  let n = 7 + 131 * seed; const r = () => (n = (n * 16807) % 2147483647) / 2147483647; console.warn = () => {};
  try {
    for (let i = 0; i < count; i++) {
      const a = (r() - 0.5) * 1.6, h = 0.4 + r() * 0.15, d = 0.42 + r() * 0.9, speed = 2.6 + r() * 3.4, up = 1 + r() * 2, blast = i % 4 !== 3, spent = i % 2 === 1, x = Math.sin(a), z = -Math.cos(a); wall = { kind: 'rail', x: 0, y: h, z: -d, hx: 3, hy: h, hz: 0.03, yaw: (r() - 0.5) * 0.4, vx: 0, vz: 0 };
      now = { how: `${blast ? 'blast' : 'hands'}${spent ? ', spent' : ''}`, met: false, late: 0, hips: 0, weight: 0, leap: 0, floats: 0 }; t = air = 0; touched = false; last[0] = NaN;
      const go = speed, bar = wall; CASES.rail = { seconds: 3.6, /* the game holds him at it, however fast he comes */ blocked: (X, Y, Z, R, H) => Y < bar.y + bar.hy && Y + H > bar.y - bar.hy && closest(bar, X, bar.y, Z).d < R, yaw: r() * 6.28, reel: [x * go, 0, z * go], floored: 38, ...(spent ? { out: 99 } : {}), blow: { what: 'fall', part: 'torso', cause: blast ? 'blast' : 'hands', ...(blast ? { at: [-x * 2, 0, -z * 2] as [number, number, number] } : {}), push: [x * speed, up, z * speed], ticks: 38, metres: go * 0.159 } };
      await hook('rail', folder); rows.push(now); if (process.env.EACH) console.log(i, now.how, `rail ${(h * 2).toFixed(2)} high, ${d.toFixed(2)} away, ${speed.toFixed(1)} m/s`, now.met ? 'over it' : '', 'late', now.late.toFixed(2), 'hips', now.hips.toFixed(2), 'weight', now.weight.toFixed(2), 'leap', now.leap.toFixed(2), 'floats', now.floats.toFixed(2));
    }
  } finally { GameGround.prototype.near = real; Body.prototype.show = show; console.warn = warn; delete CASES.rail; }
  return rows;
}
if (process.argv[1]?.endsWith('rail.ts')) { const rows = await rail(+(process.argv[2] ?? 1), +(process.argv[3] ?? 40)); for (const how of [...new Set(rows.map((x) => x.how))]) { const g = rows.filter((x) => x.how === how), m = g.filter((x) => x.met); console.log(how, 'throws', g.length, 'met', m.length, 'late over 0.2 s', m.filter((x) => x.late > 0.2).length, 'mean late', (m.reduce((s, x) => s + x.late, 0) / (m.length || 1)).toFixed(2), 'hips beyond at the end', g.filter((x) => x.hips > 0).length, 'most', Math.max(...g.map((x) => x.hips)).toFixed(2), 'leap', Math.max(...g.map((x) => x.leap)).toFixed(3), 'floats', Math.max(...g.map((x) => x.floats)).toFixed(2), 'over 0.3 s', g.filter((x) => x.floats > 0.3).length); } process.exit(0); }
