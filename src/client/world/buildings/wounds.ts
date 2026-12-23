import { isFlat, type BuildId, type CompiledBuilding, type Panel } from '../../../shared/city.ts';
import { panelCovers } from '../../../shared/city-load.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { Frame, MeshSink, box, hex, layerOf, tube, type Look } from './mesh.ts';

// What a panel looks like where the one beside it has been torn away: courses, studs, insulation, joists, rebar.

const look = (layer: string, color: string, dirt = 0.3): Look => ({ layer: layerOf(layer), tint: hex(color), dirt });
export const RAW = {
  stud: look('lumber', '#b98f5e'), wool: look('insulation', '#d98f93'), board: look('drywall', '#cfcabd'), sheathing: look('osb', '#b08d5a'),
  concrete: look('concreteBroken', '#8f8a80', 0.2), rebar: look('steel', '#6d4a36', 0.6), steel: look('steel', '#8b8d8c'), mortar: look('concreteBroken', '#a59c8c'), plank: look('planks', '#8f7452'),
};
export type Family = 'stud' | 'masonry' | 'concrete' | 'sheet' | 'board' | 'glass' | 'timber' | 'deck' | 'metal';
export const FAMILY: Record<BuildId, Family> = {
  studSiding: 'stud', studBrick: 'stud', studStone: 'stud', studStucco: 'stud', brick: 'masonry', limestone: 'masonry', block: 'masonry', concrete: 'concrete', tiltUp: 'concrete', metalSheet: 'sheet',
  glass: 'glass', curtainWall: 'glass', woodDoor: 'board', metalDoor: 'metal', rollDoor: 'sheet', woodFloor: 'timber', slab: 'concrete', trussShingle: 'timber', trussTile: 'timber', trussMetal: 'timber',
  steelDeck: 'deck', drywall: 'board', steelColumn: 'metal', woodPost: 'board', railing: 'metal',
};

export function seeded(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Is a world point in a broken panel? Its own opening does not count: nothing was there before. */
export class Gaps {
  private readonly list: { p: Panel; cy: number; sy: number; cp: number; sp: number; r: number }[];
  constructor(b: CompiledBuilding, standing: Uint8Array) {
    this.list = b.panels.flatMap((p, i) => (standing[i] || p.kind === 'window' || p.kind === 'door' || p.kind === 'rail' ? [] : [{ p, cy: Math.cos(p.yaw), sy: Math.sin(p.yaw), cp: Math.cos(p.pitch), sp: Math.sin(p.pitch), r: Math.hypot(...p.half) + 0.4 }]));
  }
  near(p: Panel) { const r = Math.hypot(...p.half); return this.list.some((g) => Math.hypot(g.p.center[0] - p.center[0], g.p.center[1] - p.center[1], g.p.center[2] - p.center[2]) < r + g.r); }
  has(q: Vec3): boolean {
    for (const { p, cy, sy, cp, sp, r } of this.list) {
      const dx = q[0] - p.center[0], dy = q[1] - p.center[1], dz = q[2] - p.center[2];
      if (dx * dx + dy * dy + dz * dz > r * r) continue;
      const x = dx * cy - dz * sy, v = dx * sy + dz * cy, y = dy * cp + v * sp, z = v * cp - dy * sp;
      const flat = isFlat(p.kind), depth = flat ? y : z;
      if (Math.abs(depth) < p.half[flat ? 1 : 2] + 0.2 && panelCovers(p, x, flat ? z : y)) return true;
    }
    return false;
  }
}

/** Adds the torn edge to every side of a standing panel that now borders a gap. */
export function wound(sink: MeshSink, f: Frame, world: Frame, p: Panel, gaps: Gaps, outer: Look, inner: Look, seed: number) {
  if (p.outline || !gaps.near(p)) return;
  const flat = isFlat(p.kind), w = p.half[0], h = p.half[flat ? 2 : 1], t = p.half[flat ? 1 : 2], r = seeded(seed), kind = FAMILY[p.build];
  if (kind === 'glass' || kind === 'metal') return;
  /** Side coordinates: s along the edge, o outwards from it, d through the thickness from outdoors (or the top) in. */
  for (const side of [0, 1, 2, 3]) {
    const upright = side < 2, long = upright ? h : w, sign = side % 2 ? 1 : -1;
    const at = (s: number, o: number, d: number): Vec3 => { const a = upright ? sign * (w + o) : s, b = upright ? s : sign * (h + o); return flat ? [a, -d, b] : [a, b, d]; };
    const open = (s: number) => gaps.has(world.point(...at(s, 0.18, 0)));
    const put = (s0: number, s1: number, o0: number, o1: number, d0: number, d1: number, l: Look, turn = false) => {
      const [a, b] = [at(s0, o0, d0), at(s1, o1, d1)];
      box(sink, f, [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])], [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])], l, { turn });
    };
    const each = (step: number, make: (s0: number, s1: number, n: number) => void) => { const n = Math.max(1, Math.round((2 * long) / step)); for (let i = 0; i < n; i++) { const s0 = -long + (2 * long * i) / n, s1 = -long + (2 * long * (i + 1)) / n; if (open((s0 + s1) / 2)) make(s0, s1, i); } };
    // Runs of courses keep a similar reach, so the tear reads as one line and not as noise.
    let drift = r() * 0.2;
    const reach = (most: number) => { drift = Math.min(Math.max(drift + (r() - 0.5) * most * 0.9, 0.01), most); return drift; };
    switch (kind) {
      case 'masonry': case 'concrete': {
        const course = kind === 'concrete' ? 0.13 : p.build === 'block' ? 0.2 : p.build === 'limestone' ? 0.24 : 0.075;
        each(course, (s0, s1, i) => { const o = kind === 'concrete' ? reach(0.2) : (Math.round(reach(0.34) / 0.1) + (i % 2) * 0.5) * 0.1 + 0.01; put(s0, s1, -0.04, o, -t + 0.004, t * (r() < 0.2 ? 0.2 : 0.98), kind === 'concrete' ? RAW.concrete : { ...outer, dirt: 0.1 }); if (kind === 'masonry' && r() < 0.4) put(s0, s1, -0.03, o * 0.6, -t * 0.5, t * 0.995, RAW.mortar); });
        if (kind === 'concrete') each(0.32, (s0, s1) => { const s = (s0 + s1) / 2, bend = (r() - 0.5) * 0.25, l = 0.15 + r() * 0.5; tube(sink, f, at(s, -0.02, 0), at(s + bend * 0.3, l * 0.6, 0.01), 0.009, RAW.rebar, 5, false); tube(sink, f, at(s + bend * 0.3, l * 0.6, 0.01), at(s + bend, l, 0.04 + r() * 0.1), 0.009, RAW.rebar, 5); });
        break;
      }
      case 'stud': {
        const skin = p.build === 'studSiding' ? 0.02 : p.build === 'studStucco' ? 0.025 : 0.09, lap = p.build === 'studSiding' ? 0.2 : p.build === 'studStucco' ? 0.12 : 0.075;
        each(lap, (s0, s1) => put(s0, s1 - 0.002, -0.03, reach(0.3), -t + 0.002, -t + skin, outer, !upright));
        drift = r() * 0.15;
        each(0.17, (s0, s1) => put(s0, s1, -0.03, reach(0.2), -t + skin, -t + skin + 0.012, RAW.sheathing));
        drift = r() * 0.15;
        each(0.14, (s0, s1) => { put(s0, s1, -0.03, reach(0.24), t - 0.013, t - 0.002, { ...RAW.board, tint: inner.tint }); });
        const d0 = -t + skin + 0.014, d1 = t - 0.015;
        if (upright) { if (open(0)) { put(-long, long, -0.045, 0, d0, d1, RAW.stud, true); each(0.5, (s0, s1) => { if (r() < 0.6) put(s0, s1, 0, 0.05 + r() * 0.12, d0 + 0.005, d1 - 0.005, RAW.wool); }); } }
        else each(0.4, (s0, s1) => { const s = (s0 + s1) / 2; if (r() < 0.8) put(s - 0.02, s + 0.02, -0.03, 0.04 + r() * r() * 0.7, d0, d1, RAW.stud, true); if (r() < 0.6) put(s0 + 0.04, s1 - 0.04, -0.02, 0.03 + r() * 0.15, d0 + 0.005, d1 - 0.005, RAW.wool); });
        break;
      }
      case 'timber': {
        each(0.15, (s0, s1) => put(s0, s1, -0.03, reach(0.22), -t + 0.002, -t + 0.022, outer));
        drift = r() * 0.1;
        each(0.2, (s0, s1) => put(s0, s1, -0.03, reach(0.16), -t + 0.022, -t + 0.038, RAW.sheathing));
        // Joists and rafters run front to back, so two sides show their broken ends and two show their length.
        if (upright) { if (open(0)) put(-long, long, -0.04, 0, -t + 0.04, t + 0.03, RAW.stud); } else each(0.45, (s0, s1) => { const s = (s0 + s1) / 2; put(s - 0.02, s + 0.02, -0.05, 0.03 + r() * r() * 0.8, -t + 0.04, t + 0.03, RAW.stud); });
        if (p.kind === 'floor') { drift = 0.05; each(0.18, (s0, s1) => put(s0, s1, -0.03, reach(0.2), t - 0.012, t + 0.001, RAW.board)); }
        break;
      }
      case 'deck': each(0.18, (s0, s1) => { put(s0, s1, -0.02, reach(0.18), -t + 0.002, -t + 0.07, outer); }); each(0.15, (s0, s1, i) => put(s0, s1, -0.02, 0.03 + r() * 0.12, i % 2 ? t - 0.05 : t - 0.012, i % 2 ? t - 0.045 : t - 0.005, RAW.steel)); break;
      case 'sheet': each(0.22, (s0, s1) => put(s0, s1, -0.01, reach(0.16), -t + 0.002, -t + 0.006, outer)); if (upright && open(0)) put(-long, long, -0.06, 0, -t + 0.01, t, RAW.steel, true); break;
      case 'board': each(0.13, (s0, s1) => { put(s0, s1, -0.02, reach(0.18), -t + 0.001, -t + 0.013, outer); put(s0, s1, -0.02, reach(0.18), t - 0.013, t - 0.001, inner); }); if (upright && t > 0.04 && open(0)) put(-long, long, -0.04, 0, -t + 0.014, t - 0.014, RAW.stud, true); break;
    }
  }
}
