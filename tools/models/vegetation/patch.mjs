// Takes the plants of a few places from a freshly built set and leaves the rest of town exactly as it is.
// place.py draws from one long random sequence, so any change to the map moves nearly every plant. Run it into a staging folder, then:
// node tools/models/vegetation/patch.mjs STAGED/vegetation assets/built/vegetation x0,x1,z0,z1 [x0,x1,z0,z1 ...]
import { spawnSync } from 'node:child_process';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

const [from, to, ...boxes] = process.argv.slice(2), places = boxes.map((b) => b.split(',').map(Number));
if (!places.length || places.some((b) => b.length !== 4 || !(b[0] < b[1] && b[2] < b[3]))) throw new Error('Give at least one place as x0,x1,z0,z1');
const inside = (x, z) => places.some(([a, b, c, d]) => x >= a && x < b && z >= c && z < d);
const own = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), flat = (list, n) => { const q = new Float32Array(list.length * n); list.forEach((r, i) => q.set(r, i * n)); return Buffer.from(q.buffer); };
const open = (dir) => {
  const b = own(gunzipSync(readFileSync(`${dir}/instances.bin`))), [magic, count, trees] = new Uint32Array(b, 0, 4), t = own(readFileSync(`${dir}/trunks.bin`)), [mark, trunks] = new Uint32Array(t, 0, 4);
  if (trunks !== trees) throw new Error(`${dir}: ${trees} trees but ${trunks} trunks`);
  const c = own(gunzipSync(readFileSync(`${dir}/cover.bin`)));
  return { magic, mark, count, trees, rows: new Float32Array(b, 16, count * 8), poles: new Float32Array(t, 16, trees * 6), roofs: new Int32Array(own(readFileSync(`${dir}/roofs.bin`))), c };
};
const live = open(to), staged = open(from), rows = [], poles = [], place = new Map();
const take = (set, name, a, b, want) => { for (let i = a; i < b; i++) if (inside(set.rows[i * 8], set.rows[i * 8 + 2]) === want) { place.set(name + i, rows.length); rows.push(set.rows.subarray(i * 8, i * 8 + 8)); if (i < set.trees) poles.push(set.poles.subarray(i * 6, i * 6 + 6)); } };
take(live, 'l', 0, live.trees, false); take(staged, 's', 0, staged.trees, true); const trees = rows.length;
take(live, 'l', live.trees, live.count, false); take(staged, 's', staged.trees, staged.count, true);
const roofs = []; for (const [set, name] of [[live, 'l'], [staged, 's']]) for (let i = 0; i < set.roofs.length; i += 3) { const at = place.get(name + set.roofs[i]); if (at !== undefined) roofs.push(at, set.roofs[i + 1], set.roofs[i + 2]); }
// Ground cover, one square metre at a time, in both of its layers.
const [, w, h] = new Uint32Array(live.c, 0, 4), [x0, z0] = new Float32Array(live.c, 16, 2), cells = new Uint8Array(live.c), fresh = new Uint8Array(staged.c);
if (cells.length !== fresh.length) throw new Error('The two cover maps differ in size');
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inside(x0 + i + 0.5, z0 + j + 0.5)) for (const at of [24 + j * w + i, 24 + w * h + j * w + i]) cells[at] = fresh[at];
const head = (...n) => Buffer.from(new Uint32Array(n).buffer), put = (name, data) => { writeFileSync(`${to}/${name}.part`, data); };
put('instances.bin', gzipSync(Buffer.concat([head(live.magic, rows.length, trees, 8), flat(rows, 8)]), { level: 6 })); put('trunks.bin', Buffer.concat([head(live.mark, trees, 6, 0), flat(poles, 6)]));
put('roofs.bin', Buffer.from(new Int32Array(roofs).buffer)); put('cover.bin', gzipSync(Buffer.from(cells.buffer), { level: 6 }));
for (const name of ['instances.bin', 'trunks.bin', 'roofs.bin', 'cover.bin']) renameSync(`${to}/${name}.part`, `${to}/${name}`);
console.log({ trees: [live.trees, trees], all: [live.count, rows.length], roofs: [live.roofs.length / 3, roofs.length / 3] });
// Nothing grows in a room, and the beds of the buildings come back.
const last = spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', fileURLToPath(new URL('planted.mjs', import.meta.url)), to], { stdio: 'inherit' }); process.exitCode = last.status ?? 1;
