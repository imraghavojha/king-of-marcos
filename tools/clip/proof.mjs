// node tools/clip/proof.mjs proof-01-title     After capture.mjs <name> --place /tools/clip/proof.js --as proof-<name> and judge.mjs: which of the faults placed by hand were found, and how deep the meter says they are.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const home = join(fileURLToPath(new URL('../../', import.meta.url)), 'reports/clip'); let bad = 0;
for (const name of process.argv.slice(2)) {
  const { proof } = JSON.parse(readFileSync(join(home, 'raw', name, 'job.json'), 'utf8')), { clips } = JSON.parse(readFileSync(join(home, 'out', name, 'result.json'), 'utf8')); console.log(`${name}: at ${proof.who.join(' and ')}`);
  for (const c of proof.cases) {
    const near = clips.filter((k) => (k.stretches ?? [[k.from, k.to]]).some(([a, b]) => b >= c.from && a <= c.to + 1) && (/proof/.test(`${k.what} ${k.who}`) || proof.who.some((w) => k.who === w) && (c.kind === 'body in body' ? k.kind === c.kind : k.kind !== 'body in world'))), hit = near.filter((k) => k.kind === c.kind), deep = Math.max(0, ...hit.map((k) => k.deep)), other = near.filter((k) => k.kind !== c.kind), ok = c.kind ? hit.length > 0 : near.length === 0; if (!ok) bad++;
    console.log(`${ok ? 'right' : 'WRONG'}  ${c.name}: ${c.kind ? (hit.length ? `found, ${(deep * 100).toFixed(0)} cm (placed ${(c.deep * 100).toFixed(0)}), ${hit[0].part} in ${hit[0].what}, pictures ${hit[0].from}-${hit[0].to} (placed ${c.from}-${c.to - 1})` : 'NOT FOUND') : near.length ? `reported although there is nothing: ${near.map((k) => `${k.kind} ${k.part} ${k.what} ${k.deep}`).join('; ')}` : 'nothing reported'}${c.kind && other.length ? `; besides: ${[...new Set(other.map((k) => `${k.kind} ${k.what} ${k.deep}`))].join('; ')}` : ''}`);
  }
}
process.exit(bad ? 1 : 0);
