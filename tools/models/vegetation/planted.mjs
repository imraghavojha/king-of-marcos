// Plants and buildings. First the rule: nothing grows in a room. No blade of grass where a floor lies on the ground, no bush, no trunk, and no
// tree whose branches reach into a room; whatever does steps aside by up to four metres, bushes by three, or goes. rooms.mjs says what a room is (a courtyard has no
// floor and the stadium's floor is a lawn, so both keep their grass), and tests/client/indoors.test.ts checks it for the whole town.
// Then it puts the plants that buildings ask for (plants.json next to a hero's model.py, written with planting.py) into the live plant list, and
// spreads hedges and bushes over the variants of their family, so that no two neighbours are the same. settle.mjs and patch.mjs run it at their end. Run it
// yourself after every city build and whenever a plants.json has changed. It can be repeated: it takes out what it put in the last time.
// node tools/models/vegetation/planted.mjs [VEGETATION_DIR]        default assets/built/vegetation
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

import { FLOOR, TOO_MUCH, own, readRooms, readShapes, share } from './rooms.mjs';

const shared = fileURLToPath(new URL('../../../assets/built/', import.meta.url)), out = process.argv[2] ?? `${shared}vegetation`, built = existsSync(`${out}/../city/buildings/tiles`) ? `${out}/../` : shared, HEROES = new URL('../../city/heroes/', import.meta.url);
// What the last run did, so that it can be undone. Not in the assets: everything in there is shipped to the player.
const notes = resolve(out) === resolve(`${shared}vegetation`) ? fileURLToPath(new URL('../../../data/raw/vegetation/placed', import.meta.url)) : `${out}-notes`; mkdirSync(notes, { recursive: true });
const read = (n) => readFileSync(`${out}/${n}`);
const { variants } = JSON.parse(read('plants.json').toString()), of = (...names) => variants.flatMap((v, i) => (names.includes(v.name) ? [i] : []));
const first = of('box')[0], HEDGE = [first, ...of('hedge')], BALL = [of('box')[1], ...of('ball')], YAUPON = of('yaupon');
const KIND = { myrtle: of('crepe'), liveoak: of('liveoak').slice(-1), elm: of('elm').slice(-1), sapling: of('sapling'), hedge: HEDGE, box: BALL, yaupon: YAUPON, nandina: of('nandina'), rosemary: of('rosemary'), shrub: of('shrub'), palmetto: of('palmetto'), border: of('border'), bunchgrass: of('bunchgrass'), weed: of('weed'), ivy: of('vine'), pear: of('pear'), drift: of('drift'), mulch: of('mulch'), soil: of('soil') };
// Plant files from before the new bushes: the rule is applied all the same, the beds wait.
const beds = HEDGE.length > 1; if (!beds) console.log('These plant files have no new bushes yet. Only the rule for rooms is applied.');
if (beds) for (const [k, l] of Object.entries(KIND)) if (!l.length || l.some((i) => i === undefined)) throw new Error(`plants.json has no plant for "${k}"`);
const TOUGH = { liveoak: 1.35, elm: 1.1, crepe: 0.6 };

const b = own(gunzipSync(read('instances.bin'))), [magic, count, trees] = new Uint32Array(b, 0, 4), rows = new Float32Array(b, 16, count * 8), t = own(read('trunks.bin')), [mark, trunks] = new Uint32Array(t, 0, 4), poles = new Float32Array(t, 16, trunks * 6), roofs = new Int32Array(own(read('roofs.bin')));
if (trunks !== trees) throw new Error(`${trees} trees but ${trunks} trunks`);
const key = (r, i) => `${r[i]},${r[i + 1]},${r[i + 2]},${r[i + 6]}`, list = `${notes}/planted.json`, before = new Set(existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : []);

// Ground cover: kind 6 with no density means "a floor lies here". What was there before is kept in floors.bin, for the day the building goes.
const cover = own(gunzipSync(read('cover.bin'))), [, W, H] = new Uint32Array(cover, 0, 4), [X, Z] = new Float32Array(cover, 16, 2), cells = new Uint8Array(cover, 24, W * H), was = [], rooms = readRooms(built, { W, H, X, Z }), shapes = readShapes(out);
if (existsSync(`${notes}/floors.bin`)) { const old = new Int32Array(own(gunzipSync(readFileSync(`${notes}/floors.bin`)))); for (let i = 0; i < old.length; i += 2) if (cells[old[i]] === FLOOR) cells[old[i]] = old[i + 1]; }
for (let k = 0; k < cells.length; k++) if (rooms.floor[k]) { was.push(k, cells[k]); cells[k] = FLOOR; }
const wrong = (row, tree) => rooms.onFloor(row[0], row[1], row[2]) || (tree || shapes[row[7]].length > 40 ? share(rooms, shapes, row) > TOO_MUCH : false);
const SOFT = new Set(['grass', 'foliage', 'dirt', 'mud']);
/** The nearest place with soil from which nothing reaches into a room. */
const aside = (row, tree) => { for (let q = 0.75; q <= (tree ? 4 : 3); q += tree ? 0.65 : 0.45) for (let k = 0; k < 16; k++) { const w = (k / 16) * 6.2832, x = row[0] + Math.cos(w) * q, z = row[2] + Math.sin(w) * q; if (!SOFT.has(rooms.land.surfaceAt(x, z, 'ground')) || rooms.floor[Math.max(rooms.at(x, z), 0)]) continue; const next = row.slice(); next[0] = x; next[1] = rooms.land.heightAt(x, z, 'ground'); next[2] = z; if (!wrong(next, tree)) return next; } return null; };

const added = [[], []], said = {}, refused = [], onRoof = new Set(); for (let i = 0; i < roofs.length; i += 3) onRoof.add(roofs[i]);
for (const slug of beds ? readdirSync(HEROES).sort() : []) {
  const file = new URL(`${slug}/plants.json`, HEROES); if (!existsSync(file)) continue;
  const wanted = JSON.parse(readFileSync(file, 'utf8')); said[slug] = wanted.length;
  for (const [name, x, y, z, turn, wide, high, seed, pick] of wanted) {
    const kind = KIND[name]; if (!kind) throw new Error(`${slug}: no plant called ${name}`);
    const v = kind[pick % kind.length], tree = variants[v].tree, row = Float32Array.of(x, y, z, turn, wide, high, Math.min(Math.floor(seed * 256), 255) / 256 + 32 + 64 * 32, v);
    row[1] = Math.max(row[1], rooms.deck(x, z)); // a bed on a deck, given with the height of the soil under it
    if (wrong(row, tree)) { refused.push(`${slug}: ${name} at ${x.toFixed(1)}, ${z.toFixed(1)}`); continue; }
    added[tree ? 0 : 1].push({ row, pole: tree ? Float32Array.of(x, y, z, variants[v].trunk * wide, variants[v].height * high, TOUGH[variants[v].name] ?? 1) : null });
  }
}
const chance = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
// If the notes were lost, the beds of the last run are still in the list. They are not planted twice.
const there = new Set(); for (let i = 0; i < count; i++) { const k = key(rows, i * 8); if (!before.has(k)) there.add(k); }
const asked = [...added[0], ...added[1]].map((a) => key(a.row, 0)); for (const k of [0, 1]) added[k] = added[k].filter((a) => !there.has(key(a.row, 0)));
const kept = [], keptPoles = [], place = new Map(); let taken = 0, spread = 0, low = 0, moved_ = 0, felled = 0, pulled = 0, slid = 0, smaller = 0;
for (let i = 0; i < count; i++) {
  const o = i * 8; if (i === trees) { for (const a of added[0]) { kept.push(a.row); keptPoles.push(a.pole); } low = kept.length; }
  if (before.has(key(rows, o))) { taken++; continue; }
  const row = rows.slice(o, o + 8);
  if (beds && i >= trees && (row[7] === HEDGE[0] || row[7] === BALL[0])) {
    // From the plant's own seed and turn, which stay the same when it steps aside. Round bushes: one kind for a bed of eight metres, as a gardener would.
    const kinds = row[7] === HEDGE[0] ? HEDGE : chance(Math.floor(row[0] / 8), Math.floor(row[2] / 8)) < 0.55 ? YAUPON : BALL, v = kinds[Math.floor(chance(row[3], row[6]) * kinds.length)]; if (v !== row[7]) spread++; row[7] = v;
  }
  let pole = i < trees ? poles.slice(i * 6, i * 6 + 6) : null;
  if (!onRoof.has(i) && wrong(row, i < trees)) {
    // Between two houses there may be no room to step aside. Then it is a younger tree.
    let next = aside(row, i < trees); for (const k of i < trees ? [0.82, 0.66, 0.52] : []) { if (next) break; const small = row.slice(); small[4] *= k; small[5] *= k; next = wrong(small, true) ? aside(small, true) : small; if (next) { smaller++; pole[3] *= k; pole[4] *= k; } }
    if (!next) { if (i < trees) felled++; else pulled++; continue; }
    row.set(next); if (pole) { moved_++; pole = Float32Array.of(next[0], next[1], next[2], pole[3], pole[4], pole[5]); } else slid++;
  }
  place.set(i, kept.length); kept.push(row); if (pole) keptPoles.push(pole);
}
for (const a of added[1]) kept.push(a.row);
const moved = []; for (let i = 0; i < roofs.length; i += 3) { const at = place.get(roofs[i]); if (at !== undefined) moved.push(at, roofs[i + 1], roofs[i + 2]); }
const flat = (l, n) => { const q = new Float32Array(l.length * n); l.forEach((r, i) => q.set(r, i * n)); return Buffer.from(q.buffer); }, head = (...n) => Buffer.from(new Uint32Array(n).buffer);
const files = { 'instances.bin': gzipSync(Buffer.concat([head(magic, kept.length, low, 8), flat(kept, 8)]), { level: 6 }), 'trunks.bin': Buffer.concat([head(mark, low, 6, 0), flat(keptPoles, 6)]), 'roofs.bin': Buffer.from(new Int32Array(moved).buffer) };
files['cover.bin'] = gzipSync(Buffer.from(cover), { level: 6 });
writeFileSync(`${notes}/floors.bin`, gzipSync(Buffer.from(Int32Array.from(was).buffer), { level: 6 })); writeFileSync(`${notes}/planted.json`, JSON.stringify(asked));
for (const [name, data] of Object.entries(files)) writeFileSync(`${out}/${name}.part`, data); for (const name in files) renameSync(`${out}/${name}.part`, `${out}/${name}`);
console.log({ ...said, 'taken out first': taken, 'given another variant': spread, 'square metres of floor': was.length / 2, 'bushes moved out of rooms': slid, 'bushes dropped': pulled, 'trees moved out of rooms': moved_, 'of these made smaller': smaller, 'trees dropped': felled, ...(refused.length ? { refused } : {}), trees: [trees, low], all: [count, kept.length] });
