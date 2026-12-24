import type { Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { OPENINGS, type PartKind } from '../../../src/client/world/buildings/look.ts';
import type { Ink } from './porch.ts';
import type { Family, Source } from './style.ts';
import type { Trade } from './trades.ts';

// What a shop puts in its window. The client's glass is a picture of a room and cannot be looked through, so everything
// stands within a hand's width before the pane, inside the depth of the frame, where it reads as pressed up behind it.

interface Hand {
  panels: Panel[]; meta: number[];
  part(kind: PartKind, panel: number, at: Vec3, size: Vec3, skin?: Ink, text?: string): void;
  ink(layer: string, color: string, dirt?: number): number;
}
export type Display = 'diner' | 'bar' | 'clothes' | 'goods' | 'store' | 'service' | 'vacant';

/** What is sold here, as far as the name says. The rest is settled by the number of the house. */
export function displayOf(b: Source, family: Family, trade: Trade, roll: number): Display | null {
  if (!['strip', 'downtown', 'fuel', 'fastFood', 'bigBox'].includes(family)) return null;
  const name = b.name ?? '';
  if (trade === 'bar') return 'bar';
  if (trade === 'diner' || family === 'fastFood' || /Taco|Pizza|Grill|Cafe|Coffee|Kitchen|Barbecue|Bakery|Donut|Subway|Burger|Sushi|Restaurant/i.test(name)) return 'diner';
  if (family === 'fuel' || /Mart|Food|Liquor|Grocer|Pharm|Drug|Dollar|Market|Vape|Smoke|Elev|Store|Beverage/i.test(name)) return 'store';
  if (/Salon|Barber|Nail|Insur|Tax|Bank|Law|Title|Realty|Clinic|Dental|Vision|Therapy|Loan|Cash|Credit|Church|Office|Center|Laund|Clean/i.test(name)) return 'service';
  if (/Boutique|Cloth|Fashion|Outfit|Dress|Shoe|Tux|Bridal|Resale|Thrift/i.test(name)) return 'clothes';
  if (name) return roll < 0.5 ? 'goods' : 'service';
  return roll < 0.13 ? 'vacant' : roll < 0.4 ? 'goods' : roll < 0.62 ? 'service' : roll < 0.82 ? 'clothes' : 'store';
}

const CLOTH = ['#7a2f33', '#2f4a63', '#c8a45a', '#4f6b52', '#d9cfba', '#5b4a63', '#a85a3c', '#33383d'], GOODS = ['#a8452f', '#2f5a7a', '#c79a3c', '#4a6e4f', '#d8cbb0', '#7a5a42', '#8c8f8a', '#b86f7a'];

export function dressShop(k: Hand, what: Display, r: () => number): void {
  const pick = <T>(list: readonly T[]) => list[Math.floor(r() * list.length)], chance = (p: number) => r() < p, between = (a: number, b: number) => a + (b - a) * r();
  const paper = k.ink('plaster', '#e4dcc8', 0.15), kraft = k.ink('canvas', '#a88a62', 0.4), dark = k.ink('paint', '#26282a', 0.2), wood = k.ink('lumber', '#a58560', 0.3), red = k.ink('paint', '#9c3a2e', 0.15), blue = k.ink('paint', '#2f4f73', 0.15), green = k.ink('paint', '#3c5f48', 0.15);
  const windows = k.panels.flatMap((p, i) => (p.storey === 0 && p.kind === 'window' && OPENINGS[k.meta[i * 4 + 2]] === 'storefront' ? [i] : [])), doors = k.panels.flatMap((p, i) => (p.storey === 0 && p.kind === 'door' && OPENINGS[k.meta[i * 4 + 2]] === 'glassDoor' ? [i] : []));
  const lamps = chance(0.3), seed = Math.floor(r() * 60) * 3 + (chance(0.5) ? 0 : 1), own = pick([red, blue, green]), cloth = k.ink('canvas', pick(['#a03a34', '#e0d6bf', '#4c6a4e', '#c9a35a']), 0.25);
  let said = 0;
  windows.forEach((id, n) => {
    const [w, h] = k.panels[id].half, Z = 0.014;
    const box = (x: number, y: number, a: number, b: number, d: number, skin: Ink, z = Z) => k.part('pilaster', id, [x, y, z], [a, b, d], skin);
    /** A board or a painted patch with words on it. Letters shine a little at night where there is power. */
    const words = (x: number, y: number, a: number, b: number, text: string, skin: Ink = own) => { box(x, y, a, b, 0.012, skin); k.part('sign', id, [x, y, Z - 0.012], [a, b, 0.02], skin, text); };
    const floor = -h + 0.05, sill = (b = 0.16) => box(0, floor + b / 2, w * 2 - 0.12, b, 0.05, wood);
    const papers = (count: number) => { for (let i = 0; i < count; i++) { const a = between(0.2, 0.34); box(between(-w + 0.35, w - 0.35), between(-0.1, Math.max(h * 0.45, 0.1)), a, a * 1.35, 0.004 + i * 0.002, pick([paper, paper, k.ink('plaster', '#d9c77a', 0.15), k.ink('plaster', '#c98f86', 0.15)])); } };
    if (lamps) k.part('strings', id, [0, h - 0.04, 0.02], [w * 2 - 0.2, 0, seed], 'trim');
    if (what === 'vacant') {
      // Brown paper from a roll, taped up in sheets, and one has come down.
      const count = Math.max(2, Math.round((w * 2) / 0.9)), gone = Math.floor(r() * count * 1.6);
      for (let i = 0; i < count; i++) if (i !== gone || count < 3) box(-w + 0.05 + ((w * 2 - 0.1) * (i + 0.5)) / count, between(-0.04, 0.04), (w * 2 - 0.1) / count + 0.02, h * 2 - between(0.12, 0.3), 0.004 + (i % 2) * 0.003, kraft);
      if (n % 2 === 0) words(0, h * 0.15, Math.min(1.5, w * 1.5), 0.42, 'FOR LEASE', red);
      return;
    }
    if (what === 'diner') {
      // Half a curtain on a brass rail, so that nobody watches you eat.
      const top = floor + h * 0.85, folds = Math.max(4, Math.round(w * 4)), brass = k.ink('steel', '#a58a4a', 0.2), fold = k.ink('canvas', '#6f5a48', 0.4);
      box(0, (top + floor) / 2, w * 2 - 0.12, top - floor, 0.018, cloth); box(0, top + 0.015, w * 2 - 0.1, 0.03, 0.045, brass);
      for (let i = 1; i < folds; i++) box(-w + (w * 2 * i) / folds + between(-0.04, 0.04), (top + floor) / 2 - 0.01, 0.022, top - floor - 0.04, 0.024, fold);
      if (n % 2 === 0) words(w > 0.8 ? -w * 0.45 : 0, Math.min(top + 0.36, h - 0.35), Math.min(0.8, w), 0.3, n ? 'MENU' : 'OPEN', n ? dark : red);
      if (chance(0.6)) box(w * 0.5, Math.min(top + 0.3, h - 0.3), 0.28, 0.4, 0.006, paper);
      return;
    }
    if (what === 'bar') {
      // Painted black to the height of a man sitting down; signs above it.
      box(0, floor + h * 0.4, w * 2 - 0.12, h * 0.8, 0.008, dark);
      words(0, Math.min(floor + h * 1.25, h - 0.3), Math.min(1.5, w * 1.5), 0.36, said++ % 2 ? 'OPEN' : 'COLD BEER', said % 2 ? own : red);
      papers(2 + Math.floor(r() * 4));
      return;
    }
    if (what === 'service') {
      // Upright blinds, drawn to one side, a plant that wants water, and paper about paper.
      const slats = Math.round(w * between(4, 9)), from = chance(0.5) ? -1 : 1, blind = k.ink('canvas', '#d2cbb8', 0.3), tall = h * 2 - 0.16;
      for (let i = 0; i < slats; i++) box(from * (w - 0.12 - i * 0.12), 0.02, 0.085, tall, 0.012 + (i % 2) * 0.006, blind);
      box(0, h - 0.08, w * 2 - 0.12, 0.06, 0.05, 'frame'); sill(0.1);
      if (n % 2 === 0) { const x = -from * w * 0.5; box(x, floor + 0.24, 0.24, 0.26, 0.07, k.ink('clayTile', '#9a6248', 0.4)); for (let i = 0; i < 6; i++) box(x + (i - 2.5) * 0.06, floor + 0.5 + (i % 3) * 0.07, 0.035, 0.32 + (i % 3) * 0.13, 0.03 + (i % 2) * 0.02, k.ink('shake', '#4a6a44', 0.2)); }
      if (n === 0) words(-from * w * 0.35, h * 0.35, 0.62, 0.24, 'OPEN', own); else if (chance(0.5)) papers(1 + Math.floor(r() * 2));
      return;
    }
    if (what === 'store') {
      // The backs of the shelves stand against the glass, and what is cheap this week hangs above them.
      const top = Math.min(floor + 1.25, h - 0.45), rows = Math.max(2, Math.round((top - floor) / 0.4)), step = (top - floor) / rows;
      box(0, (top + floor) / 2, w * 2 - 0.12, top - floor, 0.006, dark);
      for (let i = 0; i < rows; i++) {
        const y = floor + i * step;
        box(0, y + 0.02, w * 2 - 0.12, 0.035, 0.06, 'frame');
        for (let x = -w + 0.12; x < w - 0.22;) { const a = between(0.14, 0.4), b = between(0.5, 0.85) * step; if (chance(0.88)) box(x + a / 2, y + 0.04 + b / 2, a - 0.025, b, 0.045, k.ink('paint', pick(GOODS), 0.2)); x += a; }
      }
      if (h - top > 0.55) words(0, (top + h) / 2 - 0.06, Math.min(1.7, w * 1.5), 0.4, ['COLD BEER', 'LOTTERY', 'ICE', 'OPEN'][said++ % 4], [red, green, blue, red][said % 4]);
      return;
    }
    // A cloth or a painted board closes the window to the shop behind, and a valance hides the tube lights.
    const back = k.ink(chance(0.5) ? 'canvas' : 'planks', pick(['#6b5a48', '#8a7f6c', '#54605f', '#7d4b40', '#a39a86']), 0.3), high = h * between(1.05, 1.45);
    box(0, floor + high / 2, w * 2 - 0.12, high, 0.003, back); box(0, h - 0.13, w * 2 - 0.12, 0.17, 0.03, chance(0.5) ? cloth : own);
    sill(0.2);
    if (what === 'clothes') {
      // Figures without faces, in last year's coats.
      const count = Math.max(1, Math.round(w * 1.15)), skin = k.ink('plaster', '#d8c6ae', 0.1), tall = Math.min(h * 2 - 0.42, 1.62), s = tall / 1.62;
      for (let i = 0; i < count; i++) {
        const x = -w + (w * 2 * (i + 0.5)) / count + between(-0.08, 0.08), y = floor + 0.2, coat = k.ink('canvas', pick(CLOTH), 0.15), skirt = k.ink('canvas', pick(CLOTH), 0.15), at = (ax: number, ay: number, a: number, b: number, d: number, ink: Ink) => box(x + ax * s, y + ay * s, a * s, b * s, d, ink);
        if (chance(0.55)) { at(0, 0.6, 0.4, 0.5, 0.05, skirt); at(0, 0.4, 0.46, 0.2, 0.05, skirt); at(0, 0.16, 0.03, 0.32, 0.03, 'frame'); } else for (const e of [-0.085, 0.085]) at(e, 0.42, 0.14, 0.82, 0.045, skirt);
        at(0, 1.05, 0.36, 0.46, 0.06, coat); at(0, 1.23, 0.45, 0.13, 0.065, coat); for (const e of [-0.215, 0.215]) at(e, 0.98, 0.09, 0.5, 0.05, coat);
        at(0, 1.34, 0.08, 0.1, 0.045, skin); at(0, 1.46, 0.15, 0.2, 0.055, skin);
      }
    } else {
      // Goods in steps, tall ones at the back, the way every hardware shop has done it since there was plate glass.
      for (let row = 0; row < 2; row++) for (let x = -w + 0.12; x < w - 0.25;) {
        const a = between(0.16, 0.5), b = row ? between(0.15, 0.4) : between(0.45, Math.min(1.1, h * 1.1));
        if (chance(row ? 0.6 : 0.8)) { const tone = k.ink(pick(['paint', 'planks', 'canvas', 'paint']), pick(GOODS), 0.25); box(x + a / 2, floor + 0.2 + b / 2, a - 0.04, b, row ? 0.075 : 0.035, tone); if (!row && b > 0.7) box(x + a / 2, floor + 0.2 + b * 0.62, a - 0.12, b * 0.3, 0.045, paper); }
        x += a + (row ? 0.12 : 0.03);
      }
      // A shelf across the middle of a tall window, for what is small and dear.
      const y = floor + Math.min(h * 1.22, 1.35);
      if (h > 0.9) { box(0, y, w * 2 - 0.12, 0.03, 0.06, wood); for (let x = -w + 0.15; x < w - 0.2; x += between(0.16, 0.34)) if (chance(0.8)) { const b = between(0.1, 0.32); box(x, y + 0.015 + b / 2, between(0.09, 0.16), b, 0.05, k.ink('paint', pick(GOODS), 0.2)); } }
    }
    if (n === 0 || chance(0.22)) words(0, h - (h > 0.95 ? 0.84 : 0.3), Math.min(0.9, w), 0.3, n && chance(0.5) ? 'SALE' : 'OPEN', own); else if (chance(0.35)) papers(2);
  });
  // The door says when, and has a bar to push.
  doors.forEach((id, n) => {
    const [w, h] = k.panels[id].half, x = w > 0.7 ? -w / 2 : 0;
    k.part('pilaster', id, [x, -h + 0.13, 0.016], [w > 0.7 ? w - 0.14 : w * 2 - 0.14, 0.2, 0.012], k.ink('steel', '#8d8f8a', 0.4));
    if (what === 'vacant') { k.part('pilaster', id, [x, 0.02, 0.016], [w > 0.7 ? w - 0.14 : w * 2 - 0.14, h * 2 - 0.3, 0.005], kraft); return; }
    k.part('pilaster', id, [x, 0.28, 0.016], [0.24, 0.3, 0.005], paper);
    if (n === 0) { k.part('pilaster', id, [-x, 0.42, 0.016], [0.44, 0.2, 0.012], red); k.part('sign', id, [-x, 0.42, 0.004], [0.44, 0.2, 0.02], red, 'OPEN'); }
  });
}
