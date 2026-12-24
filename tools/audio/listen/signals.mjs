// How loud every signal of the tables is at the place where it belongs, and which signals of SIGNALS.md have no sound, and why.
// node --experimental-strip-types --no-warnings tools/audio/listen/signals.mjs [--silent] [LIST.md] [PACK]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { TOLD } from '../../../src/client/audio/signals.ts';
import { FLAT } from '../../../src/client/audio/mixer.ts';
import { AHEAD, answer, listen, signals } from './known.mjs';
const root = new URL('../../../', import.meta.url).pathname, args = process.argv.slice(2), dir = args.find((a) => !a.startsWith('--') && !a.endsWith('.md')) ?? ['reports/whole-audio', 'assets/built/audio'].map((d) => root + d).find((d) => fs.existsSync(d + '/sounds.json'));
if (args.includes('--silent')) {
  // Of the list here, and of what the authors have ahead of it.
  const file = args.find((a) => a.endsWith('.md')), done = new Set(), count = {}; for (const [m, name, what] of [...(file ? signals(fs.readFileSync(file, 'utf8')) : signals()), ...Object.entries(AHEAD).flatMap(([m, o]) => Object.entries(o.signals).map(([n, d]) => [m, n, d]))]) {
    if (done.has(m + name)) continue; done.add(m + name); const a = answer(m, name), c = (count[m] ??= { heard: 0, silent: 0, open: 0 });
    if (a === 'heard') c.heard++; else { c[a ? 'silent' : 'open']++; console.log(`${m} ${name.padEnd(26)} ${a ?? 'NOBODY HAS THOUGHT ABOUT IT: ' + what.slice(0, 110)}`); }
  }
  for (const [m, c] of Object.entries(count).sort()) console.log(`${m}: ${c.heard} heard, ${c.silent} silent for a reason, ${c.open} open`);
} else {
  const sounds = JSON.parse(fs.readFileSync(dir + '/sounds.json', 'utf8')).sfx, bin = fs.readFileSync(dir + '/sfx.bin'), loud = new Map();
  // The loudest 0.3 s of the first take.
  const own = (id) => { if (!loud.has(id)) { const [at, n] = sounds[id].v[0], r = spawnSync('ffmpeg', ['-v', 'error', '-i', '-', '-t', '8', '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], { input: bin.subarray(at, at + n), maxBuffer: 1e8 }).stdout, x = new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length)); let best = 1e-9; for (let i = 0; i < x.length; i += 1200) { let e = 0, k = Math.min(x.length, i + 4800); for (let j = i; j < k; j++) e += x[j] * x[j]; best = Math.max(best, e / 4800); } loud.set(id, 10 * Math.log10(best)); } return loud.get(id); };
  const rows = []; for (const [m, table] of Object.entries(TOLD)) for (const name of Object.keys(table)) { const h = listen(m + '-x', name.replace(/[#*]/, '1')).filter((q) => q.level > 0 && sounds[q.id]); if (h.length) { const all = h.map((q) => [own(q.id) + 20 * Math.log10(q.level), q.id]); all.sort((a, b) => b[0] - a[0]); rows.push([all[0][0], m, name, all.map(([l, id]) => `${id} ${l.toFixed(0)}`).slice(0, 4).join(', '), h.some((q) => q.flags & FLAT)]); } }
  rows.sort((a, b) => b[0] - a[0]); for (const [l, m, name, what] of rows) console.log(l.toFixed(1).padStart(6), m, name.padEnd(24), what);
}
