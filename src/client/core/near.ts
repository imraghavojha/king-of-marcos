// Whatever comes right before the lens goes away, or it is all one sees: soldiers, neighbours, friends, cars, what the stage puts down, a tree.
// Whole or gone, never in between for longer than it takes: something half gone is a screen of grain before the picture.
import type { Vec3 } from '../../shared/types.ts';

/** Metres from the lens at which it goes, and at which it comes back: not the same, or it would come and go. Seconds it takes. */
export const WITHIN = 1.2, AGAIN = 1.45, TAKES = 0.15;
export class Gone<K> {
  private readonly was = new Map<K, { gone: boolean; share: number; stays: number }>();
  /** 0 whole, 1 gone. `far`: metres from the lens to its nearest side. `hides`: it stands between the lens and the player, and may go for that. `stays`: seconds it stays gone after that, for men who mill about. Ask once a picture. */
  ask(key: K, far: number, dt: number, hides = false, stays = 0): number {
    let w = this.was.get(key); if (!w) { if (far >= WITHIN && !hides) return 0; this.was.set(key, (w = { gone: true, share: 0, stays: 0 })); }
    const goes = hides || far < (w.gone ? AGAIN : WITHIN); w.stays = goes ? stays : Math.min(stays, w.stays - dt); w.gone = goes || w.stays > 0; w.share = Math.max(0, Math.min(1, w.share + (w.gone ? dt : -dt) / TAKES)); if (!w.gone && !w.share) this.was.delete(key); return w.share;
  }
  /** Nobody asks for it any more. */
  forget(key: K) { this.was.delete(key); }
  clear() { this.was.clear(); }
  /** What is on its way or gone. */
  get size() { return this.was.size; }
}
/** `wide`: half his width and a little, or that of a trunk. Does somebody `tall` metres high who stands at `at` hide the player from the lens? He is in front of him (of a broad tree its near side: he stands behind the boughs long before he has passed the middle), and the line from the lens to his chest goes through him, not over him. */
export function hides(eye: Readonly<Vec3>, me: Readonly<Vec3>, at: Readonly<Vec3>, tall: number, wide = 0.26): boolean {
  const x = me[0] - eye[0], z = me[2] - eye[2], far = Math.hypot(x, z); if (far < 0.4 || far > 6) return false;
  const dx = at[0] - eye[0], dz = at[2] - eye[2], ahead = (dx * x + dz * z) / far, aside = Math.abs(dx * z - dz * x) / far;
  return ahead > 0 && far - ahead + Math.max(0, wide - 0.26) > 0.55 && aside < wide + 0.16 && at[1] + tall > eye[1] + ((me[1] + 1.1 - eye[1]) * ahead) / far + 0.08;
}
/** What of him has to be seen, each as if he stood there: his chest. While he is thrown, lies and gets up, his hips and his head, for he is as long as he is tall. */
export function parts(me: { seen: Vec3; position: Readonly<Vec3>; down?: { hips: Readonly<Vec3>; head: Readonly<Vec3>; falls: boolean } }): Vec3[] {
  const { down, position: p } = me; return down?.falls ? [me.seen, ...[down.hips, down.head].map((at): Vec3 => [p[0] + at[0], p[1] + at[1] - 1.1, p[2] + at[2]])] : [me.seen];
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
/** Metres of its longest side up to which a thing may go away. A house, a bridge or a bus shelter stays: the lens keeps out of it by itself. */
export const LARGE = 3.6;
/**
 * The same for something with a box round it, a car or a bench. `e` puts the box into the world (a column-major matrix, turned and evenly scaled).
 * `far`: metres from the lens to it. `hides`: it covers his chest; over what covers only his legs the lens looks by itself.
 */
export function boxed(e: ArrayLike<number>, low: Readonly<Vec3>, high: Readonly<Vec3>, eye: Readonly<Vec3>, me: Readonly<Vec3> | null, tall = 1): { far: number; hides: boolean } {
  const into = (p: Readonly<Vec3>): Vec3 => [0, 4, 8].map((c) => { const l = e[c] ** 2 + e[c + 1] ** 2 + e[c + 2] ** 2; return ((p[0] - e[12]) * e[c] + (p[1] - e[13]) * e[c + 1] + (p[2] - e[14]) * e[c + 2]) / (l || 1); }) as Vec3;
  const size = Math.hypot(e[0], e[1], e[2]), o = into(eye), far = size * Math.hypot(...o.map((v, i) => Math.max(low[i] - v, 0, v - high[i])));
  const through = (y: number) => {
    const to = into([me![0], me![1] + y * tall, me![2]]); let a = 0, b = 1;
    for (let i = 0; i < 3; i++) { const d = to[i] - o[i], thin = Math.min(0.08 / size, (high[i] - low[i]) / 4), from = low[i] + thin, until = high[i] - thin; if (Math.abs(d) < 1e-9) { if (o[i] < from || o[i] > until) return false; continue; } const p = (from - o[i]) / d, q = (until - o[i]) / d; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
    // What he stands in or leans on does not count.
    return a < b && (1 - a) * Math.hypot(...to.map((v, i) => v - o[i])) * size > 0.35;
  };
  return { far, hides: me !== null && far < 6 && through(1.3) };
}
