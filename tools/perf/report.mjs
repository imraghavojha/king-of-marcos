// Regenerate a report even after an interrupted run. Missing samples stay missing.
import { readFileSync, existsSync, writeFileSync, statSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { arguments_ } from '../bench/page.mjs';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { firstPacks, shardsFor } from '../../src/client/core/install-manifest.ts';
import { TIERS } from '../../src/shared/constants.ts';

const args = arguments_(), out = args.out ?? 'refs/perf/current', before = args.previous ?? 'refs/perf/previous';
const lines = ['# Campaign benchmark', ''];
const read = path => existsSync(path) ? JSON.parse(readFileSync(path)) : null;
const fmt = n => Number.isFinite(n) ? n.toFixed(2) : '—';
const stat = (xs, p = .5) => xs?.length ? xs.slice().sort((a,b) => a-b)[Math.floor((xs.length - 1) * p)] : undefined;
const stats = xs => [.5, .95, 1].map(p => fmt(stat(xs, p))).join(' / ');
const sum = xs => xs.reduce((n,x) => n + x, 0);
const heap = m => m.usedSize + (m.backingStorageSize ?? 0);
function table(head, rows) {
  lines.push('| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|');
  for (const row of rows) lines.push('| ' + row.join(' | ') + ' |');
  lines.push('');
}
function sizes(dist) {
  const manifest = read(join(dist,'packs/manifest.json'));
  if (!manifest) return null;
  const size = path => statSync(join(dist, path)).size;
  const shell = sum(manifest.shell.map(f => size(f.path))) + size('packs/manifest.json') + size('sw.js');
  const packs = [...new Set(manifest.packs.map(p => p.name))].sort();
  const mb = pack => TIERS.map(t => sum(shardsFor(manifest,t,pack).map(i => manifest.shards[i].size)) / 1e6);
  const first = firstPacks(CAMPAIGN[0],'raghav',true);
  const opening = first.every(k => packs.includes(k)) ? sum([...new Set(first.flatMap(k=>shardsFor(manifest,'low',k)))].map(i=>manifest.shards[i].size))/1e6 : null;
  return { build: manifest.build, shell: shell / 1e6, opening, total: mb().map(x => x + shell / 1e6), packs: Object.fromEntries(packs.map(p => [p, mb(p)])) };
}
const now = sizes(args.dist ?? 'refs/perf/dist'), prior = sizes(args.base ?? join(before, 'dist')) ?? read(join(before, 'sizes.json'));
mkdirSync(out, { recursive: true });
if (now) {
  writeFileSync(join(out, 'sizes.json'), JSON.stringify(now, null, 2));
  lines.push('## Download in decimal MB', '', 'Build `' + now.build + '`. Complete sizes include the uncompressed page files, service worker and manifest. A missing area uses shards shared with earlier areas.', '');
  const format = (a,b) => TIERS.map((_,i) => (prior ? fmt(a?.[i] ?? 0) + ' → ' : '') + fmt(b?.[i] ?? 0));
  const packs = [...new Set([...Object.keys(now.packs), ...Object.keys(prior?.packs ?? {})])].sort();
  table(['Pack', ...TIERS], [
    ...packs.map(k => [k, ...format(prior?.packs[k],now.packs[k])]),
    ['Page and metadata', ...format(TIERS.map(() => prior?.shell), TIERS.map(() => now.shell))],
    ['**Complete**', ...format(prior?.total, now.total)],
  ]);
  if (now.opening) lines.push('Foreground packs for the default Low visitor with BC texture support total '+fmt(now.opening)+' MB. The browser also needs the initial page and any other requests triggered by the opening view. See the rate-limited visit for actual bytes.','');
}
const rows = [], issues = [], costs = new Map(), matrix = [], summaries = [];
const damage = read(args.damage ?? join(out,'damage.json'));
if (damage) {
  lines.push('## Matched CPU runs for wall damage and checkpoint reset', '',
    'Milliseconds, median of nine alternating runs on the same level. Damage is the total to apply all panel events in the effects clip on the client. Reset restores every panel then reapplies that clip’s damage. The old and new implementations must produce identical panel health and revision at every step. Simulation times cover the whole recorded route in Node. These are separate measurements from browser rendering.', '');
  const paired = values => values.map(n => n.toFixed(4)).join(' → ');
  table(['Mission','Seed','Finished','Slots','Burst events','Panels','Damage before → after','Reset before → after','Tick median / p95 / max'],damage.map(d => {
    const run = read(join(args.clips ?? join(out,'clips'), d.id+'.json'));
    return [d.id, run?.seed ?? '—', run ? (run.done ? 'yes' : run.last) : '—', run?.crowd ?? '—', d.events, d.panels, paired(d.damage), paired(d.reset), stats(run?.ticks)];
  }));
}
const frame = (result, kind) => result?.rows.flatMap(r => (kind === 'gpu' ? r.gpu.frame : r.main.all) ?? []);
const collected = new Map(TIERS.map(t => [t, []]));
function summary(result) {
  if (!result) return '—';
  return [stat(frame(result, 'gpu')), stat(frame(result, 'cpu'))].map(fmt).join(' / ');
}
for (const id of CAMPAIGN) {
  const cells = [id];
  for (const tier of TIERS) {
    const file = id + '-' + tier + '.json', result = read(join(out,file)), prev = read(join(before,file));
    cells.push(summary(prev) + ' → ' + summary(result));
    if (!result) continue;
    collected.get(tier).push(result);
    const label = id.slice(0,2) + ' ' + tier;
    if (result.errors.length) issues.push(label + ' ' + result.errors.join(' ').slice(0,350));
    if (!result.done && tier === 'low') issues.push(label + ' route ended at “' + result.last + '”.');
    for (const r of result.rows) {
      const js = heap(r.memory.main), workers = sum(r.memory.workers.map(heap)), gpu = r.gpuMemory.total;
      const pair = (xs) => [stat(xs),stat(xs,.95)].map(fmt).join(' / ');
      const gc = r.gc?.map(g => g.ms);
      rows.push([label,r.name,r.startTick,r.peak,r.events,pair(r.gpu.frame),pair(r.main.all),stats(r.walls),stats(r.ticks),gc ? gc.length + ' / ' + fmt(Math.max(0,...gc)) : '—',r.shaders.length + ' / ' + fmt(Math.max(0,...r.shaders.map(s => s.ms))),[js,gpu,workers,js+gpu+workers].map(n => Math.round(n/1e6)).join(' / '),Math.round(r.loadMs), Math.round(stat(r.calls)),r.settled ? 'yes' : 'no']);
      const detail = {};
      for (const [side, list] of Object.entries({ GPU: r.gpu, CPU: r.main })) {
        for (const [k,v] of Object.entries(list)) {
          if (k === 'frame' || k === 'all') continue;
          const key = side + ' ' + k, ms = sum(v)/r.frames;
          detail[key] = { meanPerFrame: ms, median: stat(v), p95: stat(v,.95), max: stat(v,1), count: v.length };
          if (!costs.has(key) || costs.get(key).ms < ms) costs.set(key, { ms, at: label + ' ' + r.name, p95: stat(v,.95) });
        }
      }
      summaries.push({ id, tier, moment: r.name, detail });
    }
  }
  matrix.push(cells);
}
lines.push('## Tier totals', '', 'GPU and main thread show pooled median / p95 / max in ms. Memory shows the median / p95 / max estimate in decimal MB. A hitch is a sampled frame gap over 33 ms. The Low proxy targets are 5 ms GPU, 6 ms CPU and 8 ms p95 for each. High targets 14 ms GPU and 8 ms CPU.', '');
table(['Tier','Missions','GPU','Main','Draws median','Memory MB','Cases with hitches','Worst GC ms','Median load ms'], [...collected].filter(([,cases]) => cases.length).map(([tier,cases]) => {
  const all = cases.flatMap(c => c.rows);
  const memory = all.map(r => (heap(r.memory.main) + sum(r.memory.workers.map(heap)) + r.gpuMemory.total) / 1e6);
  const pauses = all.flatMap(r => r.gc?.map(g => g.ms) ?? []);
  return [tier,cases.length,stats(cases.flatMap(c => frame(c,'gpu'))),stats(cases.flatMap(c => frame(c,'cpu'))),
    stat(all.flatMap(r => r.calls)),stats(memory),all.filter(r => r.walls.some(ms => ms > 33)).length + '/' + all.length,
    fmt(pauses.length ? Math.max(...pauses) : all.every(r => r.gc) ? 0 : undefined),fmt(stat(cases.map(c => c.rows[0].loadMs)))];
}));
lines.push('## Median GPU / main thread in ms', '', 'Each cell shows the previous run → this run across all three moments. A dash means no measurement. Check route and error notes below.', '');
table(['Mission',...TIERS], matrix);
lines.push('## Ten largest component costs', '', 'Highest mean milliseconds per sampled frame in a single case. The p95 column uses active samples only. Drawing includes submission of all GPU passes. CPU and GPU overlap.', '');
function owner(name) {
  if (name.startsWith('GPU Scene') || name === 'CPU drawing') return 'Renderer and visible scene modules';
  if (name.startsWith('GPU')) return 'Renderer';
  return name.split(' ')[1].split('.')[0];
}
table(['Component','Owner','Mean','p95','Case'], [...costs].sort((a,b) => b[1].ms-a[1].ms).slice(0,10).map(([k,v]) => [k,owner(k),fmt(v.ms),fmt(v.p95),v.at]));
lines.push('## Captures', '', rows.length + ' of 135 moments. Times are in ms. Pairs show median / p95, triples add maximum. GC and shader columns show count / maximum observed synchronous pause. MB show main heap and backing storage / renderer resource estimate / worker heaps and backing storage / sum. This sum excludes native overhead. Load ends at the first solo snapshot after a warm install. The simulation column uses separate Node ticks from the recorded route.', '');
table(['Case','Moment','Tick','Crowd','Events','GPU','Main','Frame gap','Simulation','GC','Shader','MB','Load','Draws','Settled'],rows);
lines.push('## Route and error notes','',...issues.map(i => '- ' + i.replaceAll('\n',' ')));
writeFileSync(join(out, 'report.md'), lines.join('\n') + '\n');
writeFileSync(join(out, 'components.json'), JSON.stringify(summaries,null,2));
console.log(out, rows.length, 'moments');
