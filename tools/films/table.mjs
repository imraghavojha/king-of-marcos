// node tools/films/table.mjs <folder> [<folder before>] [--long]   what the meter found, per film and per cause.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
const args = process.argv.slice(2), long = args.includes('--long'), [now, before] = args.filter((a) => a[0] !== '-');
const KINDS = ['seat', 'sole', 'air', 'sunk', 'alone', 'hangs', 'grip', 'pierced', 'lens', 'flight', 'black', 'twice', 'way'];
const load = (d) => new Map(existsSync(d ?? '') ? readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(`${d}/${f}`, 'utf8'))]) : []);
const a = load(now), b = load(before), used = KINDS.filter((k) => [...a.values(), ...b.values()].some((r) => r.faults.some((f) => f.kind === k)));
const count = (r, k) => r?.faults.filter((f) => f.kind === k).length ?? 0, cell = (x, y, k) => (y ? `${count(y, k)}→${count(x, k)}` : String(count(x, k) || '·')).padStart(8);
console.log('film'.padEnd(16) + 'asked'.padEnd(16) + 'sec'.padStart(6) + used.map((k) => k.padStart(8)).join(''));
for (const [name, r] of [...a].sort()) { console.log(name.padEnd(16) + r.asked.padEnd(16) + String(r.seconds).padStart(6) + used.map((k) => cell(r, b.get(name), k)).join('')); if (long) for (const f of r.faults) console.log(`    ${f.kind.padEnd(7)} ${f.from.toFixed(2)}–${f.to.toFixed(2)}  ${f.cm} cm at ${f.when.toFixed(2)}  ${f.who}: ${f.note}${f.spells > 1 ? ` (${f.spells} times)` : ''}`); }
console.log('films with it'.padEnd(38) + used.map((k) => String([...a.values()].filter((r) => count(r, k)).length).padStart(8)).join(''));
