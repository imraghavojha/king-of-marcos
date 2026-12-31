import { readdirSync, readFileSync } from 'node:fs';
import { matchingSites } from '../city/heroes/arba-props/sites.mjs';
import { STEP } from '../../src/shared/over.ts';

const root = new URL('../city/heroes/', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const { models } = read('arba-props/library.json');
const lists = {};
for (const dir of readdirSync(root).filter((d) => /^arba/.test(d))) {
  for (const f of readdirSync(new URL(dir, root))) if (/^props(\.live)?\.json$/.test(f)) lists[dir + '/' + f] = read(dir + '/' + f);
}

// Library bounds use the modeller's (right, forward, up). The client packs (right, up, -forward)
// and applies Euler(rx, turn, -ry, 'YXZ'). Keep the turn on the box and fit the tilt before it.
export function bounds(row, { low, high } = models[row[0]]) {
  const [, x, y, z, yaw, rx, ry, scale] = row;
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    a = Math.cos(rx),
    b = Math.sin(rx),
    k = Math.cos(ry),
    q = Math.sin(ry);
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (const X of [low[0], high[0]])
    for (const Y of [low[1], high[1]])
      for (const Z of [low[2], high[2]]) {
        const up = Z * k - X * q;
        const p = [X * k + Z * q, up * a + Y * b, up * b - Y * a];
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], p[i] * scale);
          hi[i] = Math.max(hi[i], p[i] * scale);
        }
      }
  const [u, h, v] = lo.map((t, i) => (t + hi[i]) / 2);
  return { center: [x + c * u + s * v, y + h, z - s * u + c * v], half: hi.map((t, i) => (t - lo[i]) / 2), yaw };
}

export function contains(box, [x, y, z], pad = 0) {
  const [X, Y, Z] = box.center,
    [a, b, d] = box.half,
    c = Math.cos(box.yaw),
    s = Math.sin(box.yaw);
  return Math.abs(y - Y) <= b + pad && Math.abs((x - X) * c - (z - Z) * s) <= a + pad && Math.abs((x - X) * s + (z - Z) * c) <= d + pad;
}

// Soft fabric and skins on doors and windows. None is a freestanding piece.
const soft =
  /^(duvet_|clothes_|coat_|shirt_|hoodie_|rail_coats|scatter_cushion|throw_pillows|curtain_|flat_two|door_steel|dec_menus|glass_jag|power_strip|phone_charger|bag_paper|backpack_|plunger|plastic_broom|umbrella|trashbag)/;
export function substantial(name, { center: [, y], half: [w, h, d] }, floor) {
  return !soft.test(name) && Math.min(w, d) >= 0.085 && h >= 0.175 && y - h < floor + 1.75 && y + h > floor + STEP;
}
function parts(row) {
  const part = (low, high) => bounds(row, { low, high });
  // hard.py: the slot over the worktop stays open. yard.py: air above the seat stays open.
  switch (row[0]) {
    case 'kitchen_run':
      return [part([-1.05, 0, 0], [1.05, 0.62, 0.92]), part([-1.05, 0, 1.42], [1.05, 0.35, 2.225])];
    case 'floor_lamp':
      return [part([-0.05, -0.05, 0], [0.05, 0.05, 1.24]), part([-0.17, -0.17, 1.24], [0.17, 0.17, 1.545])];
    case 'closet_sides':
      return [part([-0.64, 0, 0], [0.02, 0.62, 2.12]), part([0.6, 0, 0], [0.64, 0.62, 2.12]), part([-0.64, 0, 2.1], [0.64, 0.62, 2.16])];
    case 'fridge_open': {
      const hinge = part([0.41, 0.625, 0], [0.41, 0.625, 0]);
      const door = [...row];
      door.splice(1, 4, ...hinge.center, row[4] - (104 * Math.PI) / 180);
      return [part([-0.41, 0, 0], [0.41, 0.66, 1.75]), bounds(door, { low: [-0.82, -0.112, 0.06], high: [0, 0.065, 1.16] })];
    }
    // From the vertex extents by height in library.bin. Wheels or splayed
    // feet should not make air over the front half of the seat stop the lens.
    case 'dining_chair_02':
      return [part([-0.22, -0.18, 0], [0.22, 0.29, 0.485]), part([-0.21, -0.29, 0.455], [0.21, -0.075, 0.975])];
    case 'plastic_monobloc_chair_01':
      return [
        part([-0.315, -0.25, 0], [0.315, 0.31, 0.455]),
        part([-0.265, -0.31, 0.43], [0.265, -0.16, 0.88]),
        ...[-0.295, 0.245].map((x) => part([x, -0.175, 0.45], [x + 0.05, 0.19, 0.655])),
      ];
    case 'chair_gaming':
      return [part([-0.355, -0.27, 0], [0.355, 0.25, 0.69]), part([-0.25, -0.45, 0.5], [0.25, -0.2, 1.39])];
    case 'chair_task':
      return [part([-0.305, -0.25, 0], [0.305, 0.24, 0.52]), part([-0.21, -0.35, 0.5], [0.21, -0.2, 1.06])];
    default:
      return [bounds(row)];
  }
}

export function arba(slug, building, original = false) {
  const site = matchingSites(lists, { [slug]: building.panels.length }, 1, original)[slug];
  if (!site) throw Error('No matching list for ' + slug);
  const missing = [],
    conditional = [],
    bare = [],
    seen = new Set();
  for (const row of site.props) {
    const [name, , , , , , , , , id, cell, depth, set] = row,
      m = models[name],
      p = building.panels[id];
    if (!m || m.mark || !p) continue;
    const box = bounds(row),
      floor = site.rooms[cell]?.floor ?? row[2];
    const own = [...(p.furniture ?? []).filter((f) => !f.rail)];
    if (p.kind !== 'floor' && p.kind !== 'roof') own.push(p);
    for (const f of own) if (contains(box, f.center, 0.055) || contains(f, box.center, 0.055)) seen.add(f);
    if (!substantial(name, box, floor)) continue;
    if (depth === 2 || set) {
      conditional.push({ name, id, cell, box });
      continue;
    }
    const surface = /chair|sofa|beanbag|mattress|basket|gym_ball/.test(name)
      ? 'cloth'
      : /bike|gym|grill|treadmill|metal|microwave|cart|truck|vending|fridge|bin_|monitor|tv|lamp|extinguisher|riser|dryer|washer/.test(name)
        ? 'metal'
        : 'wood';
    for (const part of parts(row)) {
      if (own.some((f) => contains(f, part.center, 0.02))) continue;
      missing.push({ name, id, cell, box: { ...part, surface } });
    }
  }
  for (const [id, p] of building.panels.entries()) {
    for (const box of p.furniture ?? []) if (!box.rail && !seen.has(box)) bare.push({ id, box });
    if (p.furnishing && !seen.has(p)) bare.push({ id, box: p });
  }
  return { missing, bare, conditional };
}
