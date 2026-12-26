// What a soldier near the lens must keep his weapon and his shield out of: the wall beside or before him and the men nearest to it.
// Only facts are worked out here, and only a few of them in each picture. The pose shader (`giveWay` in compute.ts) knows where the weapon really is and turns it just as far as it needs.
import type { VehicleState, Vec3 } from '../../../shared/types.ts';
import type { World } from '../../../sim/world.ts';
import { solidRay } from '../../core/aim.ts';
import type { ClientContext } from '../../core/context.ts';
import { wallAt } from '../players/clear.ts';
import { half2 } from './crowd.ts';
import type { Man } from './march.ts';

/** Metres from the lens within which he does it. */
export const NEAR = 25;
/** Metres from the grip to the tip and to the other end, by what he holds. A negative second one: the thing points where he aims and not along the knuckles. Measured on the built parts, see clear.test.ts. */
export const REACH: Record<string, [number, number]> = {
  axe: [0.6, 0.16], banner: [2.24, 1.1], cleaver: [0.3, 0.06], crossbow: [0.58, -0.26], dagger: [0.34, 0.06], flail: [1.11, 0.88], greatsword: [1.27, 0.09], gun: [0.75, -0.37], halberd: [1.46, 0.88], hook: [2.15, 0.88], lance: [2.57, 0.6], longsword: [1.06, 0.08], mace: [0.55, 0.14],
  mallet: [0.67, 0.2], pick: [0.68, 0.2], pitchfork: [1.23, 0.88], poleaxe: [1.05, 0.88], scythe: [0.8, 0.88], signAxe: [1.02, 0.36], siphon: [0.48, -0.25], spear: [1.71, 0.93], staff: [1.27, 0.9], surgeonSaw: [0.34, 0.06], sword: [0.85, 0.1], torch: [0.53, 0.16],
};
/** Where he feels for walls, radians from straight ahead, to his right positive. One of them in every fourth picture, beyond nine metres in every eighth, twice as often while he runs. Straight ahead has every second turn. Whoever holds a pole feels behind him too, because its other end sticks out there, and to one side each time. */
const FEELERS = [0, 0.8, -0.7, 1.57, Math.PI], TURNS = [0, 1, 0, 2, 0, 3], POLE = [0, 4, 0, 4, 0, 4], SIDE = [1, 2, 3, 2, 1, 3], LONG = 0.5, FAR = 4;
/** Metres above his feet at which he feels: over the bonnet of a car and a railing, and at the height of his hands. */
const LOW = 0.82, HIGH = 1.3, /** and to his right, there. */ GRIP = 0.22;
/** Metres from him at which he asks for the ground, and how far over his hands he looks for a ceiling: a pole held up reaches no higher. */
const AWAY = 0.8, HEAD = 2.5;
const word = new Uint32Array(1), float = new Float32Array(word.buffer), floats = (w: number) => { word[0] = w; return float[0]; };
const from: Vec3 = [0, 0, 0], way: Vec3 = [0, 0, 0], normal: Vec3 = [0, 0, 0];

/** Metres he has gone and radians he has turned since he last felt straight ahead, after which he does so at once and does not wait for his turn. */
const GONE = 0.12, TURNED = 0.14;

/** So many men at most does he keep his weapon out of. */
const MATES = 4, best = [-1, -1, -1, -1], score = [0, 0, 0, 0], higher = [0, 0, 0, 0];

/** What one man knows of the room about him. */
class Room {
  /** For every feeler the wall as a plane of the world: its direction from him, how far along that, and whether there is one. */ readonly walls = new Float32Array(FEELERS.length * 4); turn = 0; /** Where he last felt straight ahead, and which way that was. */ x = 0; z = 0; yaw = 0; felt = false;
  /** The wall that counts, as he is drawn: direction in his own frame and metres. */ angle = 0; far = FAR;
  /** How much the ground rises on the first metre before him, behind him, to his right and to his left. */ readonly rise = [0, 0, 0, 0]; /** Metres from his feet to the ceiling, 0 when it is high. */ ceiling = 0;
  /** The men next to his weapon, two, or four when he holds a pole: their number, and how much they count by now. */ readonly mates = [-1, -1, -1, -1]; readonly wants = [-1, -1, -1, -1]; readonly much = [0, 0, 0, 0];
}

export class Clearing {
  private readonly rooms = new WeakMap<Man, Room>(); private readonly men: Man[] = []; private frame = 0; private readonly by = new Map<number, Man>();
  begin() { this.men.length = 0; this.by.clear(); this.frame++; }
  /** Everybody on his feet near the lens, before anybody is drawn. */
  add(m: Man) { this.men.push(m); this.by.set(m.id, m); }
  /** Fills the words from `w` on: the wall, the reach of the weapon, two men. */
  write(a: Uint32Array, wall: number, w: number, m: Man, ctx: ClientContext, dt: number, fresh: boolean, near: boolean) {
    a[wall] = 0; for (let k = 0; k < 11; k++) a[w + k] = 0; const l = m.outfit.look, reach = REACH[l.held], shield = l.shield !== 'none';
    if (!near || !m.alive || ctx.params?.get('clear') === '0' || m.distance > NEAR || (!reach && !shield) || m.aside) return;
    let r = this.rooms.get(m); if (!r) this.rooms.set(m, (r = new Room())); if (fresh) { r.far = FAR; r.walls.fill(0); r.mates.fill(-1); r.wants.fill(-1); }
    const yaw = floats(a[wall - 32]), c = Math.cos(yaw), s = Math.sin(yaw), p = m.position, x = p[0] + m.seatX, z = p[2] + m.seatZ, tip = reach ? reach[0] : 0.4, butt = reach ? Math.abs(reach[1]) : 0, world = ctx.level?.world ?? null, long = Math.min(tip, 1.9) + 0.6 + 0.12 * m.speed;
    if (fresh || ((this.frame + m.id) & (m.speed > 2 ? (m.distance < 9 ? 1 : 3) : m.distance < 9 ? 3 : 7)) === 0) {
      r.turn = (r.turn + 1) % TURNS.length; this.feel((butt > LONG ? POLE : TURNS)[r.turn], r, world, ctx.snapshot?.vehicles, x, p[1] + m.seatY, l.height, z, c, s, long, butt); if (butt > LONG) { this.feel(SIDE[r.turn], r, world, ctx.snapshot?.vehicles, x, p[1] + m.seatY, l.height, z, c, s, long, butt); if (r.turn % 3 === 0 || fresh) this.heights(r, world, x, p[1] + m.seatY, l.height, z, c, s); } this.look(r, m, x, z, c, s, tip);
    }
    if (((this.frame + m.id) & 1) === 0 && ((x - r.x) ** 2 + (z - r.z) ** 2 > GONE * GONE || Math.cos(yaw - r.yaw) < Math.cos(TURNED))) this.feel(0, r, world, ctx.snapshot?.vehicles, x, p[1] + m.seatY, l.height, z, c, s, long, butt); if (r.felt) { r.felt = false; r.x = x; r.z = z; r.yaw = yaw; }
    // The wall that comes first. One straight ahead stops a point sooner than one beside him.
    let best = FAR, bx = 1, bz = 0, score = 1e9; for (let i = 0; i < FEELERS.length; i++) { const o = i * 4, W = r.walls; if (!W[o + 3]) continue; const nx = W[o], nz = W[o + 1], d = W[o + 2] - x * nx - z * nz, lx = nx * c - nz * s, lz = nx * s + nz * c, k = Math.max(0.02, d) / (0.35 + 0.65 * Math.max(0, -lz) + (butt > LONG ? 0.3 * Math.max(0, lz) : 0)); if (d < -0.3 || k >= score) continue; score = k; best = d; bx = lx; bz = lz; }
    const angle = best < FAR ? Math.atan2(bz, bx) : r.angle; if (r.far > 3) r.angle = angle; else if (best < FAR) { let d = angle - r.angle; d = Math.atan2(Math.sin(d), Math.cos(d)); /* Another wall counts at once: the shader brings the weapon there at the speed of an arm. */ r.angle += Math.abs(d) > 0.5 ? d : d * (1 - Math.exp(-12 * dt)); }
    r.far += (best - r.far) * (1 - Math.exp(-(best < r.far ? 30 : 5) * dt)); if (fresh) r.far = best;
    // The second one: what comes next of those that face another way. In a corner, a door or a passage the weapon has to keep out of both.
    let next = FAR, ax = 1, az = 0; score = 1e9; const C = Math.cos(r.angle), S = Math.sin(r.angle); for (let i = 0; i < FEELERS.length; i++) { const o = i * 4, W = r.walls; if (!W[o + 3]) continue; const nx = W[o], nz = W[o + 1], d = W[o + 2] - x * nx - z * nz, lx = nx * c - nz * s, lz = nx * s + nz * c; if (d < -0.3 || d >= score || lx * C + lz * S > 0.87) continue; score = next = d; ax = lx; az = lz; }
    const tall = l.height; if (r.far < 3.4) a[wall] = half2(r.angle, Math.max(0.02, r.far / tall)); if (next < 3.4) a[w + 7] = half2(Math.atan2(az, ax), Math.max(0.02, next / tall)); if (butt > LONG) { const [f, b, i, o] = r.rise; if (f || b) a[w + 8] = half2(f, b); if (i || o) a[w + 9] = half2(i, o); if (r.ceiling) a[w + 10] = half2(r.ceiling / tall, 0); } a[w] = reach ? half2(reach[0], reach[1]) : half2(0, 0);
    for (let k = 0; k < MATES; k++) {
      // Another man takes the place of the last one only when that one counts no more, or the blade would jump.
      if (r.wants[k] !== r.mates[k]) { r.much[k] -= dt * 6; if (r.much[k] <= 0 || fresh) { r.mates[k] = r.wants[k]; r.much[k] = fresh ? 1 : 0; } } else r.much[k] = Math.min(1, r.much[k] + dt * 6);
      const o = r.mates[k] >= 0 ? this.by.get(r.mates[k]) : undefined; if (!o) { if (r.mates[k] >= 0) { r.mates[k] = -1; r.much[k] = 0; } continue; }
      // He is moved away while he counts less than all, along the line between the two.
      const dx = o.position[0] - x, dz = o.position[2] - z, e = (1 + (1 - r.much[k]) * 0.8 / Math.max(0.3, Math.hypot(dx, dz))) / tall; a[w + 1 + k] = half2((dx * c - dz * s) * e, (dx * s + dz * c) * e) || 1; higher[k] = (o.position[1] - p[1] - m.seatY) / tall;
    }
    for (let k = 0; k < MATES; k += 2) { if (higher[k] !== 0 || higher[k + 1] !== 0) a[w + 5 + k / 2] = half2(higher[k], higher[k + 1]); higher[k] = higher[k + 1] = 0; }
  }
  private feel(i: number, r: Room, world: World | null, cars: readonly VehicleState[] | undefined, x: number, y: number, tall: number, z: number, c: number, s: number, long: number, butt: number) {
    if (!i) r.felt = true; const o = i * 4, a = FEELERS[i], lx = Math.sin(a), lz = -Math.cos(a), limit = i === 4 ? butt + 0.4 : i ? Math.min(long, 1.5) : long; from[0] = x; from[2] = z; way[0] = lx * c + lz * s; way[1] = 0; way[2] = lz * c - lx * s; r.walls[o + 3] = 0;
    for (let k = 0, most = limit; k < 2; k++) {
      from[1] = y + (k ? HIGH : LOW) * tall; /* The higher one ahead begins at his right hand: a blade there can meet the corner his middle goes past. */ if (k && !i) { from[0] += c * GRIP * tall; from[2] -= s * GRIP * tall; } const t = wallAt(world, cars, from, way, most, normal), f = Math.hypot(normal[0], normal[2]); if (t >= most || f < 0.7) continue; most = t;
      const nx = -normal[0] / f, nz = -normal[2] / f; r.walls[o] = nx; r.walls[o + 1] = nz; r.walls[o + 2] = (from[0] + way[0] * t) * nx + (from[2] + way[2] * t) * nz; r.walls[o + 3] = 1;
    }
  }
  /** The stair he stands on and the ceiling over it. Only for poles: nothing else reaches that far. */
  private heights(r: Room, world: World | null, x: number, y: number, tall: number, z: number, c: number, s: number) {
    r.rise.fill(0); r.ceiling = 0; if (!world?.ray || !world.groundHeight) return;
    for (let k = 0; k < 4; k++) { const ahead = k < 2 ? (k ? AWAY : -AWAY) : 0, side = k < 2 ? 0 : k === 2 ? AWAY : -AWAY, h = world.groundHeight(x + side * c + ahead * s, z - side * s + ahead * c, y + 1) - y; /* Less is a kerb, more is a table or a wall. */ if (h > 0.12 && h < 1) r.rise[k] = h / AWAY; }
    from[0] = x; from[1] = y + HIGH * tall; from[2] = z; way[0] = way[2] = 0; way[1] = 1; const t = solidRay(world, from, way, HEAD); r.ceiling = t < HEAD ? HIGH * tall + t : 0;
  }
  /** The men his weapon could touch first: near, and rather before him or on his right than behind. A pole reaches past the nearest ones, so with it four of them count, and those before him more. */
  private look(r: Room, m: Man, x: number, z: number, c: number, s: number, tip: number) {
    const most = Math.min(2.6, tip + 0.7), pole = tip > 1, room = pole ? MATES : 2, front = pole ? 0.6 : 0.3; best.fill(-1); score.fill(1e9);
    for (const o of this.men) {
      if (o === m) continue; const dx = o.position[0] - x; if (dx > most || dx < -most) continue; const dz = o.position[2] - z, q = dx * dx + dz * dz; if (q > most * most || q < 0.0025) continue; const d = Math.sqrt(q); if (Math.abs(o.position[1] - m.position[1]) > 1.2) continue;
      const lx = dx * c - dz * s, lz = dx * s + dz * c, k = d - (0.35 * lx - front * lz) / d - (r.mates.includes(o.id) ? 0.12 : 0); if (k >= score[room - 1]) continue;
      let i = room - 1; for (; i > 0 && score[i - 1] > k; i--) { score[i] = score[i - 1]; best[i] = best[i - 1]; } score[i] = k; best[i] = o.id;
    }
    // Each keeps its place while it is still one of them, the others take what is free.
    for (let k = 0; k < MATES; k++) { const at = best.indexOf(r.mates[k]); if (r.mates[k] >= 0 && at >= 0) { r.wants[k] = r.mates[k]; best[at] = -1; } else r.wants[k] = -1; }
    for (let i = 0; i < room; i++) if (best[i] >= 0) { const k = r.wants.indexOf(-1); r.wants[k] = best[i]; }
  }
}
