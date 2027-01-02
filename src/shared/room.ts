import { moves } from './room-moves.ts';
import packed from './packed-rooms.json' with { type: 'json' };
import fixtures from './room-fixtures.json' with { type: 'json' };
import hung from './hung.json' with { type: 'json' };
import { readLooks, skinOf, type BuildingLook } from './building-look.ts';
import type { CompiledBuilding, Furniture, Panel } from './city.ts';
import type { Vec3 } from './types.ts';

const ROOMS: Record<string, readonly string[]> = {
  home: ['sofa', 'bed', 'table', 'kitchen', 'shelves', 'bed', 'desk'],
  motel: ['bed', 'bed', 'desk'],
  shop: ['goods', 'goods', 'goods', 'counter'],
  diner: ['booth', 'booth', 'table', 'counter'],
  office: ['desk', 'desk', 'shelves', 'table'],
  school: ['seats', 'desk', 'shelves', 'seats'],
  church: ['pews'],
  store: ['crates', 'crates', 'shelves'],
  none: [],
};
const USE: Record<string, keyof typeof ROOMS> = {
  bungalow: 'home',
  victorian: 'home',
  ranch: 'home',
  suburban: 'home',
  trailer: 'home',
  duplex: 'home',
  garden: 'home',
  midrise: 'home',
  motel: 'motel',
  bigBox: 'shop',
  strip: 'shop',
  downtown: 'diner',
  fastFood: 'diner',
  fuel: 'shop',
  office: 'office',
  campusStone: 'school',
  campusBrick: 'school',
  church: 'church',
  warehouse: 'store',
  shed: 'store',
};

// Preserve the sequence, including the draws for placement, for the colours and crate sizes that follow it.
export function room(p: Panel, look: BuildingLook, id: number, building?: number) {
  const pieces = ROOMS[USE[look.family] ?? 'none'],
    [w, h, d] = p.half;
  // Leave stair landings, small corners and about a third of the floor empty.
  if (!pieces.length || p.opening || p.outline || Math.min(w, d) < 1.25) return;
  let state = Math.imul(look.seed ^ (id * 2654435761), 1597334677) >>> 0;
  const pick = (n: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state >>> 8) % n;
  };
  if (pick(10) < 3) return;
  const name = pieces[pick(pieces.length)],
    turn = (w >= d ? 0 : 1) + 2 * pick(2),
    yaw = (turn * Math.PI) / 2;
  let x = (pick(5) - 2) * 0.08,
    z = (pick(5) - 2) * 0.08;
  const plan = building === undefined ? undefined : moves[building];
  const move = plan?.seed === look.seed && plan.changes.find((row) => row[0] === id);
  if (move) {
    const [, , dx, dz] = move,
      c = Math.cos(p.yaw),
      s = Math.sin(p.yaw);
    if (dx === undefined) return;
    x += dx * c - dz * s;
    z += dx * s + dz * c;
  }
  return { name, yaw: p.yaw + yaw, x, z, pick };
}

/** Metres in the axes of PIECES in client/world/buildings/furniture.ts.
 * Separate backs, chair rows and upper cupboards so the lens can pass through the spaces between. */
export function roomHulls(p: Panel, piece: NonNullable<ReturnType<typeof room>>) {
  const { x, z, yaw, name, pick } = piece,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const a = Math.cos(p.yaw),
    b = Math.sin(p.yaw),
    h = p.half[1],
    v = h * Math.sin(p.pitch) + z * Math.cos(p.pitch);
  const X = p.center[0] + x * a + v * b,
    Y = p.center[1] + h * Math.cos(p.pitch) - z * Math.sin(p.pitch),
    Z = p.center[2] - x * b + v * a;
  const hulls: Furniture[] = [];
  function box(u: number, d: number, width: number, depth: number, top: number, bottom = 0, surface: Furniture['surface'] = 'wood') {
    const center: Vec3 = [X + u * c + d * s, Y + (top + bottom) / 2, Z - u * s + d * c];
    hulls.push({ center, half: [width / 2, (top - bottom) / 2, depth / 2], yaw, surface });
  }
  const chair = (u: number, d: number, side: number) => {
    box(u, d, 0.44, 0.44, 0.48);
    box(u, d + side * 0.2, 0.44, 0.04, 0.92, 0.48);
  };
  switch (name) {
    case 'sofa':
      box(0, 0, 2.2, 0.9, 0.54, 0.1, 'cloth');
      box(0, 0.335, 2, 0.23, 0.86, 0.54, 'cloth');
      box(0, -1.1, 1, 0.5, 0.4);
      break;
    case 'bed':
      box(0, 0, 1.56, 2.04, 0.6, 0.12, 'cloth');
      box(0, 1.05, 1.6, 0.06, 1.05);
      box(1.175, 0.85, 0.45, 0.4, 0.55);
      break;
    case 'table':
      box(0, 0, 1.5, 0.9, 0.75);
      for (const u of [-0.4, 0.4]) for (const side of [-1, 1]) chair(u, side * 0.7, side);
      break;
    case 'desk':
      box(0, 0, 1.5, 0.7, 0.74);
      box(0, 0.065, 0.6, 0.03, 1.2, 0.86, 'metal');
      box(0, -0.75, 0.48, 0.48, 0.52);
      box(0, -0.99, 0.44, 0.06, 1, 0.55);
      break;
    case 'shelves':
      box(0, -0.01, 1.83, 0.3, 1.9);
      break;
    case 'goods':
      box(0, 0, 2.66, 0.9, 1.7, 0, 'metal');
      break;
    case 'booth':
      box(0, 0, 1.2, 0.8, 0.76);
      for (const side of [-1, 1]) {
        box(0, side * 0.95, 1.2, 0.5, 0.45, 0, 'cloth');
        box(0, side * 1.16, 1.2, 0.1, 1.1, 0.45, 'cloth');
      }
      break;
    case 'counter':
      box(0, 0, 3.1, 0.8, 1.03);
      box(0.675, -0.025, 0.35, 0.35, 1.28, 1.03);
      break;
    case 'kitchen':
      box(0, 0.285, 3.04, 0.63, 0.92);
      box(-0.4, 0.44, 2.2, 0.32, 2.1, 1.45);
      box(1.15, 0.26, 0.7, 0.68, 1.75, 0, 'metal');
      break;
    case 'pews':
      for (const d of [-0.9, 0.3]) {
        box(0, d + 0.21, 3, 0.42, 0.45);
        box(0, d + 0.425, 3, 0.05, 0.95, 0.45);
      }
      break;
    case 'crates':
      for (let i = 0; i < 5; i++) {
        const size = 0.52 + pick(3) * 0.08,
          bottom = i > 2 ? 0.62 : 0;
        box(((i % 3) - 1) * 0.75, 0, size, size, bottom + 0.6, bottom);
      }
      break;
    case 'seats':
      for (const d of [-0.9, 0, 0.9]) for (const u of [-0.6, 0, 0.6]) chair(u, d, 1);
      break;
    default:
      throw Error('Missing furniture shape for ' + name);
  }
  return hulls;
}

export function furnishRooms(buildings: CompiledBuilding[], extra: Uint8Array, count: number) {
  // Standalone .panels and old tools can carry unrelated opaque bytes.
  if (extra.length < 4 || new DataView(extra.buffer, extra.byteOffset, 4).getUint32(0, true) + 4 + count * 4 !== extra.length) return;
  const { looks, panels } = readLooks(extra);
  let first = 0;
  for (const [j, b] of buildings.entries()) {
    const look = looks[j],
      start = first;
    first += b.panels.length;
    if (look.hero) {
      furnishPacked(b, look);
      continue;
    }
    const top = Math.max(1, ...b.panels.map((p) => (p.kind === 'roof' ? p.storey : 0)));
    for (const [id, p] of b.panels.entries()) {
      if (p.kind !== 'floor' || p.storey >= top || panels[4 * (start + id)] === skinOf('base')) continue;
      const piece = room(p, look, id, b.id);
      if (piece) (p.furniture ??= []).push(...roomHulls(p, piece));
    }
  }
}

type Sites = Record<number, { name: string; panels: number; rows: (number | string)[][] }>;
/** room-fixtures.json: generated by tools/furniture/catalogue.mjs from the same live props as the picture.
 * hung.json: what a named building draws past its own walls, piers and lockers, by tools/furniture/reach.mjs.
 * The building and panel count must match, as in arba-props/sites.mjs. */
export function furnishSites(buildings: CompiledBuilding[]) {
  for (const b of buildings) {
    // The five library stools are tubes on the coffee slats, not on the bar.
    // In alkek/model.py the slats are at (-13,16), stools at (-14.7,19..27).
    if (b.id === 26 && b.name === 'Albert B. Alkek Library') {
      const p = b.panels[2287];
      if (p && Math.abs(p.half[0] - 2.35) < 0.001)
        for (let d = 3; d <= 11; d += 2) {
          const {
              yaw,
              center: [x, y, z],
            } = p,
            c = Math.cos(yaw),
            s = Math.sin(yaw);
          (p.furniture ??= []).push({
            center: [x - 1.7 * c - d * s, y - p.half[1] + 0.4, z + 1.7 * s - d * c],
            half: [0.265, 0.4, 0.265],
            yaw,
            surface: 'metal',
          });
        }
    }
    // strip-tapo/model.py packs a 16 cm pallet alone. stores.py adds flour
    // above five rows of cases on 224, oil above four on 225 and 226.
    if (b.id === 1965)
      for (const id of [224, 225, 226]) {
        const p = b.panels[id];
        if (!p || Math.abs(p.half[0] - 0.54) > 0.001 || Math.abs(p.half[1] - 0.08) > 0.001) continue;
        const [x, y, z] = p.center,
          bottom = y + p.half[1],
          top = y - p.half[1] + (id === 224 ? 3.225 : 2.26);
        (p.furniture ??= []).push({ center: [x, (bottom + top) / 2, z], half: [0.535, (top - bottom) / 2, 0.49], yaw: p.yaw, surface: 'wood' });
      }
    for (const sites of [fixtures, hung] as unknown as Sites[]) {
      const site = sites[b.id];
      if (!site || b.name !== site.name || b.panels.length !== site.panels) continue;
      for (const row of site.rows) {
        const [id, surface, x, y, z, w, h, d, yaw] = row as [number, Furniture['surface'], ...number[]];
        (b.panels[id].furniture ??= []).push({ surface, center: [x, y, z], half: [w, h, d], yaw });
      }
    }
  }
}

// Rectangular tops and seats recovered from the packed interior triangles by tools/furniture/packed.mjs.
// The build fingerprint changes when the artist moves a chair or rebatches its parent mesh.
function furnishPacked(b: CompiledBuilding, look: BuildingLook) {
  const site = (packed as Record<string, { panels: number; build: string; also?: string; shapes: number[][]; rows: number[][] }>)[look.hero!];
  // `also`: the next build of the same house, looked through and with the same tops and seats. It may be put in place before or after this file.
  if (!site || !look.origin || (site.build !== look.build && site.also !== look.build) || site.panels !== b.panels.length) return;
  const [ox, oy, oz] = look.origin;
  const plan = moves[b.id];
  for (const [i, [id, shape, u, v, w, angle]] of site.rows.entries()) {
    const move = plan?.seed === look.build ? plan.changes.find((row) => row[1] === i) : undefined;
    if (move && move.length === 10) continue;
    const [a, h, d, axis, edge, top] = site.shapes[shape],
      yaw = angle / 10000;
    const x = ox + u / 1000 + (move?.[10] ?? 0),
      y = oy + v / 1000,
      z = oz + w / 1000 + (move?.[11] ?? 0);
    const list = (b.panels[id].furniture ??= []);
    if ((b.id === 106 || b.id === 794) && !beforeSeats.has(b.panels[id])) beforeSeats.set(b.panels[id], list.length);
    list.push({ center: [x, y, z], half: [a / 1000, h / 1000, d / 1000], yaw, surface: 'wood' });
    if (axis === undefined) continue;
    const turn = axis === 0 ? yaw + Math.PI / 2 : yaw;
    list.push({
      center: [x + (Math.sin(turn) * edge) / 1000, y + top / 2000, z + (Math.cos(turn) * edge) / 1000],
      half: [(axis === 0 ? d : a) / 1000, (top - 2 * h) / 2000, 0.04],
      yaw: turn,
      surface: 'wood',
    });
  }
}

// These seats are already occupied. The audience has pose 'spectate' and the
// cake party switches between sitting and gesturing. Both count as standing
// in authority.ts while gesturing. Do not eject them on the first tick.
// Keep the packed panels and their other children, and all seats in other missions.
export function reserveSeats(buildings: CompiledBuilding[], mission: string) {
  const seats = mission === '08-command-performance' ? [106, 519, 523] : mission === '10-epiphany' ? [794, 141, 141] : undefined;
  if (!seats) return;
  const [id, first, last] = seats,
    b = buildings.find((b) => b.id === id);
  if (b)
    for (const p of b.panels.slice(first, last + 1)) {
      const original = beforeSeats.get(p);
      if (original !== undefined) p.furniture!.length = original;
    }
}
const beforeSeats = new WeakMap<Panel, number>();
