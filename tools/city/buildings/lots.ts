import type { BuildId, Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { FENCES, FENCE_SIZE, YARD, YARD_IDS, type FenceId, type YardId } from '../../../src/client/world/buildings/yard-list.ts';
import type { PartKind } from '../../../src/client/world/buildings/look.ts';
import { makePanel } from './builds.ts';
import type { Point, Plan } from './footprint.ts';
import type { Site } from './grammar.ts';
import type { Ink } from './porch.ts';
import type { Trade } from './trades.ts';
import { addForecourt, addPumps, type Ground } from './forecourt.ts';
import { addWorks, firmOf } from './works.ts';
import { chooseShare, type FenceKind, type Household, type Profile } from './places.ts';
import type { Family } from './style.ts';

// The ground a building owns: its boundary, its gates and what people leave outside. There are no parcel lines in the
// survey, so a lot reaches halfway to the next building, to the edge of the street, and never over anything paved.

export interface LotSink {
  add(panel: Panel, skin: Ink): number;
  part(kind: PartKind, panel: number, at: Vec3, size: Vec3, skin: Ink, text?: string): void;
  ink(layer: string, color: string, dirt?: number): number;
}
interface Door { u: number; v: number; du: number; dv: number }
export interface LotInput {
  plan: Plan; family: Family; profile: Profile; site: Site; id: number; storeys: number; floorY: number; street: Point; doors: { front: Door | null; back: Door | null }; plot: number; porchDeep: number;
  trade: Trade; garage: Door | null; use: string;
  /** The house of an estate that carries its sign, and the name on it. */
  first: boolean; text: string;
  /** Is there a floor of the house, or its porch, under this world point? */
  stands(x: number, z: number): boolean;
  /** World height of the lowest edge of the roof, and how far it hangs out over the wall. */
  eave: number; over: number;
  /** How much bare base shows under the house where the ground falls away. */
  bare: number;
  name: string;
  /** World points a step outside every door on the ground floor. */
  doorways: readonly Point[];
  /** Set for the roof over petrol pumps: where its islands are. */
  pumps: { islands: readonly { at: Point; half: number }[]; alongU: boolean; state: 'open' | 'long ago' | 'now' } | null;
}

/** What the plates in front of the old houses say. Trades only, so there is no name to change a letter in. */
const PRACTICES = ['LAW OFFICE', 'DENTIST', 'NOTARY', 'LAND SURVEYS', 'ACCOUNTANT', 'COUNSELING', 'TITLE COMPANY', 'FAMILY LAW', 'EYE CARE', 'BAIL BONDS', 'ARCHITECT', 'INSURANCE'];
const SOFT = new Set(['grass', 'dirt', 'mud', 'foliage', 'limestone', 'snow']);
const HOMES = new Set<Family>(['bungalow', 'victorian', 'ranch', 'suburban', 'duplex', 'trailer']);

/** The lot after everything on it has its place, for whoever wants to put down more. Coordinates are in the plan of the house. */
export interface Lot {
  household: Household; facing: number; reach: readonly number[]; toward: Point; across: number;
  put(what: YardId, u: number, v: number, turn: number): boolean;
  block(skin: Ink, u: number, v: number, half: Vec3, turn: number, o?: { y?: number; pitch?: number; surface?: Panel['surface']; health?: number }): number;
  ink(layer: string, color: string, dirt?: number): number;
  /** Somewhere on the lawn, thrown rather than set down. */
  strew(what: YardId): boolean;
  /** A free point on the lawn, and one at the edge of the road `t` of the way along the front. */
  spot(): Point | null;
  kerb(t: number, room: number): Point | null;
  planAt(x: number, z: number): Point;
  openAt(x: number, z: number): boolean;
  heightAt(x: number, z: number): number;
}

export function addLot(k: LotSink, input: LotInput, r: () => number): Lot | null {
  const { plan, family, profile, site, id, street, doors, floorY } = input;
  const home = HOMES.has(family), household: Household = home ? (family === 'trailer' ? 'rural' : chooseShare(r, profile.households)) : ['warehouse', 'shed'].includes(family) ? 'service' : ['strip', 'downtown', 'fastFood', 'fuel', 'bigBox'].includes(family) ? 'shop' : family === 'garden' || family === 'midrise' ? 'student' : 'office';
  if (['canopy', 'crane', 'site', 'deck', 'shed'].includes(family) && !input.pumps && !(family === 'shed' && input.plot > 200)) return null;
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
    const [x, z] = world(u, v), hit = site.owner(x, z);
    return (hit < 0 || (input.pumps !== null && hit === id)) && !site.keepClear(x, z) && site.roadGap(x, z) > 1.2 && (!soft || SOFT.has(site.surface(x, z)));
  };
  const height = (u: number, v: number) => { const [x, z] = world(u, v); return site.ground(x, z); };

  // Where the drive will go is settled first, so that no fence is built across it.
  const sides0 = [0, 1, 2, 3].filter((n) => n !== facing && n !== back), aside = sides0[reach[sides0[0]] > reach[sides0[1]] ? 0 : 1], gate0 = input.garage;
  const lane = !home || family === 'trailer' || r() >= profile.drive * (gate0 ? 1 : 0.6) ? null : (() => {
    const axis = facing < 2 ? 1 : 0, sideways = gate0 ? (axis ? Math.abs(gate0.dv) < 0.7 : Math.abs(gate0.du) < 0.7) : true;
    // `line` is the middle of the strip, measured along the front of the house.
    const line = gate0 && !sideways ? (axis ? gate0.v : gate0.u) : aside % 2 ? high[axis] + 1.75 : low[axis] - 1.75, edge = facing % 2 ? high[1 - axis] : low[1 - axis], sign = facing % 2 ? 1 : -1;
    if (sideways && reach[aside] <= 3.3) return null;
    return { axis, line, sideways, wide: gate0 && !sideways ? 2.45 : 1.45, start: (gate0 && !sideways ? (axis ? [gate0.u + sign * 0.16, line] : [line, gate0.v + sign * 0.16]) : axis ? [edge - (sideways ? sign * 3 : 0), line] : [line, edge - (sideways ? sign * 3 : 0)]) as Point };
  })();
  const onLane = (u: number, v: number, half: number) => lane !== null && Math.abs((lane.axis ? v : u) - lane.line) < lane.wide + half && (facing === 0 ? u < lane.start[0] : facing === 1 ? u > lane.start[0] : facing === 2 ? v < lane.start[1] : v > lane.start[1]);

  const planAt = (x: number, z: number): Point => { const dx = x - plan.origin[0], dz = z - plan.origin[1]; return [dx * c - dz * s, dx * s + dz * c]; };
  /** A step outside every door on the ground. Nothing is put down there, so that soldiers and neighbours get in and out. */
  const doorsteps = input.doorways.map((at) => planAt(...at)), atDoor = (u: number, v: number, room: number) => doorsteps.some(([a, b]) => Math.hypot(a - u, b - v) < room);
  /**
   * Does something of this size stand within a step of somebody else's wall? A lot does not know where the doors of the
   * house next door are, so it leaves that whole wall free.
   */
  const crowds = (u: number, v: number, w: number, d: number, turn: number) => {
    const co = Math.cos(turn), si = Math.sin(turn), n = Math.max(2, Math.ceil((w + 1.15) / 0.6));
    for (let i = 0; i <= n; i++) for (const e of [-1, 0, 1]) {
      const a = ((i * 2) / n - 1) * (w + 1.15), b = e * (d + 1.15), hit = site.owner(...world(u + a * co + b * si, v - a * si + b * co));
      if (hit >= 0 && hit !== id) return true;
    }
    return false;
  };
  const fence = (kind: FenceId, a: Point, b: Point, gate: Point | null) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(long / (kind === 'dryStone' ? 2.6 : 3.2))), [tall, half, surface, health] = FENCE_SIZE[kind], du = (b[0] - a[0]) / long, dv = (b[1] - a[1]) / long;
    const yaw = Math.atan2(-dv, du), step = long / n, builds: Record<FenceId, BuildId> = { chainLink: 'railing', picket: 'woodPost', cedar: 'woodPost', dryStone: 'limestone', iron: 'railing' };
    // A post in every few has rotted or been hit. Those pieces are simply missing.
    const worn = kind === 'dryStone' ? 0.04 : 0.025 + r() * 0.05;
    // Behind most houses somebody took a piece out years ago, because it was the short way to the next street.
    const short = gate === null && n > 3 && r() < 0.6 ? 1 + Math.floor(r() * (n - 2)) : -1;
    for (let i = 0; i < n; i++) {
      const u = a[0] + du * step * (i + 0.5), v = a[1] + dv * step * (i + 0.5);
      if (i === short || atDoor(u, v, step / 2 + 0.5) || onLane(u, v, (step / 2) * Math.abs(facing < 2 ? dv : du))) continue;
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
      if (passage && !free(at[0], at[1], false)) continue;
      if (crowds(at[0], at[1], w, half, turn)) continue;
      const [x, z] = world(...at);
      // Bullets and arrows pass through wire and bars; a person has to climb over.
      const open: Panel['opening'] = kind === 'chainLink' || kind === 'iron' ? [-w + 0.06, -h + 0.08, w - 0.06, h - 0.07] : null;
      const panel = makePanel({ kind: 'rail', build: builds[kind], surface, center: [x, middle, z], half: [w, h, half], yaw: plan.yaw + turn, health: Math.round((health * w) / 1.2), mass: Math.round((kind === 'dryStone' ? 900 : 24) * w), need: 0, opening: open });
      k.part('fence', k.add(panel, 'trim'), [0, 0, 0], [FENCES.indexOf(kind), passage ? 1 : 0, i % 2], 'trim');
    }
  };
  const corner = (side: number, end: 0 | 1): Point => (side === 0 ? [lot.u0, end ? lot.v0 : lot.v1] : side === 1 ? [lot.u1, end ? lot.v1 : lot.v0] : side === 2 ? [end ? lot.u1 : lot.u0, lot.v0] : [end ? lot.u0 : lot.u1, lot.v1]);

  // Boundaries. A shared line belongs to the building with the lower number, so it is never built twice.
  if (input.plot < 900 && Math.min(...reach) > 0.7 && !input.pumps) {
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
    }
  }

  /** Puts one thing down, if there is room for all of it. `turn` is in plan space. */
  const taken: { u: number; v: number; r: number }[] = doorsteps.map(([u, v]) => ({ u, v, r: home ? 0.6 : 1.15 }));
  const put = (what: YardId, u: number, v: number, turn: number, on: 'soil' | 'any' | number = 'any'): boolean => {
    const [w, h, d, surface, health] = YARD[what], size = Math.hypot(w, d) / 2, co = Math.cos(turn), si = Math.sin(turn);
    if (taken.some((t) => Math.hypot(t.u - u, t.v - v) < t.r + size * 0.8)) return false;
    // Long things reach further than their round measure says.
    if (doorsteps.some(([a, b]) => { const x = a - u, z = b - v; return Math.abs(x * co - z * si) < w / 2 + 0.45 && Math.abs(x * si + z * co) < d / 2 + 0.45; })) return false;
    if (typeof on === 'number') { const [x, z] = world(u, v); if (site.roadGap(x, z) < 0.6 || site.keepClear(x, z)) return false; }
    if (typeof on !== 'number') for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) if (!free(u + (a * w * co) / 2 + (b * d * si) / 2, v - (a * w * si) / 2 + (b * d * co) / 2, on === 'soil')) return false;
    if (h > 0.6 && crowds(u, v, w / 2, d / 2, turn)) return false;
    const y = typeof on === 'number' ? on : Math.min(height(u - (w * co) / 2, v + (w * si) / 2), height(u + (w * co) / 2, v - (w * si) / 2), height(u, v)) - 0.02, [x, z] = world(u, v);
    const panel = makePanel({ kind: 'rail', build: surface === 'metal' ? 'metalDoor' : 'woodPost', surface, center: [x, y + h / 2, z], half: [w / 2, h / 2, d / 2], yaw: plan.yaw + turn, health, mass: Math.round(w * h * d * 160), need: 0 });
    panel.furnishing = true;
    k.part('yard', k.add(panel, 'trim'), [0, 0, 0], [YARD_IDS.indexOf(what), Math.floor(r() * 256), 0], 'trim');
    taken.push({ u, v, r: size });
    return true;
  };
  /** A plain box of any material on the ground, or anywhere else. It is a thing, not a part of the house. */
  const block = (skin: Ink, u: number, v: number, half: Vec3, turn: number, o: { y?: number; pitch?: number; build?: BuildId; surface?: Panel['surface']; health?: number; paved?: boolean; thing?: boolean } = {}): number => {
    const co = Math.cos(turn), si = Math.sin(turn);
    if (!o.paved) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) if (!free(u + a * half[0] * co + b * half[2] * si, v - a * half[0] * si + b * half[2] * co, false)) return -1;
    if (half[1] >= 0.3 && !o.paved && crowds(u, v, half[0], half[2], turn)) return -1;
    const [x, z] = world(u, v), build = o.build ?? 'woodPost', panel = makePanel({ kind: 'column', build, center: [x, o.y ?? height(u, v) + half[1] - 0.03, z], half, yaw: plan.yaw + turn, pitch: o.pitch ?? 0, need: 0, ...(o.surface ? { surface: o.surface } : {}), ...(o.health ? { health: o.health } : {}) });
    if (o.thing !== false) panel.furnishing = true;
    return k.add(panel, skin);
  };
  /** From a point on the lot straight out to the street: how far until the edge of the carriageway. */
  const toward: Point = [[-1, 0], [1, 0], [0, -1], [0, 1]][facing] as Point;
  const roadFrom = (u: number, v: number) => { for (let d = 0; d < 30; d += 0.4) { const [x, z] = world(u + toward[0] * d, v + toward[1] * d); if (site.roadGap(x, z) < 1.3) return d; const hit = site.owner(x, z); if (hit >= 0 && hit !== id) return -1; } return -1; };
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
  const chance = (p: number) => r() < p;

  // On the porch, beside the door.
  const door = doors.front, porch = (what: YardId, x: number, out: number): boolean => {
    if (!door || input.porchDeep < 1) return false;
    const [w, , d] = YARD[what], u = door.u + door.du * x + door.dv * out, v = door.v + door.dv * x - door.du * out;
    // A small porch has no room for a couch.
    for (const a of [-0.42, 0.42]) for (const b of [-0.42, 0.42]) if (!input.stands(...world(u + door.du * w * a + door.dv * d * b, v + door.dv * w * a - door.du * d * b))) return false;
    return put(what, u, v, Math.atan2(-door.dv, door.du), floorY - 0.04);
  };
  const wayUp = () => {
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? aside : back, at0 = beside(side, 0.12 + r() * 0.76, 0), rise = input.eave - height(at0.u, at0.v);
      if (rise > 3.45 || rise < 1.6) continue;
      // Boards for a job that was never done, under a tarp; or, where the eave is higher, the tank that takes the rain from it.
      const tank = rise > 3.1, half: Vec3 = tank ? [0.62, 0.84, 0.62] : [1.15, 0.67, 0.5], at = beside(side, 0.12 + r() * 0.76, input.over + 0.14 + half[2]);
      if (reach[side] < input.over + half[2] * 2 + 0.9 || taken.some((t) => Math.hypot(t.u - at.u, t.v - at.v) < t.r + half[0])) continue;
      const id = block(tank ? k.ink('corrugated', '#92948d', 0.6) : k.ink('planks', '#a08a68', 0.6), at.u, at.v, half, at.turn, { health: tank ? 260 : 320, surface: tank ? 'metal' : 'wood' });
      if (id < 0) continue;
      if (tank) { for (const y of [-0.45, 0.1, 0.65]) k.part('pilaster', id, [0, y, -half[2]], [half[0] * 2 + 0.04, 0.05, 0.03], k.ink('steel', '#7c7e78', 0.5)); k.part('pilaster', id, [0.3, -0.62, -half[2]], [0.07, 0.07, 0.14], k.ink('steel', '#7c7e78', 0.5)); }
      else { const tarp = k.ink('canvas', r() < 0.5 ? '#4d6a86' : '#6f7355', 0.6); k.part('pilaster', id, [0, half[1] - 0.17, -half[2]], [half[0] * 2 + 0.06, 0.36, 0.03], tarp); for (const x of [-0.7, 0.1, 0.8]) k.part('pilaster', id, [x, -0.2, -half[2]], [0.09, 0.8, 0.02], 'frame'); }
      taken.push({ u: at.u, v: at.v, r: half[0] });
      return;
    }
  };
  const across = Math.atan2(toward[0], toward[1]), rented = household === 'student';
  let drive = -1;
  const flag = () => {
    if (!door) return;
    const out = 0.05, x = 1.5 + r() * 0.4, u = door.u + door.du * x + door.dv * out, v = door.v + door.dv * x - door.du * out, maroon = r() < 0.5;
    // Blue, white and red with no star on it: the star is cut out of paper and has blown away.
    const cloth = block(k.ink('canvas', maroon ? '#6b2a2e' : '#e3ded2', 0.3), u, v, [0.75, 0.45, 0.012], Math.atan2(-door.dv, door.du), { y: floorY + 1.55, surface: 'cloth', health: 12, paved: true });
    if (maroon) k.part('pilaster', cloth, [0, 0, -0.012], [1.5, 0.22, 0.004], k.ink('canvas', '#c9b27c', 0.3));
    else { k.part('pilaster', cloth, [0.5, 0, -0.012], [0.5, 0.9, 0.004], k.ink('canvas', '#2d3e66', 0.3)); k.part('pilaster', cloth, [-0.25, -0.225, -0.012], [1, 0.45, 0.004], k.ink('canvas', '#a03a34', 0.3)); }
  };
  /**
   * Tables under strings of lamps: every bar with a strip of dirt beside it has one, and wants it to be seen. So it lies
   * between the house and the street if there is room, else beside the house at the street end.
   */
  const beerYard = (tables: number) => {
    const other = [0, 1, 2, 3].filter((n) => n !== facing && n !== back), side = reach[facing] > 4.2 ? facing : [aside, ...other].find((n) => reach[n] > 3.6) ?? back, deep = Math.min(reach[side] - 0.6, 9);
    if (deep < 3) return;
    const axis = side < 2 ? 1 : 0, edge = side % 2 ? high[1 - axis] : low[1 - axis], sign = side % 2 ? 1 : -1, long = high[axis] - low[axis], span = Math.min(long, 14), centre = (low[axis] + high[axis]) / 2;
    const mid = side === facing || side === back ? centre : centre + ((facing % 2 ? 1 : -1) * (long - span)) / 2, at = (a: number, d: number): Point => (axis ? [edge + sign * d, mid + a] : [mid + a, edge + sign * d]);
    const n = Math.max(2, Math.round(span / 4.5) + 1), wood = k.ink('planks', '#8b7762', 0.6), seed = Math.floor(r() * 60) * 3 + 1, near = side === facing ? 1.2 : 0.6, line = (d: number) => Array.from({ length: n }, (_, i): Point => at(-span / 2 + (span * i) / (n - 1), d));
    /** One string from post to post. The client draws far lamps on one face only, and that face looks at the street. */
    const string = (id: number, p: Point, q: Point, turn: number, lift: number) => { const along = (q[0] - p[0]) * Math.cos(turn) - (q[1] - p[1]) * Math.sin(turn) > 0 ? 1 : -1, gap = Math.hypot(q[0] - p[0], q[1] - p[1]); k.part('strings', id, [(along * gap) / 2, lift + (height(...q) - height(...p)) / 2, 0.07], [gap, 0, seed], 'trim'); };
    const bulb = k.ink('paint', '#2b2b2b', 0.2);
    // Beside the house the strings run from the wall outwards, for the same reason.
    const rows = side === facing || side === back ? [line(deep), line(near + (deep - near) / 2)] : Array.from({ length: n }, (_, i): Point[] => [near, deep].map((d) => at(-span / 2 + (span * i) / (n - 1), d)));
    for (const row of rows) row.forEach((p, i) => {
      const q = row[i + 1] ?? row[i - 1]; let turn = Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
      if (-Math.sin(turn) * street[0] - Math.cos(turn) * street[1] < 0) turn += Math.PI;
      if (atDoor(p[0], p[1], 0.9)) return;
      const id = block(wood, p[0], p[1], [0.05, 1.4, 0.05], turn, { y: height(...p) + 1.35, thing: false });
      if (id < 0) return;
      if (row[i + 1]) string(id, p, row[i + 1], turn, 1.36);
      // A shaded lamp on a short arm, turned to the street.
      k.part('pilaster', id, [0, 1.22, -0.05], [0.04, 0.04, 0.3], bulb); k.part('lamp', id, [0, 1.12, -0.24], [0.24, 0.16, 2], 'frame');
      taken.push({ u: p[0], v: p[1], r: 0.25 });
    });
    // The way to the door stays open.
    if (door && side === facing) for (let d = 1; d < deep + 1; d += 1) taken.push({ u: door.u + door.dv * d, v: door.v - door.du * d, r: 0.7 });
    for (let i = 0; i < tables * 4 && tables > 0; i++) { const [u, v] = at((r() - 0.5) * (span - 1), near + 0.6 + r() * Math.max(deep - near - 1.2, 0.3)); if (put('picnic', u, v, r() * 0.5 + (axis ? Math.PI / 2 : 0))) tables--; }
    for (const e of [-0.5, 0.5]) { const [u, v] = at(e * span, deep - 0.5); put('planter', u, v, r()); }
    // What it costs today, on a board that stands where people walk.
    const [bu, bv] = at((r() < 0.5 ? -0.3 : 0.3) * span, side === facing ? deep + 0.5 : deep - 1), board = block(k.ink('paint', '#2b2f2d', 0.3), bu, bv, [0.36, 0.55, 0.05], across + Math.PI, { health: 24 });
    if (board >= 0) { k.part('sign', board, [0, 0.2, -0.05], [0.62, 0.24, 0.02], 'trim', 'COLD BEER'); for (const y of [-0.06, -0.2, -0.33]) k.part('pilaster', board, [(r() - 0.5) * 0.12, y, -0.05], [0.42, 0.03, 0.004], k.ink('plaster', '#d9d4c6', 0.1)); }
  };
  const ground: Ground = { atDoor, part: (kind, panel, at, size, skin, words) => k.part(kind, panel, at, size, skin, words), ink: (layer, color, dirt) => k.ink(layer, color, dirt), block, put: (what, u, v, turn) => put(what, u, v, turn), height, world, planAt, site, id, yaw: plan.yaw, low, high, facing, back, aside, reach, toward, across, street, door: doors.front, floorY, taken, r };
  if (input.pumps) {
    addPumps(ground, input.pumps.islands, input.pumps.alongU, input.pumps.state);
    addForecourt(ground, { family: 'fuel', trade: null, text: input.pumps.state === 'long ago' ? '' : input.text, name: input.name });
    return null;
  }
  // A concrete drive, poured in slabs that have settled one by one, from the garage down to the street.
  if (lane) {
    const { line, start, wide } = lane, long = roadFrom(start[0], start[1]);
    if (long > 3.5) {
      const n = Math.max(1, Math.round(long / 4.2)), step = long / n, skin = k.ink('concreteWorn', '#b0a99b', 0.55);
      drive = line;
      for (let i = 0; i < n; i++) {
        const d0 = i * step, u = start[0] + toward[0] * (d0 + step / 2), v = start[1] + toward[1] * (d0 + step / 2);
        const h0 = height(start[0] + toward[0] * d0, start[1] + toward[1] * d0), h1 = height(start[0] + toward[0] * (d0 + step), start[1] + toward[1] * (d0 + step)), mid = height(u, v), fall = Math.atan2(h0 - h1, step);
        if (Math.abs(fall) > 0.5 || Math.abs((h0 + h1) / 2 - mid) > 0.25) continue;
        // Local z runs out to the street, so a slab that falls that way leans forward.
        block(skin, u, v, [wide, 0.09, step / 2 / Math.cos(fall) - 0.02], across, { y: Math.max((h0 + h1) / 2, mid) - 0.05, pitch: fall, build: 'slab', thing: false });
        taken.push({ u, v, r: wide * 0.9 });
      }
    }
  }
  // An old kerb holds the yard up a hand above the pavement.
  if (home && r() < profile.kerb) {
    const a = corner(facing, 0), b = corner(facing, 1), long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(long / 3.6)), skin = k.ink(r() < 0.6 ? 'concreteWorn' : 'ashlar', r() < 0.6 ? '#a49d90' : '#cbb997', 0.7), axis = facing < 2 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const u = a[0] + ((b[0] - a[0]) * (i + 0.5)) / n, v = a[1] + ((b[1] - a[1]) * (i + 0.5)) / n, at = axis ? v : u, door0 = doors.front ? (axis ? doors.front.v : doors.front.u) : 1e9;
      // Steps to the door and the drive go through it.
      if (Math.abs(at - door0) < long / n / 2 || (drive !== -1 && Math.abs(at - drive) < long / n / 2 + 1.2) || r() < 0.06) continue;
      const h0 = height(u - ((b[0] - a[0]) / n) * 0.45, v - ((b[1] - a[1]) / n) * 0.45), h1 = height(u + ((b[0] - a[0]) / n) * 0.45, v + ((b[1] - a[1]) / n) * 0.45);
      if (Math.abs(h0 - h1) < 0.35) block(skin, u - toward[0] * 0.15, v - toward[1] * 0.15, [long / n / 2 - 0.02, 0.2, 0.09], across, { y: Math.max(h0, h1) + 0.02, build: 'concrete', thing: false });
    }
  }
  if (home) {
    const pick: YardId[] = household === 'student' ? ['couch', 'bikes', 'cooler', 'chairs', 'bin', 'couch'] : household === 'old' ? ['chairs', 'planter', 'bench', 'planter'] : household === 'rural' ? ['cooler', 'chairs', 'tyres', 'woodpile'] : ['bench', 'planter', 'chairs', 'bikes'];
    for (const side of [-1, 1]) if (chance(0.72)) for (let i = 0; i < 4; i++) if (porch(i === 3 ? 'planter' : pick[Math.floor(r() * pick.length)], side * (1.05 + r() * 0.7), Math.min(input.porchDeep * 0.45, 0.8))) break;
    if (chance(household === 'student' ? 0.5 : 0.2)) porch('planter', 0.85, 0.35);
    // One house in three has something under the eave that a boy, or a soldier's enemy, can step up on. It stands clear of
    // the overhang, so that there is air above whoever climbs it.
    if (chance(0.42)) wayUp();
    // Where the porch stands high, something grows or leans before its base.
    if (input.bare > 0.9 && door) for (const [what, x] of [[r() < 0.5 ? 'cactus' : 'planter', 1.5], ['planter', -1.6], [['woodpile', 'kayak', 'bench', 'bikes'][Math.floor(r() * 4)], 3.4], ['cactus', -3.4], [r() < 0.5 ? 'woodpile' : 'planter', -5.2]] as [YardId, number][]) if (chance(0.75)) {
      const out = Math.max(input.porchDeep, 0) + 0.18 + YARD[what][2] / 2, at = x + (r() - 0.5) * 0.5;
      put(what, door.u + door.du * at + door.dv * out, door.v + door.dv * at - door.du * out, Math.atan2(-door.dv, door.du));
    }
    // Round the walls.
    wall('bin', chance(0.6) ? aside : back); if (chance(0.75)) wall('recycling', aside);
    // The postman stays in his van, so the box stands at the edge of the road, mostly beside the drive.
    if (chance(0.82)) {
      const axis = facing < 2 ? 1 : 0, at = drive !== -1 ? drive + (chance(0.5) ? 1 : -1) * 2.1 : low[axis] + (high[axis] - low[axis]) * (0.15 + r() * 0.7), edge = facing % 2 ? high[1 - axis] : low[1 - axis], from: Point = axis ? [edge, at] : [at, edge], d = roadFrom(...from);
      if (d > 1.5) put('mailbox', from[0] + toward[0] * (d - 0.6), from[1] + toward[1] * (d - 0.6), across + Math.PI);
    }
    const things: [YardId, 'wall' | 'yard', number, number][] = household === 'student'
      ? [['kayak', 'wall', aside, 0.42], ['grill', 'wall', back, 0.6], ['ponger', 'yard', back, 0.34], ['bikes', 'wall', aside, 0.5], ['couch', 'yard', back, 0.24], ['firepit', 'yard', back, 0.3], ['cornhole', 'yard', facing, 0.18], ['chairs', 'yard', facing, 0.3], ['cooler', 'yard', facing, 0.2], ['couch', 'yard', facing, 0.1], ['rentSign', 'yard', facing, 0.3], ['tyres', 'wall', aside, 0.14], ['ladder', 'wall', back, 0.12]]
      : household === 'old'
        ? [['planter', 'wall', facing, 0.8], ['planter', 'wall', facing, 0.5], ['bench', 'yard', facing, 0.35], ['woodpile', 'wall', aside, 0.4], ['toolShed', 'yard', back, 0.45], ['washing', 'yard', back, 0.3], ['cactus', 'yard', facing, 0.5], ['chairs', 'yard', back, 0.4], ['reindeer', 'yard', facing, 0.34], ['ladder', 'wall', aside, 0.15], ['mower', 'wall', back, 0.25]]
        : household === 'rural'
          ? [['propane', 'yard', back, 0.62], ['boat', 'yard', aside, 0.26], ['tyres', 'yard', back, 0.4], ['woodpile', 'wall', aside, 0.5], ['toolShed', 'yard', back, 0.5], ['washing', 'yard', back, 0.35], ['doghouse', 'yard', back, 0.35], ['kayak', 'wall', back, 0.3], ['mower', 'wall', aside, 0.35], ['pallets', 'yard', back, 0.3], ['grill', 'wall', facing, 0.3], ['chairs', 'yard', facing, 0.35]]
          : [['swing', 'yard', back, 0.36], ['trampoline', 'yard', back, 0.3], ['slide', 'yard', back, 0.24], ['grill', 'wall', back, 0.6], ['toolShed', 'yard', back, 0.35], ['doghouse', 'yard', back, 0.2], ['reindeer', 'yard', facing, 0.3], ['reindeer', 'yard', facing, 0.14], ['inflatable', 'yard', facing, 0.24], ['bikes', 'wall', aside, 0.3], ['planter', 'wall', facing, 0.5], ['picnic', 'yard', back, 0.3], ['mower', 'wall', aside, 0.2]];
    for (const [what, how, side, p] of things) if (chance(p)) { if (how === 'wall') wall(what, side); else yard(what, side); }
    // The people next door hang their flag flat against the front, because nobody owns a pole.
    if (rented && chance(0.22)) flag();
    // A practice in an old house: the plate stands on two posts in the lawn.
    if (household === 'office') {
      const name = PRACTICES[Math.floor(r() * PRACTICES.length)], d = Math.min(reach[facing] * 0.7, 5), axis = facing < 2 ? 1 : 0, t = 0.2 + r() * 0.6, along = low[axis] + (high[axis] - low[axis]) * t, out = (facing % 2 ? high[1 - axis] : low[1 - axis]) + (facing % 2 ? d : -d), at: Point = axis ? [out, along] : [along, out];
      const board = d > 1.2 ? block('trim', at[0], at[1], [0.85, 0.36, 0.04], across + Math.PI, { y: height(...at) + 0.95 }) : -1;
      if (board >= 0) { k.part('sign', board, [0, 0.04, -0.04], [1.6, 0.44, 0.02], 'door', name); for (const e of [-0.8, 0.8]) k.part('pilaster', board, [e, -0.3, 0.04], [0.08, 1.3, 0.08], 'trim'); taken.push({ u: at[0], v: at[1], r: 1 }); }
      if (chance(0.6)) wall('rack', aside, 0.4); if (chance(0.5)) wall('bench', facing, 0.3);
    }
  } else if (household === 'shop' || household === 'service') {
    const n = input.plot > 500 ? 2 : 1, { trade } = input;
    if (trade === 'garage') for (const [what, side, p] of [['tyres', facing, 0.95], ['tyres', facing, 0.7], ['tyres', aside, 0.8], ['tyres', back, 0.6], ['ladder', aside, 0.5], ['rack', facing, 0.3]] as [YardId, number, number][]) if (chance(p)) wall(what, side, 0.2);
    if (trade === 'bar' || (trade === 'diner' && family !== 'fastFood')) beerYard(trade === 'bar' ? 6 : 3);
    if (['strip', 'fastFood', 'fuel', 'bigBox'].includes(family) || (family === 'downtown' && site.cars.length > 0)) addForecourt(ground, { family, trade, text: input.text, name: input.name });
    if (household === 'service' || trade === 'garage') {
      // Doctors, laundries and hairdressers are 'service' in the survey too, and have nothing to stack behind the house.
      if (!/Dental|Dentist|Laundry|Clean|Massage|Preschool|Animal|Veterinary|Press|Phone|EMS|Cowboy/i.test(input.name) && input.trade !== 'wash') addWorks(ground, firmOf(input.name, input.use, trade), input.plot);
      if (trade === 'storage' || family === 'shed') return null;
    }
    for (let i = 0; i < n; i++) if (chance(0.85)) wall('dumpster', chance(0.75) ? back : aside, 0.5);
    for (const [what, side, p] of [['pallets', back, 0.75], ['pallets', aside, 0.35], ['crates', back, 0.7], ['bin', back, 0.6], ['greaseBin', back, trade === 'diner' || trade === 'bar' || family === 'fastFood' ? 1 : family === 'downtown' ? 0.6 : 0.1], ['ladder', aside, 0.2], ['transformer', aside, 0.35], ['tyres', aside, household === 'service' ? 0.55 : 0.08], ['freezer', facing, family === 'fuel' || family === 'strip' ? 0.35 : 0.05], ['rack', facing, 0.3], ['newsBox', facing, 0.3], ['planter', facing, 0.5], ['bench', facing, 0.3], ['picnic', facing, family === 'fastFood' || family === 'downtown' ? 0.3 : 0.06]] as [YardId, number, number][]) if (chance(p)) wall(what, side, side === facing ? 0.35 : 0.15);
  } else {
    if (['motel', 'office', 'church'].includes(family)) addForecourt(ground, { family, trade: input.trade, text: input.text, name: input.name });
    if (chance(0.7)) wall('dumpster', back, 1); if (chance(0.6)) wall('transformer', aside, 1.2);
    // The name of the flats, on a low wall by the street.
    if (input.first && input.text) {
      const axis = facing < 2 ? 1 : 0, edge = facing % 2 ? high[1 - axis] : low[1 - axis], mid = (low[axis] + high[axis]) / 2, from: Point = axis ? [edge, mid] : [mid, edge], d = roadFrom(...from), out = d > 5 ? d - 2.2 : 3.5;
      const at: Point = [from[0] + toward[0] * out, from[1] + toward[1] * out], board = block('base', at[0], at[1], [1.7, 0.6, 0.18], across + Math.PI, { build: 'studStone', health: 900 });
      if (board >= 0) { k.part('sign', board, [0, 0.08, -0.18], [Math.min(3.1, input.text.length * 0.26 + 0.5), 0.5, 0.03], 'trim', input.text); taken.push({ u: at[0], v: at[1], r: 1.8 }); }
    }
    for (const [what, side, p] of [['rack', facing, 0.5], ['bench', facing, 0.45], ['planter', facing, 0.6], ['planter', facing, 0.4], ['bin', aside, 0.5], ['recycling', aside, 0.4]] as [YardId, number, number][]) if (chance(p)) wall(what, side, 0.4);
    if (household === 'student') for (const [what, side, p] of [['bikes', facing, 0.8], ['bikes', back, 0.7], ['grill', back, 0.6], ['picnic', back, 0.6], ['dumpster', aside, 0.6], ['kayak', back, 0.3], ['couch', aside, 0.35], ['pallets', aside, 0.2]] as [YardId, number, number][]) if (chance(p)) wall(what, side, 0.5);
    if (household === 'office' && chance(0.3)) yard('rentSign', facing);
  }
  const lawn = (): Point => { const at = beside(facing, r() * 1.1 - 0.05, 1.2 + r() * Math.max(Math.min(reach[facing], 8) - 1.8, 0.4)); return [at.u, at.v]; };
  return {
    household, facing, reach, toward, across, put, block, ink: (layer, color, dirt) => k.ink(layer, color, dirt), planAt,
    strew: (what) => { for (let i = 0; i < 4; i++) { const [u, v] = lawn(); if (put(what, u, v, r() * 6.28)) return true; } return false; },
    spot: () => { for (let i = 0; i < 4; i++) { const [u, v] = lawn(); if (free(u, v, false) && !taken.some((t) => Math.hypot(t.u - u, t.v - v) < t.r + 0.9)) return [u, v]; } return null; },
    kerb: (t, room) => { const axis = facing < 2 ? 1 : 0, at = low[axis] + (high[axis] - low[axis]) * t, edge = facing % 2 ? high[1 - axis] : low[1 - axis], from: Point = axis ? [edge, at] : [at, edge], d = roadFrom(...from), u = from[0] + toward[0] * (d - 0.7), v = from[1] + toward[1] * (d - 0.7); return d > 2 && !taken.some((q) => Math.hypot(q.u - u, q.v - v) < q.r + room) && !onLane(u, v, room) ? [u, v] : null; },
    openAt: (x, z) => free(...planAt(x, z), false), heightAt: (x, z) => site.ground(x, z),
  };
}
