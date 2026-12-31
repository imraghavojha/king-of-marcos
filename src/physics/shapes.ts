import RAPIER from './rapier.ts';
import { isFlat, type Panel } from '../shared/city.ts';

// What the solid things of the town are for the engine. Every shape here comes from the same numbers the picture is built from.

type Desc = InstanceType<typeof RAPIER.ColliderDesc>;
/** Thinner than this nothing is solid: two skins of paint are no wall, and the engine does not like a box without a volume. */
const THIN = 0.004;

/** Turned by yaw first and then by pitch, like every panel. */
export function turned(yaw: number, pitch = 0) {
  const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cx = Math.cos(pitch / 2), sx = Math.sin(pitch / 2);
  return { x: cy * sx, y: sy * cx, z: -sy * sx, w: cy * cx };
}
/** A turning matrix by columns, as poses of moving pieces keep it. */
export function fromMatrix(r: readonly number[]) {
  const [a, b, c, d, e, f, g, h, i] = r, t = a + e + i;
  let x, y, z, w;
  if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); w = 0.25 / s; x = (f - h) * s; y = (g - c) * s; z = (b - d) * s; }
  else if (a > e && a > i) { const s = 2 * Math.sqrt(1 + a - e - i); w = (f - h) / s; x = 0.25 * s; y = (d + b) / s; z = (g + c) / s; }
  else if (e > i) { const s = 2 * Math.sqrt(1 + e - a - i); w = (g - c) / s; x = (d + b) / s; y = 0.25 * s; z = (h + f) / s; }
  else { const s = 2 * Math.sqrt(1 + i - a - e); w = (b - d) / s; x = (g + c) / s; y = (h + f) / s; z = 0.25 * s; }
  const l = Math.hypot(x, y, z, w) || 1;
  return { x: x / l, y: y / l, z: z / l, w: w / l };
}

/** What is left of a convex outline on the side of a line where `side` is not negative. */
function cut(points: number[], side: (a: number, b: number) => number) {
  const out: number[] = [];
  for (let i = 0; i < points.length; i += 2) {
    const j = (i + 2) % points.length, a = points[i], b = points[i + 1], c = points[j], d = points[j + 1], p = side(a, b), q = side(c, d);
    if (p >= 0) out.push(a, b);
    if ((p > 0 && q < 0) || (p < 0 && q > 0)) { const t = p / (p - q); out.push(a + (c - a) * t, b + (d - b) * t); }
  }
  return out;
}
const area = (p: number[]) => { let n = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) n += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(n) / 2; };

/** The solid parts of a panel, placed in the world. A hole is a hole: nothing is there. */
export function panelShapes(p: Panel, rail: boolean): Desc[] {
  const [hx, hy, hz] = p.half, [x, y, z] = p.center, out: Desc[] = [], q = turned(p.yaw, p.pitch), flat = isFlat(p.kind), across = flat ? hz : hy, thick = Math.max(THIN, flat ? hy : hz);
  if (rail && p.pitch) {
    // Posts stand upright on a slope: a box pushed askew and not a tilted one.
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), long = hz * cp, tall = hy / cp, pts: number[] = [];
    for (const u of [-hx, hx]) for (const v of [-long, long]) for (const h of [-tall, tall]) pts.push(x + u * c + v * s, y + h - (v * sp) / cp, z - u * s + v * c);
    const hull = RAPIER.ColliderDesc.convexHull(new Float32Array(pts));
    return hull ? [hull] : [];
  }
  if (!p.opening && !p.outline) return [RAPIER.ColliderDesc.cuboid(Math.max(THIN, hx), Math.max(THIN, hy), Math.max(THIN, hz)).setTranslation(x, y, z).setRotation(q)];
  let whole = [-hx, -across, hx, -across, hx, across, -hx, across];
  const plain = !p.outline;
  if (p.outline) {
    // It may be told either way round, and it may reach over the panel.
    const o = p.outline, turn = Math.sign(o.reduce((n, _, i) => (i % 2 ? n : n + (o[(i + o.length - 2) % o.length] * o[i + 1] - o[i] * o[(i + o.length - 1) % o.length])), 0)) || 1;
    for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) {
      const ax = o[j], ay = o[j + 1], bx = o[i], by = o[i + 1];
      if (Math.hypot(bx - ax, by - ay) < 1e-5) continue;
      whole = cut(whole, (a, b) => turn * ((bx - ax) * (b - ay) - (by - ay) * (a - ax)));
    }
  }
  const parts = p.opening
    ? (([x0, y0, x1, y1]) => [cut(whole, (a) => x0 - a), cut(whole, (a) => a - x1), cut(cut(cut(whole, (a) => a - x0), (a) => x1 - a), (_, b) => y0 - b), cut(cut(cut(whole, (a) => a - x0), (a) => x1 - a), (_, b) => b - y1)])(p.opening)
    : [whole];
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch);
  const at = (a: number, b: number, d: number): [number, number, number] => {
    const u = a, h = flat ? d : b, v = flat ? b : d, H = h * cp - v * sp, V = h * sp + v * cp;
    return [x + u * c + V * s, y + H, z - u * s + V * c];
  };
  for (const part of parts) {
    if (part.length < 6 || area(part) < 1e-4) continue;
    if (plain) {
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (let i = 0; i < part.length; i += 2) { a0 = Math.min(a0, part[i]); a1 = Math.max(a1, part[i]); b0 = Math.min(b0, part[i + 1]); b1 = Math.max(b1, part[i + 1]); }
      if (a1 - a0 < THIN || b1 - b0 < THIN) continue;
      const half = [(a1 - a0) / 2, (b1 - b0) / 2];
      out.push(RAPIER.ColliderDesc.cuboid(half[0], flat ? thick : half[1], flat ? half[1] : thick).setTranslation(...at((a0 + a1) / 2, (b0 + b1) / 2, 0)).setRotation(q));
      continue;
    }
    const pts: number[] = [];
    for (let i = 0; i < part.length; i += 2) pts.push(...at(part[i], part[i + 1], thick), ...at(part[i], part[i + 1], -thick));
    const hull = RAPIER.ColliderDesc.convexHull(new Float32Array(pts));
    if (hull) out.push(hull);
  }
  return out;
}

/** Somebody upright: as wide as he is from his knees to his shoulders, and round below and above that, so that the next but one step of a stair does not catch him. */
export function upright(r: number, half: number) {
  const edge = Math.max(0.004, Math.min(0.2, r * 0.6, half - 0.004));
  return new RAPIER.RoundCylinder(Math.max(0.002, half - edge), Math.max(0.002, r - edge), edge);
}
