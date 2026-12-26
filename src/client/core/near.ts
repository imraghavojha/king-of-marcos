// Whatever comes right before the lens goes away, or it is all one sees: soldiers, neighbours, friends, cars, what the stage puts down, a tree.
// Whole or gone, never in between for longer than it takes: something half gone is a screen of grain before the picture.
import type { Vec3 } from '../../shared/types.ts';

/** Metres from the lens at which it goes, and at which it comes back: not the same, or it would come and go. Seconds it takes. */
export const WITHIN = 1.2, AGAIN = 1.45, TAKES = 0.15, /** What hit him is never gone: half clear at most, and that only where the lens finds no way round it. */ HALF = 0.5;
/** Seconds somebody stays gone after he stood between the lens and the player. Walking on the border he would else come and go, and be half there for as long as he walks. */
export const HOLDS = 0.4;
export class Gone<K> {
  private readonly was = new Map<K, { gone: boolean; share: number; stays: number }>();
  /** 0 whole, 1 gone. `far`: metres from the lens to its nearest side. `hides`: it stands between the lens and the player, and may go for that. `stays`: seconds it stays gone after that, for men who mill about. `most`: so far it goes and no further, HALF for what hit him. Ask once a picture. */
  ask(key: K, far: number, dt: number, hides = false, stays = 0, most = 1): number {
    let w = this.was.get(key); if (!w) { if (far >= WITHIN && !hides) return 0; this.was.set(key, (w = { gone: true, share: 0, stays: 0 })); }
    const goes = hides || far < (w.gone ? AGAIN : WITHIN); w.stays = goes ? stays : Math.min(stays, w.stays - dt); w.gone = goes || w.stays > 0; w.share = w.gone && w.share > most ? Math.max(most, w.share - dt / TAKES) : Math.max(0, Math.min(w.gone ? most : 1, w.share + (w.gone ? dt : -dt) / TAKES)); if (!w.gone && !w.share) this.was.delete(key); return w.share;
  }
  /** Is it on its way or gone? */
  has(key: K) { return this.was.has(key); }
  /** Nobody asks for it any more. */
  forget(key: K) { this.was.delete(key); }
  clear() { this.was.clear(); }
  /** What is on its way or gone. */
  get size() { return this.was.size; }
}
/** Whoever has gone for the lens takes the shadow with them: a shadow without a horse or a man looks like a fault. `share`: how far it has gone. */
export const casts = (share: number): boolean => share <= HALF;
/** `wide`: half his width and a little, or that of a trunk. Does somebody `tall` metres high who stands at `at` hide the player from the lens? He is in front of him (of a broad tree its near side: he stands behind the boughs long before he has passed the middle), and the line from the lens to his chest goes through him, not over him. */
export function hides(eye: Readonly<Vec3>, me: Readonly<Vec3>, at: Readonly<Vec3>, tall: number, wide = 0.26): boolean {
  const x = me[0] - eye[0], z = me[2] - eye[2], far = Math.hypot(x, z); if (far < 0.4 || far > 6) return false;
  const dx = at[0] - eye[0], dz = at[2] - eye[2], ahead = (dx * x + dz * z) / far, aside = Math.abs(dx * z - dz * x) / far;
  return ahead > 0 && far - ahead + Math.max(0, wide - 0.26) > 0.55 && aside < wide + 0.16 && at[1] + tall > eye[1] + ((me[1] + 1.1 - eye[1]) * ahead) / far + 0.08;
}
/** What has to be seen, each as if he stood there: his chest, and what comes down on them all, see core/strikes.ts. While he is thrown, lies and gets up, his hips and his head, for he is as long as he is tall. */
export function parts(me: { seen: Vec3; blow?: Vec3[]; position: Readonly<Vec3>; down?: { hips: Readonly<Vec3>; head: Readonly<Vec3>; falls: boolean } }): Vec3[] {
  const { down, position: p, blow = [] } = me; return down?.falls ? [me.seen, ...blow, ...[down.hips, down.head].map((at): Vec3 => [p[0] + at[0], p[1] + at[1] - 1.1, p[2] + at[2]])] : blow.length ? [me.seen, ...blow] : [me.seen];
}
const TALL = { man: 1.9, rider: 2.7, dog: 0.85 };
/** Half the width of a man with all he wears: the shield on his arm, the brim of his hat, the roll on his back. While the player lies there somebody is in the way with all of that, not only with his chest. */
export const BROAD = 0.55;
/** The same for a soldier, a rider with his horse (it is as long as three men are wide, along `yaw`, and goes with him) or a dog. `far`: metres from the lens to him. `me`: see `parts`. `down`: the player lies there. */
export function stands(eye: Readonly<Vec3>, me: readonly Readonly<Vec3>[], at: Readonly<Vec3>, yaw: number, who: keyof typeof TALL, down = false): { far: number; hides: boolean } {
  const tall = TALL[who] + (down && who !== 'dog' ? 0.15 : 0), wide = down && who !== 'dog' ? BROAD : who === 'rider' ? 0.4 : 0.26; let far = Infinity, before = false;
  for (const along of who === 'rider' ? [-0.8, 0, 0.8] : [0]) { const p: Vec3 = [at[0] - Math.sin(yaw) * along, at[1], at[2] - Math.cos(yaw) * along]; far = Math.min(far, Math.hypot(Math.max(0, Math.hypot(p[0] - eye[0], p[2] - eye[2]) - wide), Math.max(p[1] - eye[1], eye[1] - p[1] - tall, 0))); before ||= me.some((part) => hides(eye, part, p, tall, down ? wide : 0.26)); }
  return { far, hides: before };
}
/** The same while he lies there and somebody runs across, `vx` and `vz` metres a second: it goes before it covers him, not while it does. Seconds from now at which it is asked; it takes TAKES to go. */
export const AHEAD = [0.12, 0.25];
export function crosses(eye: Readonly<Vec3>, me: readonly Readonly<Vec3>[], at: Readonly<Vec3>, yaw: number, who: keyof typeof TALL, down: boolean, vx: number, vz: number): { far: number; hides: boolean; /** Not only in a moment. */ now: boolean } {
  const { far, hides: now } = stands(eye, me, at, yaw, who, down);
  return { far, now, hides: now || (down && vx * vx + vz * vz > 1 && AHEAD.some((t) => stands(eye, me, [at[0] + vx * t, at[1], at[2] + vz * t], yaw, who, true).hides)) };
}
/** Metres from his hips within which a car or a horse stays while he is thrown, lies and gets up: it is what hit him, and without it he would hang in the air over a shadow. The lens goes round it. Only right at the lens it goes, for then it is all one would see. */
export const STRUCK = 2.6, INSIDE = 0.25;
/** Is it that? `near`: metres from its side to his hips. `it`: the game said that this one hit him, then it stays wherever it goes on to. */
export const struck = (falls: boolean | undefined, near: number, it = false): boolean => it || (!!falls && near < STRUCK);
/** A horse that will run into him within CHARGE seconds stays too: gone before the blow, he would be thrown by nothing. `v`: metres a second, over the ground. */
export const CHARGE = 0.8;
export function charges(at: Readonly<Vec3>, vx: number, vz: number, him: Readonly<Vec3>): boolean { const x = him[0] - at[0], z = him[2] - at[2], v = vx * vx + vz * vz; if (v < 9) return false; const t = (x * vx + z * vz) / v; return t > 0 && t < CHARGE + 0.8 / Math.sqrt(v) && Math.hypot(x - vx * t, z - vz * t) < 1.3; }
/** Bonnet and boot of a car are lower than its roof: who lies on them is seen over them. It drives towards its -z. */
export const shape = (low: Readonly<Vec3>, high: Readonly<Vec3>): [Vec3, Vec3][] => [[[...low], [high[0], low[1] + (high[1] - low[1]) * 0.62, high[2]]], [[low[0] * 0.85, low[1], low[2] * 0.35], [high[0] * 0.85, high[1], high[2] * 0.75]]];
/** Seconds he has been falling before a car is asked ahead. At the blow itself the lens still stands low and is only beginning to rise over him: asked ahead there, a car over whose bonnet one saw him all the time went half clear for a quarter of a second. */
export const SETTLED = 0.25;
/** Does the car that hit him hide his hips, now or in a moment? It drives on while he slides down along its door, and asked only of now it was still whole for the first pictures in which it covered him. `goes`: metres a second it goes against him, x and z. `falls`: seconds since he began to fall. */
export const veils = (e: ArrayLike<number>, low: Readonly<Vec3>, high: Readonly<Vec3>, eye: Readonly<Vec3>, hips: Readonly<Vec3>, goes: readonly [number, number], falls = SETTLED): boolean => [0, ...(falls >= SETTLED && Math.hypot(...goes) > 1 ? AHEAD : [])].some((t) => shape(low, high).some(([a, b]) => boxed(e, a, b, eye, [hips[0] - goes[0] * t, hips[1] - 1.3, hips[2] - goes[1] * t]).hides));
/** Metres of its longest side up to which a thing may go away. A house, a bridge or a bus shelter stays: the lens keeps out of it by itself. */
export const LARGE = 3.6;
/**
 * The same for something with a box round it, a car or a bench. `e` puts the box into the world (a column-major matrix, turned and evenly scaled).
 * `far`: metres from the lens to it. `hides`: it covers his chest; over what covers only his legs the lens looks by itself.
 */
export function boxed(e: ArrayLike<number>, low: Readonly<Vec3>, high: Readonly<Vec3>, eye: Readonly<Vec3>, me: Readonly<Vec3> | null, tall = 1, blow: readonly Readonly<Vec3>[] = []): { far: number; hides: boolean } {
  const into = (p: Readonly<Vec3>): Vec3 => [0, 4, 8].map((c) => { const l = e[c] ** 2 + e[c + 1] ** 2 + e[c + 2] ** 2; return ((p[0] - e[12]) * e[c] + (p[1] - e[13]) * e[c + 1] + (p[2] - e[14]) * e[c + 2]) / (l || 1); }) as Vec3;
  const size = Math.hypot(e[0], e[1], e[2]), o = into(eye), far = size * Math.hypot(...o.map((v, i) => Math.max(low[i] - v, 0, v - high[i])));
  const through = (me: Readonly<Vec3>, y: number) => {
    const to = into([me[0], me[1] + y, me[2]]); let a = 0, b = 1;
    for (let i = 0; i < 3; i++) { const d = to[i] - o[i], thin = Math.min(0.08 / size, (high[i] - low[i]) / 4), from = low[i] + thin, until = high[i] - thin; if (Math.abs(d) < 1e-9) { if (o[i] < from || o[i] > until) return false; continue; } const p = (from - o[i]) / d, q = (until - o[i]) / d; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
    // What he stands in or leans on does not count.
    return a < b && (1 - a) * Math.hypot(...to.map((v, i) => v - o[i])) * size > 0.35;
  };
  return { far, hides: far < 6 && ((me !== null && through(me, 1.3 * tall)) || blow.some((p) => through(p, 1.1))) };
}
