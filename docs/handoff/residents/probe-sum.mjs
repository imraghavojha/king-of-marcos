import { readdirSync, readFileSync } from 'node:fs';
const d = process.env.OUT_DIR, all = readdirSync(d).filter((f) => f.startsWith('probe-')).map((f) => JSON.parse(readFileSync(`${d}/${f}`))), s = {};
for (const o of all) for (const [k, v] of Object.entries(o)) if (typeof v === 'number') s[k] = k === 'worst' || k === 'longest' ? Math.max(s[k] ?? 0, +v.toFixed(1)) : (s[k] ?? 0) + v;
console.log('PROBE', all.length, 'processes', JSON.stringify({ ...s, ms: undefined, mean: +(s.ms / s.frames).toFixed(4), worst: +s.worst?.toFixed(1) }));
for (const o of all) { for (const x of o.examples) console.log('  !', x); for (const x of o.ways.slice(0, 5)) console.log('  way', x); for (const x of o.seats ?? []) console.log('  chair', x); }
