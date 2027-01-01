// Plants and buildings. First the rule: nothing grows in a room. No blade of grass where a floor lies on the ground, no bush, no trunk, and no
// tree whose branches reach into a room; whatever does steps aside by up to four metres, bushes by three, or goes. rooms.mjs says what a room is (a courtyard has no
// floor and the stadium's floor is a lawn, so both keep their grass), and tests/client/indoors.test.ts checks it for the whole town.
// Then it puts the plants that buildings ask for (plants.json next to a hero's model.py, written with planting.py) into the live plant list, and
// spreads hedges and bushes over the variants of their family, so that no two neighbours are the same. settle.mjs and patch.mjs run it at their end. Run it
// yourself after every city build and whenever a plants.json has changed. It can be repeated: it takes out what it put in the last time.
// node tools/models/vegetation/planted.mjs [VEGETATION_DIR] [--tiles=3_4,3_5]        default assets/built/vegetation and the whole town.
// tools/city/buildings/compile.ts runs it at the end of every build; with tiles it only looks at the houses in them and what grows around those.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

import { CITY_TILE } from '../../../src/shared/city.ts';
import { barkOf, trunksOf } from './trunks.mjs';
import { FLOOR, TOO_MUCH, own, readRooms, readShapes, share, tall } from './rooms.mjs';

const shared = fileURLToPath(new URL('../../../assets/built/', import.meta.url)), out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? `${shared}vegetation`, built = existsSync(`${out}/../city/buildings/tiles`) ? `${out}/../` : shared, HEROES = new URL('../../city/heroes/', import.meta.url);
// What the last run did, so that it can be undone. Not in the assets: everything in there is shipped to the player.
const notes = resolve(out) === resolve(`${shared}vegetation`) ? fileURLToPath(new URL('../../../data/raw/vegetation/placed', import.meta.url)) : `${out}-notes`; mkdirSync(notes, { recursive: true });
const read = (n) => readFileSync(`${out}/${n}`);
const { variants } = JSON.parse(read('plants.json').toString()), of = (...names) => variants.flatMap((v, i) => (names.includes(v.name) ? [i] : []));
const first = of('box')[0], HEDGE = [first, ...of('hedge')], BALL = [of('box')[1], ...of('ball')], YAUPON = of('yaupon'), WILD = of('shrub');
const KIND = { myrtle: of('crepe'), liveoak: of('liveoak').slice(-1), elm: of('elm').slice(-1), sapling: of('sapling'), hedge: HEDGE, box: BALL, yaupon: YAUPON, nandina: of('nandina'), rosemary: of('rosemary'), shrub: of('shrub'), palmetto: of('palmetto'), border: of('border'), bunchgrass: of('bunchgrass'), weed: of('weed'), ivy: of('vine'), pear: of('pear'), agave: of('agave'), pansy: of('pansy'), drift: of('drift'), mulch: of('mulch'), soil: of('soil') };
// Plant files from before the new bushes: the rule is applied all the same, the beds wait.
const beds = HEDGE.length > 1; if (!beds) console.log('These plant files have no new bushes yet. Only the rule for rooms is applied.');
if (beds) for (const [k, l] of Object.entries(KIND)) if (!l.length || l.some((i) => i === undefined)) throw new Error(`plants.json has no plant for "${k}"`);
const TOUGH = { liveoak: 1.35, elm: 1.1, crepe: 0.6 };

const b = own(gunzipSync(read('instances.bin'))), [magic, count, trees] = new Uint32Array(b, 0, 4), rows = new Float32Array(b, 16, count * 8), t = own(read('trunks.bin')), [mark, trunks] = new Uint32Array(t, 0, 4), poles = new Float32Array(t, 16, trunks * 6), roofs = new Int32Array(own(read('roofs.bin')));
if (trunks !== trees) throw new Error(`${trees} trees but ${trunks} trunks`);
const key = (r, i) => `${r[i]},${r[i + 1]},${r[i + 2]},${r[i + 6]}`, list = `${notes}/planted.json`, before = new Set(existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : []);

// Ground cover: kind 6 with no density means "a floor lies here". What was there before is kept in floors.bin, for the day the building goes.
const asked_ = process.argv.find((a) => a.startsWith('--tiles='))?.slice(8).split(',').filter(Boolean), near = [];
let load = null; if (asked_) {
  const { buildings } = JSON.parse(readFileSync(`${built}city/buildings/index.json`, 'utf8')), wide = new Set(asked_), reach = 12, all = buildings.filter((b) => b.panels);
  for (const b of all) if (wide.has(b.tile)) near.push([b.min[0] - reach, b.max[0] + reach, b.min[2] - reach, b.max[2] + reach]);
  // The tile itself too: a house may have gone from it.
  for (const t of asked_) { const [i, j] = t.split('_').map(Number); near.push([i * CITY_TILE, (i + 1) * CITY_TILE, j * CITY_TILE, (j + 1) * CITY_TILE]); }
  // A tree beside a rebuilt house can also reach into the house next to it, so those are read as well.
  load = [...new Set(all.filter((b) => near.some((q) => b.max[0] > q[0] - reach && b.min[0] < q[1] + reach && b.max[2] > q[2] - reach && b.min[2] < q[3] + reach)).map((b) => b.tile))];
}
/** Whether this run is about a place. */
const mine = (x, z) => !load || near.some((q) => x > q[0] && x < q[1] && z > q[2] && z < q[3]);
const cover = own(gunzipSync(read('cover.bin'))), [, W, H] = new Uint32Array(cover, 0, 4), [X, Z] = new Float32Array(cover, 16, 2), cells = new Uint8Array(cover, 24, W * H), was = [], rooms = readRooms(built, { W, H, X, Z }, load), shapes = readShapes(out);
const place_ = (k) => mine(X + (k % W) + 0.5, Z + Math.floor(k / W) + 0.5);
if (existsSync(`${notes}/floors.bin`)) { const old = new Int32Array(own(gunzipSync(readFileSync(`${notes}/floors.bin`)))); for (let i = 0; i < old.length; i += 2) { if (cells[old[i]] !== FLOOR) continue; if (place_(old[i])) cells[old[i]] = old[i + 1]; else was.push(old[i], old[i + 1]); } }
for (let k = 0; k < cells.length; k++) if (rooms.floor[k] && place_(k) && cells[k] !== FLOOR) { was.push(k, cells[k]); cells[k] = FLOOR; }
const wrong = (row, tree) => rooms.onFloor(row[0], row[1], row[2]) || (tree && rooms.under(row[0], row[2], row[1] + tall(shapes, row) * 0.8)) || (tree || shapes[row[7]].length > 40 ? share(rooms, shapes, row) > TOO_MUCH : false);
const SOFT = new Set(['grass', 'foliage', 'dirt', 'mud']);
/** The nearest place with soil from which nothing reaches into a room. */
const aside = (row, tree) => { for (let q = 0.75; q <= (tree ? 4 : 3); q += tree ? 0.65 : 0.45) for (let k = 0; k < 16; k++) { const w = (k / 16) * 6.2832, x = row[0] + Math.cos(w) * q, z = row[2] + Math.sin(w) * q; if (!SOFT.has(rooms.land.surfaceAt(x, z, 'ground')) || rooms.floor[Math.max(rooms.at(x, z), 0)]) continue; const next = row.slice(); next[0] = x; next[1] = rooms.land.heightAt(x, z, 'ground'); next[2] = z; if (!wrong(next, tree)) return next; } return null; };

const town = JSON.parse(readFileSync(`${built}city/buildings/index.json`, 'utf8')), houses = new Map(); town.buildings.forEach((b, i) => { const slug = town.heroes?.[b.source]; if (slug) houses.set(slug, i); });
const houseOf = (slug) => houses.get(slug) ?? -1;
const height = new Map([...before].map((k) => { const [x, y, z, seed] = k.split(',').map(Number); return [`${x},${z},${seed}`, y]; }));
const added = [[], []], said = {}, refused = [], onRoof = new Set(); for (let i = 0; i < roofs.length; i += 3) onRoof.add(roofs[i]);
for (const slug of beds ? readdirSync(HEROES).sort() : []) {
  // plants.json: what the builder asked for. facets.json: real plants for the ones he modelled, written when the house is compiled.
  const own_ = existsSync(`${out}/../../../facets/${slug}.json`) ? [`${out}/../../../facets/${slug}.json`] : [new URL(`${slug}/facets.json`, HEROES)], lists = [new URL(`${slug}/plants.json`, HEROES), ...own_].filter((f) => existsSync(f)); if (!lists.length) continue; // a stage has facets of its own
  const wanted = lists.flatMap((f) => JSON.parse(readFileSync(f, 'utf8'))); said[slug] = wanted.length;
  for (const [name, x, y, z, turn, wide, high, seed, pick, panel = -1] of wanted) {
    const kind = KIND[name]; if (!kind) throw new Error(`${slug}: no plant called ${name}`);
    const v = kind[pick % kind.length], tree = variants[v].tree, row = Float32Array.of(x, y, z, turn, wide, high, Math.min(Math.floor(seed * 256), 255) / 256 + 32 + 64 * 32, v);
    if (!mine(x, z)) { const y_ = height.get(`${row[0]},${row[2]},${row[6]}`); if (y_ === undefined) continue; row[1] = y_; } // elsewhere it stays as the last full look left it
    else row[1] = Math.max(row[1], rooms.deck(x, z)); // a bed on a deck, given with the height of the soil under it
    if (mine(x, z) && wrong(row, tree)) { refused.push(`${slug}: ${name} at ${x.toFixed(1)}, ${z.toFixed(1)}`); continue; }
    added[tree ? 0 : 1].push({ panel, house: panel < 0 ? -1 : houseOf(slug), row, pole: tree ? Float32Array.of(x, y, z, barkOf(variants[v].trunk, wide, high), variants[v].height * high, TOUGH[variants[v].name] ?? 1) : null });
  }
}
const chance = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
// If the notes were lost, the beds of the last run are still in the list. They are not planted twice.
const there = new Set(); for (let i = 0; i < count; i++) { const k = key(rows, i * 8); if (!before.has(k)) there.add(k); }
const asked = [...added[0], ...added[1]].map((a) => key(a.row, 0)); for (const k of [0, 1]) added[k] = added[k].filter((a) => !there.has(key(a.row, 0)));
// Who stands near whom: trees and bushes in cells of three metres.
const crowd = new Map(), cell3 = (x, z) => Math.floor(x / 3) * 100003 + Math.floor(z / 3), company = new Set([...WILD, ...HEDGE, ...BALL, ...YAUPON, ...of('nandina'), ...of('thicket'), ...of('sapling')]);
if (beds) for (let i = 0; i < count; i++) { const x = rows[i * 8], z = rows[i * 8 + 2]; if ((i >= trees && !company.has(rows[i * 8 + 7])) || !mine(x, z)) continue; const k = cell3(x, z), l = crowd.get(k); if (l) l.push(i); else crowd.set(k, [i]); }
const alone = (i, row) => {
  const k = rooms.at(row[0], row[2]), kind = k < 0 ? 0 : cells[k] & 7; if (kind !== 1 && kind !== 5) return false;
  for (let a = -4; a <= 4; a += 2) for (let b = -4; b <= 4; b += 2) { const f = rooms.at(row[0] + a, row[2] + b); if (f >= 0 && rooms.floor[f]) return false; }
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of crowd.get(cell3(row[0] + a * 3, row[2] + b * 3)) ?? []) if (j !== i && Math.hypot(rows[j * 8] - row[0], rows[j * 8 + 2] - row[2]) < (j < trees ? 4 : 1.8)) return false;
  return true;
};
const kept = [], keptPoles = [], place = new Map(); let taken = 0, spread = 0, low = 0, moved_ = 0, felled = 0, pulled = 0, slid = 0, smaller = 0, lonely = 0;
for (let i = 0; i < count; i++) {
  const o = i * 8; if (i === trees) { for (const a of added[0]) { kept.push(a.row); keptPoles.push(a.pole); } low = kept.length; }
  if (before.has(key(rows, o))) { taken++; continue; }
  const row = rows.slice(o, o + 8);
  // Ingram's east corridor exit. Re-space three yaupons along the dirt bed,
  // shifting the one on the threshold 1.50 m north. Match the old roots
  // only, so republishing the tile never shifts them a second time.
  if (mine(row[0], row[2]) && YAUPON.includes(row[7]) && Math.abs(row[0] + 676) < 2 && !onRoof.has(i)) {
    for (const [x, z, u, v] of [[-677.172, 236.844, -676.175, 237.968], [-676.094, 237.922, -675.488, 238.602], [-675.203, 238.891, -674.854, 239.283]]) {
      if (Math.hypot(row[0] - x, row[2] - z) > 0.02 || !SOFT.has(rooms.land.surfaceAt(u, v, 'ground'))) continue;
      row[0] = u; row[2] = v; row[1] = rooms.land.heightAt(u, v, 'ground'); slid++; break;
    }
  }
  if (beds && i >= trees && row[7] <= WILD[1] && row[7] >= WILD[0] && mine(row[0], row[2]) && !onRoof.has(i)) {
    // Bushes that nobody planted grow by walls, under trees and next to each other. Alone in the middle of a mown lawn one in five stays.
    if (alone(i, row) && chance(row[6], row[3]) > 0.2) { lonely++; continue; }
    const v = WILD[Math.floor(chance(row[3], row[6]) * WILD.length)]; if (v !== row[7]) { spread++; row[7] = v; }
  }
  if (beds && i >= trees && (row[7] === HEDGE[0] || row[7] === BALL[0])) {
    // From the plant's own seed and turn, which stay the same when it steps aside. Round bushes: one kind for a bed of eight metres, as a gardener would.
    const kinds = row[7] === HEDGE[0] ? HEDGE : chance(Math.floor(row[0] / 8), Math.floor(row[2] / 8)) < 0.55 ? YAUPON : BALL, v = kinds[Math.floor(chance(row[3], row[6]) * kinds.length)]; if (v !== row[7]) spread++; row[7] = v;
  }
  let pole = i < trees ? poles.slice(i * 6, i * 6 + 6) : null;
  if (!onRoof.has(i) && mine(row[0], row[2]) && wrong(row, i < trees)) {
    // Between two houses there may be no room to step aside. Then it is a younger tree.
    let next = aside(row, i < trees); for (const k of i < trees ? [0.82, 0.66, 0.52] : []) { if (next) break; const small = row.slice(); small[4] *= k; small[5] *= k; next = wrong(small, true) ? aside(small, true) : small; if (next) { smaller++; pole[3] *= k; pole[4] *= k; } }
    if (!next) { if (i < trees) felled++; else pulled++; continue; }
    row.set(next); if (pole) { moved_++; pole = Float32Array.of(next[0], next[1], next[2], pole[3], pole[4], pole[5]); } else slid++;
  }
  place.set(i, kept.length); kept.push(row); if (pole) keptPoles.push(pole);
}
const stands = []; for (const a of added[1]) { if (a.panel >= 0 && a.house >= 0) stands.push(kept.length, a.house, a.panel); kept.push(a.row); }
const moved = []; for (let i = 0; i < roofs.length; i += 3) { const at = place.get(roofs[i]); if (at !== undefined) moved.push(at, roofs[i + 1], roofs[i + 2]); } moved.push(...stands);
const flat = (l, n) => { const q = new Float32Array(l.length * n); l.forEach((r, i) => q.set(r, i * n)); return Buffer.from(q.buffer); }, head = (...n) => Buffer.from(new Uint32Array(n).buffer);
const files = { 'instances.bin': gzipSync(Buffer.concat([head(magic, kept.length, low, 8), flat(kept, 8)]), { level: 6 }), 'trunks.bin': Buffer.concat([head(mark, low, 6, 0), flat(keptPoles, 6)]), 'roofs.bin': Buffer.from(new Int32Array(moved).buffer) };
files['cover.bin'] = gzipSync(Buffer.from(cover), { level: 6 });
writeFileSync(`${notes}/floors.bin`, gzipSync(Buffer.from(Int32Array.from(was).buffer), { level: 6 })); writeFileSync(`${notes}/planted.json`, JSON.stringify(asked));
for (const [name, data] of Object.entries(files)) writeFileSync(`${out}/${name}.part`, data); for (const name in files) renameSync(`${out}/${name}.part`, `${out}/${name}`);
// At what slant each of them stands, now that every one has its row.
if (existsSync(`${out}/plants.bin`)) writeFileSync(`${out}/trunks.bin`, trunksOf(out).data);
const many = Object.keys(said).length; console.log({ ...(many > 12 ? { houses: many, 'plants they asked for': Object.values(said).reduce((a, b) => a + b, 0) } : said), 'taken out first': taken, 'given another variant': spread, 'square metres of floor': was.length / 2, 'bushes moved out of rooms': slid, 'bushes dropped': pulled, 'bushes alone on a lawn dropped': lonely, 'trees moved out of rooms': moved_, 'of these made smaller': smaller, 'trees dropped': felled, ...(refused.length ? { refused } : {}), trees: [trees, low], all: [count, kept.length] });
