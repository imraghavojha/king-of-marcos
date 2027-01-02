// Nobody dissolves in plain view. Soldiers, neighbours, friends, cars and what the stage puts down are whole as long as they do not touch the lens, also where they stand between it and the player:
// then the lens goes nearer or higher, see `dodge` in camera.ts. What touches it goes at once, for it would be all one sees, and is back within two pictures after it.
import { ANIMS } from '../../shared/constants.ts';
import type { Vec3 } from '../../shared/types.ts';

/** Metres from the lens to its nearest side at which it goes, and at which it comes back: not the same, or it would come and go. Seconds it takes, there and back: two pictures. */
export const WITHIN = 0.35, AGAIN = 0.42, TAKES = 0.034, /** The player himself: seconds he takes for it. */ OWN_TAKES = 0.15, /** What hit him is never gone: half clear at most, and that only where the lens finds no way round it. */ HALF = 0.5;
/** Whoever stands between the lens and the player: how much of him goes, seconds that takes, and seconds he stays so after he has stepped aside, or he would flicker. The lens does not move for him, see arm.ts. */
export const VEIL = 0.6, VEILS = 0.1, HOLDS = 0.25;
/** One man half clear is seen through, ten in a row are a fog in which nobody finds himself. So they share what one alone may hide: of two each goes further, and from DENSE on they are gone. Whoever is striking stays to be seen as a shade, STRIKER. */
export const DENSE = 4, STRIKER = 0.78;
export const veil = (layers: number, strikes = false): number => { const to = layers >= DENSE ? 1 : 1 - (1 - VEIL) / Math.max(1, layers); return strikes ? Math.min(to, STRIKER) : to; };
/** Metres a second: faster than that nobody comes at the lens, the lens has cut. */
const RUNS = 12;
export class Gone<K> {
  private readonly was = new Map<K, { gone: boolean; share: number; covers: number; veiled: boolean }>();
  /** 0 whole, 1 gone. `far`: metres from the lens to its nearest side. `most`: so far it goes and no further, HALF for what hit him. `covers`: he stands before the player and hides him, then one sees the player through him, see VEIL. Ask once a picture. */
  ask(key: K, far: number, dt: number, most = 1, covers = false, strikes = false): number {
    let w = this.was.get(key); if (!w) { if (far >= WITHIN && !covers) return 0; this.was.set(key, (w = { gone: far < WITHIN, share: 0, covers: 0, veiled: false })); }
    w.gone = far < (w.gone ? AGAIN : WITHIN); w.covers = covers ? HOLDS : Math.max(0, w.covers - dt); w.veiled = !w.gone && (w.covers > 0 || (w.veiled && w.share > 0)); if (w.covers > 0) this.counts++; const to = w.gone ? most : w.covers > 0 ? Math.min(veil(this.layers, strikes), most) : 0, step = dt / (w.veiled ? VEILS : TAKES);
    w.share = w.share > to ? Math.max(to, w.share - step) : Math.min(to, w.share + step); if (!w.gone && !w.share && !w.covers) this.was.delete(key); return w.share;
  }
  private counts = 0; private layers = 0; /** Many stand between the lens and him: then whoever is near that line hides him too, with his shield and his hat, and whoever presses against him. */ dense = false;
  /** Once a picture, before anybody is asked: how many stood between the two in the last one. */
  next() { this.layers = this.counts; this.counts = 0; this.dense = this.layers >= (this.dense ? 2 : DENSE - 1); }
  private readonly last = new Map<K, number>();
  /** Metres from the lens to it when it would be gone if it went now: somebody who runs at the lens has gone before he fills the picture. Ask once a picture, before `ask`. A lens that cuts to another place is no run. */
  soon(key: K, far: number, dt: number): number {
    const was = this.last.get(key); if (far > 5) { this.last.delete(key); return far; } this.last.set(key, far); if (was === undefined || dt <= 0) return far;
    const v = (was - far) / dt; return v > 1 && v < RUNS ? far - v * TAKES : far;
  }
  /** Is it on its way or gone? */
  has(key: K) { return this.was.has(key); }
  /** Nobody asks for it any more. */
  forget(key: K) { this.was.delete(key); this.last.delete(key); }
  clear() { this.was.clear(); this.last.clear(); this.counts = this.layers = 0; this.dense = false; }
  /** What is on its way or gone. */
  get size() { return this.was.size; }
}
/** Whoever has gone for the lens takes the shadow with them: a shadow without a horse or a man looks like a fault. `share`: how far it has gone. */
export const casts = (share: number): boolean => share <= HALF;
/** Metres from the lens to the middle of his head or his chest at which he himself goes for it, and at which he comes back. And metres to the nearest part of him at which the picture would begin inside him, at its corners too: there he is gone at once. */
export const SELF = 0.45, RETURNS = 0.6, TOUCHES = 0.13, /** The same while the lens stands beside him: an arm or his pack that comes near it dissolves by itself, see MELTS, and he stays. */ INTO = 0.02;
/** Metres from the lens at which what is drawn of the player is gone and at which it is whole, while the lens stands beside him. */
export const MELTS = [0.11, 0.24] as const;
/**
 * The player himself before the lens: 0 there, 1 gone. Never there and cut open. `skin`: metres from the lens to the nearest part of him as he is drawn. Aiming, the lens hangs at his shoulder and is
 * meant to: then he only goes when it is inside him.
 */
export class Self {
  private gone = 0; private going = false; private was = 9;
  ask(chest: number, head: number, skin: number, aims: boolean, dt: number, /** The lens of arm.ts stands beside his head wherever there is no room, as it does while he aims. */ beside = false): number {
    const near = Math.min(chest, head), touches = beside ? INTO : TOUCHES, v = dt > 0 ? (this.was - near) / dt : 0, soon = near < RETURNS && v > 0.5 && v < RUNS ? near - Math.min(v, 4) * OWN_TAKES : near; this.was = near;
    this.going = aims || beside ? chest < 0.36 || head < 0.27 || (!aims && skin < touches) : skin < touches || (this.going ? near < RETURNS : soon < SELF);
    this.gone = clamp01(this.gone + (this.going ? dt : -dt) / OWN_TAKES); if (!aims && skin < touches) this.gone = 1; return this.gone;
  }
  clear() { this.gone = 0; this.going = false; this.was = 9; }
}
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** Metres from the lens to the nearest of his balls, see players/outline.ts. `feet`: where he stands. */
export function skin(eye: Readonly<Vec3>, feet: Readonly<Vec3>, outer: readonly number[] | undefined): number {
  let least = 9; if (outer) for (let i = 0; i < outer.length; i += 4) least = Math.min(least, Math.hypot(feet[0] + outer[i] - eye[0], feet[1] + outer[i + 1] - eye[1], feet[2] + outer[i + 2] - eye[2]) - outer[i + 3]); return least;
}
type Hand = Readonly<{ id: number; stunt?: { with?: number } }>;
/** Does one of the two hold the other by the hand, over an edge? Then neither goes for standing before the other: without the one who holds him he hangs from nothing and is pulled up by nobody. */
export const linked = (one: Hand, other: Hand): boolean => one.stunt?.with === other.id || other.stunt?.with === one.id;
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
const TALL = { man: 1.9, rider: 2.7, dog: 0.85, /** Without a rider: its ears. */ horse: 1.9, /** Dead, or thrown and not up yet. */ carcass: 0.75 }, LONG = new Set<string>(['rider', 'horse', 'carcass']);
/** Half the width of a man with all he wears: the shield on his arm, the brim of his hat, the roll on his back. While the player lies there somebody is in the way with all of that, not only with his chest. */
export const BROAD = 0.55;
/** The same for a soldier, a rider with his horse (it is as long as three men are wide, along `yaw`, and goes with him) or a dog. `far`: metres from the lens to him. `me`: see `parts`. `down`: the player lies there. */
export function stands(eye: Readonly<Vec3>, me: readonly Readonly<Vec3>[], at: Readonly<Vec3>, yaw: number, who: keyof typeof TALL, down = false, /** See Gone.dense. */ dense = false): { far: number; hides: boolean } {
  const tall = TALL[who] + (down && who !== 'dog' ? 0.15 : 0), wide = down && who !== 'dog' ? BROAD : LONG.has(who) ? 0.4 : 0.26; let far = Infinity, before = false;
  for (const along of LONG.has(who) ? [-0.8, 0, 0.8] : [0]) { const p: Vec3 = [at[0] - Math.sin(yaw) * along, at[1], at[2] - Math.cos(yaw) * along]; far = Math.min(far, Math.hypot(Math.max(0, Math.hypot(p[0] - eye[0], p[2] - eye[2]) - wide), Math.max(p[1] - eye[1], eye[1] - p[1] - tall, 0))); before ||= me.some((part) => hides(eye, part, p, tall, down ? wide : dense && who !== 'dog' ? BROAD : 0.26)); }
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
/** Whatever will run into him within CHARGE seconds, a car or a horse, stays whole until the two are apart: gone before the blow, he would be thrown by nothing. If it stands in the view the lens goes aside, see core/camera.ts. */
export const CHARGE = 0.8;
/** Half the width and half the length of a horse with its rider, and of him. */
export const HORSE: readonly [number, number] = [0.4, 1.3], HIM = 0.3;
/** Metres between its side and his hips from which on the two are apart, and seconds after the blow from which on it may go half clear all the same: he lies against it, it stands, and the lens has found no way round. */
export const APART = 2, LONGEST = 1.2;
/** `comes`: it is still on its way to him, a rider strikes from a horse's length off. */
export const whole = (gap: number, since: number, comes = false): boolean => (comes || gap < APART) && since < LONGEST;
/** A rider strikes in passing, with the horse up to so many metres beside him. His arm is up half a second before: then it is known that he will. */
const ARM = 1.3, THRUST = ANIMS.indexOf('thrust');
export const arm = (anim: number): number => (anim === THRUST ? ARM : 0);
/** Where he is in the axes of something that stands at `at`, to its side and along it. */
const beside = (at: Readonly<Vec3>, yaw: number, him: Readonly<Vec3>): [number, number] => { const x = him[0] - at[0], z = him[2] - at[2], c = Math.cos(yaw), s = Math.sin(yaw); return [x * c - z * s, x * s + z * c]; };
/** Metres over the ground from its side to him, 0 in it. */
export const gap = (at: Readonly<Vec3>, yaw: number, half: readonly [number, number], him: Readonly<Vec3>): number => { const p = beside(at, yaw, him); return Math.hypot(Math.max(0, Math.abs(p[0]) - half[0]), Math.max(0, Math.abs(p[1]) - half[1])); };
/**
 * Seconds until it touches him if both go on as they do, Infinity if it goes past him, stands, or takes longer than CHARGE. `v` and `his`: metres a second. Both count: a horse that comes from
 * the side at somebody who runs aims at where he will be. `reach`: see `arm`; with his arm up a rider strikes from a horse that stands too. `turns`: metres a second it may still come nearer than that, for a rider turns after him.
 */
export function touches(at: Readonly<Vec3>, yaw: number, half: readonly [number, number], v: Readonly<Vec3>, him: Readonly<Vec3>, his: Readonly<Vec3>, reach = 0, turns = 1): number {
  if ((!reach && v[0] * v[0] + v[2] * v[2] < 9) || Math.abs(at[1] - him[1]) > 1.6) return Infinity; const p = beside(at, yaw, him), w = beside(v, yaw, his); let from = 0, to = CHARGE;
  for (let i = 0; i < 2; i++) for (const side of [1, -1]) { const room = half[i] + HIM + reach + side * p[i], grows = turns + side * w[i]; if (Math.abs(grows) < 1e-9) { if (room < 0) return Infinity; } else if (grows > 0) from = Math.max(from, -room / grows); else to = Math.min(to, -room / grows); }
  return from < to ? from : Infinity;
}
/** Will it stand between the lens and him on its way there, or run over the lens? `soon`: seconds until it touches him. The lens goes with him. `tall`: metres. */
export function blocks(at: Readonly<Vec3>, yaw: number, half: readonly [number, number], tall: number, v: Readonly<Vec3>, him: Readonly<Vec3>, his: Readonly<Vec3>, eye: Readonly<Vec3>, soon: number): boolean {
  const c = Math.cos(yaw), s = Math.sin(yaw), low: Vec3 = [-half[0], 0, -half[1]], high: Vec3 = [half[0], tall, half[1]];
  for (let t = 0; t <= Math.min(soon + BY, LEAD); t += 0.05) { const o = boxed([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, at[0] + (v[0] - his[0]) * t, at[1], at[2] + (v[2] - his[2]) * t, 1], low, high, eye, him); if (o.hides || o.far < AT_LENS) return true; } return false;
}
/** Metres it has to stay away from the lens, seconds after the touch in which it is still on its way past him, and seconds before all that at which the lens sets off: no sooner than it must. */
const AT_LENS = 0.5, BY = 0.2, LEAD = 0.6;
/** Is the lens in it, or in the time it takes to go? `vx`, `vz`: metres a second it goes against the player, with whom the lens goes. Then what strikes him goes after all: one would see it from the inside. Merely close to the lens it stays. */
export const over = (eye: Readonly<Vec3>, at: Readonly<Vec3>, yaw: number, vx: number, vz: number): boolean => eye[1] > at[1] && eye[1] < at[1] + TALL.rider && [0, TAKES / 2, TAKES].some((t) => gap([at[0] + vx * t, at[1], at[2] + vz * t], yaw, [0.3, HORSE[1]], eye) === 0);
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
