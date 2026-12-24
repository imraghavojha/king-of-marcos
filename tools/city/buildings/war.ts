import type { Panel } from '../../../src/shared/city.ts';
import { OPENINGS, PARTS, PanelFlag, skinOf, type BuildingLook, type Opening, type Part } from '../../../src/client/world/buildings/look.ts';
import type { Lot } from './lots.ts';
import type { Family } from './style.ts';

// What the season and the army have left on ordinary houses. The client dresses whole blocks while a mission occupies
// them; these are the few houses it happened to before, and they look the same every day.

interface Made { building: { panels: Panel[] }; look: BuildingLook }
interface Ground { family: Family; street: boolean; tall: number; at: readonly [number, number]; porchDeep: number }

/** Where the army has slept: x, z, how far it wanders, and how likely it makes trouble for a house next door. */
const CAMPS: readonly (readonly [number, number, number, number])[] = [
  [2640, -400, 700, 0.2], [3536, -310, 320, 0.07], [1300, -190, 480, 0.09], [600, 80, 360, 0.08], [464, 100, 300, 0.05], [-180, 690, 420, 0.1],
  [-655, 186, 380, 0.13], [-554, 0, 380, 0.12], [-245, 10, 420, 0.11],
];
/** The chance that a house here has been touched: one in ninety far from any camp, one in five beside the largest. */
export const trouble = (x: number, z: number) => CAMPS.reduce((p, [cx, cz, far, most]) => Math.max(p, most * (1 - Math.hypot(x - cx, z - cz) / far)), 0) + 0.011;

const HOMES = new Set<Family>(['bungalow', 'victorian', 'ranch', 'suburban', 'duplex', 'trailer', 'garden']);
const GLASS = new Set<Opening>(['sash', 'pair', 'picture', 'slider', 'storefront', 'ribbon']);

export function aftermath(made: Made, meta: Uint8Array, house: number, lot: Lot | null, g: Ground, r: () => number): string[] {
  const { panels } = made.building, marks: string[] = [], home = HOMES.has(g.family), chance = (p: number) => r() < p;
  const style = (i: number) => OPENINGS[meta[i * 4 + 2]], front = (i: number) => (meta[i * 4 + 3] & PanelFlag.front) !== 0;
  const ink = (layer: string, color: string, dirt = 0.4) => (lot ? lot.ink(layer, color, dirt) : skinOf('trim'));
  const box = (panel: number, x: number, y: number, z: number, a: number, b: number, d: number, skin: number) => { made.look.parts.push([PARTS.indexOf('pilaster'), panel, ...[x, y, z, a, b, d].map((n) => Math.round(n * 1000) / 1000), skin, -1] as unknown as Part); };
  if (!lot) return marks;
  const doors: number[] = [], glass: number[] = [], garages: number[] = [], posts: number[] = [];
  for (let i = 0; i < house; i++) {
    const p = panels[i];
    if (p.storey) continue;
    if (p.kind === 'door' && style(i) === 'panelDoor' && front(i)) doors.push(i);
    if (p.kind === 'door' && style(i) === 'garageDoor') garages.push(i);
    if (p.kind === 'window' && GLASS.has(style(i)) && front(i)) glass.push(i);
    if (p.kind === 'column' && p.build === 'woodPost' && p.half[0] < 0.12 && p.half[1] > 0.9 && !(meta[i * 4 + 3] & PanelFlag.indoors)) posts.push(i);
  }

  // December.
  if (home && g.family !== 'garden' && doors.length && chance(0.17)) {
    const green = ink('shake', '#3f5a3a', 0.2), red = ink('canvas', '#a03a34', 0.1), id = doors[0];
    for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2; box(id, Math.cos(t) * 0.19, 0.42 + Math.sin(t) * 0.19, -0.045, 0.13, 0.13, 0.055, green); }
    for (const s of [-1, 1]) box(id, s * 0.06, 0.22, -0.1, 0.1, 0.07, 0.03, red);
    box(id, 0, 0.12, -0.1, 0.05, 0.16, 0.02, red);
    marks.push('wreath');
  }
  if (home && g.family !== 'garden' && chance(0.055)) {
    // The tree is out before New Year. It lies where the lorry would have come.
    const at = lot.kerb(0.2 + r() * 0.6, 1.1);
    if (at) {
      const pine = ink('shake', '#4a5c3a', 0.3), dry = ink('shake', '#6b6a42', 0.4), id = lot.block(chance(0.5) ? pine : dry, at[0], at[1], [0.8, 0.17, 0.17], lot.across + (r() - 0.5) * 0.7, { surface: 'foliage', health: 40 });
      if (id >= 0) {
        // Whorls of branches along the trunk, each a flat cross, with air between them.
        for (let i = 0; i < 12; i++) { const wide = 0.98 - i * 0.078 + (i % 3) * 0.05, x = -0.72 + i * 0.135, skin = i % 3 === 1 ? dry : pine; box(id, x, wide * 0.1, wide * 0.21, 0.045, wide * 0.74, wide * 0.42, skin); box(id, x + 0.03, wide * 0.06, wide / 2, 0.045, wide * 0.36, wide, skin); }
        box(id, -0.98, 0, 0.05, 0.42, 0.1, 0.1, ink('charred', '#5a4636', 0.4));
        marks.push('tree at the kerb');
      }
    }
  }

  const p = trouble(...g.at);
  if (!chance(home ? p : p * 0.7) || ['shed', 'canopy', 'crane', 'site', 'deck', 'church'].includes(g.family) || g.family.startsWith('campus')) return marks;
  const roll = r(), lawn = lot.reach[lot.facing] > 2.5;
  const spill = (n: number) => { let out = 0; const soft = ['couch', 'chairs', 'crates', 'freezer', 'cooler', 'crates', 'washing'] as const; for (let i = 0; i < n * 2 && out < n; i++) if (lot.strew(soft[Math.floor(r() * soft.length)])) out++; if (chance(0.6)) { const at = lot.spot(); if (at && lot.block(ink('canvas', chance(0.5) ? '#c9c4b6' : '#a8b0b8', 0.7), at[0], at[1], [0.7, 0.12, 0.98], r() * 3, { surface: 'cloth', health: 60 }) >= 0) out++; } return out; };
  if (home && doors.length && roll < 0.36) {
    // Broken into. The door lies where it fell, or hangs on what is left of its hinge.
    const id = doors[0], d = panels[id], c = Math.cos(d.yaw), s = Math.sin(d.yaw), out = g.porchDeep + 1.3 + r() * 1.4, x = d.center[0] - s * out + c * (r() - 0.5) * 2, z = d.center[2] - c * out - s * (r() - 0.5) * 2;
    if (lawn && lot.openAt(x, z) && chance(0.65)) Object.assign(d, { center: [x, lot.heightAt(x, z) + 0.05, z], pitch: Math.PI / 2 - 0.03, yaw: d.yaw + (r() - 0.5) * 1.6, supports: [], need: 0, furnishing: true });
    else { const w = d.half[0], swing = 1.9 + r() * 0.5; Object.assign(d, { center: [d.center[0] - c * w + Math.cos(d.yaw + swing) * w, d.center[1] - 0.04, d.center[2] + s * w - Math.sin(d.yaw + swing) * w], yaw: d.yaw + swing, pitch: 0.07 }); }
    marks.push('door off its hinges');
    if (lawn && spill(1 + Math.floor(r() * 3))) marks.push('furniture on the lawn');
  } else if (roll < 0.72 && glass.length) {
    // Boards over the glass, from inside the house or from somebody's fence. Half of these still have people behind them.
    const wood = [ink('osb', '#b99a68', 0.4), ink('planks', '#a3937c', 0.6), ink('lumber', '#c4a878', 0.4)], sheet = chance(0.3);
    for (const id of glass.slice(0, 8)) {
      if (chance(0.12)) continue;
      const w = panels[id], wall = panels[w.supports[0]], z = -(wall?.half[2] ?? 0.12) - 0.03, [a, h] = w.half;
      if (sheet && a < 1.3) { box(id, 0, 0, z, a * 2 + 0.24, h * 2 + 0.16, 0.02, wood[0]); continue; }
      const n = Math.max(2, Math.round(h * 2 / 0.42));
      for (let i = 0; i < n; i++) box(id, (r() - 0.5) * 0.2, -h + (h * 2 * (i + 0.5)) / n + (r() - 0.5) * 0.09, z - (i % 2) * 0.02, a * 2 + 0.25 + r() * 0.3, 0.15 + r() * 0.07, 0.025, wood[1 + (i % 2)]);
    }
    marks.push('boarded windows');
    if (home && chance(0.5)) { lot.strew('cooler'); lot.strew('firepit'); marks.push('people behind the boards'); }
  } else if ((roll < 0.86 || !posts.length || !lawn) && (garages.length || doors.length)) {
    // A saint in chalk: a round head in a ring, a robe, a staff. It takes a minute and it means: leave these people alone.
    const id = garages[0] ?? doors[0], big = garages.length > 0, k = big ? 1 : 0.62, chalk = ink('plaster', '#e9e6da', 0.1), z = big ? -0.016 : -0.026, t = 0.035, at = (x: number, y: number, a: number, b: number) => box(id, x * k, y * k + (big ? 0 : 0.1), z, a * k, b * k, 0.006, chalk);
    for (let i = 0; i < 14; i++) { const q = (i / 14) * Math.PI * 2; at(Math.cos(q) * 0.27, 0.55 + Math.sin(q) * 0.27, 0.07, 0.07); if (i % 2) at(Math.cos(q) * 0.13, 0.53 + Math.sin(q) * 0.15, 0.05, 0.05); }
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) at(s * (0.13 + i * 0.032), 0.3 - i * 0.13, t, 0.14);
    at(0, -0.81, 0.86, t); at(0, 0.02, 0.42, t); at(0.56, -0.08, t, 1.42); at(0.56, 0.5, 0.26, t);
    marks.push('saint in chalk');
  } else if (posts.length && lawn && home) {
    // Somebody rides this way every evening: hay, a trough and a rope on the post. The horse itself has to come from the client.
    const post = panels[posts[Math.floor(posts.length / 2)]], d = Math.hypot(post.half[0], 0), [u, v] = lot.planAt(post.center[0], post.center[2]), hay = lot.put('hay', u + lot.toward[0] * (1.5 + d), v + lot.toward[1] * (1.5 + d), r() * 3), steel = ink('steel', '#92948d', 0.6);
    const tub = lot.block(steel, u + lot.toward[0] * 1.5 + lot.toward[1] * 1.6, v + lot.toward[1] * 1.5 + lot.toward[0] * 1.6, [0.75, 0.28, 0.3], lot.across, { surface: 'metal', health: 120 }), id = posts[Math.floor(posts.length / 2)];
    for (let i = 0; i < 3; i++) box(id, 0, -0.15 + i * 0.045, post.half[2] + 0.02, post.half[0] * 2 + 0.05, 0.035, post.half[2] * 2 + 0.04, ink('canvas', '#a38a5c', 0.5));
    if (hay || tub >= 0) marks.push('a horse was tied here');
  }
  return marks;
}
