// Where the rooms of the town are, square metre by square metre, from the compiled city itself. planted.mjs keeps plants out of them and
// tests/client/indoors.test.ts fails if one is in there.
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { loadCityTile } from '../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../src/shared/height.ts';

export const own = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
/** The cell of the ground cover that means "a floor lies here". The same number stands in src/client/world/vegetation/grass.ts. */
export const FLOOR = 6;
/** Floors of these are lawns or yards themselves. */
const OPEN = new Set(['grass', 'dirt']);

const inside = (x, z, r) => { let odd = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd; return odd; };

/** For now sloping floors count only at the Arba apartments: x from, x to, z from, z to. The whole town follows after the trial of 25 December: set this to
 *  null, run planted.mjs once without --tiles, then tests/client/indoors.test.ts. */
const SLOPES = [3420, 3615, -405, -250];

/** For now the floors in dug pits count only in these houses: three real bushes stood in the climbing tower of the recreation center. On 26 December the rest of
 *  the town still had 72 bushes and 66 branches in such rooms. For all of it set this to null, run planted.mjs once without --tiles, then tests/client/indoors.test.ts. */
const PITS = ['landmark-rec'];

/** `grid`: width, height and the corner x, z of the ground cover. `only`: names of the tiles to look at, all if left out. */
export function readRooms(built, { W, H, X, Z }, only = null) {
  const land = loadHeight(own(readFileSync(`${built}${GROUND_PATH}`))), tiles = `${built}city/buildings/tiles/`;
  // floor: 1 where any part of the square has a floor on the ground, 2 where all of it has. low and top: height of that floor and of the highest ceiling over it.
  // ramp: 1 where any part of the square has a sloping floor. Nothing grows on it, and it is no deck to set a bed on.
  // A house may have dug a pit for its lowest rooms (index.json, cuts). The land here is still the old one, so a floor in the pit lies further under it: see PITS.
  const pits = (JSON.parse(readFileSync(`${built}city/buildings/index.json`, 'utf8')).cuts ?? []).filter(({ hero }) => !PITS || PITS.includes(hero)).map(({ outline }) => outline.flat()).map((ring) => ({ ring, x0: Math.min(...ring.filter((_, i) => !(i % 2))), x1: Math.max(...ring.filter((_, i) => !(i % 2))) }));
  const pit = (x, z) => pits.some((p) => x > p.x0 && x < p.x1 && inside(x, z, p.ring));
  const floor = new Uint8Array(W * H), ramp = new Uint8Array(W * H), low = new Float32Array(W * H).fill(Infinity), top = new Float32Array(W * H).fill(-Infinity), lid = new Float32Array(W * H).fill(Infinity);
  for (const name of only ? only.map((t) => `${t}.bin`) : readdirSync(tiles)) for (const { panels } of loadCityTile(own(readFileSync(tiles + name))).buildings) for (const { kind, surface, center: [cx, cy, cz], half: [hx, hy, hz], yaw, pitch, outline } of panels) {
    if ((kind !== 'floor' && kind !== 'roof') || OPEN.has(surface)) continue;
    // A roof slopes along its own z. Its height is that of the place above the square, not of its ridge, or a branch over the eaves would count as indoors.
    const c = Math.cos(yaw), s = Math.sin(yaw), flat = Math.max(Math.cos(pitch), 0.05), r = Math.hypot(hx, hz) + 0.6, along = (x, z) => ((x - cx) * s + (z - cz) * c) / flat, on = (x, z) => { const u = (x - cx) * c - (z - cz) * s, v = along(x, z); return Math.abs(u) <= hx && Math.abs(v) <= hz && (!outline || inside(u, v, outline)); };
    for (let j = Math.max(0, Math.floor(cz - r - Z)); j <= Math.min(H - 1, cz + r - Z); j++) for (let i = Math.max(0, Math.floor(cx - r - X)); i <= Math.min(W - 1, cx + r - X); i++) {
      const x = X + i + 0.5, z = Z + j + 0.5, k = j * W + i, middle = on(x, z);
      if (middle) { const y = cy - along(x, z) * Math.sin(pitch); if (y > land.heightAt(x, z, 'ground') + 1) lid[k] = Math.min(lid[k], y); }
      if (middle) top[k] = Math.max(top[k], cy - along(x, z) * Math.sin(pitch) + (kind === 'roof' ? -hy : hy));
      if (kind !== 'floor' || Math.abs(pitch) > 0.35) continue;
      const tilted = Math.abs(pitch) > 0.05; if (tilted && SLOPES && (cx < SLOPES[0] || cx > SLOPES[1] || cz < SLOPES[2] || cz > SLOPES[3])) continue;
      const y = tilted ? cy - along(x, z) * Math.sin(pitch) : cy, over = y - land.heightAt(x, z, 'ground'); if ((over < -0.6 && (over < -1.6 || !pit(x, z))) || over > (tilted ? 0.6 : 1.6)) continue;
      const e = 0.55, sides = [on(x - e, z), on(x + e, z), on(x, z - e), on(x, z + e)], any = middle || sides.some(Boolean); if (!any) continue;
      floor[k] = Math.max(floor[k], middle ? 2 : 1); low[k] = Math.min(low[k], y + hy); if (tilted) ramp[k] = 1;
    }
  }
  // The inside of a room: under a ceiling, half a metre or more from the outer wall. A twig that touches the wall itself is no harm.
  const room = new Uint8Array(W * H);
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (floor[k] === 2 && top[k] > low[k] + 1.8 && floor[k - 1] && floor[k + 1] && floor[k - W] && floor[k + W]) room[k] = 1; }
  const covered = (k) => floor[k] === 2 && top[k] > low[k] + 1.8;
  const at = (x, z) => { const i = Math.floor(x - X), j = Math.floor(z - Z); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
  return { floor, room, land, at, inRoom: (x, y, z) => { const k = at(x, z); return k >= 0 && room[k] === 1 && y > low[k] + 0.1 && y < top[k] - 0.1; }, 
    /** Something is built over this place, lower than `high`: a deck, an awning, a bridge. A trunk would grow through it. */
    under: (x, z, high) => { const k = at(x, z); return k >= 0 && lid[k] < high; },
    /** Height of an open deck at a place, or -Infinity. */
    deck: (x, z) => { const k = at(x, z); return k >= 0 && floor[k] === 2 && !ramp[k] && !covered(k) ? low[k] : -Infinity; },
    /** Under a ceiling, or coming up through an open deck from the soil below it. A pot or a bed on a deck is fine. */
    onFloor: (x, y, z) => { const k = at(x, z); return k >= 0 && ((ramp[k] === 1 && y < low[k] + 0.25) || (floor[k] === 2 && (covered(k) ? y < top[k] - 0.5 : y < low[k] - 0.12))); } };
}

/** The outline of every kind of plant: up to 420 points of its middle mesh. */
export function readShapes(vegetation) {
  const info = JSON.parse(readFileSync(`${vegetation}/plants.json`, 'utf8')), body = own(gunzipSync(readFileSync(`${vegetation}/plants.bin`))), part = {}; let start = 0;
  for (const kind of ['bark', 'leaf']) { const { vertices: n, indices } = info[kind]; part[kind] = { p: new Float32Array(body, start, n * 3), i: new Uint32Array(body, start + n * 28, indices) }; start += n * 28 + indices * 4; }
  return info.variants.map((v) => { const all = []; for (const kind of ['bark', 'leaf']) { const [from, count] = v.lods[1][kind]; for (let q = 0; q < count; q += 3) { const k = part[kind].i[from + q] * 3; all.push(part[kind].p.subarray(k, k + 3)); } } const step = Math.max(1, all.length / 420), some = []; for (let q = 0; q < all.length; q += step) some.push(all[Math.floor(q)]); return some; });
}

/** Share of a plant that is inside rooms, 0 to 1, if every branch were half a metre longer: rooms begin half a metre behind the wall.  A row is x, y, z, turn, width, height, seed, kind, as in instances.bin; the maths is that of materials.ts. */
export function share(rooms, shapes, r) {
  const pts = shapes[r[7]], c = Math.cos(r[3]), s = Math.sin(r[3]), code = Math.floor(r[6]), b = Math.floor(code / 64), lx = (code - b * 64 - 32) / 32, lz = (b - 32) / 32; let n = 0;
  for (const p of pts) { const px = p[0] * r[4], py = p[1] * r[5], pz = p[2] * r[4], up = Math.max(py - 1.9, 0), lean = (up * up) / (up + 0.5); const dx = px * c + pz * s + lx * lean, dz = pz * c - px * s + lz * lean, far = 1 + 0.5 / Math.max(Math.hypot(dx, dz), 0.5); if (rooms.inRoom(r[0] + dx * far, r[1] + py, r[2] + dz * far)) n++; }
  return n / Math.max(pts.length, 1);
}
/** One of the 420 points is one leaf in a room, and one leaf is seen: it sticks out of a wall. */
export const TOO_MUCH = 0.0022;
/** Height of a plant as it stands: the tallest point of its shape. */
export const tall = (shapes, r) => { let h = 0; for (const p of shapes[r[7]]) h = Math.max(h, p[1]); return h * r[5]; };
