import { isFlat, type CompiledBuilding, type Panel } from '../../../shared/city.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { furnish } from './furniture.ts';
import { OPENINGS, PARTS, PanelFlag, skinOf, type BuildingLook, type Opening } from './look.ts';
import { Frame, MeshSink, box, hex, layerOf, polygon, tube, type Look, type MeshData } from './mesh.ts';
import { brokenDoor, burntOpening, dress, isBurnt, type Dress } from './occupation.ts';
import { addPart } from './parts.ts';
import { Gaps, wound } from './wounds.ts';

// Panels and looks in, triangles out. Runs in the city worker.

/** Rooms are built only near these points: the viewer, and holes in the walls. */
export type Near = { at: Vec3; radius: number }[];
export interface Meshes { solid: MeshData; glass: MeshData; inside: MeshData }
export interface Context {
  building: CompiledBuilding;
  look: BuildingLook;
  meta: Uint8Array;
  /** Mesh origin in the world. */
  origin: Vec3;
  skins: Look[];
  /** Hero meshes sit at the model's own origin. */
  heroOrigin: Vec3;
}

export function contextOf(building: CompiledBuilding, look: BuildingLook, meta: Uint8Array): Context {
  const origin: Vec3 = [Math.round((building.min[0] + building.max[0]) / 2), Math.round(building.min[1]), Math.round((building.min[2] + building.max[2]) / 2)];
  return { building, look, meta, origin, heroOrigin: look.origin ?? origin, skins: look.skins.map(([layer, color, dirt]) => ({ layer, tint: hex(color), dirt, seed: look.seed & 255 })) };
}

/** Where a panel's texture starts, so brick courses and siding laps run on from one panel to the next. */
export function textureOrigin(c: Context, p: Panel): [number, number] {
  const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), dx = p.center[0] - c.origin[0], dy = p.center[1] - c.building.min[1], dz = p.center[2] - c.origin[2];
  if (!isFlat(p.kind)) return [-(dx * cy - dz * sy) + 64, dy];
  const cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), v = dx * sy + dz * cy;
  return [dx * cy - dz * sy + 64, -(v * cp - dy * sp) + 64];
}

const local = (c: Context, p: Panel) => new Frame([p.center[0] - c.origin[0], p.center[1] - c.origin[1], p.center[2] - c.origin[2]], p.yaw, p.pitch);
const NONE: Look = { layer: 0, tint: [0.5, 0.5, 0.5] };

/** One face of an upright panel at depth z, with its hole left out. `side` -1 is outdoors. */
function face(sink: MeshSink, f: Frame, p: Panel, z: number, side: -1 | 1, look: Look, uv: [number, number], hole = p.opening) {
  const put = (points: [number, number][]) => {
    // Counter-clockwise seen from the side it faces: outdoors looks along +z, so x runs the other way there.
    const ordered = side < 0 ? points.slice().reverse() : points;
    polygon(sink, f, ordered.map(([x, y]): Vec3 => [x, y, z]), [0, 0, side], look, ordered.map(([x, y]) => [side < 0 ? -x : x, y] as [number, number]), { uv: side < 0 ? uv : [128 - uv[0], uv[1]] });
  };
  const rect = (x0: number, y0: number, x1: number, y1: number) => { if (x1 - x0 > 1e-3 && y1 - y0 > 1e-3) put([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); };
  if (p.outline) {
    const points: [number, number][] = [];
    for (let i = 0; i < p.outline.length; i += 2) points.push([p.outline[i], p.outline[i + 1]]);
    let turn = 0;
    points.forEach((a, i) => { const b = points[(i + 1) % points.length]; turn += a[0] * b[1] - b[0] * a[1]; });
    put(turn > 0 ? points : points.reverse());
    return;
  }
  const [w, h] = p.half;
  if (!hole) { rect(-w, -h, w, h); return; }
  const [x0, y0, x1, y1] = hole;
  rect(-w, -h, x0, h); rect(x1, -h, w, h); rect(x0, -h, x1, y0); rect(x0, y1, x1, h);
}

/** The four sides of a hole through a wall. */
function reveal(sink: MeshSink, f: Frame, hole: NonNullable<Panel['opening']>, z0: number, z1: number, look: Look, uv: [number, number]) {
  const [x0, y0, x1, y1] = hole, d = z1 - z0, o = { uv, ao: 0.75 };
  const quad = (points: Vec3[], n: Vec3, long: number) => polygon(sink, f, points, n, look, [[0, 0], [d, 0], [d, long], [0, long]], o);
  quad([[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]], [1, 0, 0], y1 - y0);
  quad([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [-1, 0, 0], y1 - y0);
  quad([[x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [x0, y1, z0]], [0, -1, 0], x1 - x0);
  quad([[x0, y0, z0], [x0, y0, z1], [x1, y0, z1], [x1, y0, z0]], [0, 1, 0], x1 - x0);
}

const masonry = (p: Panel) => ['brick', 'limestone', 'block', 'concrete', 'tiltUp', 'studBrick', 'studStone'].includes(p.build);

/** Casing, sill, lintel and arches around an opening. */
function surround(sink: MeshSink, f: Frame, p: Panel, style: Opening, trim: Look, wall: Look, uv: [number, number]) {
  const [x0, y0, x1, y1] = p.opening!, z = -p.half[2], solid = masonry(p), sill = !style.endsWith('Door') && style !== 'none' && style !== 'storefront';
  if (style === 'arched') {
    // Fill the corners above a half-round head, flush with the wall.
    const mid = (x0 + x1) / 2, r = (x1 - x0) / 2, spring = y1 - r, steps = 7;
    for (const s of [-1, 1]) for (let i = 0; i < steps; i++) {
      const at = (k: number): [number, number] => { const t = (k / steps) * Math.PI / 2; return [mid + s * r * Math.cos(t), spring + r * Math.sin(t)]; };
      const [a, b] = [at(i), at(i + 1)], corner: [number, number] = [mid + s * r, y1], ring = s > 0 ? [corner, b, a] : [a, b, corner];
      const mirrored = ring.slice().reverse();
      polygon(sink, f, mirrored.map(([x, y]): Vec3 => [x, y, z]), [0, 0, -1], wall, mirrored.map(([x, y]) => [-x, y] as [number, number]), { uv });
      const n: Vec3 = [-s * Math.cos(((i + 0.5) / steps) * Math.PI / 2), -Math.sin(((i + 0.5) / steps) * Math.PI / 2), 0];
      const soffit: Vec3[] = s > 0 ? [[a[0], a[1], z], [a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], z]] : [[b[0], b[1], z], [b[0], b[1], 0], [a[0], a[1], 0], [a[0], a[1], z]];
      polygon(sink, f, soffit, n, wall, [[0, 0], [0.2, 0], [0.2, 0.2], [0, 0.2]], { ao: 0.7 });
      // Raised brow of voussoirs.
      const out = (q: [number, number]): [number, number] => [mid + (q[0] - mid) * (1 + 0.16 / r), spring + (q[1] - spring) * (1 + 0.16 / r)];
      const [c, d] = [out(a), out(b)], brow = s > 0 ? [a, b, d, c] : [b, a, c, d];
      polygon(sink, f, brow.slice().reverse().map(([x, y]): Vec3 => [x, y, z - 0.035]), [0, 0, -1], trim, brow.slice().reverse().map(([x, y]) => [-x, y] as [number, number]));
    }
  } else if (solid) {
    if (style !== 'none') box(sink, f, [x0 - 0.12, y1, z - 0.02], [x1 + 0.12, y1 + 0.2, z + 0.02], trim, { skip: ['z1'] });
  } else {
    const c = style === 'garageDoor' ? 0.12 : 0.09;
    box(sink, f, [x0 - c, y0 - (sill ? c : 0), z - 0.022], [x0, y1 + c, z], trim, { skip: ['z1'], turn: true });
    box(sink, f, [x1, y0 - (sill ? c : 0), z - 0.022], [x1 + c, y1 + c, z], trim, { skip: ['z1'], turn: true });
    box(sink, f, [x0, y1, z - 0.026], [x1, y1 + c + 0.02, z], trim, { skip: ['z1'] });
  }
  if (sill) box(sink, f, [x0 - 0.08, y0 - 0.07, z - 0.055], [x1 + 0.08, y0, z + 0.05], trim, { skip: ['z1'] });
}

/** Tells the glass shader the size and place of a pane in its window. See makeGlass. */
const paneLook = (x0: number, y0: number, x1: number, y1: number, shop: boolean, seed: number): Look => ({ layer: 0, tint: [Math.min((x1 - x0) / 6, 1), Math.min((y1 - y0) / 4, 1), (3 - (x0 + x1) / 2) / 6], dirt: shop ? 1 : 0.9, glow: Math.min(Math.max(y0, 0) / 3, 1), seed });

/** Window or door leaf. Panes go to the glass sink, where the shader draws the room behind. */
function filler(solid: MeshSink, glass: MeshSink, f: Frame, p: Panel, style: Opening, frame: Look, door: Look, seed: number) {
  const [w, h] = p.half, z = 0.02, t = 0.045, dark: Look = { ...frame, dirt: 0.2 };
  const shop = style === 'storefront' || style === 'glassDoor';
  const pane = (x0: number, y0: number, x1: number, y1: number, at = z) => polygon(glass, f, [[x1, y0, at], [x0, y0, at], [x0, y1, at], [x1, y1, at]], [0, 0, -1], paneLook(x0, y0 + h, x1, y1 + h, shop, seed), [[-x1, y0 + h], [-x0, y0 + h], [-x0, y1 + h], [-x1, y1 + h]]);
  const bar = (x0: number, y0: number, x1: number, y1: number, deep = 0.05, look = dark, at = z) => box(solid, f, [x0, y0, at - deep], [x1, y1, at + 0.01], look, { skip: ['z1'], turn: y1 - y0 > x1 - x0 });
  const ring = (x0: number, y0: number, x1: number, y1: number, b: number, deep = 0.05, at = z) => { bar(x0, y0, x0 + b, y1, deep, dark, at); bar(x1 - b, y0, x1, y1, deep, dark, at); bar(x0 + b, y0, x1 - b, y0 + b, deep, dark, at); bar(x0 + b, y1 - b, x1 - b, y1, deep, dark, at); };
  const sash = (x0: number, x1: number, bars: boolean) => {
    ring(x0, -h, x1, h, t);
    const mid = 0.01;
    ring(x0 + t, -h + t, x1 - t, mid + 0.02, 0.035, 0.018); // lower sash stands proud of the upper
    bar(x0 + t, mid - 0.02, x1 - t, mid + 0.02, 0.03);
    if (bars) { const c = (x0 + x1) / 2; bar(c - 0.01, mid, c + 0.01, h - t, 0.012); }
    pane(x0 + t, -h + t, x1 - t, h - t);
  };
  switch (style) {
    case 'pair': sash(-w, -0.03, seed % 3 === 0); sash(0.03, w, seed % 3 === 0); bar(-0.03, -h, 0.03, h, 0.06); break;
    case 'picture': ring(-w, -h, w, h, t); for (const x of [-w * 0.5, w * 0.5]) bar(x - 0.02, -h + t, x + 0.02, h - t); pane(-w + t, -h + t, w - t, h - t); break;
    case 'slider': ring(-w, -h, w, h, t); bar(-0.025, -h + t, 0.025, h - t, 0.045); pane(-w + t, -h + t, w - t, h - t); break;
    case 'storefront': case 'ribbon': {
      ring(-w, -h, w, h, 0.05, 0.1);
      const n = Math.max(1, Math.round((2 * w) / 1.35));
      for (let i = 1; i < n; i++) { const x = -w + (2 * w * i) / n; bar(x - 0.025, -h + 0.05, x + 0.025, h - 0.05, 0.1); }
      if (style === 'storefront' && h > 0.95) bar(-w + 0.05, h - 0.62, w - 0.05, h - 0.57, 0.09);
      pane(-w + 0.05, -h + 0.05, w - 0.05, h - 0.05);
      break;
    }
    case 'arched': sash(-w, w, true); break;
    case 'small': ring(-w, -h, w, h, t); pane(-w + t, -h + t, w - t, h - t); break;
    case 'glassDoor': case 'patioDoor': {
      const leaves = w > 0.7 ? 2 : 1;
      for (let i = 0; i < leaves; i++) {
        const x0 = -w + (2 * w * i) / leaves, x1 = x0 + (2 * w) / leaves;
        ring(x0, -h, x1, h, 0.07, style === 'glassDoor' ? 0.06 : 0.045); pane(x0 + 0.07, -h + 0.07, x1 - 0.07, h - 0.07);
        if (style === 'glassDoor') tube(solid, f, [i ? x0 + 0.12 : x1 - 0.12, -h + 0.9, z - 0.1], [i ? x0 + 0.12 : x1 - 0.12, -h + 1.35, z - 0.1], 0.014, { layer: layerOf('steel'), tint: [0.5, 0.5, 0.5] }, 6, false);
      }
      break;
    }
    case 'panelDoor': case 'metalDoor': {
      ring(-w, -h, w, h, 0.05, 0.07);
      box(solid, f, [-w + 0.05, -h + 0.01, z - 0.03], [w - 0.05, h - 0.05, z + 0.02], door, { skip: ['z1'] });
      const lite = style === 'panelDoor' && seed % 3 === 0;
      if (style === 'panelDoor') for (const [y0, y1] of [[-h + 0.2, -h + 0.85], [-h + 1, h - 0.22]]) for (const s of [-1, 1]) {
        if (lite && y1 > 0) continue;
        box(solid, f, [s > 0 ? 0.05 : -w + 0.16, y0, z - 0.042], [s > 0 ? w - 0.16 : -0.05, y1, z - 0.03], door, { skip: ['z1'] });
      }
      if (lite) { ring(-w + 0.16, 0.1, w - 0.16, h - 0.2, 0.03, 0.05); pane(-w + 0.19, 0.13, w - 0.19, h - 0.23, z - 0.04); }
      tube(solid, f, [w - 0.12, -h + 0.95, z - 0.09], [w - 0.12, -h + 0.95, z - 0.03], 0.03, { layer: layerOf('steel'), tint: [0.45, 0.4, 0.3] }, 8);
      break;
    }
    case 'garageDoor': case 'rollDoor': {
      const rows = style === 'garageDoor' ? 4 : Math.round(h * 2 / 0.22), columns = style === 'garageDoor' ? Math.max(2, Math.round(w / 0.6)) : 1, tall = (2 * h) / rows;
      box(solid, f, [-w, -h, z - 0.02], [w, h, z + 0.02], door, { skip: ['z1'] });
      for (let r = 0; r < rows; r++) for (let i = 0; i < columns; i++) {
        const x0 = -w + (2 * w * i) / columns, x1 = x0 + (2 * w) / columns, y0 = -h + r * tall, inset = style === 'garageDoor' ? 0.07 : 0.006;
        box(solid, f, [x0 + (columns > 1 ? inset : 0.02), y0 + inset, z - 0.034], [x1 - (columns > 1 ? inset : 0.02), y0 + tall - inset, z - 0.02], door, { skip: ['z1'] });
      }
      break;
    }
    default: ring(-w, -h, w, h, t); if (style === 'sash') { bar(-w + t, -0.02, w - t, 0.02, 0.04); if (seed % 2) bar(-0.01, 0, 0.01, h - t, 0.012); } pane(-w + t, -h + t, w - t, h - t);
  }
}

/** Is there a standing panel just past this edge of a flat panel? Edges in the open get a fascia. */
function flatEdges(p: Panel): { a: [number, number]; b: [number, number] }[] {
  const points: [number, number][] = [];
  if (p.outline) for (let i = 0; i < p.outline.length; i += 2) points.push([p.outline[i], p.outline[i + 1]]);
  else points.push([-p.half[0], -p.half[2]], [p.half[0], -p.half[2]], [p.half[0], p.half[2]], [-p.half[0], p.half[2]]);
  let turn = 0;
  points.forEach((a, i) => { const b = points[(i + 1) % points.length]; turn += a[0] * b[1] - b[0] * a[1]; });
  if (turn < 0) points.reverse();
  return points.map((a, i) => ({ a, b: points[(i + 1) % points.length] }));
}

function flat(sink: MeshSink, under: MeshSink | null, f: Frame, p: Panel, top: Look, below: Look, edge: Look, uv: [number, number], edges: boolean) {
  const h = p.half[1], ring = flatEdges(p), up = ring.map((e) => e.a);
  const hole = p.opening;
  const slab = (s: MeshSink, y: number, look: Look, face: 1 | -1) => {
    const put = (points: [number, number][]) => {
      const o = face > 0 ? points.slice().reverse() : points;
      polygon(s, f, o.map(([x, z]): Vec3 => [x, y, z]), [0, face, 0], look, o.map(([x, z]) => [x, -z] as [number, number]), { uv, ao: face > 0 ? 1 : 0.7 });
    };
    if (!hole) { put(up); return; }
    const [w, d] = [p.half[0], p.half[2]], [x0, z0, x1, z1] = hole;
    for (const [a, b, c, e] of [[-w, -d, x0, d], [x1, -d, w, d], [x0, -d, x1, z0], [x0, z1, x1, d]]) if (c - a > 1e-3 && e - b > 1e-3) put([[a, b], [c, b], [c, e], [a, e]]);
  };
  slab(sink, h, top, 1);
  if (under) slab(under, -h, below, -1);
  if (!edges) return;
  for (const { a, b } of ring) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    polygon(sink, f, [[b[0], -h, b[1]], [a[0], -h, a[1]], [a[0], h, a[1]], [b[0], h, b[1]]], [dz / l, 0, -dx / l], edge, [[0, 0], [l, 0], [l, 2 * h], [0, 2 * h]]);
  }
}

function rail(sink: MeshSink, f: Frame, p: Panel, look: Look, fine: boolean) {
  const [w, h] = p.half;
  box(sink, f, [-w, h - 0.05, -0.025], [w, h, 0.025], look);
  box(sink, f, [-w, -h + 0.06, -0.015], [w, -h + 0.1, 0.015], look);
  const n = fine ? Math.max(2, Math.round((2 * w) / 0.13)) : Math.max(1, Math.round((2 * w) / 1.2));
  for (let i = 0; i <= n; i++) { const x = -w + 0.02 + ((2 * w - 0.04) * i) / n, r = i % n ? 0.008 : 0.022; box(sink, f, [x - r, -h, -r], [x + r, h - 0.05, r], look, { skip: ['y0', 'y1'], turn: true }); }
}

/** The first and the last wall of every ground floor row. Palisades start there. */
function ends(panels: readonly Panel[]): { firsts: Set<number>; lasts: Set<number> } {
  const rows = new Map<string, [number, number]>();
  panels.forEach((p, i) => { if (p.kind !== 'wall' || p.storey || p.outline) return; const key = `${p.yaw.toFixed(2)},${(p.center[0] * Math.sin(p.yaw) + p.center[2] * Math.cos(p.yaw)).toFixed(0)}`, row = rows.get(key); if (row) row[1] = i; else rows.set(key, [i, i]); });
  return { firsts: new Set([...rows.values()].map((r) => r[0])), lasts: new Set([...rows.values()].map((r) => r[1])) };
}
/** Openings of a burnt house that the fire came out of. */
const scorches = (c: Context, i: number, p: Panel, style: Opening): boolean => p.kind === 'wall' && !!p.opening && style !== 'none' && ((c.look.seed ^ (i * 2654435761)) >>> 3) % 100 < 46;
/** Front doors that boots have been through. */
const kicked = (c: Context, i: number, p: Panel, style: Opening, flags: number, army: Dress): boolean => army.level >= 2 && !!(flags & PanelFlag.front) && p.storey === 0 && ['panelDoor', 'patioDoor'].includes(style) && ((c.look.seed ^ (i * 40503)) >>> 2) % 100 < 52;

/** Only what the army leaves on a house, for a renderer that has the house itself ready-made. `away` lists the windows and doors that make room for it. */
export function buildDress(c: Context, army: Dress): { solid: MeshData; away: number[] } {
  const solid = new MeshSink(), glass = new MeshSink(), { panels } = c.building, away: number[] = [], burnt = isBurnt(c.building.id, army.level), scorched = new Set<number>(), { firsts, lasts } = ends(panels);
  const id = (name: Parameters<typeof skinOf>[0]) => c.skins[skinOf(name)] ?? NONE;
  panels.forEach((p, i) => {
    solid.panel(i); const f = local(c, p), style = OPENINGS[c.meta[i * 4 + 2]], flags = c.meta[i * 4 + 3], seed = (c.look.seed + i * 37) & 255;
    if (burnt && !(flags & PanelFlag.indoors) && scorches(c, i, p, style)) { scorched.add(i); burntOpening(solid, f, p, c.skins[c.meta[i * 4]] ?? NONE, textureOrigin(c, p), seed + i); }
    if (p.kind === 'window' || p.kind === 'door') { const out = scorched.has(p.supports[0]); if (out || kicked(c, i, p, style, flags, army)) { away.push(i); if (!out) brokenDoor(solid, f, p, id('door'), id('frame'), seed + i); } }
    dress(solid, f, p, i, style, flags, c, army, { first: firsts.has(i), last: lasts.has(i) });
    // Its lamp and its canopy stay.
    if (away[away.length - 1] === i) for (const part of c.look.parts) if (part[1] === i) addPart(solid, glass, f, p, part, c, 0);
  });
  return { solid: solid.finish(panels.length), away };
}

/**
 * Full detail for one building. Each panel owns its index range in every mesh, so a break only blanks a range.
 * Level 1 keeps silhouettes, frames and big fittings and drops the rest.
 */
export function buildMeshes(c: Context, level: 0 | 1, around: Near | null, standing?: Uint8Array, army?: Dress): Meshes {
  const solid = new MeshSink(), glass = new MeshSink(), inner = new MeshSink(), { panels } = c.building;
  const parts: number[][] = panels.map(() => []);
  c.look.parts.forEach((p, i) => parts[p[1]].push(i));
  const skin = (i: number) => c.skins[i] ?? NONE, id = (name: Parameters<typeof skinOf>[0]) => skin(skinOf(name));
  const top = Math.max(...panels.map((p) => (p.kind === 'roof' ? p.storey : 0))), { firsts, lasts } = ends(army?.level ? panels : []);
  /** Openings that fire or boots have been through. Kept for the window or door panel that fills them. */
  const burnt = Boolean(army && isBurnt(c.building.id, army.level)), scorched = new Set<number>();
  const gaps = standing && level === 0 ? new Gaps(c.building, standing) : null;
  panels.forEach((p, i) => {
    solid.panel(i); glass.panel(i); inner.panel(i);
    if (standing && !standing[i]) return;
    const inside = around !== null && around.some(({ at, radius }) => Math.hypot(p.center[0] - at[0], (p.center[1] - at[1]) * 1.6, p.center[2] - at[2]) < radius + p.half[0]);
    const f = local(c, p), uv = textureOrigin(c, p), outer = skin(c.meta[i * 4]), inward = skin(c.meta[i * 4 + 1]), style = OPENINGS[c.meta[i * 4 + 2]], flags = c.meta[i * 4 + 3];
    const seed = (c.look.seed + i * 37) & 255, hidden = (flags & PanelFlag.indoors) !== 0, out = hidden ? inner : solid;
    switch (p.kind) {
      case 'wall': case 'parapet': case 'partition': {
        if (hidden && !inside) break;
        if (level === 1) {
          face(out, f, p, -p.half[2], -1, outer, uv, style === 'none' ? p.opening : null);
          if (p.kind === 'parapet') face(out, f, p, p.half[2], 1, outer, uv);
          break;
        }
        face(out, f, p, -p.half[2], -1, outer, uv);
        if (p.kind === 'parapet' || hidden) face(out, f, p, p.half[2], 1, inward, uv);
        else if (inside) face(inner, f, p, p.half[2], 1, inward, uv);
        if (p.opening) {
          reveal(out, f, p.opening, -p.half[2], p.half[2], hidden ? inward : masonry(p) ? outer : id('trim'), uv);
          if (!hidden) surround(solid, f, p, style, id('trim'), outer, uv);
        }
        if (burnt && !hidden && scorches(c, i, p, style)) { scorched.add(i); burntOpening(solid, f, p, outer, uv, seed + i); }
        if (p.outline && p.kind === 'wall' && inside) face(inner, f, p, p.half[2], 1, inward, uv);
        break;
      }
      case 'window': case 'door':
        if (scorched.has(p.supports[0])) break;
        if (level === 0 && army && kicked(c, i, p, style, flags, army)) { brokenDoor(solid, f, p, id('door'), id('frame'), seed + i); break; }
        if (level === 0) { filler(solid, glass, f, p, style, id('frame'), id('door'), seed); break; }
        {
          // One flat pane or door set just proud of the uncut wall, on a frame-coloured border.
          const [w, h] = p.half, wall = panels[p.supports[0]], z = -(wall?.half[2] ?? 0.1) - 0.02, opaque = ['panelDoor', 'metalDoor', 'garageDoor', 'rollDoor'].includes(style), b = opaque ? 0 : 0.05;
          const quad = (s: MeshSink, look: Look, d: number, at: number) => polygon(s, f, [[w - d, -h + d, at], [-w + d, -h + d, at], [-w + d, h - d, at], [w - d, h - d, at]], [0, 0, -1], look, [[-w + d, d], [w - d, d], [w - d, 2 * h - d], [-w + d, 2 * h - d]]);
          quad(solid, opaque ? id('door') : id('frame'), 0, z);
          if (!opaque) quad(glass, paneLook(-w + b, b, w - b, 2 * h - b, style === 'storefront' || style === 'glassDoor', seed), b, z - 0.015);
        }
        break;
      case 'floor': {
        const outdoors = c.meta[i * 4] === skinOf('base'), ground = p.storey === 0;
        if (outdoors) flat(solid, solid, f, p, outer, inward, outer, uv, true);
        else if (inside) { flat(inner, ground ? null : inner, f, p, outer, inward, outer, uv, false); if (level === 0 && p.storey < Math.max(top, 1)) furnish(inner, f, p, c, i); }
        if (ground && !outdoors) flat(solid, null, f, { ...p, opening: null }, outer, inward, id('base'), uv, true);
        break;
      }
      case 'roof': flat(solid, level === 0 || (flags & PanelFlag.eave) ? solid : null, f, p, outer, inward, id('trim'), uv, true); break;
      case 'stair': {
        if (!inside) break;
        const run = p.half[2] * Math.cos(p.pitch), rise = p.half[2] * Math.sin(p.pitch), steps = Math.max(3, Math.round((2 * rise) / 0.18)), upright = new Frame(f.origin, p.yaw);
        for (let s = 0; s < steps; s++) { const z = run - (2 * run * s) / steps, y = -rise + (2 * rise * (s + 1)) / steps; box(inner, upright, [-p.half[0], y - 0.22, z - (2 * run) / steps - 0.02], [p.half[0], y, z], outer); }
        break;
      }
      case 'column': if (hidden && !inside) break; if (!parts[i].some((k) => PARTS[c.look.parts[k][0]] === 'lattice')) column(out, f, p, outer, level); break;
      case 'rail': if (!parts[i].some((k) => ['lattice', 'netting', 'fence', 'yard'].includes(PARTS[c.look.parts[k][0]]))) rail(solid, f, p, outer, level === 0); break;
    }
    if (gaps && ['wall', 'floor', 'roof', 'parapet', 'partition'].includes(p.kind)) wound(solid, f, Frame.of(p), p, gaps, p.kind === 'floor' && p.storey === 0 ? id('base') : outer, inward, c.look.seed + i * 131);
    if (army?.level) dress(solid, f, p, i, style, flags, c, army, { first: firsts.has(i), last: lasts.has(i) });
    for (const k of parts[i]) addPart(solid, glass, f, p, c.look.parts[k], c, level);
  });
  const n = panels.length;
  return { solid: solid.finish(n), glass: glass.finish(n), inside: inner.finish(n) };
}

function column(sink: MeshSink, f: Frame, p: Panel, look: Look, level: number) {
  const [x, y, z] = p.half;
  box(sink, f, [-x, -y, -z], [x, y, z], look, { skip: ['y0'], turn: true });
  if (level || p.build !== 'woodPost') return;
  box(sink, f, [-x - 0.03, -y, -z - 0.03], [x + 0.03, -y + 0.14, z + 0.03], look);
  box(sink, f, [-x - 0.03, y - 0.1, -z - 0.03], [x + 0.03, y, z + 0.03], look);
}

/** Walls, roofs and dark window openings only, with neighbouring panels joined. For the skyline. */
export function buildFar(c: Context): { solid: MeshData; glass: MeshData } {
  const solid = new MeshSink(), glass = new MeshSink(), { panels } = c.building;
  const rows = new Map<string, { p: Panel; look: Look; from: number; to: number; low: number; high: number }[]>();
  panels.forEach((p, i) => {
    const flags = c.meta[i * 4 + 3], look = c.skins[c.meta[i * 4]] ?? NONE;
    if (flags & PanelFlag.indoors) return;
    if ((p.kind === 'wall' && !p.outline) || p.kind === 'parapet') {
      const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), dx = p.center[0] - c.origin[0], dz = p.center[2] - c.origin[2], along = dx * cy - dz * sy, off = dx * sy + dz * cy - p.half[2];
      const key = `${Math.round(p.yaw * 100)},${Math.round(off * 10)},${c.meta[i * 4]}`, list = rows.get(key), y = p.center[1] - c.origin[1];
      const item = { p, look, from: along - p.half[0], to: along + p.half[0], low: y - p.half[1], high: y + p.half[1] };
      if (list) list.push(item); else rows.set(key, [item]);
    } else if (p.kind === 'roof' || (p.kind === 'wall' && p.outline)) {
      const f = local(c, p), uv = textureOrigin(c, p);
      if (p.kind === 'roof') flat(solid, null, f, p, look, look, look, uv, false); else face(solid, f, p, -p.half[2], -1, look, uv);
    } else if (p.kind === 'window') {
      const [w, h] = p.half, f = local(c, p), z = -(panels[p.supports[0]]?.half[2] ?? 0.1) - 0.05;
      polygon(glass, f, [[w, -h, z], [-w, -h, z], [-w, h, z], [w, h, z]], [0, 0, -1], paneLook(-w, 0, w, 2 * h, OPENINGS[c.meta[i * 4 + 2]] === 'storefront', (c.look.seed + i * 37) & 255), [[-w, 0], [w, 0], [w, 2 * h], [-w, 2 * h]]);
    } else if (p.kind === 'column' && p.half[1] > 1.5) column(solid, local(c, p), p, look, 1);
  });
  for (const list of rows.values()) {
    // Join along the wall first, then stack rows that share the same ends.
    list.sort((a, b) => a.low - b.low || a.from - b.from);
    const runs: typeof list = [];
    for (const item of list) {
      const last = runs[runs.length - 1];
      if (last && Math.abs(last.low - item.low) < 0.02 && Math.abs(last.high - item.high) < 0.02 && Math.abs(last.to - item.from) < 0.05) last.to = item.to; else runs.push({ ...item });
    }
    const stacks: typeof list = [];
    for (const run of runs) {
      const under = stacks.find((s) => Math.abs(s.from - run.from) < 0.05 && Math.abs(s.to - run.to) < 0.05 && Math.abs(s.high - run.low) < 0.05);
      if (under) under.high = run.high; else stacks.push(run);
    }
    for (const s of stacks) {
      const { p } = s, cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), mid = (s.from + s.to) / 2, off = (p.center[0] - c.origin[0]) * sy + (p.center[2] - c.origin[2]) * cy;
      const joined: Panel = { ...p, opening: null, half: [(s.to - s.from) / 2, (s.high - s.low) / 2, p.half[2]], center: [c.origin[0] + mid * cy + off * sy, c.origin[1] + (s.low + s.high) / 2, c.origin[2] - mid * sy + off * cy] };
      face(solid, local(c, joined), joined, -p.half[2], -1, s.look, textureOrigin(c, joined));
      if (p.kind === 'parapet') face(solid, local(c, joined), joined, p.half[2], 1, s.look, textureOrigin(c, joined));
    }
  }
  return { solid: solid.finish(), glass: glass.finish() };
}
