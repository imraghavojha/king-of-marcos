// Puts the plants that buildings ask for (plants.json next to a hero's model.py, written with planting.py) into the live plant list, and spreads
// hedges and bushes over the variants of their family, so that no two neighbours are the same. Two seconds. Run it after place.py, settle.mjs,
// patch.mjs or whenever a plants.json has changed: it takes out what it put in the last time and leaves everything else alone.
// node tools/models/vegetation/planted.mjs [VEGETATION_DIR]        default assets/built/vegetation
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

const out = process.argv[2] ?? fileURLToPath(new URL('../../../assets/built/vegetation', import.meta.url)), HEROES = new URL('../../city/heroes/', import.meta.url);
const own = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), read = (n) => readFileSync(`${out}/${n}`);
const { variants } = JSON.parse(read('plants.json').toString()), of = (...names) => variants.flatMap((v, i) => (names.includes(v.name) ? [i] : []));
const first = of('box')[0], HEDGE = [first, ...of('hedge')], BALL = [of('box')[1], ...of('ball')], YAUPON = of('yaupon');
const KIND = { myrtle: of('crepe'), liveoak: of('liveoak').slice(-1), elm: of('elm').slice(-1), sapling: of('sapling'), hedge: HEDGE, box: BALL, yaupon: YAUPON, nandina: of('nandina'), rosemary: of('rosemary'), shrub: of('shrub'), palmetto: of('palmetto'), border: of('border'), bunchgrass: of('bunchgrass'), weed: of('weed'), ivy: of('vine'), pear: of('pear'), drift: of('drift'), mulch: of('mulch'), soil: of('soil') };
for (const [k, l] of Object.entries(KIND)) if (!l.length || l.some((i) => i === undefined)) throw new Error(`plants.json has no plant for "${k}"`);
const TOUGH = { liveoak: 1.35, elm: 1.1, crepe: 0.6 };

const b = own(gunzipSync(read('instances.bin'))), [magic, count, trees] = new Uint32Array(b, 0, 4), rows = new Float32Array(b, 16, count * 8), t = own(read('trunks.bin')), [mark, trunks] = new Uint32Array(t, 0, 4), poles = new Float32Array(t, 16, trunks * 6), roofs = new Int32Array(own(read('roofs.bin')));
if (trunks !== trees) throw new Error(`${trees} trees but ${trunks} trunks`);
const key = (r, i) => `${r[i]},${r[i + 1]},${r[i + 2]},${r[i + 6]}`, list = `${out}/planted.json`, before = new Set(existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : []);

const added = [[], []], said = {};
for (const slug of readdirSync(HEROES).sort()) {
  const file = new URL(`${slug}/plants.json`, HEROES); if (!existsSync(file)) continue;
  const wanted = JSON.parse(readFileSync(file, 'utf8')); said[slug] = wanted.length;
  for (const [name, x, y, z, turn, wide, high, seed, pick] of wanted) {
    const kind = KIND[name]; if (!kind) throw new Error(`${slug}: no plant called ${name}`);
    const v = kind[pick % kind.length], tree = variants[v].tree, row = Float32Array.of(x, y, z, turn, wide, high, Math.min(Math.floor(seed * 256), 255) / 256 + 32 + 64 * 32, v);
    added[tree ? 0 : 1].push({ row, pole: tree ? Float32Array.of(x, y, z, variants[v].trunk * wide, variants[v].height * high, TOUGH[variants[v].name] ?? 1) : null });
  }
}
const chance = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const familyOf = new Map([...HEDGE.map((v) => [v, HEDGE]), ...[...BALL, ...YAUPON].map((v) => [v, null])]), kept = [], keptPoles = [], place = new Map(); let taken = 0, spread = 0, low = 0;
for (let i = 0; i < count; i++) {
  const o = i * 8; if (i === trees) { for (const a of added[0]) { kept.push(a.row); keptPoles.push(a.pole); } low = kept.length; }
  if (before.has(key(rows, o))) { taken++; continue; }
  const row = rows.slice(o, o + 8);
  if (i >= trees && familyOf.has(row[7])) {
    // Round bushes: one kind for a whole bed of eight metres, as a gardener would plant it.
    const kinds = familyOf.get(row[7]) ?? (chance(Math.floor(row[0] / 8), Math.floor(row[2] / 8)) < 0.55 ? YAUPON : BALL), v = kinds[Math.floor(chance(row[0], row[2]) * kinds.length)]; if (v !== row[7]) spread++; row[7] = v;
  }
  place.set(i, kept.length); kept.push(row); if (i < trees) keptPoles.push(poles.subarray(i * 6, i * 6 + 6));
}
for (const a of added[1]) kept.push(a.row);
const moved = []; for (let i = 0; i < roofs.length; i += 3) { const at = place.get(roofs[i]); if (at !== undefined) moved.push(at, roofs[i + 1], roofs[i + 2]); }
const flat = (l, n) => { const q = new Float32Array(l.length * n); l.forEach((r, i) => q.set(r, i * n)); return Buffer.from(q.buffer); }, head = (...n) => Buffer.from(new Uint32Array(n).buffer);
const files = { 'instances.bin': gzipSync(Buffer.concat([head(magic, kept.length, low, 8), flat(kept, 8)]), { level: 6 }), 'trunks.bin': Buffer.concat([head(mark, low, 6, 0), flat(keptPoles, 6)]), 'roofs.bin': Buffer.from(new Int32Array(moved).buffer), 'planted.json': JSON.stringify([...added[0], ...added[1]].map((a) => key(a.row, 0))) };
for (const [name, data] of Object.entries(files)) writeFileSync(`${out}/${name}.part`, data); for (const name in files) renameSync(`${out}/${name}.part`, `${out}/${name}`);
console.log({ ...said, 'taken out first': taken, 'given another variant': spread, trees: [trees, low], all: [count, kept.length] });
