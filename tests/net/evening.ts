// Four friends play a mission over a line that is not perfect. One GAME line, then what was wrong.
//
//   node --experimental-strip-types --no-warnings tests/net/evening.ts 01-quiet-hours --ping 80 --minutes 5
//   ... | node ... tests/net/evening.ts sum: a table of any number of runs, by mission and ping
//   ... --act <id>: starts in that act   --tour 20: all acts, that many seconds in each   --pulls: lists the worst corrections   --jerks: the worst jumps of the picture   --gait 1: the old way of walking   --hitch: machines that stand still now and then   --clean: the delay only, nothing is lost   --seed 2   --steps: compares single steps of server and client   --car 2: cars with tyres
import { acts, startAt } from '../../src/lab/adapter.ts';
import { gait } from '../../src/shared/gait.ts';
import { car } from '../../src/shared/car.ts';
import { Evening, LINES, type Pull } from './friends.ts';

import { readFileSync } from 'node:fs';
const args = process.argv.slice(2);
if (args[0] === 'sum') { sum(readFileSync(0, 'utf8')); process.exit(0); }
const option = (name: string, or: string) => { const i = args.indexOf('--' + name); return i < 0 ? or : args[i + 1]; };
const mission = args[0], ping = +option('ping', '80'), minutes = +option('minutes', '3'), seed = +option('seed', '1'), act = option('act', ''), tour = +option('tour', '0');
const jump = (id: string) => { startAt(e.game, id); for (const f of e.friends) f.brought = e.time.now + 500; };
const from = Date.now(), line = { ...(LINES[ping] ?? { ping, jitter: ping * 0.2, loss: 0.02 }), ...(args.includes('--clean') && { jitter: 0, loss: 0 }) }, e = new Evening(line, seed);
// Both sides live in this one process, so one switch is enough.
if (option('gait', '2') === '1') gait.on = false;
if (option('car', '1') === '2') car.on = true;
e.watchSteps = args.includes('--steps');
if (args.includes('--hitch')) e.hitches();
await e.arrive(mission);
for (let i = 1; i < 4; i++) await e.arrive();
if (act) jump(act);
let stopped = '';
try {
  if (tour) for (const [i, { id }] of acts(e.game.mission).entries()) { if (i) jump(id); await e.run(tour); }
  else await e.run(minutes * 60, () => e.friends.every((f) => f.completed));
  await e.run(4);
} catch (error) { stopped = (error as Error).stack!.split('\n').slice(0, 3).join(' '); }
e.time.restore();

const pulls = e.friends.flatMap((f) => f.pulls), played = e.friends.reduce((n, f) => n + f.answers, 0) / 30 / 60, why = new Map<string, Pull[]>();
for (const p of pulls) why.set(p.why, [...(why.get(p.why) ?? []), p]);
const top = e.friends.map((f) => { let best = 0; for (let i = 5; i < f.bytes.length - 4; i++) best = Math.max(best, f.bytes.slice(i, i + 5).reduce((a, b) => a + b, 0) / 5); return Math.round(best / 100) / 10; });
const mean = e.friends.map((f) => f.bytes.reduce((a, b) => a + b, 0) / Math.max(1, f.bytes.length) / 1000);
const tick = e.room['tick'], old = e.said.filter((x) => x.tick < tick - 60);
const lost = new Map<string, number>();
const heard = e.friends.map((f) => { let missing = 0, twice = 0, late = 0; const need = new Map<string, number[]>(); for (const x of old) if (x.tick >= f.from) need.set(x.key, [...(need.get(x.key) ?? []), x.tick]);
  for (const [key, ticks] of need) { const got = f.heard.get(key) ?? []; if (got.length < ticks.length) lost.set(`${key} (tick ${ticks})`, (lost.get(`${key} (tick ${ticks})`) ?? 0) + ticks.length - got.length); missing += Math.max(0, ticks.length - got.length); twice += Math.max(0, got.length - ticks.length - 2); ticks.forEach((t, i) => { if (got[i] - t > 45) late++; }); }
  return { missing, twice, late }; });
const n = (a: number, b = 0) => +a.toFixed(b);
console.log('GAME ' + JSON.stringify({ mission, ping, seed, minutes: n(tick / 1800, 1), acts: e.friends[0].acts.map((a) => a.act).join(' '), complete: e.friends.filter((f) => f.completed).length,
  pulls5cm: n(pulls.filter((p) => p.metres > 0.05 && !['put somewhere', 'getting in or out', 'dead'].includes(p.why)).length / played, 1), pulls30cm: n(pulls.filter((p) => p.metres > 0.3 && !['put somewhere', 'getting in or out', 'dead'].includes(p.why)).length / played, 2), jumps: pulls.filter((p) => p.metres > 2.5 && !['put somewhere', 'getting in or out', 'dead'].includes(p.why)).length,
  kbs: n(Math.max(...mean), 1), kbsTop: Math.max(...top), missing: Math.max(...heard.map((h) => h.missing)), late: Math.max(...heard.map((h) => h.late)), twice: Math.max(...heard.map((h) => h.twice)),
  waited: n(e.room.uneven.waited / e.room.uneven.played * 100, 1), dropped: e.room.uneven.dropped, lost: e.room.uneven.lost,
  statuses: [...new Set(e.friends.flatMap((f) => f.statuses))].join(' '), wall: n((Date.now() - from) / 1000), stopped }));
for (const [key, list] of [...why].sort((a, b) => b[1].length - a[1].length)) {
  const m = list.map((p) => p.metres).sort((a, b) => a - b);
  console.log(`  PULL ${key.padEnd(24)} ${String(m.length).padStart(6)}  >5cm ${String(m.filter((x) => x > 0.05).length).padStart(5)}  >30cm ${String(m.filter((x) => x > 0.3).length).padStart(4)}  middle ${m[m.length >> 1].toFixed(2)}  worst ${m.at(-1)!.toFixed(2)}`);
}
const j = (k: 'frames' | 'riding' | 'on' | 'foot') => e.friends.reduce((x, f) => x + f.jerks[k], 0), minutesOf = (frames: number) => Math.max(1, frames) / 3600;
console.log(`  JERKS a minute: on foot ${n(j('foot') / minutesOf(j('frames') - j('riding')), 1)}, riding ${n(j('on') / minutesOf(j('riding')), 1)} in ${n(minutesOf(j('riding')), 1)} minutes, worst ${n(Math.max(...e.friends.map((f) => f.jerks.worst)), 2)} m`);
for (const [key, u] of [...e.unlike].sort((a, b) => b[1].n - a[1].n)) console.log(`  STEP ${key}: ${u.n} of ${e.stepped}, worst ${u.worst.toFixed(3)} m, ${u.example}`);
if (lost.size) console.log('  NOT HEARD ' + [...lost].map(([k, v]) => `${k} x${v}`).join(', '));
const wrong = new Map<string, number>(); let looked = 0;
for (const f of e.friends) for (const [k, v] of f.wrong) if (k === 'looked') looked += v; else wrong.set(k, (wrong.get(k) ?? 0) + v);
for (const [k, v] of [...wrong].sort((a, b) => b[1] - a[1])) console.log(`  PICTURE ${k}: ${v} in ${looked} looks`);
if (e.friends.some((f) => f.wallsApart)) console.log(`  PICTURE panels apart: ${e.friends.map((f) => f.wallsApart).join(' ')}`);
if (args.includes('--jerks')) for (const f of e.friends) for (const w of f.worst.sort((a, b) => b.jerk - a.jerk).slice(0, 6)) console.log(`  JERK friend ${f.n} ${n(w.t / 1000, 2)}s ${w.jerk.toFixed(2)} m ${w.what}`);
if (args.includes('--pulls')) for (const p of pulls.filter((p) => p.metres > +option('over', '0.3') && p.why !== 'put somewhere').slice(0, 25)) console.log(`  AT ${n(p.t / 1000, 1)}s friend ${p.who} ${p.metres.toFixed(2)} m ${p.why} ${p.at.join(' ')} | ${p.first}`);
process.exit(0);

/** One row for each mission and ping: what a player feels in a minute. */
function sum(text: string) {
  const games = text.split('\n').filter((l) => l.startsWith('GAME ')).map((l) => JSON.parse(l.slice(5))).sort((a, b) => a.mission.localeCompare(b.mission) || a.ping - b.ping);
  console.log('mission                 ping  runs  minutes  >5cm/min  >30cm/min  jumps  KB/s  top 5 s  not heard  late');
  for (const key of new Set(games.map((g) => `${g.mission} ${g.ping}`))) {
    const list = games.filter((g) => `${g.mission} ${g.ping}` === key), mean = (k: string) => list.reduce((n, g) => n + g[k], 0) / list.length, most = (k: string) => Math.max(...list.map((g) => g[k]));
    console.log([list[0].mission.padEnd(23), String(list[0].ping).padStart(4), String(list.length).padStart(5), mean('minutes').toFixed(1).padStart(8), mean('pulls5cm').toFixed(1).padStart(9), mean('pulls30cm').toFixed(2).padStart(10), most('jumps').toString().padStart(6), mean('kbs').toFixed(1).padStart(5), most('kbsTop').toFixed(1).padStart(8), most('missing').toString().padStart(10), most('late').toString().padStart(5)].join(' '));
  }
  for (const g of games.filter((g) => g.stopped)) console.log(`STOPPED ${g.mission} ${g.ping}: ${g.stopped.slice(0, 200)}`);
}
