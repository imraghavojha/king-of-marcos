import type { Vec3 } from '../../../src/shared/types.ts';
import type { Opening, PartKind, SkinId } from '../../../src/client/world/buildings/look.ts';
import type { Family } from './style.ts';

// What the sides and backs of real buildings collect: service gear, repairs, water marks, old paint.

export interface Row { side: 'front' | 'side' | 'back'; party: boolean; length: number; storey: number; ids: number[]; widths: number[]; holes: { style: Opening; w: number; h: number; sill: number }[]; tall?: number; lift?: number }
interface Input { family: Family; rows: Row[]; storeys: number; tall: number; thick: number; ground: number; masonry: boolean; render: boolean; flat: boolean; home: boolean; street: string; art: number; words?: boolean }
type Put = (kind: PartKind, panel: number, at: Vec3, size: Vec3, skin: SkinId, text?: string) => void;

/** Trades painted on walls long ago. No names, so nothing to change a letter in. */
const GHOSTS = ['FEED & SEED', 'DRY GOODS', 'HARDWARE', 'COLD STORAGE', 'GROCERIES', 'COTTON', 'SADDLES', 'ICE', 'FURNITURE', 'AUTO PARTS', 'BAKERY', 'DRUGS', 'BILLIARDS', 'LUMBER & PAINT'];

export function dressSides(put: Put, input: Input, r: () => number): void {
  const { family, rows, storeys, thick, ground, masonry, render, flat, home } = input, z = -thick / 2, trade = !home && !['canopy', 'crane', 'site', 'deck', 'shed'].includes(family);
  let gas = false, art = false;
  const chance = (p: number) => r() < p, between = (a: number, b: number) => a + (b - a) * r();
  for (const row of rows) {
    const { ids, widths, holes, storey: n } = row, tall = row.tall ?? input.tall, lift = row.lift ?? 0, quiet = row.side !== 'front';
    if (row.party && n === 0) continue;
    const clear = new Set<number>();
    (() => {
    // One painted wall at most: the longest run of blank bays on this row, cut to the panels it crosses.
      if (art || !trade || row.side === 'back' && !chance(0.4) || (family === 'bigBox' && !chance(0.3))) return;
      let from = -1, best = { from: 0, to: 0, long: 0 }, long = 0;
      for (let i = 0; i <= ids.length; i++) {
        if (i < ids.length && holes[i].w < 0.2) { if (from < 0) { from = i; long = 0; } long += widths[i]; } else { if (from >= 0 && long > best.long) best = { from, to: i, long }; from = -1; }
      }
      if (best.long < 4.6 || !chance(input.art)) return;
      art = true;
      const seed = Math.floor(r() * 250), painted = input.words === false || chance(masonry && ['downtown', 'strip', 'warehouse'].includes(family) ? 0.45 : 0.75), wide = Math.min(best.long - 0.5, painted ? 11 : 7.5), high = painted ? Math.min(tall - lift - 0.5, 3.6) : Math.min(1.15, tall * 0.35), text = GHOSTS[Math.floor(r() * GHOSTS.length)];
      let x = -best.long / 2;
      for (let i = best.from; i < best.to; i++) { const mid = x + widths[i] / 2; x += widths[i]; if (Math.abs(mid) < wide / 2 + widths[i] / 2) clear.add(ids[i]); put(painted ? 'mural' : 'ghost', ids[i], [-mid, painted ? lift / 2 + 0.05 : tall * 0.12, z], [wide, high, seed], 'accent', painted ? undefined : text); }
    })();
    let along = 0, wired = false, sinceSpout = between(2, 7);
    ids.forEach((panel, i) => {
      const w = widths[i], hole = holes[i], blank = hole.w < 0.2, low = -tall / 2 + lift, free = (w - hole.w) / 2, door = hole.style.endsWith('Door');
      along += w; sinceSpout += w;
      // Water: below sills, at the foot of the wall, and down from the coping.
      if (hole.sill > 0.4 && hole.w > 0.4 && chance(masonry || render ? 0.55 : 0.3)) put('stain', panel, [(chance(0.5) ? -1 : 1) * hole.w * 0.42, low + hole.sill - 0.42, z], [0.3, 0.85, between(0.25, 0.5)], 'wall');
      if (n === storeys - 1 && flat && chance(0.5)) put('stain', panel, [between(-0.35, 0.35) * w, tall / 2 - 0.55, z], [between(0.4, 1.1), 1.15, between(0.25, 0.5)], 'wall');
      if (n === 0 && !(hole.w && hole.sill < 0.3) && chance(quiet ? 0.6 : 0.35)) put('stain', panel, [between(-0.3, 0.3) * w, low + 0.2, z], [Math.min(w * 0.9, between(1.2, 2.6)), 0.55, between(0.25, 0.45)], 'wall');
      // Flat roofs drain down the outside every nine metres or so.
      if (flat && n === storeys - 1 && quiet && !row.party && free > 0.35 && sinceSpout > 9) {
        sinceSpout = 0;
        put('downspout', panel, [w / 2 - 0.2, 0, z], [0.08, storeys * tall + ground, tall / 2], 'trim');
        if (n === 0) put('stain', panel, [w / 2 - 0.2, low + 0.3, z], [0.95, 0.8, 0.6], 'wall');
      }
      if (row.party || !quiet && !blank) return;
      if (clear.has(panel)) return;
      if (quiet && blank) {
        const roll = r();
        // An opening nobody needs any more, on the same line as the live ones.
        if (masonry && roll < 0.34) { const tw = between(0.85, 1.25), th = Math.min(between(1.2, 1.7), tall - 1.2); put('blocked', panel, [0, low + 0.95 + th / 2, z], [tw, th, chance(0.4) ? 1 : 0], 'accent'); }
        else if (roll < 0.48 && trade) put('louvre', panel, [between(-0.2, 0.2) * w, n ? tall / 2 - 0.8 : tall / 2 - 0.7, z], [between(0.5, 1.1), between(0.4, 0.7), 0.08], 'frame');
        else if (roll < 0.66 && (render || masonry)) put('patch', panel, [between(-0.25, 0.25) * w, between(-0.25, 0.2) * tall, z], [between(0.7, Math.min(2.2, w * 0.8)), between(0.5, 1.3), Math.floor(r() * 250)], chance(0.5) ? 'accent' : 'base');
        if (chance(trade ? 0.2 : 0.07) && w > 1.6) { const count = storeys > 1 && chance(0.4) ? 2 : 1; put('splitUnit', panel, [between(-0.25, 0.25) * w, n ? low + 0.9 : low + between(1.9, 2.4), z], [0.86, 0.6, count], 'frame'); }
      }
      if (quiet && n === 0 && !wired && free > 0.5 && i > 0 && chance(0.45)) { wired = true; put('conduit', panel, [-w / 2 + 0.28, low, z], [tall * (storeys > 1 && chance(0.5) ? 1.6 : 0.96), between(1.2, Math.min(w * 1.6, 5)), Math.floor(r() * 200)], 'frame'); }
      if (quiet && n === 0 && !gas && trade && blank && chance(0.35)) { gas = true; put('gasMeters', panel, [0, low - ground + 0.05, z], [Math.min(0.42 * (1 + Math.floor(r() * 5)), w - 0.5), 0.75, 0.32], 'frame'); }
      if (quiet && n === 0 && door && trade) { put('hood', panel, [0, low + hole.sill + hole.h + 0.28, z], [hole.w + 0.7, 0.12, 0.85], 'trim'); if (free > 0.4) for (const s of [-1, 1]) put('stain', panel, [s * (hole.w / 2 + 0.3), low + 0.35, z], [0.55, 0.75, 0.42], 'wall'); }
      if (quiet && n === 0 && trade && !blank && hole.style === 'small' && chance(0.7)) put('bars', panel, [0, low + hole.sill + hole.h / 2, z], [hole.w + 0.12, hole.h + 0.12, 0.09], 'frame');
    });
  }
}
