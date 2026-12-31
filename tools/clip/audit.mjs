// node tools/clip/audit.mjs [names] --seed 1 --findings 24 --quiet 24 --out /tmp/audit     Draws lots: findings that are said to be seen, and stretches of a second in which somebody near the lens is said to be
// clean. Puts each on a sheet of pictures to be judged by eye. Nothing is chosen by hand, or the shares of false and missed ones would mean nothing.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { jointAt } from './measure.mjs';
import { records } from './raw.mjs';
import { World } from './world.mjs';
const home = join(fileURLToPath(new URL('../../', import.meta.url)), 'reports/clip'), args = process.argv.slice(2), option = (n, or) => { const i = args.indexOf(`--${n}`); return i < 0 ? or : args[i + 1]; }, out = option('out', '/tmp/audit'); mkdirSync(out, { recursive: true });
let names = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')); if (!names.length) names = readdirSync(join(home, 'out')).filter((n) => !n.startsWith('proof') && existsSync(join(home, 'raw', n, 'raw.bin')) && existsSync(join(home, 'out', n, 'result.json'))); { const age = (n, f) => statSync(join(home, ...f.split('/').map((x) => (x === '*' ? n : x)))).mtimeMs; names = names.filter((n) => age(n, 'out/*/result.json') > age(n, 'raw/*/job.json') || console.log(`${n} was filmed again after it was judged: left out`)); }
let seed = Number(option('seed', 1)); const lot = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, shuffle = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(lot() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const by = (m, v) => [0, 1, 2, 3].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * v[3]), results = names.map((n) => JSON.parse(readFileSync(join(home, 'out', n, 'result.json'), 'utf8'))), project = (c, p) => { const v = by(c.projection, by(c.inverse, [...p, 1])); return v[3] > 0.05 ? [((v[0] / v[3]) * 0.5 + 0.5) * 1280, (0.5 - (v[1] / v[3]) * 0.5) * 720] : null; };
/** The spot large, and a wider view of the same picture beside it. */
async function show(name, n, at, far, to, ring = true) {
  const file = join(home, 'raw', name, `${String(n).padStart(5, '0')}.jpg`), cut = async (size) => { const s = Math.min(720, Math.round(size)), left = Math.round(Math.max(0, Math.min(1280 - s, at[0] - s / 2))), top = Math.round(Math.max(0, Math.min(720 - s, at[1] - s / 2))), k = 480 / s, d = `<circle cx="${(at[0] - left) * k}" cy="${(at[1] - top) * k}" r="20" fill="none"`; const img = await sharp(file).extract({ left, top, width: s, height: s }).resize(480, 480, { kernel: 'cubic' }).normalise({ lower: 1, upper: 99 }).toBuffer(); return ring ? sharp(img).composite([{ input: Buffer.from(`<svg width="480" height="480">${d} stroke="#ff2bd6" stroke-width="2"/></svg>`) }]).toBuffer() : img; };
  await sharp({ create: { width: 960, height: 480, channels: 3, background: '#000' } }).composite([{ input: await cut(Math.max(110, 1100 / far)), left: 0, top: 0 }, { input: await cut(Math.max(260, 2600 / far)), left: 480, top: 0 }]).jpeg({ quality: 88 }).toFile(to);
}
const list = [], F = Number(option('findings', 24)), Q = Number(option('quiet', 24)), cameras = new Map();
// At most three of one recording, so that one crowd does not fill the page. Of a jump or a pop a still picture tells nothing: the numbers of the recording do.
const per = new Map(), picked = shuffle(results.flatMap((r) => r.clips.filter((c) => c.open && c.seen > 0.2 && !/pop|jump|slide/.test(c.kind)))).filter((c) => { const n = per.get(c.scene) ?? 0; per.set(c.scene, n + 1); return n < 3; }).slice(0, F);
for (const [i, c] of picked.entries()) { cameras.set(c, 1); list.push({ to: `f${String(i + 1).padStart(2, '0')}.jpg`, name: c.scene, n: c.n, c }); }
const quiet = [], share = Math.ceil((Q * 3) / names.length);
/** Of somebody hidden or in the dark nobody can say whether he is clean. */
const shown = async (w, q) => { const raw = await sharp(join(home, 'raw', q.name, `${String(q.n).padStart(5, '0')}.jpg`)).extract({ left: Math.round(q.at[0] - 40), top: Math.round(q.at[1] - 40), width: 80, height: 80 }).greyscale().raw().toBuffer(); return raw.reduce((a, b) => a + b, 0) / raw.length > 14 && !w.first(q.eye, q.p.map((v, k) => q.eye[k] + (v - q.eye[k]) * 0.93)); };
for (const r of results) {
  const w = new World(), mine = []; for (const rec of records(join(home, 'raw', r.name, 'raw.bin'))) {
    if (!w.take(rec)) continue; for (const l of list) if (l.name === r.name && l.n === rec.n) { l.at = project(rec.camera, l.c.at); l.far = Math.hypot(...l.c.at.map((v, k) => v - rec.eye[k])); }
    if (rec.n % 15 !== 7) continue; let o = 0; for (const b of rec.bodies) { const from = o; o += b.bones * 12; const far = Math.hypot(...b.at.map((v, k) => v - rec.eye[k])); if (!b.in || b.thin || far > 14 || b.sort === 'horse') continue; const p = project(rec.camera, jointAt(w.rigs.get(b.rig), rec.rows, from, 1)); if (!p || p[0] < 80 || p[0] > 1200 || p[1] < 60 || p[1] > 680) continue; const busy = r.clips.some((c) => (c.who === b.who || c.what === b.who) && (c.stretches ?? [[c.from, c.to]]).some(([x, y]) => x <= rec.n + 15 && y >= rec.n - 15)); if (busy) continue; const q = { name: r.name, n: rec.n, who: b.who, at: p, far, eye: rec.eye, p: jointAt(w.rigs.get(b.rig), rec.rows, from, 1) }; if (await shown(w, q)) mine.push(q); } }
  quiet.push(...shuffle(mine).filter((q, i, l) => l.findIndex((x) => x.who === q.who) === i).slice(0, share)); }
const calm = shuffle(quiet).slice(0, Q); for (const l of list) if (l.at) await show(l.name, l.n, l.at, l.far, join(out, l.to)); for (const [i, q] of calm.entries()) { q.to = `q${String(i + 1).padStart(2, '0')}.jpg`; await show(q.name, q.n, q.at, q.far / 2.4, join(out, q.to), false); }
const text = [...list.map((l) => `${l.to} ${l.name} ${l.n}: ${l.c.kind}, ${l.c.who}, ${l.c.part} in ${l.c.what}, ${Math.round(l.c.deep * 100)} cm, seen ${l.c.seen} s, ${l.far?.toFixed(0)} m from the lens`), ...calm.map((q) => `${q.to} ${q.name} ${q.n}: ${q.who} is said to be clean, ${q.far.toFixed(0)} m from the lens`)].join('\n'); writeFileSync(join(out, 'list.txt'), text); console.log(text);
