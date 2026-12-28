import type { Vec3 } from '../../../shared/types.ts';
import { TURN, across, stagePoint, STAGE } from '../../../../content/missions/08-command-performance/machines.ts';
import { blend, clamp, look, mix, thing, w, type Look, type Make } from '../things/make.ts';
import { hides, type Cover } from '../../core/surface.ts';
import type { Frame } from '../score.ts';

// The curtains of the house. The building has flat ones (`stageDressing` in tools/city/heroes/theatre-center/workroom.mjs);
// here velvet hangs close round them, fold for fold: black in the depth, shine along the ridges, grey with dust at the hem.
// What moves is the loose edge beside each of them, which hangs from its top and swings out of the way of whoever passes.
// Local metres: x across the stage, y up, z towards the seats.

const RED = 0x7e1322, NIGHT = 0x2b2a3a, DUST = 0x94836e, GOLD = 0xb98a3a;
/** Velvet by how far out of the depth of its folds a point lies, 0 to 1, and how far above the hem. The sheen sits on the ridges only. */
const velvet = (c: number, out: (x: number, z: number) => number, hem = 0): Look => {
  const deep = blend(c, 0x050306, 0.78), sheen = blend(c, 0xffb9a0, 0.3);
  return look('cloth', (x, y, z) => {
    const k = clamp(out(x, z)), body = k < 0.62 ? blend(deep, c, k / 0.62) : blend(c, sheen, ((k - 0.62) / 0.38) ** 2), up = y - hem;
    // Swept over the boards every evening since it was hung.
    return blend(body, DUST, 0.62 * clamp(1 - up / (0.3 + 0.1 * w(x * 5))) ** 1.5 * (0.45 + 0.55 * k));
  }, { rough: 0.5, edge: 0, under: sheen });
};
const braid = look('cloth', (x) => (Math.sin(x * 160) > 0 ? GOLD : blend(GOLD, 0x3a2408, 0.4)), { rough: 0.45, edge: 0 });

/** The folds as the building has them (`curtain` in workroom.mjs): how far the cloth lies towards the seats at `x`. */
export const built = (x: number, wide: number, folds: number): number => { const k = ((x + wide / 2) * 6 * folds) / wide; return -(0.141 * Math.cos((k * Math.PI) / 3) + 0.024 * Math.sin(k * 0.383)); };
const NEAR = 0.045, MORE = 0.1, OUT = 0.165;
/** Round the building's curtain on both sides, `NEAR` away in the depth and `MORE` further on the ridges, so that the folds are deeper than they were. */
export const round = (base: number, side: 1 | -1): number => base + side * (NEAR + MORE * clamp((side * base + OUT) / (2 * OUT)) ** 2);
function still(m: Make, at: Vec3, wide: number, folds: number, rows: readonly number[], c: number, trim = false) {
  const n = folds * 6, points: [x: number, z: number][] = [];
  for (const side of [1, -1] as const) for (let i = 0; i <= n; i++) {
    // Past both ends it goes round the edge of the old one.
    const x = -wide / 2 + (wide * (side > 0 ? i : n - i)) / n;
    points.push([x + (i === 0 ? -side : i === n ? side : 0) * 0.03, round(built(x, wide, folds), side)]);
  }
  const depth = (x: number, z: number) => { const b = built(x, wide, folds), side = z > b ? 1 : -1; return (side * b + OUT) / (2 * OUT); };
  m.at(at, [0, 0, 0], () => {
    m.sheet(velvet(c, depth), points.length, rows.length - 1, (u, t) => { const [x, z] = points[Math.round(u * points.length) % points.length]; return [x, rows[Math.round(t * (rows.length - 1))], z]; }, 'u');
    if (trim) m.sheet(braid, points.length, 1, (u, t) => { const [x, z] = points[Math.round(u * points.length) % points.length], b = built(x, wide, folds); return [x, 0.12 + 0.05 * t, z + (z > b ? 0.006 : -0.006)]; }, 'u');
  });
}
/** Its own cloth, thin and free, hung up at y 0 (or with its middle there), `folds` deep ones. */
function free(m: Make, wide: number, folds: number, steps: number, deep: number, top: number, high: number, rows: readonly number[], c: number, trim: boolean) {
  const n = Math.round(folds * steps), low = top - high;
  const at = (i: number, h: number, side: number): Vec3 => {
    const x = (i / n - 0.5) * wide, a = (i / steps) * Math.PI * 2 + 0.5 * w(i * 0.11), hang = 1 - h / high;
    // Gathered at the top, wider and less regular further down.
    return [x * (0.97 + 0.03 * hang), low + h + (h ? 0 : 0.018 * w(i * 0.7)), deep * (0.6 + 0.4 * hang) * Math.cos(a) + 0.04 * hang * w(i * 0.17) + side * 0.012];
  };
  const skin = (side: 1 | -1) => velvet(c, (x, z) => 0.5 + (side * z) / (2 * deep), low);
  for (const side of [1, -1] as const) {
    m.sheet(skin(side), n, rows.length - 1, (u, t) => at(Math.round(side > 0 ? u * n : (1 - u) * n), rows[Math.round(t * (rows.length - 1))], side));
    if (trim) m.sheet(braid, n, 1, (u, t) => { const [x, y, z] = at(Math.round(side > 0 ? u * n : (1 - u) * n), mix(0.12, 0.17, t), side); return [x, y, z + side * 0.006]; });
  }
}

/** Where they hang: u and v of the stage, how high the hem is, how wide, how many folds. The same numbers as in workroom.mjs and model.mjs. */
export const LEGS: { u: number; v: number; low: number; high: number; wide: number; folds: number; red?: true }[] = [-1, 1].flatMap((s) => [
  { u: s * 6.54, v: 4.51, low: 0, high: 7.94, wide: 1.58, folds: 6, red: true as const },
  ...[0.9, -4.32].map((v) => ({ u: s * 7.77, v, low: -1.61, high: 8.84, wide: 1.86, folds: 5 })),
]);
const VALANCE = { v: 4.55, low: 6.85, high: 1.54, wide: 14.8, folds: 39 };
export const drapery = {
  velvetRed: thing('stand', [14.72, 7.94, 0.62], (m) => { for (const l of LEGS) if (l.red) still(m, [l.u, l.low, 0], l.wide, l.folds, [0, 0.12, 0.45, 2, 4.6, l.high], RED, true); }),
  velvetDark: thing('stand', [17.46, 8.84, 5.84], (m) => { for (const l of LEGS) if (!l.red) still(m, [l.u, 0, l.v], l.wide, l.folds, [0, 0.45, 2.6, l.high], NIGHT); }),
  velvetValance: thing('stand', [14.86, 1.54, 0.62], (m) => still(m, [0, 0, 0], VALANCE.wide, VALANCE.folds, [0, 0.3, VALANCE.high], RED)),
  /** Seven tenths of a metre of the same cloth, hung up at its top. It ends on the boards, also where the leg beside it goes down past them. */
  velvetEdge: thing('hand', [0.7, 7.95, 0.32], (m) => free(m, 0.7, 3, 8, 0.13, 0, 7.94, [0, 0.12, 0.45, 2, 4.6, 7.94], RED, true)),
  velvetEdgeDark: thing('hand', [0.7, 7.24, 0.31], (m) => free(m, 0.7, 3, 8, 0.13, 0, 7.22, [0, 0.45, 2.4, 4.8, 7.22], NIGHT, false)),
  /** The house curtain on its three ties. The middle of it is the origin, as it was. */
  velvetHouse: thing('stand', [14, 7.02, 0.5], (m) => free(m, 14, 30, 5, 0.2, 3.5, 7, [0, 0.12, 0.5, 2.6, 7], RED, true)),
};

const REACH = 1.6;
/** How far somebody who goes past pushes the hem aside, in metres across the stage and towards the seats. */
export function stirred(u: number, v: number, bodies: readonly Vec3[]): [du: number, dv: number] {
  let du = 0, dv = 0;
  for (const p of bodies) {
    if (Math.abs(p[1] - STAGE) > 1.7) continue;
    const [a, b] = across(p[0], p[2]), x = u - a, z = v - b, d = Math.hypot(x, z);
    if (d >= REACH) continue;
    // Smooth all the way through, so that it does not jump over when somebody walks right through it.
    const k = 1.5 * (1 - d / REACH) ** 2;
    du += k * x; dv += k * z;
  }
  const much = Math.hypot(du, dv), most = Math.min(1, 0.5 / Math.max(1e-6, much));
  return [du * most, dv * most];
}
// The building's own cloth is baked into the theatre. Fading the outer folds
// would leave it in front of the lens. Keep each wing separate so the stage
// and the passages between the legs stay open. The loose strip overlaps the
// inner edge by 11 cm and hangs down only as far as the boards.
const wings = LEGS.map(l => ({
  ...l, span: [STAGE + l.low, STAGE + l.low + l.high] as const,
  strip: [STAGE, STAGE + l.low + l.high] as const,
  edge: l.u - Math.sign(l.u) * (l.wide / 2 + 0.24),
}));
// The fixed canvas beside each EXIT is part of the floor mesh in model.mjs:
// 18 folds of radius 21 cm, 40 cm apart, along the outside of the ramp.
const canvas = [STAGE - 1.62, STAGE + 8.72] as const;
const cloth: Cover = (x, z) => {
  const [u, v] = across(x, z);
  if (Math.abs(Math.abs(u) - 9.49) <= 0.23 && v >= -6.02 && v <= 1.22) return canvas;
  if (Math.abs(u) < 5 || Math.abs(u) > 9) return null;
  for (const l of wings) {
    if (Math.abs(v - l.v) > 0.33) continue;
    if (Math.abs(u - l.u) <= l.wide / 2 + 0.04) return l.span;
    if (Math.abs(u - l.edge) <= 0.36 && Math.abs(v - l.v) <= 0.18) return l.strip;
  }
  return null;
};
let clear: (() => void) | undefined;
export function curtains(f: Pick<Frame, 'eye' | 'put' | 't'>, bodies: readonly Vec3[]) {
  // No samples on the bridges or across the river.
  if (f.eye) {
    const [u, v] = across(f.eye[0], f.eye[2]);
    if (Math.abs(u) < 15 && Math.abs(v) < 11) clear ??= hides(cloth);
    else if (clear) { clear(); clear = undefined; }
  }
  const yaw = TURN, far = 48;
  f.put('velvetRed', 'velvetRed', stagePoint(0, 4.51), { yaw, far });
  f.put('velvetDark', 'velvetDark', stagePoint(0, 0, -1.61), { yaw, far });
  f.put('velvetValance', 'velvetValance', stagePoint(0, VALANCE.v, VALANCE.low), { yaw, far });
  for (const [i, l] of wings.entries()) {
    const u = l.edge, [du, dv] = stirred(u, l.v, bodies), draught = 0.012 * Math.sin(f.t * 0.9 + i * 2.1) + 0.03 * Math.hypot(du, dv) * Math.sin(f.t * 7 + i);
    f.put('velvetEdge' + i, l.red ? 'velvetEdge' : 'velvetEdgeDark', stagePoint(u, l.v, l.low + l.high), { yaw, far, pitch: -(dv + draught) / l.high, roll: du / l.high });
  }
}
