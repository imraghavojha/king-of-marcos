// Puts movements that were baked elsewhere at the end of the live motion.bin and motion.json. Computes nothing, needs no captures, takes a second.
//   node grow.mjs cut <grown folder> <first new clip> <output folder>      takes the clips from that one on out of a pack: gestures.json, gestures.bin
//   node grow.mjs add <live folder> <folder with gestures.*> <output>      writes the longer motion.json and motion.bin. The live folder stays as it is
// What is there keeps its number and its bytes. It stops when the skeleton is another one, a name exists already, or the files do not belong together.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';

const FRAME = 256, BODY = ['bones', 'names', 'parents', 'rest', 'fist', 'skeletons'], [what, from, second, to] = process.argv.slice(2);
const read = (dir, name) => ({ meta: JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8')), data: readFileSync(join(dir, `${name}.bin`)) });
const stop = (why) => { console.error(`Nothing was written: ${why}`); process.exit(1); };
const sum = (b) => createHash('sha256').update(b).digest('hex');
/** Same skeleton: words and numbers equal, joints to a tenth of a millimetre. */
const same = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-4 : a && b && typeof a === 'object' && typeof b === 'object' ? Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => same(a[k], b[k])) : a === b);
const whole = ({ meta, data }, name) => { const end = Math.max(...meta.clips.map((c) => c.start + c.count)); if (data.length !== end * FRAME) stop(`${name}: ${data.length / FRAME} frames in the .bin, ${end} in the .json`); return end; };
const write = (dir, name, meta, data) => { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, `${name}.bin`), data); writeFileSync(join(dir, `${name}.json`), JSON.stringify(meta)); console.log(`${name}: ${meta.clips.length} clips, ${data.length / FRAME} frames, bin sha256 ${sum(data)}`); };

if (what === 'cut') {
  const all = read(from, 'motion'), first = all.meta.clips.findIndex((c) => c.name === second); whole(all, 'motion'); if (first < 0) stop(`no clip ${second}`);
  const clips = all.meta.clips.slice(first), base = Math.min(...clips.map((c) => c.start));
  write(to, 'gestures', { ...Object.fromEntries(BODY.map((k) => [k, all.meta[k]])), clips: clips.map((c) => ({ ...c, start: c.start - base })) }, all.data.subarray(base * FRAME));
} else if (what === 'add') {
  if (resolve(from) === resolve(to)) stop('the output must be another folder than the live one');
  const live = read(from, 'motion'), more = read(second, 'gestures'), end = whole(live, 'motion'); whole(more, 'gestures');
  for (const k of BODY) if (!same(live.meta[k], more.meta[k])) stop(`"${k}" is not the same in both`);
  const twice = more.meta.clips.filter((c) => live.meta.clips.some((l) => l.name === c.name)).map((c) => c.name); if (twice.length) stop(`already there: ${twice.join(', ')}`);
  write(to, 'motion', { ...live.meta, clips: [...live.meta.clips, ...more.meta.clips.map((c) => ({ ...c, start: c.start + end }))] }, Buffer.concat([live.data, more.data]));
  console.log(`${live.meta.clips.length} clips as before, ${more.meta.clips.length} new from number ${live.meta.clips.length}: ${more.meta.clips.map((c) => c.name).join(' ')}`);
} else { console.error('cut or add: see the top of this file'); process.exit(1); }
