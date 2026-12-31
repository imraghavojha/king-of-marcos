// What was drawn in one picture, as triangles that can be asked. Built from the records of probe.js; nothing of the game is loaded here.
import { BufferAttribute, BufferGeometry, Box3, Matrix4 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';

/** Things that give way: lying on them, in them or under them is what they are for. Named separately in the report, not hidden. */
const SOFT = /\b(blankets?|bed(?! lamp)|bedroll|mattress|pillows?|cushions?|(?<!thunder )sheets?|curtains?|cloth|banners?|flags?|ropes?|strings?|tarp|awning|hammock|sofa|couch|net|cables?|hose|rubble|debris|sand|hay|straw|leaves|grass|water|snow)\b/;
/** Drawn flat on another surface, or air: nothing can be inside. */
const AIR = /\b(chalk|decals?|posters?|puddles?|stains?|shadows?|labels?|text|sign paint|smoke|steam|light|glow|beam|flare|sparks?|dust|ripples?|wake|splash|tracers?|markers?|ring|mist|halo)\b/;
/** The words of a name, `stage/life/flatLeaf2` as "stage life flat leaf": a door leaf is no foliage and a steering wheel no ring. */
const words = (name) => name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^A-Za-z]+/g, ' ').toLowerCase();
/** `arba/home bed 1` is a whole bedroom in one piece, wardrobe and all. */
export const soft = (name) => !name.startsWith('arba ') && SOFT.test(words(name)), air = (name) => AIR.test(words(name)) && !/\b(key|swim) ring\b/.test(words(name));

/** Chunks thrown by src/client/combat/debris.ts: counted apart, a fresh pile lies in itself and on everybody. */
export const rubble = (name) => /^nameless extrude 1\.00 x \d\.\d+ x 1\.00 m$/.test(name);
/** Reeds and grass without a name: hundreds of blades over a whole field in one mesh, so its triangles are the size of a hand. Kerbs in one mesh have ten times that. */
function blades(s) { if (s.blades !== undefined) return s.blades; s.blades = false; if (!/^nameless shape/.test(s.name) || s.size < 30) return false; const p = s.position, ix = s.index; let area = 0; for (let i = 0; i + 2 < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k]); area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; } return (s.blades = area / (ix.length / 3) < 0.03); }

const box = new Box3(), inverse = new Matrix4();
export class World {
  constructor() { this.shapes = new Map(); this.rigs = new Map(); this.items = new Map(); this.town = new Map(); this.levels = new Map(); this.frame = null; this.n = -1; }
  /** Takes one record; true when a picture is complete. */
  take(r) {
    if (r.kind === 'shape') {
      const s = { id: r.id, name: r.name, glass: !!r.glass, position: r.position, index: r.index.length ? r.index : new Uint32Array(0), slot: r.slot, bvh: null, box: new Box3() }; const p = r.position;
      for (let i = 0; i < p.length; i += 3) { const b = s.box; if (p[i] < b.min.x) b.min.x = p[i]; if (p[i] > b.max.x) b.max.x = p[i]; if (p[i + 1] < b.min.y) b.min.y = p[i + 1]; if (p[i + 1] > b.max.y) b.max.y = p[i + 1]; if (p[i + 2] < b.min.z) b.min.z = p[i + 2]; if (p[i + 2] > b.max.z) b.max.z = p[i + 2]; }
      s.size = s.box.isEmpty() ? 0 : s.box.max.distanceTo(s.box.min); this.shapes.set(r.id, s);
      if (r.world === 'town') this.town.set(r.id, item(`town${r.id}`, r.name, s, new Matrix4().makeTranslation(...r.origin), { town: true }));
      return false;
    }
    if (r.kind === 'town') { const t = this.town.get(r.id); if (t) t.off = !r.on; return false; }
    if (r.kind === 'levels') { this.levels = new Map(r.houses.map(([id, near, tile, source]) => [id, { near, tile, source }])); return false; }
    if (r.kind === 'rig') { this.rigs.set(r.id, r); return false; }
    if (r.kind !== 'frame') return false;
    for (const it of this.items.values()) it.was = null;
    r.moves.forEach(([key, id, name, more], i) => {
      const m = new Matrix4().fromArray(r.places, i * 16), old = this.items.get(key), shape = this.shapes.get(id); if (!shape) return;
      if (old && old.shape === shape) { old.was = old.matrix; old.matrix = m; place(old); old.moved++; old.last = r.n; } else this.items.set(key, item(key, name, shape, m, more ?? {}, r.n));
    });
    for (const key of r.gone) this.items.delete(key);
    this.frame = r; this.n = r.n; return true;
  }
  *all() { for (const t of this.town.values()) if (!t.off) yield t; yield* this.items.values(); }
  /** Which level of a house the corner belongs to, and whether that one is drawn now. */
  hidden(shape, v) {
    if (!shape.slot) return false; const level = shape.slot[v * 2 + 1], s = this.levels.get(shape.slot[v * 2]); if (!s || level > 2) return false;
    return (level === 0 ? s.near : level === 1 ? Math.min(1 - s.near, s.tile) : 1 - s.tile) < 0.5;
  }
  /** All drawn triangles that touch the box (min, max arrays): { count, at: Float32Array of 9 each, of: the item of each }. */
  near(min, max, skip) {
    const at = [], of = []; for (const it of this.all()) {
      const b = it.box; if (b.min.x > max[0] || b.max.x < min[0] || b.min.y > max[1] || b.max.y < min[1] || b.min.z > max[2] || b.max.z < min[2]) continue; if (skip?.(it)) continue;
      const e = it.matrix.elements, { shape } = it; if (!(shape.index.length >= 3)) continue; shape.bvh ??= grow(shape);
      box.min.set(...min); box.max.set(...max); box.applyMatrix4(it.inverse ??= inverse.copy(it.matrix).invert().clone()); const local = box.clone(), p = shape.position, ix = shape.index;
      shape.bvh.shapecast({ intersectsBounds: (b) => b.intersectsBox(local), intersectsTriangle: (_, i) => {
        if (this.hidden(shape, ix[i * 3])) return false; const t = []; for (let k = 0; k < 3; k++) { const v = ix[i * 3 + k] * 3, x = p[v], y = p[v + 1], z = p[v + 2]; t.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); }
        for (let k = 0; k < 3; k++) if (Math.min(t[k], t[k + 3], t[k + 6]) > max[k] || Math.max(t[k], t[k + 3], t[k + 6]) < min[k]) return false;
        at.push(...t); of.push({ it, tri: i }); return false; } });
    }
    return { count: of.length, at: Float64Array.from(at), of };
  }
  /** First drawn thing between two points: { t, item } or null. */
  first(a, b, skip) {
    let best = null; const min = [0, 1, 2].map((k) => Math.min(a[k], b[k])), max = [0, 1, 2].map((k) => Math.max(a[k], b[k])), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    for (const it of this.all()) {
      const w = it.box; if (w.min.x > max[0] || w.max.x < min[0] || w.min.y > max[1] || w.max.y < min[1] || w.min.z > max[2] || w.max.z < min[2] || !slab(w, a, d, best?.t ?? 1)) continue; if (skip?.(it) || !(it.shape.index.length >= 3)) continue;
      const { shape } = it, e = (it.inverse ??= inverse.copy(it.matrix).invert().clone()).elements, la = apply(e, a), lb = apply(e, b), ld = [lb[0] - la[0], lb[1] - la[1], lb[2] - la[2]]; shape.bvh ??= grow(shape); const p = shape.position, ix = shape.index;
      shape.bvh.shapecast({ intersectsBounds: (b) => slab(b, la, ld, best?.t ?? 1), intersectsTriangle: (_, i) => { const x = ix[i * 3] * 3, y = ix[i * 3 + 1] * 3, z = ix[i * 3 + 2] * 3, h = cross(la, ld, [p[x], p[x + 1], p[x + 2], p[y], p[y + 1], p[y + 2], p[z], p[z + 1], p[z + 2]], 0); if (h && h.t < (best?.t ?? 1) && !this.hidden(shape, ix[i * 3])) best = { t: h.t, item: it, face: h.face, tri: i }; return false; } });
    }
    return best;
  }
}
function grow(shape) { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(shape.position, 3)); g.setIndex(new BufferAttribute(shape.index, 1)); return new MeshBVH(g, { maxLeafTris: 6 }); }
function item(key, name, shape, matrix, more, n = 0) { const it = { key, name, shape, matrix, inverse: null, box: new Box3(), was: null, moved: 0, last: -1, since: n, ...more }; it.prop = /(^| )(Phones|Bags|Suitcases|Scripts|Bread)$/.test(name); it.soft = it.prop || soft(name); it.air = air(name) || blades(shape); it.rubble = rubble(name); return place(it); }
function place(it) { it.inverse = null; it.box.copy(it.shape.box).applyMatrix4(it.matrix); return it; }
export const apply = (e, p) => [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]];
function slab(b, a, d, most) { let lo = 0, hi = most; const min = [b.min.x, b.min.y, b.min.z], max = [b.max.x, b.max.y, b.max.z]; for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-12) { if (a[k] < min[k] || a[k] > max[k]) return false; continue; } const p = (min[k] - a[k]) / d[k], q = (max[k] - a[k]) / d[k]; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); if (lo > hi) return false; } return true; }
/** Where the way from a along d (t 0..1) goes through the triangle at `o` of `t`; `n` its unit normal, face -1 when it comes from behind. */
export function cross(a, d, t, o) {
  const ux = t[o + 3] - t[o], uy = t[o + 4] - t[o + 1], uz = t[o + 5] - t[o + 2], vx = t[o + 6] - t[o], vy = t[o + 7] - t[o + 1], vz = t[o + 8] - t[o + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, det = -(d[0] * nx + d[1] * ny + d[2] * nz); if (Math.abs(det) < 1e-14) return null;
  const sx = a[0] - t[o], sy = a[1] - t[o + 1], sz = a[2] - t[o + 2], k = (sx * nx + sy * ny + sz * nz) / det; if (k < 0 || k > 1) return null;
  const qx = sy * d[2] - sz * d[1], qy = sz * d[0] - sx * d[2], qz = sx * d[1] - sy * d[0], u = (vx * qx + vy * qy + vz * qz) / det, v = -(ux * qx + uy * qy + uz * qz) / det; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) return null;
  const l = Math.hypot(nx, ny, nz); return { t: k, n: [nx / l, ny / l, nz / l], face: det > 0 ? 1 : -1 };
}
