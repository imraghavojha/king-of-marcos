// The sixteen missions on one page: does every player of the lab get to the end, which rules are broken and whose they are, is there a big moment,
// can it be missed, and what docs/GAMEPLAY.md asks for: variety, chained loss of control, hits without a tell, one to four.
//   node --experimental-strip-types --no-warnings tools/lab/balance-table.ts <folder> [--commit <name>]
// The folder holds for each mission, made in this order and each mission alone, so that no game is cut off because the time is up:
//   run.ts 09 --share 1/1 --lanes 4 --into <folder>/09-top-down --keep <folder>/09-top-down/games      all games of the lab, to the last one
//   run.ts numbers 09 --seeds 2 --crews 2,4 --minutes 20 --out <folder>/09-top-down.numbers.json       people who play it alone and together
// A mission without games says so. Nothing here is rounded up to a yes.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { bigActs } from '../../src/lab/adapter.ts';
import { gather, type Problem } from './gather.ts';
import type { Game } from './numbers.ts';
import type { Result } from './play.ts';

interface Share { build: string; mine: number; results: Result[]; broken: { job: Result['job']; error: string }[] }
/** Whose a broken rule usually is. The author looks first, except where the cause lies in what all missions share. */
const OTHERS: Record<string, string> = { slow: 'engine', snapshot: 'engine, network', crash: 'engine', 'not a number': 'engine', soldier: 'engine, soldiers', stuck: 'place: city or mission', 'inside a wall': 'place: city or mission', 'below ground': 'place: city or mission', 'too long to be up again': 'engine, checkpoints', death: 'engine, checkpoints' };
const owner = (rule: string) => Object.entries(OTHERS).find(([k]) => rule.startsWith(k))?.[1] ?? 'author';
const good = (r: Result) => !!r.finished && r.finished !== 'late', sum = (l: number[]) => l.reduce((a, b) => a + b, 0), cell = (t: string) => t.replace(/\|/g, '/').replace(/\n/g, ' ');

const folder = process.argv[2] ?? '', at = process.argv.indexOf('--commit'), commit = at < 0 ? '' : process.argv[at + 1];
if (!folder || !existsSync(folder)) { console.error('Which folder? See the first lines of this file.'); process.exit(2); }
const rows: string[] = [], fun: string[] = [], faults: string[] = [], missing: string[] = [];
let games = 0, build = '';
for (const id of CAMPAIGN) {
  const m = await loadMission(id), home = join(folder, id), files = existsSync(home) ? readdirSync(home).filter((f) => f.endsWith('.json.gz')) : [], big = bigActs(m), kind = m.acts ? `acts, ${m.acts.length}` : 'old chain';
  if (!files.length) { missing.push(id); rows.push(`| ${id} | ${kind} | not played yet | | | ${big.length ? big.join(', ') : 'none'} | |`); continue; }
  const shares = files.map((f) => JSON.parse(gunzipSync(readFileSync(join(home, f))).toString()) as Share), results = shares.flatMap((s) => s.results), broken = shares.flatMap((s) => s.broken);
  build = shares[0].build; games += results.length;
  const whole = results.filter((r) => !r.job.who.startsWith('moment') && r.job.who !== 'quiet' && r.job.who !== 'stranger'), blind = results.filter((r) => r.job.who === 'stranger'), won = whole.filter(good).length, late = whole.filter((r) => r.finished === 'late').length, lost = whole.filter((r) => !r.finished);
  // Whoever does not see the marker is counted by himself: that he is lost says something about the place, and stops nobody else.
  const where = (r: Result) => `${r.job.who} ${r.job.seed} in "${r.reached || r.left}"`, names = lost.map(where), left = blind.filter((r) => !good(r)).map((r) => `"${r.reached || r.left}"`), hung = broken.filter((b) => b.job.who === 'stranger').length;
  const watch = results.filter((r) => r.job.who.startsWith('moment')), all = gather(results), misses = all.filter((p) => p.rule.startsWith('moment')), missed = new Set(watch.filter((r) => r.failures.some((f) => f.rule.startsWith('moment'))));
  const rules = new Map<string, { n: number; games: number; list: Problem[] }>();
  for (const p of all) { const r = rules.get(p.rule) ?? { n: 0, games: 0, list: [] }; r.n++; r.games += p.games; r.list.push(p); rules.set(p.rule, r); }
  rows.push(`| ${id} | ${kind} | ${won === whole.length && !broken.some((b) => b.job.who !== 'stranger') ? '**yes**' : won ? '**not all**' : '**no**'}, ${won} of ${whole.length}${late ? `. Not over when the time was up: ${whole.filter((r) => r.finished === 'late').map(where).join('; ')}` : ''}${names.length ? `. Not: ${names.slice(0, 4).join('; ')}${names.length > 4 ? ` and ${names.length - 4} more` : ''}` : ''}${broken.filter((b) => b.job.who !== 'stranger').map((b) => `. Given up: ${b.job.who} ${b.job.seed} (${b.error.split('\n')[0].slice(0, 60)})`).join('')} | ${blind.length + hung ? `${blind.filter(good).length} of ${blind.length + hung}${left.length ? `, still in ${left.join(', ')} after 25 minutes` : ''}${hung ? `, ${hung} given up after 600 s of computing` : ''}` : '-'} | ${rules.size ? [...rules].map(([rule, r]) => `${rule}${r.n > 1 ? ` ${r.n}x` : ''} (${owner(rule)})`).join(', ') : 'none'} | ${big.length ? `yes: ${big.join(', ')}` : '**none**'} | ${!big.length ? '-' : !watch.length ? 'nobody watched' : missed.size ? `**yes**, by ${missed.size} of ${watch.length}: ${[...new Set([...missed].map((r) => r.job.who.replace('moment, ', '')))].join(', ')}` : `no, ${watch.length} of ${watch.length} saw it`} |`);
  for (const p of all.slice(0, 40)) faults.push(`| ${id.slice(0, 2)} | ${p.rule} | ${cell(p.act)} | ${cell(p.what).slice(0, 260)} | ${p.at.map(Math.round).join(', ')} | ${p.games} | ${owner(p.rule)} |`);
  const numbers = join(folder, `${id}.numbers.json`);
  if (!existsSync(numbers)) { fun.push(`| ${id} | not measured yet | | | | |`); continue; }
  const g = JSON.parse(readFileSync(numbers, 'utf8')) as Game[], alone = g.filter((x) => x.crew === 1), crew = g.filter((x) => x.crew > 1);
  const minutes = (l: Game[]) => sum(l.map((x) => x.seconds)) / 60, people = (l: Game[]) => sum(l.map((x) => x.seconds * x.crew)) / 600, losses = g.flatMap((x) => x.losses), gaps = losses.flatMap((x) => (x.gap === null ? [] : [x.gap])), // A boss raises his arm in his own way, which numbers.ts does not see (raising() in the adapter asks only for soldiers): that is not known, and no fault.
    blows = g.flatMap((x) => x.blows).map((b) => (b.by === 'boss' && b.told === 'untold' ? { ...b, told: 'unclear' as const } : b)), untold = blows.filter((b) => b.told === 'untold');
  const by = new Map<string, number>(); for (const b of untold) by.set(b.by, (by.get(b.by) ?? 0) + 1);
  const twice = sum(g.map((x) => x.order.filter((n, i) => x.order.slice(Math.max(0, i - 2), i).includes(n)).length)), half = (l: Game[]) => (l.length ? `${(sum(l.map((x) => x.downs)) / people(l)).toFixed(1)}` : '-');
  const idle = (l: Game[]) => { const w = sum(l.map((x) => (x.doing.waiting ?? 0))), t = sum(l.map((x) => sum(Object.values(x.doing) as number[]))); return t ? `${Math.round((w / t) * 100)}%` : '-'; };
  fun.push(`| ${id} | ${(sum(g.map((x) => new Set(x.order).size)) / g.length).toFixed(1)} different in a game, ${(sum(g.map((x) => x.order.length)) / minutes(g) * 10).toFixed(1)} in 10 min, ${twice}x the same within two | ${losses.length}x, ${gaps.filter((x) => x < 20).length} of ${gaps.length} less than 20 s after the last; struck meanwhile ${losses.filter((x) => x.struck).length}x | ${untold.length} of ${blows.length}${untold.length ? `: ${[...by].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} ${n}`).join(', ')}` : ''}${blows.some((b) => b.told === 'unclear') ? `, ${blows.filter((b) => b.told === 'unclear').length} not known` : ''} | ${half(alone)} · ${half(crew.filter((x) => x.crew === 2))} · ${half(crew.filter((x) => x.crew === 4))}; waiting ${idle(alone)} · ${idle(crew)} | ${g.filter((x) => x.finished).length} of ${g.length}${g.filter((x) => !x.finished).map((x) => `; ${x.crew} players: the measuring time was up in "${x.acts.at(-1)?.id ?? '?'}"${x.retries ? ` after ${x.retries} restarts` : ''}`).join('')} |`);
}
const date = new Date().toISOString().slice(0, 16).replace('T', ' ');
console.log(`## The sixteen missions\n\n${date} UTC, ${commit ? `commit ${commit}, ` : ''}lab build ${build}, ${games} games, each played to its end.${missing.length ? ` **Not played yet: ${missing.join(', ')}.**` : ''}\n\n| Mission | Written in | Everybody of the lab gets to the end, from wherever they had got to | And without seeing the marker | Rules still broken, and whose | Big moment | Can it be missed? |\n|---|---|---|---|---|---|---|\n${rows.join('\n')}\n`);
console.log(`## Variety, control, warning, company\n\nPeople who play it, nothing made easier, two seeds alone and one game each for two and four. Downs are for each player in ten minutes, alone · two · four.\n\n| Mission | Groups with an idea | Control taken | Hits without a tell | Downs and waiting | To the end |\n|---|---|---|---|---|---|\n${fun.join('\n')}\n`);
console.log(`## Every broken rule\n\n| | Rule | Act | What | Where | Games | Whose |\n|---|---|---|---|---|---|---|\n${faults.join('\n')}`);
