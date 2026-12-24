// How loud every signal of the tables is at the place where it belongs, and which signals of SIGNALS.md have no sound at all.
// node --experimental-strip-types --no-warnings tools/audio/listen/signals.mjs [--silent] [PACK]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { TOLD } from '../../../src/client/audio/signals.ts';
import { FLAT } from '../../../src/client/audio/mixer.ts';
import { stage } from './bench.mjs';
const root = new URL('../../../', import.meta.url).pathname, args = process.argv.slice(2), dir = args.find((a) => !a.startsWith('--')) ?? ['reports/whole-audio', 'assets/built/audio'].map((d) => root + d).find((d) => fs.existsSync(d + '/sounds.json'));
const listen = (mission, name) => {
  const o = stage(0), { scene, ctx, clock } = o, heard = [], play = scene.mixer.play.bind(scene.mixer); ctx.level = { mission: { id: mission, areas: {}, objectives: [] } }; ctx.snapshot.props = []; scene.mission = mission;
  for (let i = 0; i < 3; i++) { clock.currentTime += 1 / 30; scene.mixer.frame(0, 1.6, 0, 0, 0, -1); }
  let last = null; scene.mixer.heard = (kind, _i, _t, _a, level) => { if (kind === 'play' && last) last.level = level; };
  scene.mixer.play = (id, ...r) => { last = { id, flags: r[4] ?? 0, wait: r[6] ?? 0, level: 0 }; heard.push(last); return play(id, ...r); };
  scene.events([{ type: 'mission', id: mission, phase: name }]); return heard;
};
if (args.includes('--silent')) {
  for (const part of fs.readFileSync(root + 'content/missions/SIGNALS.md', 'utf8').split(/^## /m).slice(1)) {
    const m = part.slice(0, 2), out = [];
    for (const row of part.matchAll(/^\| ([^|]+) \| (.*) \|$/gm)) for (const n of row[1].split(',').map((s) => s.trim().replace(/`/g, ''))) {
      if (!n.includes('/') || /^film\//.test(n)) continue;
      const one = n.replace(/<[^>]*>|\bn\b/g, '1').replace(/([a-z])n$/, '$11'), t = TOLD[m] ?? {}; if (one.replace(/\d+/, '#') in t || n in t || n.split('/')[0] + '/*' in t || listen(m + '-x', one).length || listen(m + '-x', n).length) continue; out.push(`  ${n.padEnd(26)} ${row[2]}`);
    }
    console.log(`${part.split('\n')[0]}: ${out.length} without a sound`); for (const l of out) console.log(l.slice(0, 150));
  }
} else {
  const sounds = JSON.parse(fs.readFileSync(dir + '/sounds.json', 'utf8')).sfx, bin = fs.readFileSync(dir + '/sfx.bin'), loud = new Map();
  // The loudest 0.3 s of the first take.
  const own = (id) => { if (!loud.has(id)) { const [at, n] = sounds[id].v[0], r = spawnSync('ffmpeg', ['-v', 'error', '-i', '-', '-t', '8', '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], { input: bin.subarray(at, at + n), maxBuffer: 1e8 }).stdout, x = new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length)); let best = 1e-9; for (let i = 0; i < x.length; i += 1200) { let e = 0, k = Math.min(x.length, i + 4800); for (let j = i; j < k; j++) e += x[j] * x[j]; best = Math.max(best, e / 4800); } loud.set(id, 10 * Math.log10(best)); } return loud.get(id); };
  const rows = []; for (const [m, table] of Object.entries(TOLD)) for (const name of Object.keys(table)) { const h = listen(m + '-x', name.replace(/[#*]/, '1')).filter((q) => q.level > 0 && sounds[q.id]); if (h.length) { const all = h.map((q) => [own(q.id) + 20 * Math.log10(q.level), q.id]); all.sort((a, b) => b[0] - a[0]); rows.push([all[0][0], m, name, all.map(([l, id]) => `${id} ${l.toFixed(0)}`).slice(0, 4).join(', '), h.some((q) => q.flags & FLAT)]); } }
  rows.sort((a, b) => b[0] - a[0]); for (const [l, m, name, what] of rows) console.log(l.toFixed(1).padStart(6), m, name.padEnd(24), what);
}
