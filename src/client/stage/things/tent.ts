import type { Vec3 } from '../../../shared/types.ts';
import type { Frame, Model } from '../score.ts';
import { blend, clamp, look, mix, sides, thing, w, type Look, type Make, type P2, type Thing } from './make.ts';
import { rope as line } from './grips.ts';

// Tents. Cloth is held in a few places, by a ridge, by ropes and by pegs, and hangs between them. So nothing here is a
// plane: every slope is a curve from what holds it above to what holds it below, lower and deeper where it is wet, tight
// on the lines from a peg to the ridge and slack between them, and the hem lifts off the ground between two pegs.
//
// Built as they were: wedge tents over a ridge pole, on two legs that cross at the mouth, so that one can walk in; wall
// tents with a flap of cloth along the foot under sods, against the draught; round ones on one pole, with ropes at the
// eave. Widths of cloth 0.72 m, sewn with a flat seam. What is in the weave (seams, stitches, wet, the lamp behind it and
// the shadow of whoever sits beside the lamp) is drawn by canvas() in material.ts for every pixel, and costs no triangle.
//
// The lamp of every lit tent stands on a keg at LAMP, for a tent with `side` 1. Its light is the mission's own.
export const LAMP: Vec3 = [-0.5, 0.63, 0];
/** Where somebody sits whose shadow falls on the cloth: `tentPatched`. On a keg 0.42 high. */
export const SEAT: Vec3 = [0.56, 0, 0.1];
/** A tent of a camp: which, where, where its mouth looks, and how the ground under it leans (towards the mouth, towards +x). */
export type Pitched = readonly [name: Model, at: Vec3, yaw: number, pitch?: number, roll?: number];
const LIT: Partial<Record<string, 1 | -1>> = { tentToll: 1, tentOfficer: 1, tentBell: 1, tentPatched: -1 };
/** For the camp of a mission. Puts up the tents, and in every lit one the lantern on its keg and what light comes of it. `ground` false where the mission draws a ground of its own. */
export function encamp(f: Frame, key: string, list: readonly Pitched[], far = 150, ground = true): void {
  for (const [k, [name, at, yaw, pitch = 0, roll = 0]] of list.entries()) {
    f.put(key + k, name, at, { yaw, pitch, roll, ground, far });
    const side = LIT[name]; if (!side) continue;
    const lamp = f.at(at, LAMP[0] * side, 0.35, LAMP[2], yaw);
    f.put(key + k + 'lamp', 'tollLantern', lamp, { yaw: k, far: 40 });
    f.light(key + k + 'light', f.at(lamp, 0, 0.18), 330 * (1 + 0.12 * Math.sin(f.t * 9.1 + k * 2.4) + 0.07 * Math.sin(f.t * 23 + k)), 4.6, 0xffa24a, 60);
  }
}
/** The width of a bolt of cloth. */
export const BOLT = 0.72;

export const step = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How cloth hangs between a hold above (0) and one below (1): deepest a little under the middle, 1 there. */
export const hang = (v: number): number => (v <= 0 || v >= 1 ? 0 : 4.34 * v ** 1.35 * (1 - v) ** 0.85);
export const MUD = 0x33291d, earth = look('earth', 0x3a2f21, { under: 0x4d4229 });
const straw = 0x8a7440;
/** Poles with the bark off, grey from weather. */
export const wood = (c: number): Look => look('wood', c, { under: blend(c, 0xc4a274, 0.6), wear: 0.2 });

export interface Weave { uv(u: number, v: number): P2; sway?(u: number, v: number): number; wet?(u: number, v: number): number; mud?(u: number, v: number): number; fold?(u: number, v: number): number; through?: number; who?: number; seam?: boolean }
/** A piece of tent cloth over a grid. Its outside is du × dv. */
export function cloth(m: Make, c: number, nu: number, nv: number, f: (u: number, v: number) => Vec3, how: Weave): void {
  m.sheet(look('cloth', c, { under: MUD, edge: 0 }), nu, nv, f);
  const o = m.out, first = m.starts.at(-1)!, n = m.starts.length;
  while (m.air.length < first * 4) m.air.push(0);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const k = first + j * (nu + 1) + i, u = i / nu, v = j / nv, [a, b] = how.uv(u, v);
    // Without a seam the piece lies inside one width.
    o.grain[k * 4] = how.seam === false ? BOLT * (n * 7 + 0.5) + a * 0.5 : BOLT * n * 7 + a; o.grain[k * 4 + 1] = b + n * 0.71; o.grain[k * 4 + 3] = 0.1 + 0.5 * (how.fold?.(u, v) ?? 0.2);
    o.feel[k * 3 + 2] = how.mud?.(u, v) ?? 0;
    m.air.push(how.sway?.(u, v) ?? 0, how.through ?? 0, how.who ?? 0, 1 + clamp(how.wet?.(u, v) ?? 0));
  }
}
/** Somebody's shadow: 1 a cloak on a stake with a helmet on it, 2 somebody who sits there and drinks. Nobody is 0. */
export type Who = 0 | 1 | 2;
export interface Cut {
  half: number; high: number; long: number;
  /** How deep the slopes hang, and how far the ridge gives in the middle. */
  sag: number; dip: number;
  c: number; seed: number;
  /** Widths between two pegs along each side. */
  spans: number;
  /** 0 fresh, 1 soaked through. */
  soak: number;
  /** [side, along 0-1, down 0-1, wide, tall, colour] */
  patches?: readonly (readonly [number, number, number, number, number, number])[];
  /** The rope that has come loose: side and end, -1 for the mouth. */
  loose?: readonly [number, number];
  lamp?: boolean; who?: Who;
  /** With upright walls this high, the eaves this far out: a wall tent. */
  wall?: number; eave?: number;
  /** On which side whoever it is sits, seen along +z: 1 is +x. */
  side: 1 | -1;
}
export const nothing: Cut = { half: 1.7, high: 2.3, long: 4.2, sag: 0.17, dip: 0.05, c: 0x8c8069, seed: 1, spans: 4, soak: 0.3, side: 1 };

/** Where the cloth of a wedge tent is. `u` from the mouth (0) to the back (1), `v` from the ridge (0) to the hem (1). */
function wedge(t: Cut) {
  const wall = t.wall ?? 0, out = t.eave ?? t.half, roof = Math.hypot(out, t.high - wall), tall = roof + wall, bend = roof / tall, nx = (t.high - wall) / roof, ny = out / roof;
  const at = Array.from({ length: t.spans + 1 }, (_, k) => k / t.spans + (k % t.spans ? 0.035 * w(k + t.seed) : 0));
  /** 1 on the line from a peg to the ridge, 0 between two. */
  const tight = (u: number): number => Math.max(...at.map((p) => Math.exp(-((((u - p) * t.long) / 0.27) ** 2))));
  const slack = (s: number, u: number): number => (t.loose && t.loose[0] === s ? Math.exp(-((((u - (t.loose[1] < 0 ? 0 : 1)) * t.long) / 1.1) ** 2)) : 0);
  const ridge = (u: number): number => t.high - t.dip * Math.sin(Math.PI * u) - 0.012 * w(t.seed + Math.round(u * 9)) * Math.sin(Math.PI * u);
  const slope = (s: number, u: number, v: number): Vec3 => {
    if (wall) return walled(s, u, v);
    const free = (1 - tight(u)) , off = slack(s, u), top = ridge(u);
    const hx = t.half - 0.1 * free - 0.05 * off, hy = 0.012 + 0.07 * free + 0.05 * off * free;
    // The legs at the mouth hold it all the way down.
    const belly = t.sag * hang(v) * (0.42 + 0.58 * free) * step(0, 0.14, u) * (1 - 0.35 * step(0.86, 1, u)) * (1 + 0.4 * off + 0.22 * w(t.seed * 3 + Math.round(u * t.spans * 2)));
    const crease = 0.011 * Math.sin(v * 8 + u * 21 + t.seed) * 4 * v * (1 - v) * step(0, 0.1, u) * step(0, 0.1, 1 - u);
    return [s * (hx * v - nx * (belly + crease)), mix(top, hy, v) - ny * (belly + crease), (u - 0.5) * t.long - 0.1 * 4 * v * (1 - v) * step(0.8, 1, u)];
  };
  const walled = (s: number, u: number, v: number): Vec3 => {
    const free = 1 - tight(u), off = slack(s, u), z = (u - 0.5) * t.long, ends = step(0, 0.12, u) * step(0, 0.12, 1 - u), ex = out - 0.06 * free * ends - 0.05 * off, ey = wall - 0.05 * free * ends - 0.1 * off, hx = t.half - 0.03 * free, hy = 0.012 + 0.03 * free;
    if (v <= bend) { const q = v / bend, belly = t.sag * hang(q) * (0.5 + 0.5 * free) * ends * (1 + 0.4 * off); return [s * (ex * q - nx * belly), mix(ridge(u), ey, q) - ny * belly, z]; }
    // The wall hangs from the eave and is held only at its foot, so the draught pushes it in here and out there.
    const q = (v - bend) / (1 - bend); return [s * (mix(ex, hx, q) + 0.06 * hang(q) * free * ends * Math.sin(u * 11 + t.seed + s)), mix(ey, hy, q), z];
  };
  const wet = (u: number, v: number): number => t.soak * (0.35 + 0.5 * hang(v) * (1 - tight(u))) + step(0.7 - 0.12 * w(Math.round(u * 13) + t.seed), 1, v);
  const mud = (u: number, v: number): number => 0.25 * step(0.72, 0.86, v) + 0.8 * step(0.86, 1, v) * (0.8 + 0.3 * w(Math.round(u * 17) + t.seed * 2));
    /** The grid of the slopes: every peg lies on a line of it, so that a rope ends at cloth. */
  const across = (u: number): number => { const k = Math.min(t.spans - 1, Math.floor(u * t.spans + 1e-9)); return mix(at[k], at[k + 1], u * t.spans - k); };
  return { across, at, tall, bend, nx, ny, tight, slack, ridge, slope, wet, mud };
}
type Wedge = ReturnType<typeof wedge>;

/** Rows lie closer together near the ground. */
const lower = (v: number): number => 1 - (1 - v) ** 1.18, upper = (v: number): number => 1 - (1 - v) ** (1 / 1.18);
const grid = (t: Cut): [number, number] => [t.spans * (t.spans > 3 ? 4 : 5), t.wall ? 6 : 8];
function slopes(m: Make, t: Cut, g: Wedge, nu: number, nv: number, from = 0, to = 1): void {
  if (t.wall && to - from === 1) { slopes(m, t, g, nu, nv, 0, g.bend); slopes(m, t, g, nu, Math.max(1, nv - 3), g.bend, 1); return; }
  const down = (v: number): number => from + (to - from) * lower(v);
  for (const s of sides) {
    const along = (u: number): number => g.across(s > 0 ? u : 1 - u);
    cloth(m, t.c, nu, nv, (u, v) => g.slope(s, along(u), down(v)), {
      uv: (u, v) => [along(u) * t.long, down(v) * g.tall], wet: (u, v) => g.wet(along(u), down(v)), mud: (u, v) => g.mud(along(u), down(v)),
      sway: (u, v) => (0.013 + 0.03 * g.slack(s, along(u))) * hang(down(v)) * (1 - 0.7 * g.tight(along(u))) * step(0, 0.2, along(u)),
      fold: (u, v) => 0.15 + 0.7 * g.tight(along(u)) * down(v) + 0.4 * g.slack(s, along(u)), through: t.lamp ? 1 : 0, who: (t.who ?? 0) * t.side,
    });
  }
}
function patches(m: Make, t: Cut, g: Wedge): void {
  for (const [s, u0, v0, wide, tall, c] of t.patches ?? []) {
    const { nx, ny } = g, along = (u: number) => u0 + ((s > 0 ? u : 1 - u) - 0.5) * (wide / t.long), down = (v: number) => v0 + (v - 0.5) * (tall / g.tall);
    cloth(m, c, 3, 3, (u, v) => {
      // It lies on the slope as that is drawn: between the four corners of a field.
      const [nu, nv] = grid(t), part = g.bend, a = along(u), k = g.at.findLastIndex((x) => x <= a), x = ((Math.min(k, t.spans - 1) + (a - g.at[k]) / (g.at[k + 1] - g.at[k])) / t.spans) * nu, y = upper(Math.min(1, down(v) / part)) * nv, i = Math.min(nu - 1, Math.floor(x)), j = Math.min(nv - 1, Math.floor(y));
      const c = (di: number, dj: number): Vec3 => g.slope(s, g.across((i + di) / nu), part * lower((j + dj) / nv)), top = [c(0, 0), c(1, 0)], low = [c(0, 1), c(1, 1)], p = [0, 1, 2].map((q) => mix(mix(top[0][q], top[1][q], x - i), mix(low[0][q], low[1][q], x - i), y - j)), off = 0.0045; return [p[0] + s * nx * off, p[1] + ny * off, p[2]];
    }, { uv: (u, v) => [u * wide, v * tall], seam: false, through: t.lamp ? 0.4 : 0, who: (t.who ?? 0) * t.side, sway: (u, v) => 0.013 * hang(down(v)) * (1 - 0.7 * g.tight(along(u))), wet: () => t.soak * 0.8, mud: (u, v) => 0.4 * g.mud(along(u), down(v)) });
  }
}
/** The two halves of the mouth. One is tied back, the other hangs open, and its corner drags in the mud. */
function flaps(m: Make, t: Cut, g: Wedge, nu: number, nv: number, tied: number): void {
  const how = (wide: number): Weave => ({ uv: (u, v) => [u * wide, v * g.tall], through: t.lamp ? 0.5 : 0, wet: (_, v) => g.wet(0.1, v), mud: (_, v) => g.mud(0.4, v), fold: () => 0.8 });
  const tie = 0.56, hem = (v: number): Vec3 => { const p = g.slope(tied, 0, v); return [p[0], p[1], p[2] - 0.006]; };
  cloth(m, t.c, nu, nv, (u, v) => {
    const b = tied > 0 ? u : 1 - u, e = hem(v), wide = (v < tie ? 0.05 + 0.2 * Math.sin((Math.PI * v) / tie) ** 0.8 + 0.06 * (v / tie) : 0.11 + 0.46 * ((v - tie) / (1 - tie)) ** 0.8) * (t.half / 1.7);
    // b = 0 is the free edge.
    const k = 1 - b, wave = Math.sin(k * 3.2 * Math.PI * 2 + 0.6) * 0.045 * Math.min(1, v * 2.2) * k;
    return [e[0] - tied * wide * k, Math.max(0.014, e[1] - 0.05 * k * v), e[2] - 0.055 * k * Math.min(1, v * 3) + wave];
  }, { ...how(0.7), sway: (u, v) => 0.012 * (tied > 0 ? 1 - u : u) * hang(v) * step(tie - 0.1, 0.8, v) });
  const p = hem(tie);
  m.tube(line, Array.from({ length: 6 }, (_, i): Vec3 => { const a = (i / 6) * Math.PI * 2; return [p[0] - tied * 0.045 + 0.085 * Math.cos(a), p[1] + 0.02 * Math.cos(a), p[2] - 0.03 + 0.062 * Math.sin(a)]; }), 0.014, 3, 6, true);
  const s = -tied;
  cloth(m, t.c, nu, nv, (u, v) => {
    const k = s > 0 ? 1 - u : u, e = g.slope(s, 0, v), wide = Math.abs(e[0]) * 0.86 * k, turn = 0.75 + 0.5 * k, wave = 0.06 * Math.sin(k * 2.6 * Math.PI * 2 + 1.1) * v * k;
    return [e[0] - s * (wide * Math.cos(turn) - wave * Math.sin(turn)), Math.max(0.013 + 0.012 * Math.sin(k * 9) ** 2, e[1] - 0.13 * k * v), e[2] - 0.006 - wide * Math.sin(turn) - wave * Math.cos(turn)];
  }, { ...how(t.half), sway: (u, v) => 0.055 * (s > 0 ? 1 - u : u) * hang(v) });
}
/** The back: two halves, laced in the middle. */
function back(m: Make, t: Cut, g: Wedge, nu: number, nv: number, laces: number): void {
  // How far in it hangs, and where the middle is.
  const gable = (x: number, v: number): Vec3 => { const e = g.slope(1, 1, v), a = Math.abs(x); return [x * e[0], e[1] + 0.05 * v * a * (1 - a) * 4, e[2] - 0.07 * hang(v) * (1 - a * a)]; };
  for (const s of sides) cloth(m, t.c, nu, nv, (u, v) => {
    const x = s > 0 ? 1 - u : -u, over = s > 0 ? 0 : 0.006 * v * (1 - Math.abs(x)); const p = gable(x, v), e = g.slope(s, 1, v);
    return [s * mix(s < 0 ? -0.025 * v : 0.008 * v, Math.abs(e[0]), Math.abs(x)), p[1], p[2] + over];
  }, { uv: (u, v) => [(s > 0 ? 1 - u : u) * t.half, v * g.tall], through: t.lamp ? 0.9 : 0, wet: (u, v) => g.wet(0.9, v), mud: (_, v) => g.mud(0.7, v), sway: (u, v) => 0.012 * hang(v) * (s > 0 ? u : 1 - u), fold: (_, v) => 0.3 + 0.3 * v });
  for (let k = 0; k < laces; k++) { const y = (i: number) => 0.24 + (0.6 * i) / laces, a = gable(0, y(k)), b = gable(0, y(k + 1)), z = 0.009, q = k % 2 ? 1 : -1; m.rod(line, [0.045 * q, a[1], a[2] + z], [-0.045 * q, b[1], b[2] + z], 0.011, 0.011, 3); }
}
/** A peg cut from a branch, driven in at a slant, away from what pulls. */
export const peg = (m: Make, x: number, z: number, away: number, seed: number): void => m.at([x, 0, z], [0, away, 0], () => m.box(wood(blend(0x6f5a3c, 0x4a3a27, 0.5 + 0.5 * w(seed))), [0.002, 0.035, 0], [0.034, 0.25, 0.03], [0, 0, -0.42], 0));
/** A rope from where it is tied to its peg. A loose one lies on the ground for half its way. */
export function guy(m: Make, a: Vec3, b: Vec3, loose: boolean, seed: number, steps = 5): void {
  const far = (k: number): Vec3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)], n = Math.hypot(b[0] - a[0], b[2] - a[2]), side: P2 = [-(b[2] - a[2]) / n, (b[0] - a[0]) / n];
  const p = loose ? [a, ...[0.32, 0.46, 0.6, 0.74, 0.88].map((k, i): Vec3 => { const q = far(k), out = 0.2 * Math.sin(k * 6 + seed); return [q[0] + side[0] * out, i < 2 ? a[1] * [0.5, 0.12][i] : 0.012, q[2] + side[1] * out]; }), [b[0], 0.03, b[2]] as Vec3] : [a, [far(0.5)[0], far(0.5)[1] - 0.035, far(0.5)[2]] as Vec3, b];
  m.tube(line, p, 0.014, 4, loose ? 10 : steps);
  peg(m, b[0], b[2], Math.atan2(-(b[2] - a[2]), b[0] - a[0]), seed);
}
/** The wood and the ropes of a wedge tent. The legs at the mouth cross over the ridge. */
function bones(m: Make, t: Cut, g: Wedge): void {
  const d = 0.062, bark = wood(0x5b4730), z = t.long / 2;
  if (t.wall) m.rod(bark, [0, 0, -z + 0.12], [0, g.ridge(0.03) - d * 1.1, -z + 0.12], d * 1.1, d * 0.9, 6);
  else for (const s of sides) {
    const { nx, ny } = g, off = d / 2 + 0.002, foot = g.slope(s, 0, 1), top = g.slope(s, 0, 0), way = [(top[0] - foot[0]) / g.tall, (top[1] - foot[1]) / g.tall], more = 0.34 + 0.06 * s, k = s * 0.034;
    m.rod(bark, [foot[0] - s * nx * off - way[0] * 0.02, 0, -z + 0.045 + k], [top[0] - s * nx * off + way[0] * more, top[1] - ny * off + way[1] * more, -z + 0.045 + k], d * 1.15, d * 0.85, 6);
  }
  m.tube(bark, [0, 0.33, 0.67, 1].map((u): Vec3 => [0.012 * w(u * 7 + t.seed), g.ridge(u) - d * 0.75, mix(-z - 0.16, z + 0.14, u)]), d, 6, 5);
  m.rod(bark, [0.02, 0, z - 0.2], [0, g.ridge(0.95) - d * 1.1, z - 0.14], d * 1.1, d * 0.9, 6);
  // Three turns of rope hold the legs together.
  if (!t.wall) m.tube(line, Array.from({ length: 5 }, (_, i): Vec3 => { const a = (i / 5) * Math.PI * 2; return [0.075 * Math.cos(a), t.high - 0.02 + 0.05 * Math.sin(a), -z + 0.045 - 0.075 * Math.sin(a * 1)]; }), 0.022, 3, 7, true);
  for (const s of sides) for (const e of sides) {
    const loose = !!t.loose && t.loose[0] === s && t.loose[1] === e;
    guy(m, [s * 0.029, t.high - d * 0.75, e * (z + 0.1)], [s * (t.half * 1.02 + 0.1 * w(t.seed + s * 3 + e)), 0.05, e * (z + 0.95 + 0.12 * w(t.seed * 2 + s + e * 5))], loose, t.seed + s * 2 + e);
  }
  if (t.wall) for (const s of sides) for (const [k, u] of g.at.entries()) { const p = g.slope(s, u, g.bend), loose = !!t.loose && t.loose[0] === s && k === (t.loose[1] < 0 ? 0 : t.spans); if (loose) guy(m, p, [s * (t.half + 1.1), 0.05, p[2]], true, k); else { const b: Vec3 = [s * (t.half + 1.05 + 0.08 * w(k + s)), 0.05, p[2] + 0.12 * w(k * 3 + s)]; m.tube(line, [p, [mix(p[0], b[0], 0.5), mix(p[1], b[1], 0.5) - 0.03, mix(p[2], b[2], 0.5)], b], 0.013, 3, 3); peg(m, b[0], b[2], s > 0 ? 0 : Math.PI, k); } }
  for (const s of sides) for (const [k, u] of g.at.entries()) {
    const p = g.slope(s, u, 1), out = 0.13 + 0.03 * w(k + t.seed * 5 + s), a: Vec3 = [p[0], p[1], p[2]], b: Vec3 = [s * (t.half + out), 0.055, p[2] + 0.04 * w(k * 3 + t.seed)];
    m.rod(line, a, b, 0.012, 0.012, 3); peg(m, b[0], b[2], s > 0 ? 0 : Math.PI, k + s * 9 + t.seed);
  }
}
/** Earth thrown against the hem with a spade, and the ditch it came from as a dark edge. */
function bank(m: Make, t: Cut, s: number, n: number): void {
  m.sheet({ ...earth, c: blend(0x3a2f21, 0x2a2118, 0.5 + 0.5 * w(t.seed)) }, n, 2, (u, v) => { const z = mix(-0.47, 0.47, s > 0 ? u : 1 - u) * t.long, tall = (0.055 + 0.035 * w(Math.round(u * n) + t.seed)) * Math.sin(Math.PI * u) ** 0.4; return [s * (t.half - 0.09 + v * (0.2 + 0.05 * w(Math.round(u * n) * 3))), v === 0.5 ? 0.012 + tall : 0.004, z]; });
}
/** Turf laid on the flap that runs along the foot of the wall. */
function sods(m: Make, t: Cut, s: number): void {
  const n = 5; for (let k = 0; k < n; k++) { const z = ((k + 0.5) / n - 0.5) * t.long * 0.96; m.box(look('earth', (_, y) => (y > 0.015 ? blend(0x3c4424, 0x57562e, 0.5 + 0.5 * w(k)) : 0x33281b), { under: 0x2c2217, wear: 0.35 }), [s * (t.half + 0.03 + 0.02 * w(k * 3)), 0.035, z], [0.2, 0.075, (t.long / n) * (0.86 + 0.1 * w(k * 7))], [0.05 * w(k), 0.08 * w(k * 5), 0.06 * w(k * 2)], 0); }
}
// ---- What people keep in them
/** Straw on the ground, thicker where they sleep. */
export const litter = (m: Make, wide: number, long: number, nu = 5, nv = 5): void => m.sheet(look('earth', (x, _, z) => blend(straw, 0x54452a, 0.5 + 0.5 * w(Math.round(x * 5) + Math.round(z * 4) * 3)), { under: 0xa08a52, wear: 0.35 }), nv, nu, (v, u) => { const x = u - 0.5, z = v - 0.5, rim = Math.max(Math.abs(x), Math.abs(z)) * 2; return [x * wide * (1 + 0.08 * w(Math.round(v * 8))), rim > 0.99 ? 0.004 : 0.03 + 0.025 * Math.abs(w(Math.round(u * 9) + Math.round(v * 7) * 5)), z * long * (1 + 0.05 * w(Math.round(u * 8)))]; });
/** A bed on straw: a blanket somebody has thrown back, and a sack for a pillow. */
export function bed(m: Make, x: number, z: number, c: number, seed: number, turn = 0): void {
  m.at([x, 0, z], [0, turn, 0], () => {
    m.sheet(look('cloth', (_, y) => blend(blend(c, 0x000000, 0.35), c, y * 6), { under: MUD, wear: 0.2 }), 6, 4, (u, v) => { const a = v - 0.5, b = u - 0.5, rim = Math.abs(a) > 0.49 || Math.abs(b) > 0.49; return [a * 0.66 + 0.03 * w(u * 6 + seed), rim ? 0.012 : 0.1 + 0.035 * w(Math.round(u * 6) + Math.round(v * 4) * 7 + seed) + (u > 0.8 ? 0.05 : 0), b * 1.35 - 0.12]; });
    m.box(look('cloth', blend(c, 0xa89a7c, 0.7), { under: 0x5a4c36, wear: 0.3 }), [0.02, 0.085, 0.72], [0.46, 0.15, 0.27], [0.1, 0.15, 0.05], 0.05);
  });
}
export const boot = (m: Make, x: number, z: number, turn: number, tall = 0.26): void => m.at([x, 0, z], [0, turn, 0], () => {
  const hide = look('leather', 0x2b211a, { under: 0x5a4632, wear: 0.3 });
  m.box(hide, [0, 0.045, -0.05], [0.095, 0.09, 0.27], [0, 0, 0], 0.03); m.rod(hide, [0, 0.06, 0.045], [0.01, tall, 0.055], 0.1, 0.115, 6);
});
export const keg = (m: Make, x: number, z: number, tall = 0.35, d = 0.29): void => { const k = d / 2; m.turn(look('wood', (_, y) => (Math.abs(y - tall * 0.2) < 0.02 || Math.abs(y - tall * 0.8) < 0.02 ? 0x2c2d2f : 0x6b5236), { under: 0x9a8058, edge: 0.7 }), [x, 0, z], [[k * 0.86, 0], [k * 0.97, tall * 0.25], [k, tall * 0.5], [k * 0.97, tall * 0.75], [k * 0.86, tall], [0, tall - 0.012]], 9); };
/** A cloak over a stake, a kettle hat on top. From outside somebody is sitting there. */
function scarecrow(m: Make, x: number, z: number): void {
  const wool = look('cloth', (_, y) => blend(0x2a2a30, 0x4a4240, y * 0.9), { under: MUD, wear: (_, y) => 0.7 * clamp(1 - y * 3) });
  m.at([x, 0, z], [0, 0.4, 0], () => {
    m.rod(wood(0x6a5337), [0, 0, 0], [0, 1.106, 0], 0.04, 0.03, 5);
    m.sheet(wool, 10, 5, (u, v) => {
      const a = -u * Math.PI * 2, y = [0.92, 0.84, 0.72, 0.45, 0.2, 0.02][Math.round(v * 5)], r = [0.021, 0.15, 0.225, 0.235, 0.25, 0.29][Math.round(v * 5)], f = 1 + 0.13 * v * Math.sin(a * 5 + 1);
      return [r * f * Math.cos(a) * 0.86, y, r * f * Math.sin(a)];
    }, 'u');
    m.turn(look('metal', 0x4c4d4e, { rough: 0.55, under: 0x9a9c9c, wear: 0.2 }), [0, 0.96, 0], [[0.185, 0], [0.115, 0.03], [0.105, 0.09], [0.06, 0.135], [0, 0.148]], 10, [0.08, 0, 0.1]);
  });
}
export function bucket(m: Make, x: number, z: number): void {
  m.turn(look('wood', (_, y) => (y > 0.2 || (y > 0.05 && y < 0.08) ? 0x333436 : 0x7a6143), { under: 0xa58a60 }), [x, 0, z], [[0.115, 0], [0.14, 0.25], [0.125, 0.25], [0.11, 0.19], [0, 0.19]], 10);
}

/** Split wood that somebody has carried in and nobody can light. */
function firewood(m: Make, x: number, z: number, turn: number): void {
  m.at([x, 0, z], [0, turn, 0], () => { for (const [k, [a, y]] of ([[-0.08, 0.045], [0.008, 0.045], [0.096, 0.045], [-0.036, 0.118], [0.052, 0.118]] as const).entries()) m.rod(wood(k % 2 ? 0x4a3a28 : 0x7a6040), [a, y, -0.24 + 0.03 * w(k)], [a + 0.015 * w(k * 3), y, 0.24 + 0.04 * w(k * 5)], 0.098, 0.09, 5); });
}
/** An iron pan with what is left in it, and a spoon. */
function pan(m: Make, x: number, z: number): void {
  const black = look('metal', 0x26272a, { rough: 0.62, under: 0x6a6c6d, wear: 0.25 });
  m.turn(black, [x, 0, z], [[0.1, 0], [0.135, 0.045], [0.125, 0.045], [0.095, 0.012], [0, 0.012]], 10); m.rod(black, [x + 0.12, 0.036, z], [x + 0.33, 0.06, z + 0.05], 0.018, 0.014, 4);
  m.rod(wood(0x9a7a50), [x - 0.04, 0.018, z + 0.03], [x - 0.15, 0.07, z - 0.09], 0.012, 0.015, 4);
}
/** A folding stool: two crossed frames and a strip of hide. */
export function stool(m: Make, x: number, z: number, turn: number): void {
  const beech = wood(0x7a5c3a);
  m.at([x, 0, z], [0, turn, 0], () => {
    for (const s of sides) for (const e of sides) m.rod(beech, [s * 0.19, 0, e * 0.16 + s * 0.012], [-s * 0.19, 0.42, e * 0.16 + s * 0.012], 0.0215, 0.0215, 5);
    for (const s of sides) m.rod(beech, [s * 0.19, 0.42, -0.19], [s * 0.19, 0.42, 0.19], 0.0215, 0.0215, 5);
    m.sheet(look('leather', 0x5a3524, { under: 0x9a7048, wear: 0.4 }), 4, 2, (u, v) => [(v - 0.5) * 0.39, 0.432 - 0.05 * 4 * v * (1 - v), (u - 0.5) * 0.3]);
  });
}

// ---- The wedge tent
function wedgeTent(m: Make, t: Cut, inside: () => void): void {
  const g = wedge(t);
  slopes(m, t, g, ...grid(t)); patches(m, t, g); flaps(m, t, g, 6, 8, -t.side); back(m, t, g, 3, 7, 5); bones(m, t, g);
  if (t.wall) for (const s of sides) sods(m, t, s); else bank(m, t, t.side, 8);
  inside();
}
/** The same one from thirty metres: the same curves over a coarse grid, a hem that still lifts between the pegs. */
function wedgeFar(m: Make, t: Cut): void {
  const g = wedge(t), z = t.long / 2;
  slopes(m, t, g, t.spans * 2, t.wall ? 2 : 3); flaps(m, t, g, 2, 3, -t.side); back(m, t, g, 1, 2, 0);
  if (!t.wall) for (const s of sides) m.rod(wood(0x5b4730), [s * 0.17, t.high + 0.27, -z + 0.045], [-s * (t.half - 0.06), 0, -z + 0.045], 0.06, 0.06, 3);
  for (const s of sides) for (const e of sides) m.rod(line, [0, t.high, e * z], [s * t.half, 0.03, e * (z + 0.95)], 0.016, 0.016, 3);
  m.sheet(look('earth', 0x5c4c2d), 1, 1, (v, u) => [(u - 0.5) * t.half * 1.6, 0.02, (v - 0.5) * t.long * 0.8]);
}
export const TOLL: Cut = { ...nothing, c: 0x8f846c, seed: 1, lamp: true, who: 1, side: 1, loose: [-1, 1], patches: [[1, 0.24, 0.36, 0.5, 0.34, 0x6e6650], [-1, 0.6, 0.5, 0.34, 0.42, 0x7d6a4a]] };
export const SOAKED: Cut = { ...nothing, long: 3.6, high: 2.24, sag: 0.26, dip: 0.17, c: 0x6d6552, seed: 4, spans: 3, soak: 1, side: -1, loose: [1, -1], patches: [[-1, 0.42, 0.62, 0.62, 0.3, 0x585140], [1, 0.7, 0.3, 0.3, 0.3, 0x857857]] };
export const PATCHED: Cut = { ...nothing, long: 4, sag: 0.2, dip: 0.09, c: 0x643c32, seed: 7, soak: 0.45, lamp: true, who: 2, side: -1, loose: [1, 1], patches: [[-1, 0.2, 0.44, 0.56, 0.5, 0x7b6f58], [-1, 0.8, 0.6, 0.36, 0.3, 0x3f4a55], [1, 0.35, 0.34, 0.44, 0.4, 0x8a6a38], [1, 0.72, 0.58, 0.5, 0.36, 0x54332f]] };
const LOW: Cut = { ...nothing, half: 1.05, high: 1.42, long: 2.4, sag: 0.13, dip: 0.07, c: 0x7b7159, seed: 11, spans: 3, soak: 0.6, side: 1, loose: [-1, -1], patches: [[1, 0.55, 0.5, 0.4, 0.34, 0x5d6350]] };

const WALL: Cut = { ...nothing, half: 1.5, eave: 1.6, wall: 0.92, high: 2.4, long: 3.8, sag: 0.13, dip: 0.05, c: 0x968c76, seed: 15, spans: 3, soak: 0.25, lamp: true, who: 0, side: 1, loose: [1, 1], patches: [[1, 0.66, 0.34, 0.42, 0.36, 0x7a7058]] };
const inWall = (m: Make): void => { litter(m, 2.3, 2.9); keg(m, LAMP[0], LAMP[2]); bed(m, 0.95, 0.7, 0x5a2430, 12); boot(m, 0.8, -1.4, 0.4); stool(m, 0.8, -3.2, 0.7); };
const inToll = (m: Make): void => { litter(m, 2.5, 3.85); keg(m, LAMP[0], LAMP[2]); scarecrow(m, 0.6, 0.12); bed(m, -0.86, 1.05, 0x5b2a2a, 2); bed(m, 0.84, 1.2, 0x3d4438, 5, 0.1); boot(m, 0.52, -1.72, 0.5); boot(m, 0.38, -1.66, 0.2); };
const inSoaked = (m: Make): void => { litter(m, 2.4, 2.7); bed(m, 0.8, 0.5, 0x4a4a40, 8, -0.06); bucket(m, -0.32, 0.25); bed(m, -0.86, 0.62, 0x4c3a30, 3, 0.1); boot(m, -0.7, -1.3, 2.4, 0.2); firewood(m, 0.85, -2.65, 0.5); };
const inPatched = (m: Make): void => { litter(m, 2.5, 3.7); keg(m, -LAMP[0], LAMP[2]); keg(m, -SEAT[0], SEAT[2], 0.42, 0.34); bed(m, 0.86, 1.0, 0x3c4a55, 6, 0.05); bed(m, -0.86, 1.12, 0x6a5a3a, 9); bucket(m, 0.75, -1.45); };
const inLow = (m: Make): void => { litter(m, 1.5, 1.9, 5, 5); bed(m, 0.3, 0.15, 0x4e4636, 4); bed(m, -0.42, 0.2, 0x3a4048, 7, 0.06); boot(m, 0.62, -0.95, 0.9, 0.22); boot(m, 0.45, -0.98, 0.6, 0.22); pan(m, -0.45, -1.75); };

/** Lamp out: the same tent by day, or once somebody has blown it out. */
const dark = (t: Cut): Cut => ({ ...t, lamp: false, who: 0 });
export const tents = {
  tentToll: thing('stand', [3.84, 2.698, 6.653], (m) => wedgeTent(m, TOLL, () => inToll(m))),
  tentTollFar: thing('stand', [3.41, 2.595, 6.532], (m) => wedgeFar(m, TOLL)),
  tentTollOut: thing('stand', [3.84, 2.698, 6.653], (m) => wedgeTent(m, dark(TOLL), () => inToll(m))),
  tentTollOutFar: thing('stand', [3.41, 2.595, 6.532], (m) => wedgeFar(m, dark(TOLL))),
  tentSoaked: thing('stand', [3.841, 2.634, 5.999], (m) => wedgeTent(m, SOAKED, () => inSoaked(m))),
  tentSoakedFar: thing('stand', [3.41, 2.535, 5.932], (m) => wedgeFar(m, SOAKED)),
  tentPatched: thing('stand', [3.847, 2.698, 6.429], (m) => wedgeTent(m, PATCHED, () => inPatched(m))),
  tentPatchedFar: thing('stand', [3.41, 2.595, 6.332], (m) => wedgeFar(m, PATCHED)),
  tentPatchedOut: thing('stand', [3.847, 2.698, 6.429], (m) => wedgeTent(m, dark(PATCHED), () => inPatched(m))),
  tentPatchedOutFar: thing('stand', [3.41, 2.595, 6.332], (m) => wedgeFar(m, dark(PATCHED))),
  tentOfficer: thing('stand', [5.293, 2.486, 6.389], (m) => wedgeTent(m, WALL, () => inWall(m))),
  tentOfficerFar: thing('stand', [3.2, 2.392, 5.988], (m) => wedgeFar(m, WALL)),
  tentOfficerOut: thing('stand', [5.293, 2.486, 6.389], (m) => wedgeTent(m, dark(WALL), () => inWall(m))),
  tentOfficerOutFar: thing('stand', [3.2, 2.392, 5.988], (m) => wedgeFar(m, dark(WALL))),
  tentLow: thing('stand', [2.526, 1.817, 4.434], (m) => wedgeTent(m, LOW, () => inLow(m))),
  tentLowFar: thing('stand', [2.112, 1.714, 4.314], (m) => wedgeFar(m, LOW)),
} satisfies Record<string, Thing>;
