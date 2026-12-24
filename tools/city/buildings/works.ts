import type { YardId } from '../../../src/client/world/buildings/yard-list.ts';
import type { Ground } from './forecourt.ts';
import type { Point } from './footprint.ts';
import type { Ink } from './porch.ts';
import type { Trade } from './trades.ts';

// What stands in the yards of the industrial east: behind the warehouses, beside the body shops, at the ends of the storage rows.
// A firm's name says what it works with. Each piece is one or two solid boxes to hide behind, dressed with parts that cost nothing.

export type Firm = 'storage' | 'body' | 'scrap' | 'rental' | 'lines' | 'freight' | 'trade';
export function firmOf(name: string, use: string, trade: Trade): Firm {
  if (trade === 'storage') return 'storage';
  if (/Recycl|Salvage|Scrap/i.test(name)) return 'scrap';
  if (trade === 'garage' || /Collision|Body|Glass|Starter|Battery/i.test(name)) return 'body';
  if (/Rental|Equipment|Drilling|Lumber|Supply|Construct/i.test(name)) return 'rental';
  if (use === 'utility' || /Electric|Tel\b|Tele|Energy|Power|Cable|Refer|Water\b/i.test(name)) return 'lines';
  if (/Distribution|Freight|Warehouse|Logist/i.test(name) || (use === 'warehouse' && !name)) return 'freight';
  return 'trade';
}

interface Box { half: [number, number, number]; build(u: number, v: number, turn: number, y: number): void }

export function addWorks(g: Ground, firm: Firm, area: number): void {
  const { site, r, low, high, facing, back, aside, reach } = g, chance = (p: number) => r() < p, pick = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)];
  const steel = g.ink('steel', '#7d807c', 0.6), dark = g.ink('paint', '#26292a', 0.5), rust = g.ink('rust', '#8a5638', 0.8), white = g.ink('paint', '#cfccc0', 0.6), wood = g.ink('planks', '#9a8262', 0.6), yellow = g.ink('paint', '#b99a3a', 0.5), cement = g.ink('concreteWorn', '#a49d90', 0.7);
  const paint = (list: readonly string[], dirt = 0.6) => g.ink('paint', pick(list), dirt);
  const open = (u: number, v: number, room: number) => { const [x, z] = g.world(u, v); return site.owner(x, z) < 0 && site.nearest(x, z) === g.id && !site.keepClear(x, z) && site.roadGap(x, z) > 1.6 && site.laneGap(x, z) > 0.7 && !g.taken.some((t) => Math.hypot(t.u - u, t.v - v) < t.r + room); };
  const carAt = (u: number, v: number) => site.cars.some((c) => { const [x, z] = g.world(u, v), dx = x - c.x, dz = z - c.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw); return Math.abs(dx * k - dz * s) < 1.4 && Math.abs(dx * s + dz * k) < c.half + 0.5; });
  const looks = [Math.PI / 2, -Math.PI / 2, 0, Math.PI];
  /**
   * Looks for a level place for something this large. It keeps 2.6 m from walls with doors, so that a car and two armies
   * get along the house, and leaves the ground of the neighbours alone.
   */
  const stand = (box: Box, sides: readonly number[], off = 2.6): boolean => {
    const [a, , d] = box.half;
    for (const side of sides) for (let tries = 0; tries < 18; tries++) {
      const ax = side < 2 ? 1 : 0, along = high[ax] - low[ax], most = reach[side] - d - 0.3, least = off + d;
      if (most < least) break;
      const out = least + (most - least) * (chance(0.6) ? 0.8 + r() * 0.2 : r()), at = low[ax] - 1 + a + r() * Math.max(along + 2 - 2 * a, 0.01), edge = side % 2 ? high[1 - ax] + out : low[1 - ax] - out, [u, v]: Point = ax ? [edge, at] : [at, edge], turn = looks[side] + (chance(0.2) ? (r() - 0.5) * 0.24 : 0);
      const co = Math.cos(turn), si = Math.sin(turn), hs: number[] = [];
      let good = true;
      for (let i = -2; i <= 2 && good; i++) for (let j = -1; j <= 1 && good; j++) { const x = (i / 2) * (a + 0.25), z = j * (d + 0.25), p: Point = [u + x * co + z * si, v - x * si + z * co]; good = open(...p, 0.25) && !carAt(...p); hs.push(g.height(...p)); }
      if (!good || Math.max(...hs) - Math.min(...hs) > 0.3) continue;
      box.build(u, v, turn, Math.min(...hs));
      const n = Math.max(1, Math.round(a / d));
      for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * 2 * a; g.taken.push({ u: u + x * co, v: v - x * si, r: Math.max(d, a / n) }); }
      return true;
    }
    return false;
  };
  const solid = (skin: Ink, u: number, v: number, half: [number, number, number], turn: number, y: number, o: { surface?: 'metal' | 'cloth'; build?: 'concrete' | 'steelColumn'; health?: number } = {}) => g.block(skin, u, v, half, turn, { y, paved: true, health: 600, surface: 'metal', ...o });
  const shift = (u: number, v: number, turn: number, x: number, z: number): Point => [u + x * Math.cos(turn) + z * Math.sin(turn), v - x * Math.sin(turn) + z * Math.cos(turn)];

  /** Twenty feet of corrugated steel, with a door frame at one end. Some carry a second one. */
  const container = (stacked = false): Box => ({ half: [3.03, 1.3, 1.22], build(u, v, turn, y) {
    for (let n = 0; n < (stacked ? 2 : 1); n++) {
      const skin = g.ink('corrugated', pick(['#7d3f30', '#39586b', '#5b6a4c', '#9a7a3c', '#8b8d88', '#6e4a3a']), 0.75), a = shift(u, v, turn, n * 0.12, 0), id = solid(skin, a[0], a[1], [3.03, 1.3, 1.22], turn, y + 1.28 + n * 2.6, { health: 5000 });
      for (const e of [-3, 3]) for (const y1 of [-1.24, 1.24]) g.part('band', id, [e, y1, 0], [0.16, 0.16, 2.5], dark);
      for (const s of [-1.23, 1.27]) g.part('band', id, [0, 1.24, s], [6.08, 0.12, 0.05], skin);
      for (const z of [-0.62, 0.62]) { g.part('band', id, [3.06, 0, z + 0.03], [0.05, 2.2, 0.05], steel); g.part('band', id, [3.08, -0.2, z + 0.2], [0.05, 0.06, 0.4], steel); }
      g.part('sign', id, [-1.7, 0.75, -1.25], [1.4, 0.3, 0.02], skin, pick(['TEX LINE', 'GULFWAY', 'LONE STAR', 'HAUL 20']));
    }
    if (chance(0.6)) g.put(pick(['pallets', 'crates', 'tyres'] as const), ...shift(u, v, turn, -3.9, (r() - 0.5) * 1.2), turn);
  } });
  /** A trailer left on its legs when the driver went home for Christmas. */
  const trailer = (): Box => ({ half: [5.6, 1.9, 1.24], build(u, v, turn, y) {
    const frame = solid(dark, u, v, [5.2, 0.5, 0.5], turn, y + 0.5, { health: 6000 }), skin = paint(['#d2cfc5', '#c9c6bb', '#b9bcb8'], 0.7), body = solid(skin, u, v, [5.6, 1.3, 1.24], turn, y + 2.25, { health: 3000 });
    for (const x of [3.4, 4.6]) for (const z of [-0.75, 1.15]) g.part('band', frame, [x, 0, z], [0.95, 0.95, 0.4], dark);
    for (const z of [-0.8, 0.9]) g.part('band', frame, [-3.4, 0.05, z], [0.14, 1, 0.12], steel);
    for (const z of [-1.245, 1.265]) { g.part('band', body, [0, -1.22, z], [11.2, 0.14, 0.02], dark); g.part('band', body, [0, 1.24, z], [11.2, 0.1, 0.02], steel); }
    g.part('band', body, [5.62, 0, 0.02], [0.03, 2.3, 0.04], dark);
    if (chance(0.4)) g.part('ghost', body, [0, 0.2, -1.25], [5, 1.2, 0.02], 'accent', pick(['SPURR FREIGHT', 'HILL COUNTRY', 'RIO MEATS']));
  } });
  /** An open box for a lorry to pick up, full of what was torn out of a kitchen. */
  const skip = (): Box => ({ half: [2.7, 0.8, 1.1], build(u, v, turn, y) {
    const skin = g.ink('seamMetal', pick(['#4f6a52', '#3d5a72', '#8a4a34']), 0.8), id = solid(skin, u, v, [2.7, 0.72, 1.1], turn, y + 0.78, { health: 4000 });
    for (const z of [-1.1, 1.16]) g.part('band', id, [0, 0.72, z], [5.5, 0.14, 0.06], skin);
    for (const x of [-2.7, 2.7]) g.part('band', id, [x, 0.72, 0], [0.08, 0.14, 2.3], skin);
    g.part('band', id, [-0.7, 0.74, 0], [2.6, 0.24, 1.7], wood); g.part('band', id, [1.2, 0.78, 0], [1.3, 0.42, 1.2], g.ink('drywall', '#b9b2a4', 0.8)); g.part('band', id, [0.2, 0.95, 0.5], [2.9, 0.06, 0.2], wood);
  } });
  /** A car nobody has paid for, under a sheet. */
  const covered = (): Box => ({ half: [2.25, 0.7, 0.92], build(u, v, turn, y) {
    const skin = g.ink('canvas', pick(['#6b7f8c', '#8d8a80', '#4e6a80', '#77796c']), 0.7), id = solid(skin, u, v, [2.25, 0.36, 0.92], turn, y + 0.6, { surface: 'cloth', health: 700 });
    g.part('band', id, [0.25, 0.58, 0], [2.3, 0.48, 1.5], skin); g.part('band', id, [0.25, 0.4, 0], [2.9, 0.12, 1.68], skin);
    for (const x of [-1.4, 1.4]) g.part('band', id, [x, -0.32, 0], [0.62, 0.6, 1.7], dark);
    g.part('band', id, [1.2, 0.42, 0], [0.09, 0.03, 1.9], yellow);
  } });
  /** Crushed metal, tied in cubes. */
  const bales = (): Box => ({ half: [1.7, 1, 1.05], build(u, v, turn, y) {
    const tones = ['#7a6a5c', '#8a5638', '#6e7476', '#8d8a80'];
    for (const [x, z, h] of [[-0.85, 0, 1], [0.8, 0.1, chance(0.5) ? 0.5 : 1]] as const) {
      const id = solid(g.ink('rust', pick(tones), 0.8), ...shift(u, v, turn, x, z), [0.8, h, 0.95], turn + (r() - 0.5) * 0.1, y + h - 0.03, { health: 3000 });
      if (h > 0.9) g.part('band', id, [0, 0, 0], [1.64, 0.06, 1.94], dark);
      for (let i = 0; i < 4; i++) g.part('band', id, [-0.55 + r() * 1.1, h - 0.35 - r() * h, -0.93], [0.3 + r() * 0.4, 0.2 + r() * 0.2, 0.08], pick([rust, steel, paint(['#7d3a30', '#39586b', '#c0bcae'])]));
    }
  } });
  /** Three sides of cast blocks with a heap between them. */
  const bay = (): Box => ({ half: [2.6, 0.75, 1.7], build(u, v, turn, y) {
    solid(cement, ...shift(u, v, turn, 0, 1.4), [2.6, 0.75, 0.3], turn, y + 0.72, { surface: undefined, build: 'concrete', health: 9000 });
    for (const x of [-2.3, 2.3]) solid(cement, ...shift(u, v, turn, x, -0.3), [0.3, 0.75, 1.4], turn, y + 0.72, { surface: undefined, build: 'concrete', health: 9000 });
    const heap = solid(g.ink('rust', '#7a5a46', 0.9), ...shift(u, v, turn, 0, 0.35), [1.95, 0.3, 0.75], turn, y + 0.28, { health: 3000 });
    g.part('band', heap, [-0.3, 0.42, 0], [2.4, 0.3, 1.1], rust); g.part('band', heap, [0.4, 0.62, 0], [1.1, 0.24, 0.7], steel);
    for (let i = 0; i < 6; i++) g.part('band', heap, [-1.6 + i * 0.6, 0.35 + r() * 0.3, -0.2 - r() * 0.45], [0.2 + r() * 0.9, 0.08, 0.1 + r() * 0.3], pick([steel, rust, paint(['#7d3a30', '#39586b', '#c0bcae'])]));
  } });
  /** Pipe or poles on bearers, more below than above. */
  const pipes = (skin: Ink, long: number): Box => ({ half: [long, 0.6, 0.75], build(u, v, turn, y) {
    const id = solid(skin, u, v, [long, 0.16, 0.7], turn, y + 0.3, { health: 2600 });
    for (const x of [-long * 0.6, long * 0.6]) { g.part('band', id, [x, -0.22, 0], [0.14, 0.14, 1.6], wood); for (const z of [-0.78, 0.88]) g.part('band', id, [x, 0.2, z], [0.08, 1, 0.1], steel); }
    g.part('band', id, [0.1, 0.32, 0], [long * 2, 0.3, 1.1], skin); g.part('band', id, [-0.12, 0.6, 0], [long * 2 - 0.3, 0.26, 0.74], skin);
    for (const x of [-long * 0.35, long * 0.4]) g.part('band', id, [x, 0.3, 0], [0.05, 0.94, 1.46], dark);
  } });
  /** White tanks in cages, a cubic metre each. */
  const tanks = (n: number): Box => ({ half: [n * 0.6, 0.6, 0.55], build(u, v, turn, y) {
    const id = solid(g.ink('plaster', '#cfcfc4', 0.5), u, v, [n * 0.6, 0.5, 0.5], turn, y + 0.62, { health: 300 });
    g.part('band', id, [0, -0.54, 0], [n * 1.2, 0.14, 1.06], wood);
    for (const h of [-0.3, 0.05, 0.4]) g.part('band', id, [0, h, 0], [n * 1.2 + 0.03, 0.035, 1.04], steel);
    for (let i = 0; i <= n; i++) g.part('band', id, [(i - n / 2) * 1.2, 0, 0], [0.05, 1.02, 1.05], steel);
    for (let i = 0; i < n; i++) g.part('band', id, [(i - (n - 1) / 2) * 1.2, 0.54, 0], [0.24, 0.09, 0.24], dark);
  } });
  const toilet = (): Box => ({ half: [0.55, 1.12, 0.55], build(u, v, turn, y) {
    const skin = paint(['#3b6a8a', '#4a7a5c'], 0.5), id = solid(skin, u, v, [0.55, 1.1, 0.55], turn, y + 1.08, { health: 120 });
    g.part('band', id, [0, 1.14, 0], [1.16, 0.12, 1.16], white); g.part('band', id, [0, -0.08, -0.55], [0.78, 1.86, 0.03], g.ink('paint', '#c4c8c4', 0.5)); g.part('band', id, [0.28, -0.05, -0.58], [0.06, 0.16, 0.04], dark);
  } });
  /** A lift with its platform down, or a small loader with its bucket on the ground. */
  const machine = (): Box => (chance(0.5) ? { half: [1.25, 1.1, 0.62], build(u, v, turn, y) {
    const orange = paint(['#b5642c', '#3f6f9a'], 0.5), id = solid(orange, u, v, [1.2, 0.26, 0.55], turn, y + 0.44, { health: 900 });
    for (const x of [-0.85, 0.85]) g.part('band', id, [x, -0.2, 0], [0.42, 0.42, 1.24], dark);
    for (let i = 0; i < 3; i++) g.part('band', id, [0, 0.33 + i * 0.12, 0], [2 - i * 0.06, 0.06, 0.7], dark);
    g.part('band', id, [0, 0.7, 0], [2.4, 0.08, 1.1], steel);
    for (const x of [-1.17, 0, 1.17]) for (const z of [-0.52, 0.56]) g.part('band', id, [x, 1.22, z], [0.05, 1, 0.05], orange);
    for (const h of [1.25, 1.7]) for (const z of [-0.52, 0.56]) g.part('band', id, [0, h, z], [2.4, 0.05, 0.05], orange);
  } } : { half: [1.8, 1.05, 0.85], build(u, v, turn, y) {
    const id = solid(yellow, u, v, [1.05, 0.42, 0.62], turn, y + 0.66, { health: 1600 });
    for (const x of [-0.65, 0.65]) g.part('band', id, [x, -0.3, 0], [0.74, 0.74, 1.66], dark);
    g.part('band', id, [-0.1, 0.8, 0], [1.05, 0.8, 1], dark); g.part('band', id, [-0.1, 1.24, 0], [1.2, 0.08, 1.12], yellow);
    for (const z of [-0.6, 0.72]) g.part('band', id, [0.5, 0.42, z], [1.9, 0.14, 0.12], yellow);
    g.part('band', id, [1.5, -0.36, 0], [0.6, 0.5, 1.66], steel);
  } });
  /** Frames for boards and bars, with little left in them. */
  const rack = (): Box => ({ half: [2.2, 1.25, 0.55], build(u, v, turn, y) {
    const id = solid(wood, u, v, [2.1, 0.24, 0.48], turn, y + 0.36, { surface: undefined, health: 500 });
    for (const x of [-2, 0, 2]) for (const z of [-0.45, 0.55]) g.part('band', id, [x, 0.85, z], [0.1, 2.4, 0.1], yellow);
    for (const h of [0.55, 1.35]) { for (const z of [-0.45, 0.55]) g.part('band', id, [0, h, z], [4.1, 0.1, 0.08], yellow); if (chance(0.7)) g.part('band', id, [(r() - 0.5) * 0.6, h + 0.15, 0], [3 + r(), 0.2, 0.8], pick([wood, steel, g.ink('osb', '#b99a68', 0.5)])); }
  } });
  const small = (list: readonly YardId[], count: number, sides: readonly number[]) => { for (let i = 0; i < count; i++) for (let tries = 0; tries < 5; tries++) { const side = pick(sides), ax = side < 2 ? 1 : 0, out = 0.8 + r() * Math.max(reach[side] - 1.6, 0.2), at = low[ax] + r() * (high[ax] - low[ax]), e = side % 2 ? high[1 - ax] + out : low[1 - ax] - out, p: Point = ax ? [e, at] : [at, e]; if (open(...p, 0.4) && !carAt(...p) && g.put(pick(list), ...p, looks[side] + (r() - 0.5) * 0.5)) break; } };

  const other = [0, 1, 2, 3].find((n) => n !== facing && n !== back && n !== aside)!, hidden = [back, aside, other], all = [back, aside, other, facing], large = area > 380;
  switch (firm) {
    case 'storage': {
      // Doors all along both sides, so everything stands at the ends of the row.
      const long = high[0] - low[0] > high[1] - low[1] ? [0, 1] : [2, 3], ends = chance(0.5) ? long : [long[1], long[0]];
      const busy = chance(0.45) ? stand(container(), ends, 1) : stand(covered(), ends, 0.8);
      // Where the lane passes close by, a tank for the washing hose is all that fits.
      if (!busy && !stand(covered(), ends, 0.5)) stand(tanks(1), all, 0.3);
      for (let i = 0; i < (area > 2000 ? 5 : area > 380 ? 2 : 1); i++) if (chance(0.6)) stand(chance(0.7) ? covered() : container(), area > 2000 ? all : ends, area > 2000 ? 4.2 : 0.8);
      small(['boat', 'couch', 'crates', 'mower', 'kayak', 'pallets'], 2 + Math.floor(r() * 3), ends);
      // Posts at the corners, because somebody always turns too early.
      for (const u of [low[0] - 0.35, high[0] + 0.35]) for (const v of [low[1] - 0.35, high[1] + 0.35]) if (open(u, v, 0)) g.block(yellow, u, v, [0.08, 0.5, 0.08], 0, { build: 'steelColumn', surface: 'metal' });
      break;
    }
    case 'body':
      for (let i = 0; i < (large ? 4 : 2); i++) stand(covered(), all);
      if (large || chance(0.35)) stand(container(), hidden);
      if (chance(0.6)) stand(skip(), hidden);
      if (chance(0.5)) stand(tanks(1), hidden, 0.5);
      small(['tyres', 'tyres', 'pallets', 'bin', 'crates'], 4, all);
      break;
    case 'scrap':
      for (let i = 0; i < 5; i++) stand(bales(), all);
      for (let i = 0; i < 3; i++) stand(bay(), all);
      stand(skip(), all); stand(skip(), all); stand(container(), hidden); stand(machine(), all);
      small(['pallets', 'tyres', 'crates', 'propane'], 6, all);
      break;
    case 'rental':
      for (let i = 0; i < 4; i++) stand(machine(), all);
      stand(rack(), hidden, 0.7); stand(rack(), hidden, 0.7); stand(container(), hidden); stand(pipes(steel, 2.4), hidden); if (chance(0.7)) stand(toilet(), hidden, 0.5); stand(toilet(), hidden, 0.5);
      small(['pallets', 'propane', 'ladder', 'mower'], 5, all);
      break;
    case 'lines':
      stand(pipes(g.ink('lumber', '#6f5a45', 0.7), 3.6), hidden); stand(rack(), hidden, 0.7); if (large || chance(0.5)) stand(container(), hidden); if (chance(0.4)) stand(covered(), hidden);
      small(['transformer', 'transformer', 'pallets', 'crates', 'ladder'], 4, hidden);
      break;
    case 'freight':
      if (large || chance(0.4)) stand(trailer(), all);
      if (large && chance(0.6)) stand(trailer(), all);
      stand(container(large && chance(0.4)), hidden); if (chance(0.5)) stand(container(), hidden);
      if (chance(0.6)) stand(tanks(2 + Math.floor(r() * 2)), hidden, 0.6);
      small(['pallets', 'pallets', 'crates', 'tyres'], large ? 6 : 3, all);
      break;
    case 'trade':
      if (chance(0.5)) stand(container(), hidden); else if (chance(0.5)) stand(skip(), hidden);
      if (chance(0.4)) stand(covered(), hidden); if (chance(0.4)) stand(rack(), hidden, 0.7);
      small(['pallets', 'crates', 'propane', 'ladder'], 2, hidden);
  }
}
