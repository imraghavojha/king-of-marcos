// What hangs on the named buildings without a body, and where somebody gets at it: the bodies for src/shared/hung.json.
//   tools/heavy.sh node --experimental-strip-types tools/furniture/reach.mjs 06 [--only=strahan,jowers] [--part=0/3]    one mission: looks for a place to stand beside every part
//   node --experimental-strip-types tools/furniture/reach.mjs --write [strahan…]                    all missions together, for these buildings, or for all
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadMission } from '../../content/missions/index.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { readCityTile, loadCityTile, tilePath } from '../../src/shared/city-load.ts';
import { readLooks } from '../../src/shared/building-look.ts';
import { bytes, format, index } from './catalogue.mjs';
import { hung } from './hung.mjs';

const ROWS = 'reports/hung/',
  file = new URL('../../src/shared/hung.json', import.meta.url),
  /** A person: half as wide, from over the step to the eyes of the lens. What overlaps him by less is a kerb or hangs over him. */
  WIDE = 0.3,
  LOW = 0.35,
  HIGH = 1.95,
  OVER = 0.3,
  /** Parts of the built picture that are no longer in the source, because nobody has built the city since: a body there would outlive its picture. Panel, and x where
   * only one part of it is meant. jc-kellam, mesh of 24 December: in the source there are no lift fronts on nine (1299, they shut the way to the guard's office) and on
   * ten (1412, the only way out of the back half once both corners have fallen), no slats at the end of the folding wall on eleven (1554, they leave 33 cm), and on
   * eight the whiteboard and the stand are behind the desks (1197, 1205). theatre-center: a poster in the west lobby that hangs on no wall (365). After the next build: take the line out, run 09 again, write. */
  STALE = { 'jc-kellam': [[1299], [1412], [1554, 137.804], [1197], [1205]], 'theatre-center': [[365]] },
  /** Cloth gives way, as on the stage (tools/sets/solid.mjs): the painted skyline behind the boards of the theatre, two and a half metres over the ground. */
  CLOTH = {
    'theatre-center': [
      [331, 141.529],
      [331, 149.032],
    ],
  },
  /** The mission brings these bodies itself: a wall of the tunnels and the basins (content/missions/04-new-year/places.ts, `tunnels` and `sinks`). No other loads the stadium. */
  STAGED = { stadium: [[106], [901], [902], [903], [904]] },
  /** The clipped crowns of the small trees on the terrace of the stadium give way, as all leaves do. Their stems and planters do not. */
  CROWN = (r) => r.hero === 'stadium' && r.kind === 'floor' && r.box.half.every((h, k) => Math.abs(h - [0.59, 0.85, 0.595][k]) < 0.02),
  /** What stands on a concrete floor is not of concrete: flats, scaffolds and cases round the boards. By panel, or for all of a kind: the arcade before the
   * brick is painted steel, and the posts of its railing are of stone. */
  MADE = {
    'theatre-center': { 331: 'wood', 459: 'metal', 471: 'wood', 475: 'wood', 479: 'wood', wall: 'metal', rail: 'concrete' },
    // Steel plates at the ends of the counters, the letters in the club, the low wall of brick on the steel of the stands.
    stadium: { 127: 'metal', 134: 'metal', 218: 'metal', 860: 'wood', stair: 'brick' },
    // Everything in the two public floors hangs on their slabs: what stands as high as a door and is as wide as one is a plastered wall, the rest beds, desks and cases.
    'dorm-tower': { floor: (r) => (r.box.half[1] > 1.2 && Math.max(r.box.half[0], r.box.half[2]) > 0.9 ? 'drywall' : 'wood') },
  },
  /** Too flat for the rule and yet nobody walks through it: the two rails at the sides of the boards with ten ropes belayed to each, and the seats of the eight benches
   * in the bus shelters beside the parking garage, from the floor to their top as a table is, with the eight panes behind them. */
  ALSO = {
    51: [
      [861, 'metal', -609.096, 13.387, -58.393, 0.305, 0.257, 1.6, 0.99],
      [861, 'metal', -612.441, 13.387, -60.587, 0.305, 0.257, 1.6, 0.99],
      [865, 'metal', -599.264, 13.797, -42.424, 0.305, 0.257, 1.6, 0.82],
      [865, 'metal', -602.189, 13.797, -45.151, 0.305, 0.257, 1.6, 0.82],
      [869, 'metal', -575.041, 14.247, -35.89, 0.305, 0.257, 1.6, 0.78],
      [869, 'metal', -577.854, 14.247, -38.733, 0.305, 0.257, 1.6, 0.78],
      [873, 'metal', -566.191, 14.217, -37.833, 0.305, 0.257, 1.6, 0.55],
      [873, 'metal', -568.283, 14.217, -41.242, 0.305, 0.257, 1.6, 0.55],
      [861, 'glass', -612.825, 14.48, -60.002, 0.03, 0.89, 1.93, 0.99],
      [861, 'glass', -609.48, 14.48, -57.808, 0.03, 0.89, 1.93, 0.99],
      [865, 'glass', -602.667, 14.89, -44.639, 0.03, 0.89, 1.93, 0.82],
      [865, 'glass', -599.742, 14.89, -41.912, 0.03, 0.89, 1.93, 0.82],
      [869, 'glass', -578.352, 15.34, -38.241, 0.03, 0.89, 1.93, 0.78],
      [869, 'glass', -575.539, 15.34, -35.398, 0.03, 0.89, 1.93, 0.78],
      [873, 'glass', -568.88, 15.31, -40.876, 0.03, 0.89, 1.93, 0.55],
      [873, 'glass', -566.788, 15.31, -37.467, 0.03, 0.89, 1.93, 0.55],
    ],
    106: [
      [331, 'wood', 137.27, -34.685, 257.48, 2.205, 0.605, 0.135, 1.716],
      [331, 'wood', 155.065, -34.685, 254.88, 2.205, 0.605, 0.135, 1.716],
    ],
  },
  stale = (r) =>
    CROWN(r) ||
    [...(STALE[r.hero] ?? []), ...(CLOTH[r.hero] ?? []), ...(STAGED[r.hero] ?? [])].some(
      ([id, x]) => id === r.id && (x === undefined || Math.abs(r.box.center[0] - x) < 0.05),
    );

const made = (hero, part, surface) => {
  const own = MADE[hero]?.[part.id] ?? MADE[hero]?.[part.kind] ?? surface;
  return typeof own === 'function' ? own(part) : own;
};
/** The ground of a mission that hangs together with one of its starts or goals (land.ts), in squares of a metre: can somebody get here, or as near as an arm and a step? */
function within(land) {
  if (!land) return () => true;
  const squares = new Map();
  for (let i = 0; i < land.count; i++) {
    const key = Math.floor(land.x[i]) + ',' + Math.floor(land.z[i]);
    if (!squares.has(key)) squares.set(key, []);
    squares.get(key).push(land.y[i]);
  }
  return (x, y, z) => {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        if (squares.get(Math.floor(x + a) + ',' + Math.floor(z + b))?.some((h) => Math.abs(h - y) < 1)) return true;
    return false;
  };
}
/** Is there such ground near any part of this building at all? In squares of eight metres. */
function close(land) {
  if (!land) return () => true;
  const squares = new Set();
  for (let i = 0; i < land.count; i++) squares.add((land.x[i] >> 3) + ',' + (land.z[i] >> 3));
  return (b) =>
    b.panels.some(({ center: [x, , z], half }) => {
      const r = Math.ceil((Math.hypot(half[0], half[2]) + 3) / 8);
      for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) if (squares.has((x >> 3) + a + ',' + ((z >> 3) + c))) return true;
      return false;
    });
}
/** A place beside this box where somebody can stand, with the box at his height. Every half metre round it, on every floor he gets to. */
function beside(w, gets, { center: [x, y, z], half: [u, h, d], yaw }) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    low = y - h,
    high = y + h,
    ring = [],
    nu = Math.max(1, Math.ceil(u / 0.25)),
    nd = Math.max(1, Math.ceil(d / 0.25));
  for (const q of [-1, 1]) {
    for (let k = 0; k <= nu; k++) ring.push([u * ((2 * k) / nu - 1), q * (d + 0.2)]);
    for (let k = 0; k <= nd; k++) ring.push([q * (u + 0.2), d * ((2 * k) / nd - 1)]);
  }
  if (Math.min(u, d) > 0.25) ring.push([0, 0]);
  for (const [a, e] of ring) {
    const X = x + a * c + e * s,
      Z = z - a * s + e * c;
    let last;
    for (let from = Math.min(high, low + 14) + 0.3; from > low - HIGH; from -= 1.2) {
      const g = w.groundHeight(X, Z, from);
      if (g === last || g === -Infinity) continue;
      last = g;
      if (Math.min(high, g + HIGH) - Math.max(low, g + LOW) < OVER || !gets(X, g, Z) || w.blocked(X, g + LOW, Z, WIDE, 1.3)) continue;
      return [X, g, Z];
    }
  }
}
export async function reach(nn, only, [part, parts] = [0, 1]) {
  // The world with its stage, for the floors and for where one can stand.
  const { open, missionId } = await import('../sets/survey.mjs'),
    id = missionId(nn),
    { g } = await open(id),
    w = g.world,
    gets = within(g.land),
    near = close(g.land),
    out = [];
  for (const tile of missionTiles(index, await loadMission(id))) {
    const data = bytes(tilePath(tile)),
      { buildings, extra } = readCityTile(data),
      live = loadCityTile(data).buildings,
      { looks } = readLooks(extra);
    for (const [i, b] of buildings.entries()) {
      const look = looks[i],
        base = w.panelBase(b.id);
      if (!look.hero || (only && !only.split(',').includes(look.hero)) || base === undefined || b.id % parts !== part || !near(b)) continue;
      const found = hung(b, look, live[i]).map((part) => ({ part, at: w.hp[base + part.id] > 0 && beside(w, gets, part.box) }));
      for (const { part, at: here } of found) {
        // A row of chairs is one thing: nobody gets between those in the middle, but a shot does.
        const at = here || (part.mesh === 'under' && found.find((o) => o.at && o.part.id === part.id && o.part.mesh === 'under')?.at);
        if (at)
          out.push({
            ...part,
            hero: look.hero,
            house: b.id,
            name: b.name,
            panels: b.panels.length,
            surface: part.mesh === 'under' ? 'wood' : made(look.hero, part, b.panels[part.id].surface),
            at,
          });
      }
    }
  }
  return out;
}
if (process.argv[1]?.endsWith('reach.mjs')) {
  const args = process.argv.slice(2),
    only = args.find((a) => a.startsWith('--only='))?.slice(7),
    part = args
      .find((a) => a.startsWith('--part='))
      ?.slice(7)
      .split('/')
      .map(Number);
  mkdirSync(ROWS, { recursive: true });
  for (const nn of args.filter((a) => /^\d\d$/.test(a))) {
    const rows = await reach(nn, only, part);
    writeFileSync(`${ROWS}${nn}${only ? '-' + only : ''}${part ? '.' + part[0] : ''}.json`, JSON.stringify(rows));
    console.log(
      nn,
      rows.length,
      'parts on',
      new Set(rows.map((r) => r.house + '/' + r.id)).size,
      'panels of',
      new Set(rows.map((r) => r.house)).size,
      'buildings',
    );
  }
  if (args.includes('--write')) {
    const wanted = args.filter((a) => a !== '--write' && !/^\d\d$/.test(a) && !a.startsWith('--')),
      houses = existsSync(file) ? JSON.parse(readFileSync(file)) : {},
      fresh = {};
    for (const f of readdirSync(ROWS).sort())
      for (const r of JSON.parse(readFileSync(ROWS + f))) {
        if ((wanted.length && !wanted.includes(r.hero)) || stale(r)) continue;
        const house = (fresh[r.house] ??= { name: r.name, panels: r.panels, rows: new Map() }),
          row = [r.id, r.surface, ...[...r.box.center, ...r.box.half, r.box.yaw].map((v) => Math.round(v * 1000) / 1000)];
        house.rows.set(JSON.stringify(row), row);
      }
    for (const [id, h] of Object.entries(fresh)) {
      for (const row of ALSO[id] ?? []) h.rows.set(JSON.stringify(row), row);
      houses[id] = { ...h, rows: [...h.rows.values()].sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[4] - b[4] || a[3] - b[3]) };
    }
    writeFileSync(file, format(houses));
    console.log(
      Object.keys(houses).length,
      'buildings',
      Object.values(houses).reduce((n, h) => n + h.rows.length, 0),
      'bodies',
    );
  }
  process.exit(0);
}
