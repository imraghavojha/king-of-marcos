// Names the busiest functions of a CPU profile taken from a production build, using its source maps.
// node tools/perf/hot.mjs --profile file.cpuprofile --maps <dist>/assets [--top 40] [--late 40]: only stretches of work longer than so many ms
import { readFileSync, existsSync } from 'node:fs';
import { SourceMap } from 'node:module';
import { arguments_ } from '../bench/page.mjs';
const args = arguments_(), p = JSON.parse(readFileSync(args.profile)), maps = new Map(), self = new Map(), total = new Map();
const mapOf = (file) => { if (!maps.has(file)) { const path = `${args.maps}/${file}.map`; maps.set(file, existsSync(path) ? new SourceMap(JSON.parse(readFileSync(path, 'utf8'))) : null); } return maps.get(file); };
const label = ({ functionName, url, lineNumber, columnNumber }) => { const file = url.split('/').pop().split('?')[0], m = file ? mapOf(file) : null, e = m?.findEntry(lineNumber, columnNumber); return e?.originalSource ? `${e.name || functionName || '(anonymous)'}  ${e.originalSource.replace(/^(\.\.\/)+/, '')}:${e.originalLine + 1}` : `${functionName || '(anonymous)'}  ${file}`; };
const nodes = new Map(p.nodes.map((n) => [n.id, n])), parent = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const names = new Map(p.nodes.map((n) => [n.id, label(n.callFrame)])); let sum = 0;
// Idle samples separate one task from the next.
const keep = new Uint8Array(p.samples.length).fill(args.late ? 0 : 1);
if (args.late) { const rest = new Set(p.nodes.filter((n) => /^\((idle|program)\)$/.test(n.callFrame.functionName)).map((n) => n.id)); let from = 0, busy = 0, quiet = 0, runs = 0; const close = (to) => { if (busy > Number(args.late)) { keep.fill(1, from, to); runs++; } busy = quiet = 0; }; p.samples.forEach((id, i) => { const ms = (p.timeDeltas[i] ?? 0) / 1000; if (rest.has(id)) { quiet += ms; if (quiet > 0.8) { close(i); from = i + 1; } } else { if (!busy) from = i; busy += ms; quiet = 0; } }); close(p.samples.length); console.log(`${runs} stretches over ${args.late} ms`); }
p.samples.forEach((id, i) => { if (!keep[i]) return; const ms = (p.timeDeltas[i] ?? 0) / 1000; sum += ms; self.set(names.get(id), (self.get(names.get(id)) ?? 0) + ms); const seen = new Set(); for (let at = id; at !== undefined; at = parent.get(at)) { const n = names.get(at); if (!seen.has(n)) { seen.add(n); total.set(n, (total.get(n) ?? 0) + ms); } } });
const show = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, Number(args.top ?? 40)).map(([k, v]) => `${(v / sum * 100).toFixed(1).padStart(5)}%  ${k}`).join('\n');
console.log(`self, of ${sum.toFixed(0)} ms\n${show(self)}\n\nwith callees\n${show(total)}`); void nodes;
