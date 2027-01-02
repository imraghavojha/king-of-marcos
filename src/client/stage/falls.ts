// Whatever somebody had on his shoulder and has no more, he has let go of: it falls from where it was, hits the ground and lies there. In the picture only: nothing of the game hangs on it.
import type { Vec3 } from '../../shared/types.ts';
import type { Frame, Note } from './score.ts';

/** Where it is drawn: turned about x, y and z (YXZ), and metres from its origin down to its underside. */
export interface Lay { position: Vec3; turn: Vec3; low: number }
interface Fallen { note: Note; from: Lay; /** Metres a second. */ v: [number, number]; /** Radians it lies at, and the height of its origin there. */ pitch: number; rests: number; /** Seconds it falls. */ long: number; t: number }
/** How many of them lie about. */ const MOST = 6;
/** Of his own speed it keeps this much, and it slides off his shoulder to the side with so many metres a second. */ const KEEPS = 0.6, OFF = 0.5;
/** Metres and seconds it jumps up once more. */ const HOPS = 0.04, HOP = 0.22;
/** Metres from its middle to both sides at which the ground is asked how it lies. */ const HALF = 0.8;
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Falls {
  private had = new Map<string, { note: Note; lay: Lay }>(); private lies: Fallen[] = []; private count = 0;
  reset() { this.had.clear(); this.lies = []; }
  /** After everything has been said and before it is drawn. `drawn`: where it was in the last picture. `floor`: what lies under a place, as for anything that is put down. */
  apply(f: Pick<Frame, 'notes' | 's'>, dt: number, drawn: (n: Note) => Lay | undefined, floor: (x: number, y: number, z: number) => number) {
    const now = new Set<string>(); for (const n of f.notes) if (n.carrier !== undefined) now.add(n.key);
    for (const [key, { note, lay }] of this.had) {
      if (now.has(key)) continue; this.had.delete(key);
      const p = f.s.players.find((q) => q.id === note.carrier), [x, y, z] = lay.position, yaw = lay.turn[1], v: [number, number] = p && p.vehicle === null ? [p.velocity[0] * KEEPS, p.velocity[2] * KEEPS] : [0, 0];
      // Away from his middle, to the side it was on.
      if (p) { const dx = Math.cos(yaw), dz = -Math.sin(yaw), side = (x - p.position[0]) * dx + (z - p.position[2]) * dz < 0 ? -1 : 1; v[0] += dx * side * OFF; v[1] += dz * side * OFF; }
      const long = Math.sqrt(Math.max(0.05, y - floor(x, y, z) - lay.low) * 2 / 9.81), X = x + v[0] * long, Z = z + v[1] * long, sx = Math.sin(yaw) * HALF, sz = Math.cos(yaw) * HALF, a = floor(X + sx, y, Z + sz), b = floor(X - sx, y, Z - sz);
      this.lies.push({ note: { ...note, key: `${key}/fell${this.count++}`, carrier: undefined, rises: undefined, falls: undefined }, from: { ...lay, position: [x, y, z] }, v, pitch: Math.atan2(b - a, 2 * HALF), rests: Math.max(floor(X, y, Z), (a + b) / 2) + lay.low, long, t: 0 }); if (this.lies.length > MOST) this.lies.shift();
    }
    for (const n of f.notes) { const lay = n.falls && n.carrier !== undefined && drawn(n); if (lay) this.had.set(n.key, { note: n, lay: { ...lay, position: [...lay.position] } }); }
    for (const l of this.lies) {
      l.t += dt; const { from, v, long } = l, t = Math.min(l.t, long), u = t / long, over = (l.t - long) / HOP, hop = over > 0 && over < 1 ? 4 * HOPS * over * (1 - over) : 0;
      f.notes.push({ ...l.note, position: [from.position[0] + v[0] * t, from.position[1] + (l.rests - from.position[1]) * u * u + hop, from.position[2] + v[1] * t], yaw: from.turn[1], pitch: from.turn[0] + turned(l.pitch - from.turn[0]) * u, roll: from.turn[2] * (1 - u) });
    }
  }
}
