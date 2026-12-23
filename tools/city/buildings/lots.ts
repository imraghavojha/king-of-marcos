import type { BuildId, Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { FENCES, FENCE_SIZE, YARD, YARD_IDS, type FenceId, type YardId } from '../../../src/client/world/buildings/yard-list.ts';
import type { PartKind, SkinId } from '../../../src/client/world/buildings/look.ts';
import { makePanel } from './builds.ts';
import type { Point, Plan } from './footprint.ts';
import type { Site } from './grammar.ts';
import { chooseShare, type FenceKind, type Household, type Profile } from './places.ts';
import type { Family } from './style.ts';

// The ground a building owns: its boundary, its gates and what people leave outside. There are no parcel lines in the
// survey, so a lot reaches halfway to the next building, to the edge of the street, and never over anything paved.

export interface LotSink {
  add(panel: Panel, skin: SkinId): number;
  part(kind: PartKind, panel: number, at: Vec3, size: Vec3, skin: SkinId, text?: string): void;
}
interface Door { u: number; v: number; du: number; dv: number }
export interface LotInput {
  plan: Plan; family: Family; profile: Profile; site: Site; id: number; storeys: number; floorY: number; street: Point; doors: { front: Door | null; back: Door | null }; plot: number; porchDeep: number;
}

const SOFT = new Set(['grass', 'dirt', 'mud', 'foliage', 'limestone', 'snow']);
const HOMES = new Set<Family>(['bungalow', 'victorian', 'ranch', 'suburban', 'duplex', 'trailer']);

export function addLot(k: LotSink, input: LotInput, r: () => number): void {
  const { plan, family, profile, site, id, street, doors, floorY } = input;
  const home = HOMES.has(family), household: Household = home ? (family === 'trailer' ? 'rural' : chooseShare(r, profile.households)) : ['warehouse', 'shed'].includes(family) ? 'service' : ['strip', 'downtown', 'fastFood', 'fuel', 'bigBox'].includes(family) ? 'shop' : family === 'garden' || family === 'midrise' ? 'student' : 'office';
  if (['canopy', 'crane', 'site', 'deck', 'shed'].includes(family)) return;
  const c = Math.cos(plan.yaw), s = Math.sin(plan.yaw), world = (u: number, v: number): Point => [plan.origin[0] + u * c + v * s, plan.origin[1] - u * s + v * c];
  const us = plan.rings[0].map((p) => p[0]), vs = plan.rings[0].map((p) => p[1]), low: Point = [Math.min(...us), Math.min(...vs)], high: Point = [Math.max(...us), Math.max(...vs)];

  /** 0 left, 1 right, 2 near -v, 3 near +v. The front is the side the street lies on. */
  const facing = Math.abs(street[0]) > Math.abs(street[1]) ? (street[0] < 0 ? 0 : 1) : street[1] < 0 ? 2 : 3, back = facing ^ 1;
  const reach = [0, 0, 0, 0], neighbour = [-1, -1, -1, -1];
  for (let side = 0; side < 4; side++) {
    const across = side < 2 ? 0 : 1, sign = side % 2 ? 1 : -1, edge = side % 2 ? high[across] : low[across], other = 1 - across, most = side === facing ? 15 : side === back ? 15 : 9;
    let d = 0.6;
    scan: for (; d < most; d += 0.6) for (let i = 0; i <= 6; i++) {
      const along = low[other] + ((high[other] - low[other]) * i) / 6, at = edge + sign * d, [x, z] = across ? world(along, at) : world(at, along);
      const hit = site.owner(x, z);
      if (hit >= 0 && hit !== id) { neighbour[side] = hit; break scan; }
      if (site.roadGap(x, z) < 2.4) break scan;
    }
    reach[side] = neighbour[side] >= 0 ? d / 2 : Math.max(d - 0.7, 0);
  }
  const lot = { u0: low[0] - reach[0], u1: high[0] + reach[1], v0: low[1] - reach[2], v1: high[1] + reach[3] };
  const free = (u: number, v: number, soft: boolean) => {
    const [x, z] = world(u, v);
    return site.owner(x, z) < 0 && !site.keepClear(x, z) && site.roadGap(x, z) > 1.2 && (!soft || SOFT.has(site.surface(x, z)));
  };
  const height = (u: number, v: number) => { const [x, z] = world(u, v); return site.ground(x, z); };

  const fence = (kind: FenceId, a: Point, b: Point, gate: Point | null) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(long / (kind === 'dryStone' ? 2 : 2.4))), [tall, half, surface, health] = FENCE_SIZE[kind], du = (b[0] - a[0]) / long, dv = (b[1] - a[1]) / long;
    const yaw = Math.atan2(-dv, du), step = long / n, builds: Record<FenceId, BuildId> = { chainLink: 'railing', picket: 'woodPost', cedar: 'woodPost', dryStone: 'limestone', iron: 'railing' };
    // A post in every few has rotted or been hit. Those pieces are simply missing.
    const worn = kind === 'dryStone' ? 0.04 : 0.025 + r() * 0.05;
    for (let i = 0; i < n; i++) {
      const u = a[0] + du * step * (i + 0.5), v = a[1] + dv * step * (i + 0.5);
      if (r() < worn) continue;
      if (![-0.5, 0, 0.5].every((t) => free(u + du * step * t, v + dv * step * t, true))) continue;
      const passage = gate !== null && Math.abs((gate[0] - u) * du + (gate[1] - v) * dv) < step / 2 + 0.05;
      const h0 = height(u - (du * step) / 2, v - (dv * step) / 2), h1 = height(u + (du * step) / 2, v + (dv * step) / 2);
      if (Math.abs(h0 - h1) > 0.8) continue;
      const bottom = Math.min(h0, h1) - 0.06, top = (h0 + h1) / 2 + tall, middle = (bottom + top) / 2, h = (top - bottom) / 2;
      let w = step / 2, at: Point = [u, v], turn = yaw;
      if (passage) {
        // The gate stands open: half a panel, swung in on its post.
        if (kind === 'dryStone') continue;
        const swing = 1.05 + r() * 0.4;
        w = 0.5; turn = yaw + swing;
        at = [u - (du * step) / 2 + Math.cos(turn) * w, v - (dv * step) / 2 - Math.sin(turn) * w];
      }
      const [x, z] = world(...at);
      // Bullets and arrows pass through wire and bars; a person has to climb over.
      const open: Panel['opening'] = kind === 'chainLink' || kind === 'iron' ? [-w + 0.06, -h + 0.08, w - 0.06, h - 0.07] : null;
      const panel = makePanel({ kind: 'rail', build: builds[kind], surface, center: [x, middle, z], half: [w, h, half], yaw: plan.yaw + turn, health: Math.round((health * w) / 1.2), mass: Math.round((kind === 'dryStone' ? 900 : 24) * w), need: 0, opening: open });
      k.part('fence', k.add(panel, 'trim'), [0, 0, 0], [FENCES.indexOf(kind), passage ? 1 : 0, i % 2], 'trim');
    }
  };
  const corner = (side: number, end: 0 | 1): Point => (side === 0 ? [lot.u0, end ? lot.v0 : lot.v1] : side === 1 ? [lot.u1, end ? lot.v1 : lot.v0] : side === 2 ? [end ? lot.u1 : lot.u0, lot.v0] : [end ? lot.u0 : lot.u1, lot.v1]);

  // Boundaries. A shared line belongs to the building with the lower number, so it is never built twice.
  if (input.plot < 900 && Math.min(...reach) > 0.7) {
    const pick = (list: readonly [FenceKind, number][]) => (home || household === 'office' ? chooseShare(r, list) : r() < 0.55 ? 'none' : 'chainLink');
    const street1 = pick(profile.front), rear = household === 'shop' || household === 'service' ? (r() < 0.5 ? 'chainLink' : 'none') : pick(profile.back);
    const mine = (side: number) => neighbour[side] < 0 || neighbour[side] > id || !site.hasLot(neighbour[side]), door = doors.front;
    if (street1 !== 'none') fence(street1, corner(facing, 0), corner(facing, 1), door ? (facing < 2 ? [corner(facing, 0)[0], door.v] : [door.u, corner(facing, 0)[1]]) : null);
    if (rear !== 'none') {
      if (mine(back)) fence(rear, corner(back, 0), corner(back, 1), null);
      for (const side of [0, 1, 2, 3]) {
        if (side === facing || side === back || !mine(side)) continue;
        // Side fences run from the back of the lot to just behind the house front, then return to the wall.
        const a = corner(side, 0), b = corner(side, 1), axis = side < 2 ? 1 : 0, frontAt = facing % 2 ? high[axis] - 1.4 : low[axis] + 1.4, backAt = back % 2 ? (axis ? lot.v1 : lot.u1) : axis ? lot.v0 : lot.u0;
        const from: Point = axis ? [a[0], backAt] : [backAt, a[1]], to: Point = axis ? [a[0], frontAt] : [frontAt, a[1]];
        void b;
        fence(rear, from, to, null);
        const wall = side % 2 ? high[1 - axis] : low[1 - axis], end: Point = axis ? [wall, frontAt] : [frontAt, wall];
        if (Math.hypot(end[0] - to[0], end[1] - to[1]) > 1.6) fence(rear, to, end, [(to[0] + end[0]) / 2, (to[1] + end[1]) / 2]);
      }
      if (street1 !== 'none') void 0;
    }
  }

  /** Puts one thing down, if there is room for all of it. `turn` is in plan space. */
  const taken: { u: number; v: number; r: number }[] = [];
  const put = (what: YardId, u: number, v: number, turn: number, on: 'soil' | 'any' | number = 'any'): boolean => {
    const [w, h, d, surface, health] = YARD[what], size = Math.hypot(w, d) / 2, co = Math.cos(turn), si = Math.sin(turn);
    if (taken.some((t) => Math.hypot(t.u - u, t.v - v) < t.r + size * 0.8)) return false;
    if (typeof on === 'number') { const [x, z] = world(u, v); if (site.roadGap(x, z) < 0.6 || site.keepClear(x, z)) return false; }
    if (typeof on !== 'number') for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) if (!free(u + (a * w * co) / 2 + (b * d * si) / 2, v - (a * w * si) / 2 + (b * d * co) / 2, on === 'soil')) return false;
    const y = typeof on === 'number' ? on : Math.min(height(u - (w * co) / 2, v + (w * si) / 2), height(u + (w * co) / 2, v - (w * si) / 2), height(u, v)) - 0.02, [x, z] = world(u, v);
    const panel = makePanel({ kind: 'rail', build: surface === 'metal' ? 'metalDoor' : 'woodPost', surface, center: [x, y + h / 2, z], half: [w / 2, h / 2, d / 2], yaw: plan.yaw + turn, health, mass: Math.round(w * h * d * 160), need: 0 });
    panel.furnishing = true;
    k.part('yard', k.add(panel, 'trim'), [0, 0, 0], [YARD_IDS.indexOf(what), Math.floor(r() * 256), 0], 'trim');
    taken.push({ u, v, r: size });
    return true;
  };
  /** A spot along a wall of the house, `off` metres out from it. */
  const beside = (side: number, t: number, off: number): { u: number; v: number; turn: number } => {
    const axis = side < 2 ? 1 : 0, along = low[axis] + (high[axis] - low[axis]) * t, out = side % 2 ? high[1 - axis] + off : low[1 - axis] - off;
    return { u: axis ? out : along, v: axis ? along : out, turn: [Math.PI / 2, -Math.PI / 2, 0, Math.PI][side] };
  };
  const wall = (what: YardId, side: number, off = 0.12, on: 'soil' | 'any' = 'any') => { for (let i = 0; i < 4; i++) { const at = beside(side, 0.1 + r() * 0.8, off + YARD[what][2] / 2); if (put(what, at.u, at.v, at.turn, on)) return true; } return false; };
  const yard = (what: YardId, side: number, on: 'soil' | 'any' = 'soil') => {
    for (let i = 0; i < 5; i++) { const at = beside(side, 0.08 + r() * 0.84, 1 + r() * Math.max(reach[side] - 2.2, 0.5)); if (reach[side] > 2.2 && put(what, at.u, at.v, at.turn + (r() - 0.5) * 1.4, on)) return true; }
    return false;
  };
  const sides = [0, 1, 2, 3].filter((n) => n !== facing && n !== back), aside = sides[reach[sides[0]] > reach[sides[1]] ? 0 : 1], chance = (p: number) => r() < p;

  // On the porch, beside the door.
  const door = doors.front, porch = (what: YardId, x: number, out: number) => {
    if (!door || input.porchDeep < 1) return;
    put(what, door.u + door.du * x + door.dv * out, door.v + door.dv * x - door.du * out, Math.atan2(-door.dv, door.du), floorY - 0.04);
  };
  if (home) {
    const pick: YardId[] = household === 'student' ? ['couch', 'bikes', 'cooler', 'chairs', 'bin', 'couch'] : household === 'old' ? ['chairs', 'planter', 'bench', 'planter'] : household === 'rural' ? ['cooler', 'chairs', 'tyres', 'woodpile'] : ['bench', 'planter', 'chairs', 'bikes'];
    for (const side of [-1, 1]) if (chance(0.72)) porch(pick[Math.floor(r() * pick.length)], side * (1.35 + r() * 0.5), Math.min(input.porchDeep * 0.45, 0.8));
    if (chance(household === 'student' ? 0.5 : 0.2)) porch('planter', 0.85, 0.35);
    // Round the walls.
    wall('bin', chance(0.6) ? aside : back); if (chance(0.75)) wall('recycling', aside);
    if (chance(0.8)) wall('mailbox', facing, Math.max(reach[facing] - 0.9, 0.5), 'soil');
    const things: [YardId, 'wall' | 'yard', number, number][] = household === 'student'
      ? [['kayak', 'wall', aside, 0.42], ['grill', 'wall', back, 0.6], ['ponger', 'yard', back, 0.34], ['bikes', 'wall', aside, 0.5], ['couch', 'yard', back, 0.24], ['firepit', 'yard', back, 0.3], ['cornhole', 'yard', facing, 0.18], ['chairs', 'yard', facing, 0.3], ['cooler', 'yard', back, 0.3], ['rentSign', 'yard', facing, 0.3], ['tyres', 'wall', aside, 0.14], ['ladder', 'wall', back, 0.12]]
      : household === 'old'
        ? [['planter', 'wall', facing, 0.8], ['planter', 'wall', facing, 0.5], ['bench', 'yard', facing, 0.35], ['woodpile', 'wall', aside, 0.4], ['toolShed', 'yard', back, 0.45], ['washing', 'yard', back, 0.3], ['cactus', 'yard', facing, 0.5], ['chairs', 'yard', back, 0.4], ['reindeer', 'yard', facing, 0.34], ['ladder', 'wall', aside, 0.15], ['mower', 'wall', back, 0.25]]
        : household === 'rural'
          ? [['propane', 'yard', back, 0.62], ['boat', 'yard', aside, 0.26], ['tyres', 'yard', back, 0.4], ['woodpile', 'wall', aside, 0.5], ['toolShed', 'yard', back, 0.5], ['washing', 'yard', back, 0.35], ['doghouse', 'yard', back, 0.35], ['kayak', 'wall', back, 0.3], ['mower', 'wall', aside, 0.35], ['pallets', 'yard', back, 0.3], ['grill', 'wall', facing, 0.3], ['chairs', 'yard', facing, 0.35]]
          : [['swing', 'yard', back, 0.36], ['trampoline', 'yard', back, 0.3], ['slide', 'yard', back, 0.24], ['grill', 'wall', back, 0.6], ['toolShed', 'yard', back, 0.35], ['doghouse', 'yard', back, 0.2], ['reindeer', 'yard', facing, 0.3], ['reindeer', 'yard', facing, 0.14], ['inflatable', 'yard', facing, 0.24], ['bikes', 'wall', aside, 0.3], ['planter', 'wall', facing, 0.5], ['picnic', 'yard', back, 0.3], ['mower', 'wall', aside, 0.2]];
    for (const [what, how, side, p] of things) if (chance(p)) { if (how === 'wall') wall(what, side); else yard(what, side); }
  } else if (household === 'shop' || household === 'service') {
    const n = input.plot > 500 ? 2 : 1;
    for (let i = 0; i < n; i++) if (chance(0.85)) wall('dumpster', chance(0.75) ? back : aside, 0.5);
    for (const [what, side, p] of [['pallets', back, 0.75], ['pallets', aside, 0.35], ['crates', back, 0.7], ['bin', back, 0.6], ['greaseBin', back, ['fastFood', 'downtown'].includes(family) ? 0.6 : 0.15], ['ladder', aside, 0.2], ['transformer', aside, 0.35], ['tyres', aside, household === 'service' ? 0.55 : 0.08], ['freezer', facing, family === 'fuel' || family === 'strip' ? 0.35 : 0.05], ['rack', facing, 0.3], ['newsBox', facing, 0.3], ['planter', facing, 0.5], ['bench', facing, 0.3], ['picnic', facing, family === 'fastFood' || family === 'downtown' ? 0.3 : 0.06]] as [YardId, number, number][]) if (chance(p)) wall(what, side, side === facing ? 0.35 : 0.15);
  } else {
    if (chance(0.7)) wall('dumpster', back, 1); if (chance(0.6)) wall('transformer', aside, 1.2);
    for (const [what, side, p] of [['rack', facing, 0.5], ['bench', facing, 0.45], ['planter', facing, 0.6], ['planter', facing, 0.4], ['bin', aside, 0.5], ['recycling', aside, 0.4]] as [YardId, number, number][]) if (chance(p)) wall(what, side, 0.4);
    if (household === 'student') for (const [what, side, p] of [['bikes', facing, 0.8], ['bikes', back, 0.7], ['grill', back, 0.6], ['picnic', back, 0.6], ['dumpster', aside, 0.6], ['kayak', back, 0.3], ['couch', aside, 0.35], ['pallets', aside, 0.2]] as [YardId, number, number][]) if (chance(p)) wall(what, side, 0.5);
    if (household === 'office' && chance(0.3)) yard('rentSign', facing);
  }
  void height;
}
