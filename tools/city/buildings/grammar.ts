import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { OPENINGS, PARTS, PanelFlag, SKINS, skinOf, type BuildingLook, type Opening, type Part, type PartKind, type Skin } from '../../../src/client/world/buildings/look.ts';
import { layerOf } from '../../../src/client/world/buildings/mesh.ts';
import { makePanel } from './builds.ts';
import { area, clip, makePlan, pieces, rectArea, type Plan, type Point, type Rect } from './footprint.ts';
import { signText } from './names.ts';
import { dressBase } from './skirts.ts';
import { displayOf, dressShop } from './shopfront.ts';
import { CLOSED, SHUT } from './forecourt.ts';
import { addLot } from './lots.ts';
import { dressRoof } from './roofs.ts';
import { apron, courtWalls, gallery } from './flats.ts';
import { addPorch, flight, gable, type Ink, type Kit, type Wall } from './porch.ts';
import { aftermath } from './war.ts';
import { firmColor, tradeOf } from './trades.ts';
import type { Estate } from './estates.ts';
import { chooseShare, type Profile } from './places.ts';
import { dressSides } from './sides.ts';
import { hash, random, styleFor, type Place, type Source, type Style } from './style.ts';
import type { SurfaceId } from '../../../src/shared/types.ts';
import { inferSupports } from './support.ts';

/** A car that stands off the road: its middle, which way it looks, and half its length. */
export interface ParkedCar { x: number; z: number; yaw: number; half: number }
export interface Site {
  place: Place;
  /** Nearest street point. */
  road: Point;
  /** Is there another building at this world point? */
  occupied(x: number, z: number): boolean;
  profile: Profile;
  /** Which roll of the style keeps it unlike its neighbours. */
  salt: number;
  /** Index of the building at a world point, or -1. */
  owner(x: number, z: number): number;
  /** Metres to the nearest carriageway edge. Negative on the road. */
  roadGap(x: number, z: number): number;
  /** The same for the lanes that run behind shops and through car parks. */
  laneGap(x: number, z: number): number;
  /** The building whose wall is nearest to a point, so that two lots never use the same ground. */
  nearest(x: number, z: number): number;
  /** Inside a surveyed car park, where the ground has its own stalls. */
  painted(x: number, z: number): boolean;
  /** Cars parked nearer to this building than to any other. */
  cars: readonly ParkedCar[];
  ground(x: number, z: number): number;
  surface(x: number, z: number): SurfaceId;
  hasLot(building: number): boolean;
  /** Is this where a mission needs open ground? */
  keepClear(x: number, z: number): boolean;
  /** The estate it was built with, if one builder put up several together. */
  estate: Estate | null;
}
export interface Generated { building: CompiledBuilding; look: BuildingLook & { /** What December and the army did here, for variety.ts. */ marks?: string[] }; meta: Uint8Array; floating: number; /** How many panels are the house. The rest stands about on its lot. */ house: number; /** A garage that people walk through. */ through: boolean }

type Hole = { style: Opening; w: number; h: number; sill: number };
interface Extra { out?: Ink; in?: Ink; style?: Opening; flags?: number }

const DOORS = new Set<Opening>(['panelDoor', 'glassDoor', 'metalDoor', 'garageDoor', 'rollDoor', 'patioDoor']);
const clamp = (v: number, low: number, high: number) => Math.min(Math.max(v, low), high);

const row = (skin: Ink) => (typeof skin === 'number' ? skin : skinOf(skin));

class Builder {
  readonly panels: Panel[] = [];
  readonly meta: number[] = [];
  readonly parts: Part[] = [];
  readonly texts: string[] = [];
  /** Materials beside the ten named ones, stored after them. */
  readonly inks: Skin[] = [];
  readonly plan: Plan;
  readonly style: Style;
  readonly r: () => number;
  constructor(plan: Plan, style: Style, r: () => number) { this.plan = plan; this.style = style; this.r = r; }

  ink(layer: string, color: string, dirt = 0.4): number {
    const id = layerOf(layer), at = this.inks.findIndex((s) => s[0] === id && s[1] === color);
    return SKINS.length + (at < 0 ? this.inks.push([id, color, dirt]) - 1 : at);
  }
  /** Plan coordinates to world. */
  at(u: number, y: number, v: number): Vec3 {
    const c = Math.cos(this.plan.yaw), s = Math.sin(this.plan.yaw);
    return [this.plan.origin[0] + u * c + v * s, y, this.plan.origin[1] - u * s + v * c];
  }
  /** `yaw` is in plan space here. */
  add(p: Omit<Parameters<typeof makePanel>[0], 'center'> & { center: Vec3 }, extra: Extra = {}): number {
    this.panels.push(makePanel({ ...p, center: this.at(p.center[0], p.center[1], p.center[2]), yaw: this.plan.yaw + (p.yaw ?? 0) }));
    this.meta.push(row(extra.out ?? 'wall'), row(extra.in ?? 'inside'), OPENINGS.indexOf(extra.style ?? 'none'), extra.flags ?? 0);
    return this.panels.length - 1;
  }
  part(kind: PartKind, panel: number, at: Vec3, size: Vec3, skin: Ink = 'trim', text = '') {
    let t = -1;
    if (text) { t = this.texts.indexOf(text); if (t < 0) t = this.texts.push(text) - 1; }
    const round = (n: number) => Math.round(n * 1000) / 1000;
    this.parts.push([PARTS.indexOf(kind), panel, ...at.map(round), ...size.map(round), row(skin), t] as unknown as Part);
  }
}

/** Splits a length into bays near `want`, and says how wide each is. */
const bays = (length: number, want: number) => { const n = Math.max(1, Math.round(length / want)); return Array.from({ length: n }, () => length / n); };

export function generate(b: Source, id: number, site: Site): Generated {
  const seed = hash(b.id), r = random(seed), plan = makePlan(b.footprint as Point[][]);
  const { family, style } = styleFor(b, site.place, site.profile, site.salt, site.estate), k = new Builder(plan, style, r);
  const { thickness: T } = style, plot = plan.rings.reduce((s, ring) => s + area(ring), 0);

  // Heights. The survey's eave is a low percentile, so towers and stepped roofs need the storey count to correct it.
  let storeys = Math.max(1, b.storeys ?? 1), eave = b.eave, ridge = Math.max(b.ridge, b.eave);
  if (ridge > eave * 1.6 && storeys * 3 > eave) eave = Math.min(ridge, storeys * 3.4);
  const tallest = { church: 9, warehouse: 9, bigBox: 9, canopy: 9, fuel: 5.5, shed: 5, strip: 5.4, deck: 3.6, campusStone: 4.6, campusBrick: 4.6, downtown: 5.2, office: 4.6, fastFood: 5.4 } as Record<string, number>;
  if (eave / storeys > (tallest[family] ?? 3.9)) storeys = Math.max(1, Math.round(eave / Math.min(tallest[family] ?? 3.2, 4)));
  if (eave / storeys < 2.35) storeys = Math.max(1, Math.round(eave / 2.75));
  const floorY = Math.max(b.groundY + 0.08, Math.min(b.groundMax + 0.06, b.groundY + 0.9)) + (family === 'trailer' ? 0.6 : family === 'bungalow' || family === 'victorian' ? 0.35 : 0);
  const eaveY = Math.max(b.groundY + eave, floorY + (family === 'shed' ? 2 : 2.45) * storeys), tall = (eaveY - floorY) / storeys;
  const slabY = b.groundMin - 0.35;

  if (family === 'crane') {
    crane(k, b);
    return finish(k, b, id, family, seed, true);
  }

  // Walls, and which way each faces.
  const [ox, oz] = plan.origin, c = Math.cos(plan.yaw), s = Math.sin(plan.yaw);
  const toRoad = Math.hypot(site.road[0] - ox, site.road[1] - oz) || 1, rx = (site.road[0] - ox) / toRoad, rz = (site.road[1] - oz) / toRoad;
  const street: Point = [rx * c - rz * s, rx * s + rz * c];
  /** Can someone on a street look straight at this wall? Corner lots have two fronts. */
  const inView = (a: Point, e: Point, du: number, dv: number, length: number) => {
    if (length < 2.5) return false;
    for (let out = 1.5; out < 26; out += 1.5) { const [x, , z] = k.at((a[0] + e[0]) / 2 + dv * out, 0, (a[1] + e[1]) / 2 - du * out), hit = site.owner(x, z); if (hit >= 0 && hit !== id) return false; if (site.roadGap(x, z) < 0.3) return true; }
    return false;
  };
  const walls = plan.rings.flatMap((ring) => ring.map((a, i): Wall => {
    const e = ring[(i + 1) % ring.length], length = Math.hypot(e[0] - a[0], e[1] - a[1]), du = (e[0] - a[0]) / length, dv = (e[1] - a[1]) / length;
    const facing = dv * street[0] - du * street[1], probe = [0.2, 0.5, 0.8].filter((t) => {
      const [x, , z] = k.at(a[0] + (e[0] - a[0]) * t + dv * 0.7, 0, a[1] + (e[1] - a[1]) * t - du * 0.7);
      return site.occupied(x, z);
    });
    return { a, b: e, length, yaw: Math.atan2(-dv, du), side: facing > 0.6 ? 'front' : facing < -0.6 ? 'back' : 'side', party: probe.length >= 2, seen: facing > 0.6 || inView(a, e, du, dv, length) };
  }));
  const open = walls.filter((w) => !w.party), trade = tradeOf(b, family), flats = family === 'garden' && storeys > 1;
  const toPlan = ([x, z]: Point): Point => [(x - ox) * c - (z - oz) * s, (x - ox) * s + (z - oz) * c];
  // The front doors of a block of flats face the lawn between the houses, not the street.
  const court = flats ? courtWalls(open, site.estate ? toPlan(site.estate.middle) : null, street) : new Set<Wall>();
  // The best wall for the main door: long, facing the street, and near it.
  /** Is there a car's width of open ground in front of a wall? */
  const airy = (w: Wall) => [0.25, 0.5, 0.75].every((t) => { const du = (w.b[0] - w.a[0]) / w.length, dv = (w.b[1] - w.a[1]) / w.length, [x, , z] = k.at(w.a[0] + du * w.length * t + dv * 2.4, 0, w.a[1] + dv * w.length * t - du * 2.4), hit = site.owner(x, z); return (hit < 0 || hit === id) && site.roadGap(x, z) > 0.8; });
  // A trailer has its door in the long side, whichever way it was parked.
  const score = (w: Wall) => family === 'trailer' ? w.length + (airy(w) ? 6 : 0) + (w.side === 'front' ? 1 : 0) : (w.side === 'front' ? 3 : w.side === 'side' ? 1 : 0.4) * Math.min(w.length, 12) + (w.b[0] - w.a[0] ? 0 : 0.01);
  const main = [...court][0] ?? open.slice().sort((p, q) => score(q) - score(p))[0] ?? walls[0];
  const rear = open.filter((w) => w !== main && !court.has(w) && w.side === 'back').sort((p, q) => q.length - p.length)[0];
  /** A wall of flats that is neither on the court nor long: hardly a window in it. */
  const blind = (w: Wall) => flats && !court.has(w) && w.length < 15 && [...court].some((q) => Math.abs(Math.cos(q.yaw - w.yaw)) < 0.5);

  const place = (w: Wall, x: number, y: number, inset: number): Vec3 => {
    const du = (w.b[0] - w.a[0]) / w.length, dv = (w.b[1] - w.a[1]) / w.length;
    return [w.a[0] + du * x - dv * inset, y, w.a[1] + dv * x + du * inset];
  };

  const kit: Kit = {
    add: (p, extra) => k.add(p, extra), part: (kind, panel, at, size, skin, text) => k.part(kind, panel, at, size, skin, text), ink: (layer, color, dirt) => k.ink(layer, color, dirt), place,
    clear: (at) => { const [x, , z] = k.at(...at), hit = site.owner(x, z); return (hit < 0 || hit === id) && site.roadGap(x, z) > 0.8 && !site.keepClear(x, z); },
    earth: (at) => { const [x, , z] = k.at(...at); return site.ground(x, z); },
    plan, style, family, r, floorY, slabY, tall, storeys,
  };
  if (trade === 'storage') { style.bay = 3.7; style.window = 'none'; style.skins.wall = [layerOf('seamMetal'), '#cfc9b8', 0.45]; style.skins.door = [layerOf('corrugated'), firmColor(b), 0.4]; }
  if (trade === 'wash') style.bay = 4.4;
  const lengthwise = walls.reduce((a, w) => Math.max(a, w.length), 0);

  const roofless = family === 'canopy';
  // Ground slab and floors.
  const cell = plot > 4000 ? 5.5 : 4, cut = pieces(plan, cell);
  const stairAt = storeys > 1 && family !== 'deck' ? cut.map((p, i) => ({ i, p })).filter(({ p }) => !p.outline && Math.max(...p.half) >= 1.7 && Math.min(...p.half) >= 0.75).sort((p, q) => rectScore(q.p.half) - rectScore(p.p.half))[0]?.i ?? -1 : -1;
  function rectScore(h: Point) { return Math.min(h[0], h[1]) + Math.max(h[0], h[1]) * 0.3; }
  const floors = (y: number, storey: number, thick: number, build: Panel['build'], extra: Extra, hole: boolean, laid = cut, kind: 'floor' | 'roof' = 'floor') => laid.map((p, i) => {
    const along = p.half[0] >= p.half[1], room = Math.min(Math.max(...p.half) - 0.12, 1.75);
    const opening: Panel['opening'] = hole && i === stairAt ? (along ? [-room, -0.55, room, 0.55] : [-0.55, -room, 0.55, room]) : null;
    return k.add({ kind, build, center: [p.center[0], y - thick / 2, p.center[1]], half: [p.half[0], thick / 2, p.half[1]], storey, outline: p.outline?.flat() ?? null, opening }, extra);
  });
  if (!roofless) floors(floorY, 0, floorY - slabY, 'slab', { out: 'floor', in: 'base' }, false);
  for (let n = 1; n < storeys; n++) {
    floors(floorY + n * tall, n, style.floorBuild === 'slab' ? 0.3 : 0.28, style.floorBuild, { out: 'floor', in: 'ceiling' }, true);
  }
  if (stairAt >= 0) for (let n = 0; n + 1 < storeys; n++) {
    const p = cut[stairAt], along = p.half[0] >= p.half[1], run = Math.min(Math.max(...p.half) - 0.12, 1.75);
    k.add({ kind: 'stair', build: style.floorBuild, center: [p.center[0], floorY + (n + 0.5) * tall - 0.08, p.center[1]], half: [0.5, 0.08, Math.hypot(run, tall / 2)], yaw: along ? Math.PI / 2 : 0, pitch: Math.atan2(tall / 2, run), storey: n }, { out: 'floor', in: 'inside', flags: PanelFlag.indoors });
  }

  // Facade rules.
  const homes = ['bungalow', 'victorian', 'ranch', 'suburban', 'trailer', 'duplex'].includes(family);
  const windowFor = (w: Wall, bay: number, storey: number): Hole => {
    const max = bay - 0.7, high = tall - 0.45;
    const fit = (style: Opening, width: number, h: number, sill: number): Hole => {
      const low = Math.min(sill, high - 0.7), top = Math.min(h, high - low);
      return width > max || top < 0.45 ? (max > 0.7 && high > 1.5 ? { style: 'small', w: Math.min(0.7, max), h: 0.6, sill: Math.min(1.5, high - 0.7) } : { style: 'none', w: 0, h: 0, sill: 0 }) : { style, w: width, h: top, sill: low };
    };
    const [gw, gh, gs] = style.grid, size = (kind: Opening, wide: number, h: number, sill: number) => fit(kind, wide * gw, h * gh, Math.max(sill + gs, 0.25));
    switch (style.window) {
      case 'none': return { style: 'none', w: 0, h: 0, sill: 0 };
      case 'storefront': return storey === 0 && w.seen && r() < (w.side === 'front' ? 0.94 : 0.62) ? fit('storefront', Math.min(max, 3), 2.3, 0.35) : w.seen && r() < 0.7 ? fit('pair', 1.7, 1.4, 0.95) : r() < 0.35 ? fit('small', 0.9, 0.7, 1.7) : { style: 'none', w: 0, h: 0, sill: 0 };
      case 'small': return r() < (family === 'shed' ? 0.3 : 0.2) ? fit('small', 0.9, 0.7, 1.4) : { style: 'none', w: 0, h: 0, sill: 0 };
      case 'arched': return fit('arched', family === 'church' ? 1 : 0.95, family === 'church' ? 2.4 : 1.9, 0.75);
      case 'ribbon': return fit('ribbon', max, 1.5, 0.9);
      default:
        if (homes && w.side === 'front' && storey === 0 && w.length > 5 && r() < 0.3) return size('picture', 2.1, 1.45, 0.7);
        if (style.window === 'pair') return size('pair', 1.75, 1.45, 0.85);
        if (style.window === 'slider') return size('slider', 1.5, 1.2, 1);
        if (style.window === 'picture') return size('picture', 1.9, 1.4, 0.75);
        if (style.window === 'ribbon') return size('ribbon', max, 0.9, 1.35);
        return family === 'victorian' ? size('sash', 0.85, 1.8, 0.6) : size('sash', 0.95, 1.45, 0.85);
    }
  };
  const doorFor = (bay: number): Hole => {
    const glass = ['strip', 'office', 'fastFood', 'bigBox', 'fuel', 'midrise', 'campusStone', 'campusBrick', 'downtown'].includes(family), h = Math.min(tall - 0.3, glass ? 2.3 : 2.08);
    return { style: glass ? 'glassDoor' : family === 'shed' || family === 'warehouse' ? 'metalDoor' : 'panelDoor', w: Math.min(glass ? 1.9 : 0.95, bay - 0.5), h, sill: 0 };
  };

  const NO: Hole = { style: 'none', w: 0, h: 0, sill: 0 };
  /**
   * Windows on a side or rear wall: fewer, smaller and out of step, as rooms and stairs need them. `blank` counts the
   * bays without one so far, so a wall never runs on empty.
   */
  const sideHole = (w: Wall, bay: number, n: number, i: number, blank: number, door: boolean): Hole => {
    const usual = windowFor(w, bay, Math.max(n, 1)), roll = r(), shrink = (h: Hole, by: number): Hole => ({ ...h, w: h.w * by, h: h.h * (0.85 + r() * 0.15) });
    const high = (width: number, h: number, sill: number): Hole => (bay - 0.6 > width && tall - 0.45 > sill + h ? { style: 'small', w: width, h, sill } : NO);
    if (homes) {
      if (roll < 0.2 && blank < 1) return NO;
      if (roll < 0.36) return high(0.55 + r() * 0.2, 0.55 + r() * 0.25, 1.4);
      if (roll < 0.54) return high(0.95 + r() * 0.35, 0.8, 1.1);
      return usual.w ? shrink(usual, 0.72 + r() * 0.28) : high(0.8, 0.9, 1.05);
    }
    if (['bigBox', 'warehouse', 'shed', 'deck', 'site', 'canopy'].includes(family)) return n === 0 && door && bay > 2 ? { style: 'metalDoor', w: 1, h: 2.1, sill: 0 } : roll < (blank > 1 ? 0.4 : 0.14) ? high(1.1, 0.6, Math.min(tall - 1.3, 2.4)) : NO;
    if (['campusStone', 'campusBrick', 'midrise', 'garden', 'motel', 'church'].includes(family)) return roll < 0.16 && blank < 1 ? NO : usual;
    // Shops and offices: a service door, then stair lights, washrooms, a stockroom window.
    if (n === 0 && door && bay > 1.7) return { style: 'metalDoor', w: 0.95, h: Math.min(2.1, tall - 0.3), sill: 0 };
    if (blank < 2 && roll < (n ? 0.3 : 0.5)) return NO;
    if (roll < 0.72) return high(0.6 + r() * 0.3, 0.55 + r() * 0.4, n ? 1.3 : 1.7);
    return high(1.05 + r() * 0.5, Math.min(1.3, tall - 1.6), n ? 0.9 : 1.15);
  };
  // A second way out: an iron or timber stair up the back.
  const climb = tall * 1.12, stairs = storeys > 1 && rear && ['downtown', 'strip', 'office', 'duplex', 'bungalow', 'victorian'].includes(family) && rear.length > climb + 3.4 && r() < 0.72 ? { wall: rear, up: r() < 0.5 ? 1 : -1 } : null;
  const wallIds: { wall: Wall; storey: number; ids: number[]; widths: number[]; holes: Hole[] }[] = [];
  const garage = (family === 'ranch' || family === 'suburban') && plot > 130 && r() < 0.6 ? open.filter((w) => w !== main && w.side !== 'back' && w.length > 5.6).concat(main.length > 11 ? [main] : [])[0] : undefined;
  // An old one-car garage in the back yard. In every third one the doors were taken off at both ends, and people walk through.
  const hut = family === 'shed' && plot > 26 && plot < 95 && b.use !== 'greenhouse' && main.length > 3.3 && r() < 0.7, through = hut && !!rear && rear !== main && rear.length > 2.6 && r() < 0.4;
  const deck = family === 'deck', rail: Ink = flats && style.rail ? k.ink('steel', style.rail[1], 0.45) : 'frame';
  if (!roofless) for (const w of walls) {
    if (w.length < 0.05) continue;
    let widths = bays(w.length, style.bay * (0.92 + r() * 0.16));
    if (w === garage) { const rest = w.length - 5.2; widths = rest > 0.6 ? [5.2, ...bays(rest, style.bay)] : [w.length]; }
    if ((hut && w === main) || (through && w === rear)) widths = w.length < 6.4 ? [w.length] : [w.length / 2, w.length / 2];
    const middle = main.length > 7 && homes ? Math.min(widths.length - 1, Math.round(widths.length * (0.3 + r() * 0.4))) : Math.floor(widths.length / 2);
    const onCourt = court.has(w), decked = onCourt && style.access === 'gallery' && w.length > 6.5, breeze = family === 'garden' && w.length > 14 && (flats ? style.access === 'passage' && (onCourt || w.side !== 'side') : w.side !== 'side');
    // Two flats behind one front: their doors share the middle of the wall.
    const pair = family === 'duplex' && w === main && widths.length > 2 ? [Math.max(0, (widths.length >> 1) - 1), widths.length >> 1] : null;
    const steps: number[] = [];
    // One choice per bay, so windows line up from storey to storey.
    const column = widths.map((bay, i) => ({ hole: windowFor(w, bay, 1), breeze: breeze && i % 8 === 3, balcony: (family === 'garden' ? !flats || (style.access === 'passage' && !blind(w)) : family === 'midrise') && bay > 3 && !w.party && i % 4 === 1 }));
    for (let n = 0; n < storeys; n++) {
      if (family === 'site' && n >= storeys - 3) { openEdge(k, w, n, floorY + n * tall, place); continue; }
      const ids: number[] = [], holes: Hole[] = [];
      let x = 0, blank = 0, toDoor = 4 + r() * 6;
      // The bay whose upper door the outside stair leads to: the last one that leaves room for the flight.
      const landing = stairs?.wall === w ? (stairs.up > 0 ? widths.length - 1 - Math.floor(1.2 / widths[0]) : Math.floor(1.2 / widths[0])) : -1;
      widths.forEach((bay, i) => {
        toDoor -= bay;
        let hole: Hole = w.side === 'front' || w.party || deck || (w.seen && r() < 0.78) ? (n === 0 ? windowFor(w, bay, 0) : column[i].hole) : sideHole(w, bay, n, i, blank, n === 0 && toDoor < 0 && !homes), filler = true;
        if (hole.style === 'metalDoor') toDoor = 11 + r() * 8;
        blank = hole.w ? 0 : blank + 1;
        if (w.party) hole = NO;
        else if (blind(w)) hole = i === widths.length >> 1 && n > 0 ? { style: 'small', w: Math.min(0.9, bay - 0.6), h: 0.7, sill: 1.4 } : NO;
        else if (onCourt && bay > 1.4 && (decked ? i % 2 === 0 : style.access === 'passage' ? n === 0 && i === middle && w === main : n === 0 && (widths.length < 3 ? i === 0 && w.length > 3.4 : i % 3 === 1))) { hole = { style: 'panelDoor', w: 0.92, h: Math.min(2.08, tall - 0.3), sill: 0 }; }
        else if (pair && n === 0 && pair.includes(i) && bay > 1.3) hole = { style: 'panelDoor', w: 0.92, h: Math.min(2.08, tall - 0.3), sill: 0 };
        else if (trade === 'storage' && w.length > 9) { hole = i && i % 9 === 8 ? NO : { style: 'rollDoor', w: Math.min(bay - 0.5, 2.8), h: Math.min(2.3, tall - 0.3), sill: 0 }; if (r() < 0.07) filler = false; }
        else if (trade === 'wash' && n === 0) { const tunnel = plot < 230 && lengthwise > Math.sqrt(plot) * 1.5; if (tunnel ? w.length < lengthwise * 0.7 && i === middle : w.length > lengthwise * 0.7 && bay > 3) { hole = { style: 'none', w: Math.min(bay - 0.5, 3.7), h: Math.min(2.7, tall - 0.4), sill: 0 }; filler = false; } }
        else if (trade === 'garage' && n === 0 && w === main && bay > 3 && i !== middle) { hole = { style: 'rollDoor', w: bay - 0.7, h: Math.min(3, tall - 0.5), sill: 0 }; if (r() < 0.35) filler = false; }
        else if (n === 0 && ((hut && w === main) || (through && w === rear))) { hole = { style: through ? 'none' : 'garageDoor', w: Math.min(bay - 0.5, 2.75), h: Math.min(2.14, tall - 0.2), sill: 0 }; if (through) filler = false; }
        else if (i === landing && n === 1 && bay > 1.5) hole = { style: homes ? 'panelDoor' : 'metalDoor', w: 0.92, h: Math.min(2.08, tall - 0.3), sill: 0 };
        else if (deck) { hole = { style: 'none', w: Math.max(bay - 0.7, 0.3), h: Math.max(tall - 1.65, 0.5), sill: n === 0 && w === main && i === middle ? 0 : 1.1 }; filler = false; if (hole.sill === 0) hole.h = tall - 0.6; }
        else if (n === 0 && w === garage && i === 0) hole = { style: 'garageDoor', w: Math.min(4.88, bay - 0.4), h: Math.min(2.14, tall - 0.3), sill: 0 };
        else if (column[i].breeze) { hole = { style: 'none', w: Math.min(bay - 0.6, 2.6), h: tall - 0.35, sill: 0 }; filler = false; }
        else if (n === 0 && w === main && i === middle && bay > 1.3) hole = doorFor(bay);
        else if (n === 0 && w === rear && i === Math.floor(widths.length * 0.7) && bay > 1.3) hole = { ...doorFor(bay), style: homes ? 'patioDoor' : 'metalDoor', w: Math.min(homes ? 1.75 : 1, bay - 0.4) };
        else if (n === 0 && family === 'motel' && (w.side === 'front' || w.side === 'back') && i % 2 === 0) hole = { style: 'panelDoor', w: 0.92, h: Math.min(2.08, tall - 0.3), sill: 0 };
        else if (family === 'motel' && n > 0 && (w.side === 'front' || w.side === 'back') && i % 2 === 0) hole = { style: 'panelDoor', w: 0.92, h: Math.min(2.08, tall - 0.3), sill: 0 };
        else if (family === 'warehouse' && n === 0 && w.side !== 'back' && bay > 3.4 && i % 3 === 1) hole = { style: 'rollDoor', w: bay - 0.8, h: Math.min(3.2, tall - 0.5), sill: 0 };
        else if (column[i].balcony && n > 0) hole = { style: 'patioDoor', w: 1.8, h: Math.min(2.08, tall - 0.35), sill: 0 };
        else if (family === 'downtown' && n === 0 && w.side === 'front') hole = i % 3 === 1 ? { style: 'glassDoor', w: Math.min(1.7, bay - 0.4), h: Math.min(2.4, tall - 0.6), sill: 0 } : { style: 'storefront', w: bay - 0.4, h: Math.min(tall - 1.1, 2.7), sill: 0.45 };
        else if (family === 'bigBox' && n === 0 && w === main && Math.abs(i - middle) <= 1) hole = i === middle ? { style: 'glassDoor', w: 3, h: 2.4, sill: 0 } : { style: 'storefront', w: bay - 0.8, h: 2.6, sill: 0.2 };

        if (n === 0 && hole.style === 'panelDoor' && (onCourt || pair)) steps.push(x + bay / 2);
        const has = hole.w > 0.2 && hole.h > 0.2, top = -tall / 2 + hole.sill;
        const accent = family === 'site' && n === 0 ? 'trim' : (style.accentOn === 'ground' && n === 0) || (style.accentOn === 'bays' && i % 4 === 1 && n > 0) ? 'accent' : 'wall';
        const flags = (w.seen ? PanelFlag.front : 0) | (w.party ? PanelFlag.party : 0) | (n === storeys - 1 ? PanelFlag.eave : 0);
        const wall = k.add({ kind: 'wall', build: style.build, center: place(w, x + bay / 2, floorY + (n + 0.5) * tall, T / 2), half: [bay / 2, tall / 2, T / 2], yaw: w.yaw, storey: n, opening: has ? [-hole.w / 2, top, hole.w / 2, top + hole.h] : null }, { out: accent, in: 'inside', style: has ? hole.style : 'none', flags });
        ids.push(wall); holes.push(hole);
        if (has && filler && hole.style !== 'none') {
          const door = DOORS.has(hole.style), pane = ['glassDoor', 'patioDoor'].includes(hole.style);
          k.add({
            kind: door ? 'door' : 'window', build: !door ? (hole.style === 'storefront' || hole.style === 'ribbon' ? 'curtainWall' : 'glass') : pane ? 'curtainWall' : hole.style === 'panelDoor' ? 'woodDoor' : hole.style === 'metalDoor' ? 'metalDoor' : 'rollDoor',
            center: place(w, x + bay / 2, floorY + n * tall + hole.sill + hole.h / 2, T / 2), half: [hole.w / 2, hole.h / 2, 0.035], yaw: w.yaw, storey: n,
          }, { out: door && !pane ? 'door' : 'frame', in: 'frame', style: hole.style, flags });
        }
        // Balconies and galleries.
        const porchway = family === 'motel' && n > 0 && (w.side === 'front' || w.side === 'back') && w.length > 6;
        if (n > 0 && ((column[i].balcony && !w.party) || column[i].breeze || porchway)) {
          const deep = porchway ? 1.5 : 1.35, wide = porchway ? bay : Math.min(bay - 0.1, 3), y = floorY + n * tall;
          k.add({ kind: 'floor', build: 'slab', center: place(w, x + bay / 2, y - 0.09, -deep / 2 + 0.12), half: [wide / 2, 0.09, deep / 2 + 0.12], yaw: w.yaw, storey: n }, { out: 'base', in: 'trim' });
          k.add({ kind: 'rail', build: 'railing', center: place(w, x + bay / 2, y + 0.53, -deep + 0.06), half: [wide / 2, 0.53, 0.025], yaw: w.yaw, storey: n }, { out: rail, in: rail });
          if (porchway) for (let level = n - 1; level < n + 1; level++) if (level === n - 1 || n === storeys - 1) {
            k.add({ kind: 'column', build: 'steelColumn', center: place(w, x + 0.06, floorY + (level + 0.5) * tall - 0.09, -deep + 0.12), half: [0.05, tall / 2 - 0.09, 0.05], yaw: w.yaw, storey: level }, { out: 'trim', in: 'trim' });
          }
        }
        x += bay;
      });
      wallIds.push({ wall: w, storey: n, ids, widths, holes });
      if (decked && n > 0) gallery(kit, w, widths, n);
    }
    if (decked) apron(kit, w, steps);
    else for (const [i, x] of steps.entries()) {
      // A slab of its own for every door, a hood over it and a step down, or one wide slab where two doors are neighbours.
      if (pair && i) continue;
      const mid = pair && steps[1] ? (steps[0] + steps[1]) / 2 : x, wide = pair && steps[1] ? steps[1] - steps[0] + 1.5 : 1.5, top = floorY - 0.04;
      if (!kit.clear(place(w, mid, 0, -1.6))) continue;
      k.add({ kind: 'floor', build: 'slab', center: place(w, mid, (top + slabY) / 2, -0.6), half: [wide / 2, (top - slabY) / 2, 0.6], yaw: w.yaw, storey: 0 }, { out: 'base', in: 'base' });
      for (const at of pair ? steps : [x]) { flight(kit, w, at, 1.2, 1.2, top); const at0 = wallIds.find((q) => q.wall === w && q.storey === 0)!, i0 = Math.min(Math.floor(at / widths[0]), at0.ids.length - 1); k.part('hood', at0.ids[i0], [0, 2.4 - tall / 2, -T / 2], [1.4, 0.12, 0.95], 'trim'); }
      if (pair && steps[1] && r() < 0.5) k.add({ kind: 'rail', build: 'railing', center: place(w, mid, floorY + 0.45, -0.6), half: [0.58, 0.45, 0.025], yaw: w.yaw + Math.PI / 2, storey: 0 }, { out: rail, in: rail });
    }
    if (stairs?.wall === w) {
      const at = stairs.up > 0 ? w.length - w.length / widths.length * (Math.floor(1.2 / widths[0]) + 0.5) : w.length / widths.length * (Math.floor(1.2 / widths[0]) + 0.5), run = climb, mid = at - stairs.up * (0.62 + run / 2);
      const [cx, , cz] = k.at(...(place(w, mid, 0, -1.2) as Vec3)), du = ((w.b[0] - w.a[0]) / w.length) * stairs.up, dv = ((w.b[1] - w.a[1]) / w.length) * stairs.up, y = floorY + tall, build: Panel['build'] = homes ? 'woodFloor' : 'steelDeck';
      if (!site.occupied(cx, cz)) {
        k.add({ kind: 'floor', build, center: place(w, at, y - 0.07, -0.5), half: [0.62, 0.07, 0.62], yaw: w.yaw, storey: 1 }, { out: 'base', in: 'frame' });
        k.add({ kind: 'stair', build, center: place(w, mid, floorY + tall / 2 - 0.1, -0.55), half: [0.45, 0.06, Math.hypot(run, tall) / 2], yaw: Math.atan2(-du, -dv), pitch: Math.atan2(tall, run), storey: 0 }, { out: 'frame', in: 'frame' });
        k.add({ kind: 'rail', build: 'railing', center: place(w, at, y + 0.5, -1.08), half: [0.62, 0.5, 0.025], yaw: w.yaw, storey: 1 }, { out: 'frame', in: 'frame' });
        for (const e of [-0.55, 0.55]) k.add({ kind: 'column', build: homes ? 'woodPost' : 'steelColumn', center: place(w, at + e, (y + slabY) / 2 - 0.1, -1.05), half: [0.05, (y - slabY) / 2 - 0.1, 0.05], yaw: w.yaw, storey: 0 }, { out: 'frame', in: 'frame' });
      }
    }
  }

  // Rooms: walls across every wing, or columns where the space is open.
  const openPlan = ['site', 'bigBox', 'warehouse', 'deck', 'church', 'fuel', 'canopy', 'shed', 'fastFood', 'strip', 'downtown'].includes(family);
  const inner = plan.square ? plan.tiles.filter((t) => rectArea(t) > 14) : [];
  for (const t of inner) for (let n = 0; n < storeys; n++) {
    const wide = t.u1 - t.u0 >= t.v1 - t.v0, long = wide ? t.u1 - t.u0 : t.v1 - t.v0, across = wide ? t.v1 - t.v0 : t.u1 - t.u0;
    const y = floorY + n * tall;
    const point = (l: number, m: number): Point => (wide ? [t.u0 + l, t.v0 + m] : [t.u0 + m, t.v0 + l]);
    if (openPlan) {
      const step = deck ? 5.5 : family === 'site' ? 6 : 8, heavy = deck || family === 'site';
      for (let l = step; l < long - 2.5; l += step) for (let m = across > step * 1.3 ? step : across; m < across - 2.5; m += step) {
        const [u, v] = point(l, m);
        k.add({ kind: 'column', build: heavy ? 'concrete' : 'steelColumn', center: [u, y + tall / 2 - 0.1, v], half: heavy ? [0.25, tall / 2 - 0.1, 0.25] : [0.09, tall / 2 - 0.1, 0.09], storey: n }, { out: 'ceiling', in: 'ceiling', flags: PanelFlag.indoors });
      }
      continue;
    }
    // Rooms line both sides of a corridor in deep buildings, otherwise they follow each other.
    const corridor = across > 9.5, partition = (l0: number, m0: number, l1: number, m1: number, door: number) => {
      const length = Math.hypot(l1 - l0, m1 - m0);
      if (length < 0.5) return;
      const [pu, pv] = point((l0 + l1) / 2, (m0 + m1) / 2), runsLong = Math.abs(l1 - l0) > Math.abs(m1 - m0), at = clamp(door, -length / 2 + 0.6, length / 2 - 0.6);
      k.add({ kind: 'partition', build: 'drywall', center: [pu, y + tall / 2 - 0.14, pv], half: [length / 2, tall / 2 - 0.14, 0.06], yaw: runsLong === wide ? 0 : Math.PI / 2, storey: n, opening: length > 1.4 ? [at - 0.45, -tall / 2 + 0.14, at + 0.45, -tall / 2 + 0.14 + 2.05] : null }, { out: 'inside', in: 'inside', flags: PanelFlag.indoors });
    };
    const room = long / Math.max(1, Math.round(long / 4.3)), count = Math.round(long / room);
    const sides = corridor ? [[T, across / 2 - 0.9], [across / 2 + 0.9, across - T]] : [[T, across - T]];
    for (const [m0, m1] of sides) for (let i = 1; i < count; i++) {
      const parts = Math.max(1, Math.round((m1 - m0) / 4));
      for (let q = 0; q < parts; q++) partition(i * room, m0 + ((m1 - m0) * q) / parts, i * room, m0 + ((m1 - m0) * (q + 1)) / parts, corridor || q ? -9 : 0.4 - r() * 0.8);
    }
    if (corridor) for (const m of [across / 2 - 0.9, across / 2 + 0.9]) for (let i = 0; i < count; i++) partition(i * room, m, (i + 1) * room, m, r() * 1.6 - 0.8);
  }

  // Roof.
  const rise = clamp(b.groundY + ridge - eaveY, 0.35, 12), top = storeys;
  // The client draws a roof from everywhere and a floor only from close by, so a flat roof has to say what it is.
  const cover = (y: number, build: Panel['build']) => floors(y, top, build === 'slab' ? 0.3 : 0.24, build, { out: 'roof', in: 'ceiling' }, false, cut, 'roof');
  const roofIds: number[] = [];
  if (court.size && style.access === 'gallery') style.overhang = 1.35;
  const pitched = style.pitched !== 'flat' && plan.square && plan.wings.length > 0;
  if (pitched) {
    if (family !== 'canopy') floors(eaveY, top, 0.14, 'drywall', { out: 'floor', in: 'ceiling' }, false, plot > 4000 ? cut : pieces(plan, 5.4));
    const broad = Math.max(...plan.wings.map((w) => Math.min(w.u1 - w.u0, w.v1 - w.v0)));
    const slope = clamp(rise / (broad / 2), 0.12, family === 'church' ? 1.3 : 0.95), over = style.overhang, seen: Rect[] = [];
    for (const wing of plan.wings) {
      // A wing almost inside a bigger one adds nothing but overlapping roof.
      const hidden = seen.some((w) => wing.u0 >= w.u0 - 0.6 && wing.u1 <= w.u1 + 0.6 && wing.v0 >= w.v0 - 0.6 && wing.v1 <= w.v1 + 0.6);
      if (hidden || seen.length >= 14) continue;
      seen.push(wing);
      const wide = wing.u1 - wing.u0 >= wing.v1 - wing.v0, long = wide ? wing.u1 - wing.u0 : wing.v1 - wing.v0, half = (wide ? wing.v1 - wing.v0 : wing.u1 - wing.u0) / 2;
      const mu = (wing.u0 + wing.u1) / 2, mv = (wing.v0 + wing.v1) / 2, hip = style.pitched === 'hip' && long > half * 1.2, angle = Math.atan(slope), peak = half * slope;
      const outdoors = (u: number, v: number) => !plan.tiles.some((t) => u > t.u0 && u < t.u1 && v > t.v0 && v < t.v1);
      /** One slope. `turn` faces its eave, `far` is the distance from the middle to that wall. Outline in eave and run metres. */
      const face = (turn: number, far: number, outline: Point[]) => {
        const xs = outline.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), run = Math.max(...outline.map((p) => p[1]));
        const nx = Math.max(1, Math.round((x1 - x0) / 3.2)), ny = Math.max(1, Math.round((run + over) / 3.6));
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
          const cellRect: Rect = { u0: x0 + ((x1 - x0) * i) / nx, u1: x0 + ((x1 - x0) * (i + 1)) / nx, v0: -over + ((run + over) * j) / ny, v1: -over + ((run + over) * (j + 1)) / ny };
          const cutout = clip(outline, cellRect);
          if (cutout.length < 3 || Math.abs(area(cutout)) < 0.03) continue;
          const u0 = Math.min(...cutout.map((p) => p[0])), u1 = Math.max(...cutout.map((p) => p[0])), v0 = Math.min(...cutout.map((p) => p[1])), v1 = Math.max(...cutout.map((p) => p[1]));
          const x = (u0 + u1) / 2, m = (v0 + v1) / 2, stretch = 1 / Math.cos(angle), out = far - m;
          // Local x runs along the eave, -z points down the slope to it.
          const full = Math.abs(Math.abs(area(cutout)) - (u1 - u0) * (v1 - v0)) < 0.01;
          const co = Math.cos(turn), si = Math.sin(turn), h = 0.09;
          const du = x * co - out * si, dv = -x * si - out * co;
          roofIds.push(k.add({
            kind: 'roof', build: style.roofBuild, center: [mu + du, eaveY + m * slope + 0.12, mv + dv], half: [(u1 - u0) / 2, h, ((v1 - v0) / 2) * stretch], yaw: turn, pitch: -angle, storey: top,
            outline: full ? null : cutout.flatMap(([px, pv]) => [px - x, (pv - m) * stretch]),
          }, { out: 'roof', in: 'ceiling', flags: j === 0 ? PanelFlag.eave : 0 }));
        }
      };
      const L = long / 2, e = hip ? 0 : over * 0.7, base = wide ? 0 : Math.PI / 2;
      for (const flip of [0, Math.PI]) face(base + flip, half, hip ? [[-L - over, -over], [L + over, -over], [L - half, half], [half - L, half]] : [[-L - e, -over], [L + e, -over], [L + e, half], [-L - e, half]]);
      if (hip) for (const flip of [Math.PI / 2, -Math.PI / 2]) face(base + flip, L, [[-half - over, -over], [half + over, -over], [0, half]]);
      else for (const end of [-1, 1]) {
        /** Height of the other wings' roofs just past this end, above the eave. A gable shows wherever it rises higher. */
        const covered = (s: number) => { const u = wide ? mu + end * (L + 0.3) : mu + s, v = wide ? mv + s : mv + end * (L + 0.3); return outdoors(u, v) ? -1 : Math.max(-1, ...plan.wings.filter((w) => w !== wing && u > w.u0 && u < w.u1 && v > w.v0 && v < w.v1).map((w) => (w.u1 - w.u0 >= w.v1 - w.v0 ? Math.min(v - w.v0, w.v1 - v) : Math.min(u - w.u0, w.u1 - u)) * slope)); };
        const n = Math.max(1, Math.round((half * 2) / 3.4));
        for (let i = 0; i < n; i++) {
          const x0 = -half + (2 * half * i) / n, x1 = -half + (2 * half * (i + 1)) / n, shape = clip([[-half, 0], [half, 0], [0, peak]], { u0: x0, u1: x1, v0: 0, v1: peak });
          if (shape.length < 3 || Math.abs(area(shape)) < 0.04) continue;
          const high = Math.max(...shape.map((p) => p[1]));
          if (covered((x0 + x1) / 2) >= high - 0.15) continue;
          const x = (x0 + x1) / 2, yaw = wide ? (end < 0 ? Math.PI / 2 : -Math.PI / 2) : end < 0 ? 0 : Math.PI;
          const along = yaw === 0 ? x : yaw === Math.PI ? -x : yaw > 0 ? -x : x;
          const wall = k.add({ kind: 'wall', build: style.build, center: [wide ? mu + end * (L - T / 2) : mu + along, eaveY + high / 2, wide ? mv + along : mv + end * (L - T / 2)], half: [(x1 - x0) / 2, high / 2, T / 2], yaw, storey: top, outline: shape.flatMap(([px, py]) => [px - x, py - high / 2]) },
            { out: style.accentOn === 'gable' ? 'accent' : 'wall', in: 'inside', flags: PanelFlag.eave });
          if (n % 2 && i === (n - 1) / 2 && peak > 1.1) k.part('pipe', wall, [0, Math.min(high / 2 - 0.5, 0.1), -T / 2], [0.5, 0.6, 1], 'trim');
        }
      }
    }
  } else {
    roofIds.push(...cover(eaveY + (style.roofBuild === 'slab' ? 0 : 0.02), style.roofBuild === 'trussShingle' || style.roofBuild === 'trussTile' || style.roofBuild === 'trussMetal' ? 'steelDeck' : style.roofBuild));
    if (!roofless && family !== 'site') {
      const extra = clamp(rise, 0.35, 1.2), front = family === 'downtown' ? extra + 0.4 + r() * 0.9 : ['strip', 'bigBox', 'fastFood'].includes(family) ? extra + 0.5 : extra;
      for (const { wall: w, storey, widths } of wallIds) {
        if (storey !== storeys - 1) continue;
        const h = w.side === 'front' ? front : extra;
        let x = 0;
        for (const bay of widths) {
          const p = k.add({ kind: 'parapet', build: style.build === 'glass' ? 'concrete' : style.build, center: place(w, x + bay / 2, eaveY + h / 2, T / 2), half: [bay / 2, h / 2, Math.min(T / 2, 0.15)], yaw: w.yaw, storey: top }, { out: 'wall', in: 'wall', flags: w.side === 'front' ? PanelFlag.front : 0 });
          if (family === 'downtown' && w.side === 'front') k.part('cornice', p, [0, h / 2 - 0.25, -Math.min(T / 2, 0.15)], [bay, 0.45, 0.32], 'trim');
          else k.part('band', p, [0, h / 2, 0], [bay, 0.06, Math.min(T, 0.3) + 0.08], 'trim');
          x += bay;
        }
      }
    }
  }

  // Over petrol pumps the columns stand on the islands, and a painted band runs round the edge.
  const islands: { at: Point; half: number }[] = [], pumps = roofless && b.use === 'fuel', closed = (CLOSED[b.id] ?? 'open') as 'open' | 'long ago' | 'now', us = plan.rings[0].map((p) => p[0]), vs = plan.rings[0].map((p) => p[1]);
  const span: [Point, Point] = [[Math.min(...us), Math.max(...us)], [Math.min(...vs), Math.max(...vs)]], alongU = span[0][1] - span[0][0] < span[1][1] - span[1][0];
  if (pumps) {
    const [s0, s1] = span[alongU ? 0 : 1], [l0, l1] = span[alongU ? 1 : 0], rows = Math.max(2, Math.round((l1 - l0) / 8.5)), lines = s1 - s0 > 17 ? 2 : 1, half = clamp((s1 - s0) / lines / 2 - 1.5, 0.9, 3.2);
    for (let i = 0; i < rows; i++) for (let j = 0; j < lines; j++) {
      const l = l0 + ((l1 - l0) * (i + 0.5)) / rows, m = s0 + ((s1 - s0) * (j + 0.5)) / lines, at: Point = alongU ? [m, l] : [l, m];
      // Under a roof with a corner missing the island is as short as it has to be.
      const fits = [half, half * 0.7, 0.9].find((h) => [-h - 0.4, 0, h + 0.4].every((a) => { const [x, , z] = k.at(at[0] + (alongU ? a : 0), 0, at[1] + (alongU ? 0 : a)); return site.owner(x, z) === id; }));
      if (fits) islands.push({ at, half: fits });
    }
    for (const { at, half } of islands) { const a = half > 2.6 ? 0 : -half * 0.55; k.add({ kind: 'column', build: 'steelColumn', center: [at[0] + (alongU ? a : 0), (slabY + eaveY - 0.24) / 2, at[1] + (alongU ? 0 : a)], half: [0.17, (eaveY - 0.24 - slabY) / 2, 0.17], storey: 0 }, { out: 'trim', in: 'trim' }); }
    let named = 0;
    for (const w of walls) if (w.length > 0.6) {
      const n = Math.max(1, Math.round(w.length / 4.6)), bay = w.length / n;
      for (let i = 0; i < n; i++) {
        if (closed === 'long ago' && i % 3 === 1) continue;
        // It hangs on the nearest piece of the roof.
        const center = place(w, (i + 0.5) * bay, eaveY - 0.02, 0.03), [x, , z] = k.at(...center), gap = (q: number) => Math.hypot(k.panels[q].center[0] - x, k.panels[q].center[2] - z);
        const p = k.add({ kind: 'parapet', build: 'metalSheet', supports: roofIds.length ? [roofIds.reduce((a, q) => (gap(q) < gap(a) ? q : a))] : undefined, center, half: [bay / 2, 0.45, 0.06], yaw: w.yaw, storey: top }, { out: 'trim', in: 'trim', flags: w.side === 'front' ? PanelFlag.front : 0 });
        k.part('band', p, [0, -0.12, -0.05], [bay, 0.34, 0.03], 'accent');
        const words = signText(b.name) || (closed === 'long ago' ? 'GAS' : '');
        if (words && i === n >> 1 && w.side !== 'back' && named < 2 && w.length > 4) { named++; k.part(closed === 'open' ? 'sign' : 'ghost', p, [0, 0.12, closed === 'open' ? -0.06 : -0.09], [clamp(words.length * 0.34, 1.2, bay * 0.9), 0.5, closed === 'open' ? 0.12 : 0.02], 'accent', words); }
      }
    }
    if (closed !== 'long ago') for (const q of roofIds) { const p = k.panels[q]; if (!p.outline && Math.min(p.half[0], p.half[2]) > 0.8) k.part('lamp', q, [0, -p.half[1] - 0.04, 0.08], [0.7, 0.08, 2], 'frame'); }
  }
  // Posts under open roofs, on the outline.
  if (roofless && islands.length < 2) for (const w of walls) {
    const n = Math.max(1, Math.round(w.length / 5));
    for (let i = 0; i < n; i++) k.add({ kind: 'column', build: 'steelColumn', center: place(w, (w.length * i) / n + 0.3, (slabY + eaveY) / 2 - 0.1, 0.3), half: [0.08, (eaveY - slabY) / 2 - 0.1, 0.08], yaw: w.yaw, storey: 0 }, { out: 'frame', in: 'frame' });
  }

  // Porch.
  const mainRow = wallIds.find((row) => row.wall === main && row.storey === 0);
  const doorBay = mainRow ? mainRow.holes.findIndex((h) => DOORS.has(h.style) && h.style !== 'garageDoor') : -1;
  let porchDeep = 0;
  if (mainRow && doorBay >= 0) {
    const doorX = mainRow.widths.slice(0, doorBay).reduce((p, q) => p + q, 0) + mainRow.widths[doorBay] / 2, drop = floorY - b.groundY;
    if (family === 'trailer') porchDeep = trailerPorch(kit, main, doorX, mainRow.ids[doorBay]);
    else if (['bungalow', 'victorian', 'ranch', 'suburban'].includes(family)) {
      const want = chooseShare(r, site.profile.porches);
      if (r() < site.profile.porch) porchDeep = addPorch(kit, main, doorX, family === 'victorian' && r() < 0.8 ? 'gallery' : want, mainRow.ids[doorBay]);
      // Without a porch there is still a slab to stand on while somebody looks for a key.
      if (!porchDeep && drop > 0.3 && kit.clear(place(main, doorX, 0, -1.7))) { k.add({ kind: 'floor', build: 'slab', center: place(main, doorX, (floorY - 0.04 + slabY) / 2, -0.5), half: [0.8, (floorY - 0.04 - slabY) / 2, 0.5], yaw: main.yaw, storey: 0 }, { out: 'base', in: 'base' }); flight(kit, main, doorX, 1, 1.3, floorY - 0.04); }
      else if (!porchDeep && drop > 0.12) k.part('steps', mainRow.ids[doorBay], [0, -tall / 2, -T / 2], [1.6, drop, 0.3], 'base');
      // A gable set off to one side breaks the long eave.
      const likely = { victorian: 0.85, bungalow: site.profile.accent === 'gable' ? 0.28 : 0.08, ranch: site.profile.id === 'hillside' || site.profile.id === 'holland' ? 0.42 : 0.22, suburban: 0.6 }[family as string] ?? 0;
      const wing = plan.wings.find((q) => Math.min(main.a[0], main.b[0]) >= q.u0 - 0.3 && Math.max(main.a[0], main.b[0]) <= q.u1 + 0.3 && Math.min(main.a[1], main.b[1]) >= q.v0 - 0.3 && Math.max(main.a[1], main.b[1]) <= q.v1 + 0.3);
      if (pitched && wing && main.length > 7.5 && r() < likely) {
        const wide = wing.u1 - wing.u0 >= wing.v1 - wing.v0, alongU = Math.abs(main.b[0] - main.a[0]) > Math.abs(main.b[1] - main.a[1]);
        const across = (wide ? wing.v1 - wing.v0 : wing.u1 - wing.u0) / 2, half = Math.min(1.7 + r() * 0.9, main.length * 0.24), slope = clamp(rise / across, 0.2, 0.95), peak = half * (family === 'victorian' ? Math.max(slope, 0.85) : slope), back = Math.min(peak / slope, across);
        if (wide === alongU) gable(kit, main, doorX > main.length / 2 ? half + 0.35 : main.length - half - 0.35, half, eaveY, peak, style.overhang + 0.12, back, top, style.overhang * 0.6);
      }
    } else if (drop > 0.12 && family !== 'duplex' && family !== 'garden') k.part('steps', mainRow.ids[doorBay], [0, -tall / 2, -T / 2], [1.6, drop, 0.3], 'base');
    k.part('lamp', mainRow.ids[doorBay], [mainRow.holes[doorBay].w / 2 + 0.25, -tall / 2 + 1.9, -T / 2], [0.12, 0.25, 1], 'frame');
  }

  // Fittings on walls: gutters, pipes, meters, cooling, shutters, courses.
  const residential = homes || ['garden', 'motel', 'midrise'].includes(family);
  let metered = false;
  for (const { wall: w, storey, ids, widths, holes } of wallIds) {
    let along = 0;
    ids.forEach((panel, i) => {
      const hole = holes[i], free = widths[i] / 2 - hole.w / 2, edge = -T / 2, out = w.side !== 'front', mid = along + widths[i] / 2;
      along += widths[i];
      /** The ground beside this wall, seen from the middle of the panel. On a slope that is not where the survey says the house stands. */
      const soil = (x: number, off: number) => kit.earth(place(w, mid + x, 0, -off)) - floorY - tall / 2;
      if (w.party) return;
      if (style.shutters && ['sash', 'pair', 'slider'].includes(hole.style)) k.part('shutters', panel, [0, -tall / 2 + hole.sill + hole.h / 2, edge], [hole.w, hole.h, 0.36], 'door');
      if (style.accentOn === 'base' && storey === 0 && hole.sill === 0 && hole.w === 0) k.part('band', panel, [0, -tall / 2 + 0.9, edge], [widths[i], 0.08, 0.1], 'trim');
      if (storey > 0 && ['victorian', 'garden', 'midrise', 'campusStone', 'campusBrick', 'downtown'].includes(family) && holes[i].sill >= 0) k.part('band', panel, [0, -tall / 2, edge], [widths[i], family === 'downtown' ? 0.22 : 0.16, 0.1], 'trim');
      if (storey === storeys - 1 && pitched && (w.length > 2.5 || i === 0) && (i === 0 || (i === ids.length - 1 && w.length > 9)) && !['shed', 'campusStone'].includes(family) && r() < 0.8) {
        k.part('downspout', panel, [(i === 0 ? -1 : 1) * (widths[i] / 2 - 0.12), 0, edge], [0.08, storeys * tall + (floorY - b.groundY), tall / 2], 'trim');
      }
      if (storey === 0 && out && !metered && free > 0.5) { metered = true; k.part('meter', panel, [widths[i] / 2 - 0.3, -tall / 2 + 1.5, edge], [0.3, 0.5, 0.2], 'frame'); }
      if (storey === 0 && flats) {
        // One condenser for every flat, set down in rows on the side nobody rents for the view.
        if (!court.has(w) && !blind(w) && i % 5 < 3 && hole.sill > 0.3) for (const s of [-0.55, 0.55]) k.part('condenser', panel, [s, soil(s, 0.6), edge - 0.6], [0.78, 0.85, 0.78], 'frame');
      } else if (storey === 0 && residential && out && family !== 'trailer' && r() < (homes ? 0.16 : 0.3)) k.part('condenser', panel, [-widths[i] / 2 + 0.6, soil(-widths[i] / 2 + 0.6, 0.55), edge - 0.55], [0.78, 0.85, 0.78], 'frame');
      if (['bungalow', 'trailer', 'motel', 'duplex'].includes(family) && ['sash', 'pair', 'slider', 'picture'].includes(hole.style) && out && r() < (family === 'motel' ? 0.5 : 0.14)) k.part('windowUnit', panel, [0, -tall / 2 + hole.sill + 0.22, edge], [0.62, 0.42, 0.4], 'frame');
      if (!homes && storey === 0 && out && r() < 0.18) k.part('lamp', panel, [0, tall / 2 - 0.5, edge], [0.28, 0.22, 2], 'frame');
      if (['downtown', 'strip'].includes(family) && storey === 0 && w.side === 'front' && ['storefront', 'glassDoor'].includes(hole.style) && hash(`${b.id}${i >> 1}`) % 5 < 3) k.part('awning', panel, [0, -tall / 2 + hole.sill + hole.h + 0.28, edge], [widths[i], 0.7, 1.3], 'accent');
      if (family === 'campusStone' && storey === 0) k.part('pilaster', panel, [-widths[i] / 2 + 0.25, 0, edge], [0.5, tall, 0.1], 'accent');
    });
  }
  for (const id of roofIds) {
    const p = k.panels[id], flat = p.pitch === 0, eaveEdge = k.meta[id * 4 + 3] & PanelFlag.eave;
    if (!flat && eaveEdge && !p.outline && family !== 'shed') k.part('gutter', id, [0, 0, -p.half[2]], [p.half[0] * 2, 0.12, 0], 'trim');
    if (!flat && eaveEdge && family === 'bungalow' && !p.outline) k.part('rafterTails', id, [0, -p.half[1], -p.half[2]], [p.half[0] * 2, 0.5, 0.6], 'trim');
    if (p.outline) continue;
    if (!flat && residential && r() < 0.13) k.part(r() < 0.7 ? 'pipe' : 'turbine', id, [(r() - 0.5) * p.half[0], p.half[1], 0], [0.08, 0.35, 0], 'frame');
    if (flat && p.half[0] > 1.2 && p.half[2] > 1.2 && !['deck', 'shed', 'canopy'].includes(family)) {
      const roll = r();
      if (roll < (['garden', 'midrise', 'motel'].includes(family) ? 0.2 : 0.09)) k.part('rooftopUnit', id, [0, p.half[1], 0], [1.3 + r() * 0.9, 0.9 + r() * 0.4, 1 + r() * 0.5], 'frame');
      else if (roll < 0.3) k.part('pipe', id, [(r() - 0.5) * p.half[0], p.half[1], (r() - 0.5) * p.half[2]], [0.06, 0.45, 0], 'frame');
    }
  }
  const slopes = roofIds.filter((id) => k.panels[id].pitch && !k.panels[id].outline);
  if (slopes.length && ['bungalow', 'victorian', 'ranch'].includes(family) && r() < 0.5) k.part('chimney', slopes[Math.floor(r() * slopes.length)], [0, 0, 0], [0.75, 1.5, 0.6], 'base');
  if (slopes.length && homes && r() < 0.35) k.part('dish', slopes[Math.floor(r() * slopes.length)], [0.4, 0.1, -0.5], [0.5, 0, 0], 'frame');

  // Solid things on a roof stand on the piece below them. Its own luck, so that the rooms and yards stay as they were.
  dressRoof({
    panels: k.panels, parts: k.parts as unknown as (number | string)[][], ink: (layer, color, dirt) => k.ink(layer, color, dirt), part: (kind, panel, at, size, skin, words) => k.part(kind, panel, at, size, skin, words),
    stand: (roof, x, z, half, skin) => {
      const p = k.panels[roof], c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      const panel = makePanel({ kind: 'column', build: 'steelColumn', center: [p.center[0] + x * c + z * s, p.center[1] + p.half[1] + half[1] - 0.02, p.center[2] - x * s + z * c], half, yaw: p.yaw, storey: p.storey, supports: [roof], need: 1, health: 900, mass: 120, surface: 'metal' });
      k.panels.push(panel); k.meta.push(row(skin), row(skin), 0, 0);
      return k.panels.length - 1;
    },
  }, roofIds, family, trade, k.at(0, 0, 0).filter((_, i) => i !== 1) as unknown as [number, number], random(seed ^ 0x510e527f));

  // Lights along the eaves, left up since before Christmas.
  if (homes && family !== 'trailer' && r() < site.profile.strings) {
    const seed = Math.floor(r() * 200);
    for (const id of roofIds) { const p = k.panels[id]; if (p.pitch && !p.outline && k.meta[id * 4 + 3] & PanelFlag.eave && Math.cos(p.yaw - plan.yaw - main.yaw) > 0.9) k.part('strings', id, [0, 0.02, -p.half[2]], [p.half[0] * 2, 0, seed], 'trim'); }
  }
  // A roof on posts for the car, where there is no garage and the side yard is wide enough.
  if (homes && !garage && family !== 'duplex' && r() < (family === 'trailer' ? 0.6 : site.profile.carport)) for (const w of open.filter((q) => q.side === 'side' && q.length > 5)) {
    const along = Math.min(w.length / 2, 3), fits = [[0.2, 3.4], [along * 2 - 0.2, 3.4], [along, 3.6], [along, 1.6]].every(([x, out]) => { const [px, , pz] = k.at(...(place(w, x, 0, -out) as Vec3)); return site.owner(px, pz) < 0 && site.roadGap(px, pz) > 1 && !site.keepClear(px, pz); });
    if (!fits) continue;
    for (const [x, out] of [[0.25, 3.15], [along * 2 - 0.25, 3.15], [0.25, 0.3], [along * 2 - 0.25, 0.3]]) k.add({ kind: 'column', build: 'woodPost', center: place(w, x, (floorY + 2.25 + slabY) / 2, -out), half: [0.06, (floorY + 2.25 - slabY) / 2, 0.06], yaw: w.yaw, storey: 0 }, { out: 'trim', in: 'trim' });
    k.add({ kind: 'roof', build: 'trussMetal', center: place(w, along, floorY + 2.36, -1.72), half: [along, 0.06, 1.72], yaw: w.yaw, pitch: -0.05, storey: 0 }, { out: 'roof', in: 'trim', flags: PanelFlag.eave });
    break;
  }
  dressSides((kind, panel, at, size, skin, text) => k.part(kind, panel, at, size, skin, text), {
    family, storeys, tall, thick: T, ground: floorY - b.groundY, home: homes, street: site.place.street, flat: !pitched, render: style.build === 'studStucco',
    masonry: ['brick', 'limestone', 'block', 'tiltUp', 'studBrick', 'studStone', 'concrete'].includes(style.build), art: site.place.square < 700 ? 0.5 : ['lbjNorth', 'guadalupe', 'hutchison'].includes(site.profile.id) ? 0.34 : 0.1,
    rows: wallIds.map(({ wall: w, storey, ids, widths, holes }) => ({ side: w.side, party: w.party, length: w.length, storey, ids, widths, holes })),
  }, r);

  // Signs.
  const text = ['house', 'shed', 'garage', 'mobile_home'].includes(b.use) ? '' : signText(b.name);
  if (text && mainRow) {
    const row = wallIds.filter((w) => w.wall === main && w.storey === (family === 'downtown' ? 0 : storeys - 1))[0] ?? mainRow, mid = doorBay >= 0 ? doorBay : row.ids.length >> 1, shop = !residential && !family.startsWith('campus') && family !== 'church';
    if (shop) k.part('sign', row.ids[Math.min(mid, row.ids.length - 1)], [0, tall / 2 - 0.35, -T / 2], [clamp(text.length * (family === 'bigBox' ? 0.75 : 0.3), 1.6, main.length * 0.8), family === 'bigBox' ? 1.4 : 0.6, 0.14], 'accent', text);
    else if (family.startsWith('campus') || family === 'church') k.part('sign', mainRow.ids[Math.max(mid, 0)], [0, tall / 2 - 0.4, -T / 2], [clamp(text.length * 0.24, 1.5, main.length * 0.8), 0.36, 0.04], 'trim', text);
  }
  // A shop fills its window, and a house on a slope closes the space below it. Both draw from their own luck.
  const display = SHUT.has(b.id) ? 'vacant' : displayOf(b, family, trade, random(seed ^ 0x1f83d9ab)());
  if (display) dressShop(k, display, random(seed ^ 0x5be0cd19));
  const bare = homes && family !== 'trailer' || family === 'garden' ? dressBase(k, ['brick', 'limestone', 'block', 'studBrick', 'studStone'].includes(style.build), (x, z) => site.ground(x, z), random(seed ^ 0x2b3e6c1f)) : 0;
  const garageAt = garage && !garage.party ? (() => { const at = place(garage, 2.6, 0, 0); return { u: at[0], v: at[2], du: (garage.b[0] - garage.a[0]) / garage.length, dv: (garage.b[1] - garage.a[1]) / garage.length }; })() : null;

  const edge = Math.min(...roofIds.map((i) => { const p = k.panels[i]; return p.center[1] - p.half[2] * Math.abs(Math.sin(p.pitch)) + p.half[1]; }), 9e3);
  const made = finish(k, b, id, family, seed, !roofless);
  const doorAt = (row: (typeof wallIds)[number] | undefined, bay: number) => {
    if (!row || bay < 0) return null;
    const w = row.wall, [u, , v] = place(w, row.widths.slice(0, bay).reduce((p, q) => p + q, 0) + row.widths[bay] / 2, 0, 0);
    return { u, v, du: (w.b[0] - w.a[0]) / w.length, dv: (w.b[1] - w.a[1]) / w.length };
  };
  const extra: number[] = [];
  made.house = made.building.panels.length; made.through = through;
  // Everything on the lot stands on its own feet, so it joins after the building's supports are worked out.
  const lot = random(seed ^ 0x51ed270b);
  const yard = addLot({
    add: (panel, skin) => { made.building.panels.push(panel); extra.push(row(skin), row(skin), 0, 0); return made.building.panels.length - 1; },
    part: (kind, panel, at, size, skin, words) => { let t = -1; if (words) { t = made.look.texts.indexOf(words); if (t < 0) t = made.look.texts.push(words) - 1; } made.look.parts.push([PARTS.indexOf(kind), panel, ...at, ...size, row(skin), t] as unknown as Part); },
    ink: (layer, color, dirt = 0.4) => { const at = layerOf(layer), found = made.look.skins.findIndex((s, i) => i >= SKINS.length && s[0] === at && s[1] === color); return found >= 0 ? found : made.look.skins.push([at, color, dirt]) - 1; },
  }, { plan, family, profile: site.profile, site, id, storeys, floorY, street, plot, doors: { front: doorAt(mainRow, doorBay), back: null }, porchDeep, trade, garage: garageAt, use: b.use, first: site.estate?.id === b.id, stands: over(made.building.panels), eave: storeys === 1 ? edge : 9e3, over: pitched ? style.overhang : 0.1, text, bare, name: b.name ?? '', doorways: k.panels.filter((p) => p.kind === 'door' && p.storey === 0).map((p) => { const a = p.yaw; return [p.center[0] - Math.sin(a) * 1.1, p.center[2] - Math.cos(a) * 1.1] as Point; }), pumps: pumps && islands.length > 1 ? { islands, alongU, state: closed } : null }, lot);
  const [mx, , mz] = k.at(0, 0, 0), marks = aftermath(made, made.meta, made.house, yard, { family, street: toRoad < 30, tall, at: [mx, mz], porchDeep }, random(seed ^ 0x3b9ac9ff));
  if (marks.length) made.look.marks = marks;
  made.meta = Uint8Array.from([...made.meta, ...extra]);
  return made;
}

function finish(k: Builder, b: Source, id: number, family: string, seed: number, enterable: boolean): Generated {
  const { style } = k;
  const floating = inferSupports(k.panels, b.groundY + 0.4, true);
  // A piece with nothing near it would hang in the air. There are very few, and leaving them out is safer.
  const drop = new Set(floating), keep = k.panels.map((_, i) => !drop.has(i)), to: number[] = [];
  let count = 0;
  keep.forEach((yes, i) => { to[i] = yes ? count++ : -1; });
  const panels = k.panels.filter((_, i) => keep[i]);
  for (const p of panels) p.supports = p.supports.filter((q) => to[q] >= 0).map((q) => to[q]);
  const min: Vec3 = [Infinity, Infinity, Infinity], max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const p of panels) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * p.half[0], y = sy * p.half[1], z = sz * p.half[2], cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), h = y * cp - z * sp, v = y * sp + z * cp, cy = Math.cos(p.yaw), sy2 = Math.sin(p.yaw);
    [p.center[0] + x * cy + v * sy2, p.center[1] + h, p.center[2] - x * sy2 + v * cy].forEach((w, i) => { min[i] = Math.min(min[i], w); max[i] = Math.max(max[i], w); });
  }
  return {
    building: { id, name: b.name, hero: false, enterable, min, max, panels },
    look: { family, seed, skins: [...SKINS.map((id) => style.skins[id]), ...k.inks], texts: k.texts, parts: k.parts.filter((p) => keep[p[1]]).map((p) => { const q = p.slice() as Part; q[1] = to[p[1]]; return q; }) },
    meta: Uint8Array.from(k.meta.filter((_, i) => keep[i >> 2])), floating: floating.length, through: false, house: panels.length,
  };
}

/** Two steps and a landing of treated boards under a tin hood: everybody who lives in a trailer builds one in the first week. */
function trailerPorch(k: Kit, w: Wall, door: number, panel: number): number {
  const deep = 1.25 + k.r() * 0.5, wide = 1.5 + k.r() * 1.1, at = clamp(door, wide / 2, Math.max(w.length - wide / 2, wide / 2)), top = k.floorY - 0.04, boards = k.ink('planks', k.r() < 0.6 ? '#8b7762' : '#a3937c', 0.6);
  if (![0, 1].every((t) => k.clear(k.place(w, at - wide / 2 + wide * t, 0, -deep - 0.4)))) return 0;
  k.add({ kind: 'floor', build: 'woodFloor', center: k.place(w, at, (top + k.slabY) / 2, -deep / 2), half: [wide / 2, (top - k.slabY) / 2, deep / 2], yaw: w.yaw, storey: 0 }, { out: boards, in: boards });
  flight(k, w, door, deep, 1.1, top, boards);
  for (const s of [-1, 1]) k.add({ kind: 'rail', build: 'railing', center: k.place(w, at + s * (wide / 2 - 0.05), k.floorY + 0.42, -deep / 2), half: [deep / 2 - 0.05, 0.42, 0.025], yaw: w.yaw + Math.PI / 2, storey: 0 }, { out: boards, in: boards });
  if (k.r() < 0.45) {
    const low = Math.min(k.tall - 0.1, 2.3), tin = k.ink('corrugated', '#b9b6aa', 0.6);
    for (const s of [-1, 1]) k.add({ kind: 'column', build: 'woodPost', center: k.place(w, at + s * (wide / 2 - 0.08), (top + k.floorY + low) / 2, -deep + 0.1), half: [0.045, (k.floorY + low - top) / 2, 0.045], yaw: w.yaw, storey: 0 }, { out: boards, in: boards });
    k.add({ kind: 'roof', build: 'trussMetal', center: k.place(w, at, k.floorY + low + 0.08, -(deep + 0.2) / 2), half: [wide / 2 + 0.1, 0.05, Math.hypot(deep + 0.2, 0.2) / 2], yaw: w.yaw, pitch: -Math.atan2(0.2, deep + 0.2), storey: 0 }, { out: tin, in: tin, flags: PanelFlag.eave });
  } else k.part('hood', panel, [0, 2.3 - k.tall / 2, -k.style.thickness / 2], [1.2, 0.1, 0.8], 'trim');
  return deep;
}

/** Tells whether a world point lies over a floor of the ground storey. */
export function over(panels: readonly Panel[]) {
  const floors = panels.filter((p) => p.kind === 'floor' && !p.storey && !p.furnishing);
  return (x: number, z: number) => floors.some((p) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = x - p.center[0], dz = z - p.center[2]; return Math.abs(dx * c - dz * s) <= p.half[0] + 0.03 && Math.abs(dx * s + dz * c) <= p.half[2] + 0.03; });
}

/** Unfinished floors: posts at the slab edge and orange netting on a rail. */
function openEdge(k: Builder, w: Wall, storey: number, y: number, place: (w: Wall, x: number, y: number, inset: number) => Vec3) {
  const n = Math.max(1, Math.round(w.length / 5)), step = w.length / n;
  for (let i = 0; i < n; i++) {
    k.add({ kind: 'column', build: 'concrete', center: place(w, i * step + 0.4, y + 1.45, 0.4), half: [0.22, 1.45, 0.22], yaw: w.yaw, storey }, { out: 'ceiling', in: 'ceiling' });
    const rail = k.add({ kind: 'rail', build: 'railing', center: place(w, (i + 0.5) * step, y + 0.55, 0.08), half: [step / 2, 0.55, 0.03], yaw: w.yaw, storey }, { out: 'frame', in: 'frame' });
    k.part('netting', rail, [0, 0, 0], [step, 1.05, 0], 'frame');
  }
}

/** A tower crane: 4 m lattice sections, a turntable with a cab, a jib and a counter-jib with its weights. */
function crane(k: Builder, b: Source) {
  const foot = b.groundY, sections = Math.round(b.eave / 4), base = k.add({ kind: 'floor', build: 'slab', center: [0, foot - 0.3, 0], half: [2.6, 0.7, 2.6], storey: 0 }, { out: 'wall', in: 'wall' });
  let below = base;
  const lattice = (at: Vec3, half: Vec3, on: number, long: number) => {
    const id = k.add({ kind: long ? 'rail' : 'column', build: 'steelColumn', center: at, half, storey: 0, supports: [on], need: 1, health: 700, mass: 900 }, { out: 'frame', in: 'frame' });
    k.part('lattice', id, [0, 0, 0], [half[0] * 2, half[1] * 2, half[2] * 2], 'frame');
    return id;
  };
  for (let i = 0; i < sections; i++) below = lattice([0, foot + 0.4 + (i + 0.5) * 4, 0], [0.9, 2, 0.9], below, 0);
  const top = foot + 0.4 + sections * 4, mast = below, peak = lattice([0, top + 3.5, 0], [0.7, 3.5, 0.7], mast, 0);
  k.add({ kind: 'wall', build: 'metalSheet', center: [1.6, top + 0.9, 0], half: [0.8, 1.1, 0.8], storey: 0, supports: [mast], need: 1 }, { out: 'frame', in: 'frame' });
  let hold = peak;
  for (let i = 0; i < 11; i++) hold = lattice([3 + i * 5, top + 0.9, 0], [2.5, 0.75, 0.6], hold, 1);
  hold = peak;
  for (let i = 0; i < 3; i++) hold = lattice([-(3 + i * 5), top + 0.9, 0], [2.5, 0.75, 0.6], hold, 1);
  k.add({ kind: 'wall', build: 'concrete', center: [-14.5, top - 0.6, 0], half: [1.4, 1.5, 0.8], storey: 0, supports: [hold], need: 1 }, { out: 'wall', in: 'wall' });
}
