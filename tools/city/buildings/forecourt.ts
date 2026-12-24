import type { Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import type { PartKind } from '../../../src/client/world/buildings/look.ts';
import type { YardId } from '../../../src/client/world/buildings/yard-list.ts';
import type { Point } from './footprint.ts';
import type { ParkedCar, Site } from './grammar.ts';
import type { Ink } from './porch.ts';
import type { Family } from './style.ts';
import type { Trade } from './trades.ts';

// The paved ground before shops, motels and petrol stations. The survey has no stalls out here, but the parked cars were
// read off an aerial photo, so where cars stand the paint follows them, and elsewhere a row is laid along the front.

/** What the lot lends to whoever builds on it. Plan coordinates throughout. */
export interface Ground {
  /** Is this within `room` of the step outside a door? */
  atDoor(u: number, v: number, room: number): boolean;
  part(kind: PartKind, panel: number, at: Vec3, size: Vec3, skin: Ink, text?: string): void;
  ink(layer: string, color: string, dirt?: number): number;
  block(skin: Ink, u: number, v: number, half: Vec3, turn: number, o?: { y?: number; pitch?: number; build?: Panel['build']; surface?: Panel['surface']; health?: number; paved?: boolean; thing?: boolean }): number;
  put(what: YardId, u: number, v: number, turn: number): boolean;
  height(u: number, v: number): number;
  world(u: number, v: number): Point;
  planAt(x: number, z: number): Point;
  site: Site; id: number; yaw: number;
  low: Point; high: Point; facing: number; back: number; aside: number; reach: readonly number[]; toward: Point; across: number; street: Point;
  door: { u: number; v: number } | null; floorY: number;
  taken: { u: number; v: number; r: number }[];
  r: () => number;
}
export interface Shop { family: Family; trade: Trade; text: string; name: string }

const HARD = new Set(['concrete', 'asphalt', 'brick', 'metal']);
const COUNTER = /Chick|Popeye|Layne|Burger|Whata|Taco|Wing|McDon|Wend|Jack in|KFC|Arby|Dairy|Dunkin|Starbuck|Bueno|Sonic|Donut|Cane|Panda|Subway/i;
/** Boards of a plaza whose shops have no name in the survey. Trades only. */
const TENANTS = ['NAILS', 'LIQUOR', 'TACOS', 'PAWN', 'LAUNDRY', 'VAPE'];

export function addForecourt(g: Ground, shop: Shop): void {
  // A shed behind a restaurant is no restaurant.
  if (/storage/i.test(shop.name) && shop.family !== 'warehouse') return;
  const { site, r, low, high, facing, back, across } = g, chance = (p: number) => r() < p, axis = facing < 2 ? 1 : 0;
  const cement = g.ink('concreteWorn', '#b4aea2', 0.6), white = g.ink('paint', '#cfccc0', 0.5), yellow = g.ink('paint', '#b99a3a', 0.45), steel = g.ink('steel', '#8b8d88', 0.5);
  /** A coffee window or a storeroom has room for three cars and a sign, no more. */
  const kiosk = (high[0] - low[0]) * (high[1] - low[1]) < 130;
  /** Paved, nobody's road, nobody's lane, and nothing there yet. */
  const open = (u: number, v: number, room = 0.3, lane = 2, hard = true) => {
    const [x, z] = g.world(u, v);
    return site.owner(x, z) < 0 && !site.keepClear(x, z) && site.roadGap(x, z) > 1.3 && site.laneGap(x, z) > lane && (!hard || HARD.has(site.surface(x, z))) && !g.taken.some((t) => Math.hypot(t.u - u, t.v - v) < t.r + room) && [g.id, -1].includes(site.nearest(x, z));
  };
  const carAt = (u: number, v: number, room: number, but?: ParkedCar) => site.cars.some((c) => { if (c === but) return false; const [x, z] = g.world(u, v), dx = x - c.x, dz = z - c.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw); return Math.abs(dx * k - dz * s) < 1.05 + room && Math.abs(dx * s + dz * k) < c.half + room; });
  const front = (a: number, d: number): Point => { const edge = facing % 2 ? high[1 - axis] : low[1 - axis], out = edge + (facing % 2 ? d : -d); return axis ? [out, a] : [a, out]; };
  const looks = [Math.PI / 2, -Math.PI / 2, 0, Math.PI];
  const reserve = (u: number, v: number, room: number) => g.taken.push({ u, v, r: room });

  /**
   * A stop of concrete with the lines of its stall painted behind it. `turn` looks from the car over the stop, so the stall
   * lies on the +z side. Lines are drawn only where the ground is even enough to lie flat on it.
   */
  const stall = (u: number, v: number, turn: number, left: boolean, right: boolean): boolean => {
    const zu = Math.sin(turn), zv = Math.cos(turn), xu = Math.cos(turn), xv = -Math.sin(turn), h = g.height(u, v), pitch = Math.atan2(h - g.height(u + zu * 5, v + zv * 5), 5);
    if (Math.abs(pitch) > 0.12) return false;
    const id = g.block(cement, u, v, [0.88, 0.08, 0.075], turn, { y: h + 0.06, pitch, build: 'concrete' });
    if (id < 0) return false;
    for (const [on, x] of [[left, -1.38], [right, 1.38]] as const) if (on) {
      const off = [0.5, 2.6, 5].map((z) => g.height(u + xu * x + zu * z, v + xv * x + zv * z) - (h - Math.sin(pitch) * z)), mean = (Math.min(...off) + Math.max(...off)) / 2;
      if (Math.max(...off) - Math.min(...off) < 0.06 && Math.abs(mean) < 0.16) g.part('pilaster', id, [x, -0.06 + mean, 5.05], [0.1, 0.045, 4.9], white);
    }
    return true;
  };

  // Stalls round the cars that stand here. Where the survey has a car park the ground is painted already.
  let stalls = 0;
  for (const c of site.cars) {
    const turn = c.yaw - g.yaw, [cu, cv] = g.planAt(c.x, c.z), fu = -Math.sin(turn), fv = -Math.cos(turn), u = cu + fu * (c.half + 0.32), v = cv + fv * (c.half + 0.32);
    if (site.painted(c.x, c.z)) { stalls++; continue; }
    if (!open(u, v, 0.2, 1.5) || carAt(u, v, 0.05, c)) continue;
    const beside = (s: number) => site.cars.some((q) => { const [qu, qv] = g.planAt(q.x, q.z), du = qu - cu, dv = qv - cv; return q !== c && Math.abs(du * fu + dv * fv) < 1.5 && Math.abs(du * -fv + dv * fu - s * 2.8) < 0.7; });
    // The line between two cars belongs to the one on its right.
    if (stall(u, v, turn, true, !beside(-1))) { stalls++; reserve(u, v, 0.9); reserve(cu, cv, 1.6); }
  }
  // Cars drive round the kitchen: a kerb, arrows, a board to shout at and a window to pay at.
  const counter = !kiosk && (shop.family === 'fastFood' || COUNTER.test(shop.name));
  /** How well a lane of a car's width runs along one side of the house: stretches of kerb that fit, and how far out. */
  const lane = (n: number) => {
    const sax = n < 2 ? 1 : 0, long = high[sax] - low[sax], count = Math.min(Math.floor(long / 3.3), 5), at = (a: number, d: number): Point => { const along = (low[sax] + high[sax]) / 2 + (facing % 2 ? 1 : -1) * a, out = (n % 2 ? high : low)[1 - sax] + (n % 2 ? d : -d); return sax ? [out, along] : [along, out]; };
    const fits = (d: number) => Array.from({ length: count }, (_, i) => at((i - (count - 1) / 2) * 3.3, d)).filter((p) => open(...p, 0, -0.5, false) && !carAt(...p, 0.1)).length;
    const off = [4.25, 5, 5.8, 6.6, 3.7].reduce((a, d) => (fits(d) > fits(a) ? d : a));
    return { n, sax, long, count, at, off, laid: fits(off) };
  };
  const way = counter ? [0, 1, 2, 3].filter((n) => n !== facing && n !== back).map(lane).reduce((a, q) => (q.laid > a.laid ? q : a)) : null;
  if (way && way.laid > 1) {
    const { sax, long, at, off, count: n } = way, ahead = facing % 2 ? 1 : -1, turn = looks[way.n];
    let laid = 0;
    for (let i = 0; i < n; i++) {
      const p = at((i - (n - 1) / 2) * 3.3, off);
      if (!open(...p, 0, -0.5, false) || carAt(...p, 0.1)) continue;
      const id = g.block(i % 2 ? cement : yellow, p[0], p[1], [1.62, 0.16, 0.1], turn, { y: g.height(...p) + 0.02, build: 'concrete', thing: false });
      if (id < 0) continue;
      laid++; reserve(...at((i - (n - 1) / 2) * 3.3, 2.4), 1.5);
      // An arrow toward the street, on every second stretch. Local x runs along the wall; which way depends on the side.
      const lx = Math.cos(turn) * (sax ? 0 : ahead) - Math.sin(turn) * (sax ? ahead : 0), dir = lx > 0 ? 1 : -1, ground = g.height(...at((i - (n - 1) / 2) * 3.3, 2.3)) - g.height(...p) - 0.01;
      if (i % 2 === 0 && Math.abs(ground) < 0.12) { g.part('pilaster', id, [-dir * 0.25, ground, 2.01], [1.2, 0.04, 0.12], white); for (let q = 0; q < 4; q++) g.part('pilaster', id, [dir * (0.42 + q * 0.12), ground, 1.95 + 0.3 - q * 0.08], [0.12, 0.04, 0.6 - q * 0.16], white); }
    }
    if (laid > 1) {
      const w = [0.18, 0.05, 0.3, -0.08, 0.4].map((t) => at(long * t, 0.2)).find((p) => !g.atDoor(...p, 1.9)) ?? at(long * 0.18, 0.2), pane = g.atDoor(...w, 1.9) ? -1 : g.block('trim', w[0], w[1], [0.8, 0.62, 0.24], turn, { y: g.floorY + 1.35, paved: true, health: 200 });
      if (pane >= 0) { g.part('band', pane, [0, 0.05, -0.24], [1.25, 0.85, 0.02], g.ink('paint', '#23282c', 0.1)); g.part('band', pane, [0, -0.42, -0.24], [1.5, 0.06, 0.2], steel); g.part('awning', pane, [0, 0.62, -0.24], [2, 0.45, 1], 'accent'); }
      const b = at(-long * 0.32, off + 0.7), board = open(...b, 0.1, -0.3, false) && !carAt(...b, 0.3) ? g.block(g.ink('paint', '#2b2f2d', 0.3), b[0], b[1], [0.95, 0.72, 0.1], turn, { y: g.height(...b) + 1.35, surface: 'metal', health: 160 }) : -1;
      if (board >= 0) {
        // The board looks back at the wall, over the lane.
        for (const e of [-0.6, 0.6]) g.part('band', board, [e, -1.05, 0.05], [0.1, 0.72, 0.1], steel);
        g.part('band', board, [0, 0.6, 0], [1.96, 0.3, 0.3], 'accent'); g.part('sign', board, [0, 0.6, -0.15], [1.7, 0.24, 0.02], 'accent', 'ORDER HERE');
        const lit = g.ink('plaster', '#e6d9b8', 0.1);
        for (let c = 0; c < 3; c++) for (let q = 0; q < 3; q++) g.part('band', board, [-0.58 + c * 0.58, 0.08 - q * 0.26, 0.12], [0.48, 0.2, 0.24], (c + q) % 3 ? lit : g.ink('paint', ['#a8452f', '#c79a3c', '#4a6e4f'][q], 0.2));
        reserve(...b, 1);
      }
      const bar = [at(-long / 2 - 0.6, 0.9), at(-long / 2 - 0.6, off + 0.05)];
      if (bar.every((p) => open(...p, 0, -0.3, false) && !carAt(...p, 0.3))) {
        const ids = bar.map((p) => g.block(yellow, p[0], p[1], [0.06, 1.45, 0.06], turn, { y: g.height(...p) + 1.42, build: 'steelColumn', surface: 'metal', thing: false }));
        // A beam across says how tall a car may be. It hangs on the outer post.
        if (ids[1] >= 0) { g.part('band', ids[1], [0, 1.4, off - 0.83], [0.1, 0.12, off - 0.83], yellow); g.part('band', ids[1], [0, 1.2, 2.5], [0.04, 0.22, 1.5], white); }
      }
    }
  }

  // Rows of its own: wherever round the shop the longest ones fit, nose to the wall or tail to the lane, the front first.
  const wide = high[axis] - low[axis], beside = (n: number, a: number, d: number): Point => { const ax = n < 2 ? 1 : 0, out = (n % 2 ? high : low)[1 - ax] + (n % 2 ? d : -d); return ax ? [out, a] : [a, out]; };
  if (stalls < 4 && !['canopy', 'fuel'].includes(shop.family)) {
    const want = kiosk ? 3 : Math.min(Math.max(4, Math.round(wide / 3.6)), 14);
    for (let round = 0; round < 3 && stalls < want; round++) {
      let best: { score: number; n: number; d: number; to: 1 | -1; at: number[] } | null = null;
      for (const n of [facing, g.aside, 0, 1, 2, 3]) for (const d of [1.9, 4, 7, 10, 13, 17]) for (const to of [1, -1] as const) {
        // The stop is at `d`; the car stands outward of it, or inward if it was backed up from the wall side.
        if (to < 0 && d < 9) continue;
        const ax = n < 2 ? 1 : 0, from = low[ax] - (n === facing ? 5 : 1), to1 = high[ax] + (n === facing ? 5 : 1), at: number[] = [];
        for (let a = from + 1.4; a < to1 - 1.3; a += 2.76) {
          if (g.door && n === facing && d < 3 && Math.abs(a - (ax ? g.door.v : g.door.u)) < 1.7) continue;
          if ([[0, 0], [-1.2, 2.4], [1.2, 2.4], [0, 4.9]].every(([x, q]) => { const p = beside(n, a + x, d + to * q); return open(...p, 0.1, 0.15) && !carAt(...p, 0.15) && !site.painted(...g.world(...p)); })) at.push(a);
        }
        const score = Math.min(at.length, want) * (n === facing ? 1.4 : n === back ? 0.7 : 1) - d * 0.05;
        if (at.length > 1 && score > (best?.score ?? 0)) best = { score, n, d, to, at };
      }
      if (!best) break;
      let last = -99, laid = 0;
      const turn = looks[best.n] + (best.to > 0 ? Math.PI : 0), ax = best.n < 2 ? 1 : 0;
      for (const a of best.at.slice(0, want - stalls)) {
        const [u, v] = beside(best.n, a, best.d), next = Math.abs(a - last - 2.76) < 0.1, flip = best.to * (best.n % 2 ? 1 : -1) * (ax ? -1 : 1) > 0;
        // The line shared with the stall before is there already, on whichever hand that is.
        if (stall(u, v, turn, flip || !next, !flip || !next)) { last = a; laid++; }
      }
      for (const a of best.at) for (const q of [0.4, 3.4]) reserve(...beside(best.n, a, best.d + best.to * q), 1.5);
      stalls += laid;
    }
  }

  // Where the paving meets the street: an island with a kerb, and on it the sign that is read from the interstate.
  const verge = (t: number, far = 40): Point | null => {
    let best: Point | null = null;
    for (let d = 5; d < far; d += 0.7) { const p = front(low[axis] + wide * t, d), [x, z] = g.world(...p); if (site.roadGap(x, z) < 2.2 || (site.owner(x, z) >= 0 && site.owner(x, z) !== g.id)) break; if ([[-1, 0], [1, 0], [0, 0], [0, 1], [0, -1]].every(([a, b]) => open(p[0] + a * 1.2, p[1] + b * 1.2, 0.4, 2.6, false) && !carAt(p[0] + a, p[1] + b, 0.3))) best = p; }
    return best;
  };
  const island = (p: Point, half: number): number => {
    const x = axis ? 0 : half * 0.9, z = axis ? half * 0.9 : 0, hs = [[-x, -z], [0, 0], [x, z]].map(([a, b]) => g.height(p[0] + a, p[1] + b)), y = Math.max(...hs);
    if (y - Math.min(...hs) > 0.22) return -1;
    const id = g.block(cement, p[0], p[1], [half, 0.2, 0.75], across, { y: y - 0.06, build: 'concrete', health: 4000, thing: false });
    if (id >= 0) { g.part('pilaster', id, [0, 0.19, 0.6], [half * 2 - 0.3, 0.045, 1.2], g.ink('gravelRoof', '#7d6f5a', 0.7)); reserve(p[0], p[1], half); }
    return id;
  };
  const tall = ['fuel', 'fastFood', 'motel'].includes(shop.family) || COUNTER.test(shop.name) ? 7.5 + r() * 1.5 : 4.4 + r() * 1.4, sides = chance(0.5) ? [0.12, 0.88, 0.5] : [0.88, 0.12, 0.5];
  let signed = false;
  for (const t of sides) {
    const p = signed && (kiosk || !chance(0.5)) ? null : verge(t);
    if (!p) continue;
    const id = island(p, signed ? 1.2 + r() : 1.7 + r() * 0.8);
    if (id < 0) continue;
    if (!signed && ['strip', 'fuel', 'fastFood', 'motel', 'bigBox'].includes(shop.family)) {
      signed = true;
      if (shop.text && (shop.family !== 'strip' || shop.text.length < 16)) {
        // Read by the traffic on both sides, so it stands across the street, not along it.
        const edge = g.block(steel, p[0], p[1], [0.13, tall / 2 - 0.8, 0.13], across + Math.PI / 2 - 0.25 * (r() - 0.5), { y: g.height(...p) + tall / 2 - 0.8, build: 'steelColumn', surface: 'metal', thing: false });
        if (edge >= 0) g.part('poleSign', edge, [0, 0.8 - tall / 2, 0], [Math.min(1.7 + shop.text.length * 0.12, 3.6), tall, 1.3], 'accent', shop.text);
      } else {
        // Two posts and a ladder of boards: one for every shop in the row, and one that has fallen out.
        const rows = Math.floor((tall - 1.4) / 0.62), first = Math.floor(r() * 6), gone = Array.from({ length: rows }, (_, i) => i > 0 && chance(0.2)), face = across + Math.PI / 2;
        for (const e of [0, 1]) {
          // Each post carries the boards of the side it looks to.
          const turn = face + e * Math.PI, post = g.block(steel, p[0] - Math.cos(turn) * 1.12, p[1] + Math.sin(turn) * 1.12, [0.09, tall / 2, 0.09], turn, { y: g.height(...p) + tall / 2 - 0.05, build: 'steelColumn', surface: 'metal', thing: false });
          if (post < 0) continue;
          if (!e) g.part('band', post, [1.12, tall / 2 - rows * 0.31, 0], [2.3, rows * 0.62 + 0.1, 0.12], steel);
          for (let i = 0; i < rows; i++) {
            // White letters need a board that is not white.
            const y = tall / 2 - 0.31 - i * 0.62, skin: Ink = ['accent' as const, g.ink('paint', '#3a5570', 0.4), g.ink('paint', '#7d3a30', 0.4), g.ink('paint', '#2f5a5a', 0.4)][i ? (first + i * 3) % 4 : 0];
            if (gone[i]) continue;
            g.part('pilaster', post, [1.12, y, -0.05], [2.2, 0.56, 0.06], skin);
            g.part('sign', post, [1.12, y, -0.11], [2, 0.44, 0.02], skin, i === 0 && shop.text ? shop.text : TENANTS[(first + i) % 6]);
          }
        }
      }
    } else for (const a of [-0.6, 0.6]) g.put(chance(0.6) ? 'cactus' : 'planter', p[0] + (axis ? 0 : a), p[1] + (axis ? a : 0), r() * 6);
  }

  // Masts with two lamps, in the paving, clear of the lanes.
  if (wide > 14) for (let i = 0, up = 0; i < 6 && up < (wide > 34 ? 2 : 1); i++) {
    const p = front(low[axis] + wide * r(), 7.8 + r() * 12);
    if (!open(...p, 0.8, 2.6) || carAt(...p, 0.5)) continue;
    const id = g.block(steel, p[0], p[1], [0.08, 3.3, 0.08], across, { y: g.height(...p) + 3.25, build: 'steelColumn', surface: 'metal', health: 500, thing: false });
    if (id < 0) continue;
    up++; reserve(...p, 0.6);
    g.part('band', id, [0, -2.95, 0.25], [0.5, 0.7, 0.5], yellow);
    for (const s of [-1, 1]) { g.part('band', id, [s * 0.35, 3.24, 0.03], [0.7, 0.06, 0.06], steel); g.part('lamp', id, [s * 0.85, 3.22, 0.09], [0.5, 0.14, 2], 'frame'); }
  }

  // Bins behind three walls, because the town asks for it; what does not fit stands outside.
  const yardSide = [back, g.aside].find((n) => g.reach[n] > 5.4);
  if (yardSide !== undefined && !kiosk && ['strip', 'fastFood', 'bigBox', 'motel'].includes(shop.family) && chance(0.85)) {
    const sax = yardSide < 2 ? 1 : 0, sign = yardSide % 2 ? 1 : -1, edge = yardSide % 2 ? high[1 - sax] : low[1 - sax], turn = [Math.PI / 2, -Math.PI / 2, 0, Math.PI][yardSide], wallSkin: Ink = chance(0.5) ? 'wall' : g.ink('block', '#a9a498', 0.6);
    for (let tries = 0; tries < 5; tries++) {
      const a = low[sax] + (high[sax] - low[sax]) * (0.15 + r() * 0.7), at = (x: number, d: number): Point => { const out = edge + sign * d; return sax ? [out, a + x] : [a + x, out]; }, d = Math.min(g.reach[yardSide] - 0.5, 7.5);
      if (![[-1.9, d], [1.9, d], [0, d - 2.6], [-1.9, d - 2.6], [1.9, d - 2.6], [0, d]].every(([x, q]) => open(...at(x, q), 0.2, 1.8, false) && !carAt(...at(x, q), 0.3))) continue;
      const y = g.height(...at(0, d));
      if (Math.abs(g.height(...at(0, d - 2.6)) - y) > 0.3) continue;
      g.block(wallSkin, ...at(0, d), [1.9, 0.98, 0.1], turn, { y: y + 0.85, build: 'block', thing: false });
      for (const e of [-1.8, 1.8]) g.block(wallSkin, ...at(e, d - 1.15), [0.1, 0.98, 1.05], turn, { y: y + 0.85, build: 'block', thing: false });
      const food = counter || shop.trade === 'diner' || shop.trade === 'bar';
      g.put('dumpster', ...at(food ? -0.6 : 0, d - 0.95), turn);
      if (food) g.put('greaseBin', ...at(1.1, d - 0.8), turn);
      g.put('pallets', ...at(2.8, d - 0.8), turn + 0.1); if (chance(0.6)) g.put('pallets', ...at(2.9, d - 2.2), turn - 0.2); if (chance(0.6)) g.put('crates', ...at(-2.6, d - 0.5), turn);
      break;
    }
  }
  // Yellow posts keep the cars out of the glass.
  if (g.door && ['strip', 'fastFood', 'fuel', 'bigBox'].includes(shop.family)) for (const s of [-1.35, 1.35]) { const p: Point = axis ? [front(0, 1.5)[0], g.door.v + s] : [g.door.u + s, front(0, 1.5)[1]]; if (open(...p, 0, 1)) g.block(yellow, p[0], p[1], [0.075, 0.5, 0.075], across, { build: 'steelColumn', surface: 'metal' }); }
}

/** Stations nobody will fill up at again. One closed years ago; the other when the army took the interstate. */
export const CLOSED: Record<string, 'long ago' | 'now'> = { c21429: 'long ago', c36183: 'now' };
/** The shops that went with them. */
export const SHUT = new Set(['c27810', 'c31693']);

/** Islands and pumps under a roof on columns. The roof itself is part of the building. */
export function addPumps(g: Ground, islands: readonly { at: Point; half: number }[], alongU: boolean, state: 'open' | 'long ago' | 'now'): void {
  const { r } = g, chance = (p: number) => r() < p, turn = alongU ? 0 : Math.PI / 2, on = (p: Point, a: number, d = 0): Point => (alongU ? [p[0] + a, p[1] + d] : [p[0] + d, p[1] + a]);
  const cement = g.ink('concreteWorn', '#b4aea2', 0.6), yellow = g.ink('paint', '#b99a3a', 0.5), dark = g.ink('paint', '#24282a', 0.2), steel = g.ink('steel', '#8b8d88', 0.5), white = g.ink('paint', '#cfccc0', 0.5), osb = g.ink('osb', '#b99a68', 0.5), bag = g.ink('canvas', '#2f3133', 0.3);
  islands.forEach(({ at, half }, n) => {
    const y = g.height(...at) + 0.14, id = g.block(cement, at[0], at[1], [half, 0.2, 0.55], turn, { y: y - 0.2, build: 'concrete', health: 5000, paved: true, thing: false });
    g.part('band', id, [0, 0.16, -0.55], [half * 2, 0.08, 0.02], yellow); g.part('band', id, [0, 0.16, 0.57], [half * 2, 0.08, 0.02], yellow);
    const count = half > 2.6 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const a = count > 1 ? (i ? 1 : -1) * half * 0.55 : half > 1.6 ? half * 0.35 : 0, p = on(at, a);
      if (state === 'long ago') {
        // Taken away for the metal: a stub of pipe and a sheet of board over the hole.
        g.part('band', id, [a, 0.23, 0.35], [0.9, 0.05, 0.7], osb); g.part('band', id, [a + 0.6, 0.35, 0.05], [0.07, 0.3, 0.07], steel); continue;
      }
      const pump = g.block('trim', p[0], p[1], [0.42, 0.88, 0.25], turn, { y: y + 0.88, paved: true, surface: 'metal', health: 260 });
      g.part('band', pump, [0, 0.76, 0.27], [0.88, 0.24, 0.54], 'accent');
      for (const s of [-1, 1]) {
        const z = s < 0 ? -0.25 : 0.27;
        g.part('band', pump, [0, 0.32, z], [0.5, 0.34, 0.02], dark);
        if (state === 'now') g.part('band', pump, [0.26 * s, -0.12, s < 0 ? -0.25 : 0.36], [0.26, 0.42, 0.11], bag);
        else { g.part('band', pump, [0.28 * s, -0.05, s < 0 ? -0.25 : 0.33], [0.1, 0.26, 0.08], dark); g.part('band', pump, [0.36 * s, -0.4, s < 0 ? -0.25 : 0.3], [0.035, 0.6, 0.05], dark); }
      }
      if (state === 'now') { g.part('band', pump, [0, 0.33, -0.27], [0.62, 0.3, 0.012], white); g.part('band', pump, [0, 0.33, -0.282], [0.6, 0.24, 0.004], g.ink('paint', '#9c3a2e', 0.2)); g.part('sign', pump, [0, 0.33, -0.286], [0.58, 0.22, 0.02], 'accent', 'NO GAS'); }
    }
    for (const e of [-1, 1]) g.block(yellow, ...on(at, e * (half + 0.28)), [0.075, 0.5, 0.075], turn, { paved: true, build: 'steelColumn', surface: 'metal' });
    if (state === 'open' && n % 2 === 0) g.put('bin', ...on(at, 0, 0), turn);
  });
  if (state !== 'open') {
    // Nobody drives in: what was at hand, in a line across the way from the street.
    const { facing, low, high, toward, across } = g, axis = facing < 2 ? 1 : 0, wide = high[axis] - low[axis], edge = facing % 2 ? high[1 - axis] : low[1 - axis], old = state === 'long ago', barrier = g.ink('concreteWorn', '#a49d90', 0.75);
    const n = Math.max(3, Math.round((wide + 5) / 3.3));
    for (let i = 0; i < n; i++) {
      const a = low[axis] - 2.5 + ((wide + 5) * (i + 0.5)) / n, out = edge + (toward[0] + toward[1]) * (3.2 + (r() - 0.5) * 0.7), p: Point = axis ? [out, a] : [a, out], tilt = across + (r() - 0.5) * 0.3;
      if (i === n >> 1) continue;
      if (old || i % 2 === 0) {
        const id = g.block(barrier, p[0], p[1], [1.4, 0.42, 0.22], tilt, { build: 'concrete', health: 2600 });
        if (id >= 0 && chance(0.5)) g.part('band', id, [0, 0.1, -0.22], [1.2, 0.3, 0.006], g.ink('paint', chance(0.5) ? '#a35a35' : '#5a6a55', 0.4));
      } else g.put((['pallets', 'tyres', 'crates', 'pallets'] as const)[Math.floor(r() * 4)], p[0], p[1], tilt);
    }
    if (old) for (let i = 0; i < 5; i++) g.put(chance(0.5) ? 'cactus' : 'tyres', (low[0] + high[0]) / 2 + (r() - 0.5) * (high[0] - low[0] + 5), (low[1] + high[1]) / 2 + (r() - 0.5) * (high[1] - low[1] + 5), r() * 6);
  }
}
