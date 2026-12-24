// Whole evenings with four players: recorded once, then played again on any state of the code.
//   node --experimental-strip-types --no-warnings tests/needs/speed/evening.ts record 09-top-down --into <folder>
//   node ... evening.ts replay <folder> 09 [--runs 2] [--times <folder>]   Is it the same game to the last digit, and how long does each step take?
//        [--at-once]   The map after a restart within one step, as it was before point 2. With it everything else has to be the same to the last digit.
//   node ... evening.ts why <folder> 09 [--over 12] [--times <folder>]     Which functions the long steps spend their time in, and the whole evening.
//   node ... evening.ts top <folder>                                     What `why` has found: the ten dearest functions, and the long steps with their causes.
//   node ... evening.ts table <times before> <times after>               Two states of the code beside each other, one line per mission.
// Two of the four want to finish, two break whatever they see. Nobody dies for good, but after every big moment, and twice besides, all four
// are knocked out, so that the game goes back to its checkpoint with everything broken. An act nobody gets through in five minutes ends the
// recording, and the next one starts behind it. Who is through begins again with other habits, until the minutes are full.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Session as Inspector } from 'node:inspector';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { InputFrame, SimEvent, Snapshot } from '../../../src/shared/types.ts';
import { acts, actOf, isComplete, led } from '../../../src/lab/adapter.ts';
import { Player, Session, type Recipe, type Recording } from '../../../src/lab/session.ts';
import { Game } from '../../../src/sim/index.ts';
import { Land } from '../../../src/sim/land.ts';
import { levelFor, ROOT, simBuild } from '../../../tools/lab/level.ts';
import { disobey, seeker } from '../../../tools/lab/players.ts';

const [mode, ...args] = process.argv.slice(2), option = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; };
const EVERY = 15;
if (args.includes('--at-once')) {
  const { restore } = Game.prototype, { settle } = Land.prototype;
  Game.prototype.restore = function (...a) {
    Land.prototype.settle = function () { settle.call(this, Infinity); };
    try { restore.apply(this, a); } finally { Land.prototype.settle = settle; }
  };
}
/** The recording of the lab, and a running sum over everything the players hear and are told, which is not part of the state. */
interface Evening extends Recording { heard: number[] }
type Out = { snapshot: Snapshot; events: SimEvent[] };
const listener = () => { let h = 0x811c9dc5; return (o: Out) => { const t = JSON.stringify([o.events, o.snapshot.objective, o.snapshot.players.map((p) => p.use)]); for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193); return h >>> 0; }; };
const files = (folder: string, which: string) => readdirSync(folder).filter((f) => f.startsWith(which) && f.endsWith('.rec.gz')).sort();
const load = (folder: string, f: string) => JSON.parse(gunzipSync(readFileSync(join(folder, f))).toString()) as Evening;

async function record(id: string) {
  const into = option('into', '.'), most = +option('minutes', '10') * 1800, seed = +option('seed', '1');
  mkdirSync(into, { recursive: true });
  const level = await levelFor(id), list = acts(level().mission), build = simBuild();
  let from = 0, played = 0, part = 0;
  while (played < most) {
    if (from >= list.length) from = 0;
    const recipe: Recipe = { mission: id, seed: seed + part, players: (['raghav', 'aadin', 'raghav', 'aadin'] as const).map((character, i) => ({ id: i, character, name: '' })), ...(from && { act: list[from].id }) };
    const session = new Session(recipe, level()), { game } = session, listen = listener(), heard: number[] = [], bot = seeker(game, seed + part), wild = [2, 3].map((i) => disobey('vandal', game, seed * 10 + i + part));
    session.every = EVERY;
    session.do({ do: 'god', on: true }); session.do({ do: 'ammo', on: true });
    let out: Out = { snapshot: { tick: 0, players: game.s.players, soldiers: game.s.army.view, vehicles: game.s.vehicles, objective: game.s.objective, props: game.s.props, people: game.s.people, pickups: game.s.pickups } as Snapshot, events: [] };
    let act = actOf(out.snapshot), since = 0, done = false, running = false, over = -1, last = -1200, falls = 0;
    const seen = [act];
    while (played < most && !done) {
      const { tick } = session, big = game.s.acts?.big;
      const busy = !!big && !big.over && big.step >= 0;
      if (running && !busy) over = tick;
      running = busy;
      // Behind the big moment, and in the middle of things.
      if ((over >= 0 && tick === over + 90) || (falls < 2 && tick - last > 6000)) { if (tick - last >= 1200) { last = tick; falls++; for (let i = 0; i < 4; i++) session.do({ do: 'down', player: i }); } }
      const to = led(game, out.snapshot), frames: InputFrame[] = to.players.map((_, i) => (i < 2 ? bot.play(to, i) : wild[i - 2].play(out.snapshot, i)));
      out = session.step(frames);
      const sum = listen(out);
      if (session.tick % EVERY === 0) heard.push(sum);
      played++;
      // The vandals are brought along when the others are far ahead, otherwise they would play a game of their own.
      if (session.tick % 450 === 0) for (const i of [2, 3]) { const a = game.s.players[0].position, b = game.s.players[i].position; if (Math.hypot(a[0] - b[0], a[2] - b[2]) > 60 && game.s.players[0].vehicle === null && game.s.players[i].vehicle === null) session.do({ do: 'teleport', player: i, to: [...a] }); }
      if (isComplete(out.events)) done = true;
      const now = actOf(out.snapshot);
      if (now !== act) { act = now; since = session.tick; if (seen.at(-1) !== now) seen.push(now); }
      if (session.tick - since > 9000) break;
    }
    const name = `${id}.${part}.rec.gz`;
    writeFileSync(join(into, name), gzipSync(JSON.stringify({ ...session.recording(build), heard } satisfies Evening)));
    console.log(`${name}  ${(session.tick / 1800).toFixed(1)} min  ${falls} restarts  ${game.s.hp ? [...game.s.hp].filter((v) => v <= 0).length : 0} panels gone  ${done ? 'complete' : 'left'}  ${seen.join(' ')}`);
    from = done ? 0 : Math.max(from, ...seen.map((a) => list.findIndex((l) => l.id === a))) + 1;
    part++;
  }
}

/** Plays it again. The state is compared at every mark by the lab, what is heard here. */
function again(rec: Evening, level: ConstructorParameters<typeof Player>[1], each?: (tick: number, ms: number, from: number) => void) {
  const player = new Player(rec, level), listen = listener(), times = new Float32Array(rec.ticks);
  let apart: number | null = null;
  while (!player.done) {
    const { session } = player, step = session.game.tick.bind(session.game);
    let ms = 0, from = 0;
    session.game.tick = () => { from = performance.now(); const o = step(); ms = performance.now() - from; return o; };
    const out = player.next() as Out;
    delete (session.game as { tick?: unknown }).tick;
    times[session.tick - 1] = ms;
    each?.(session.tick - 1, ms, from);
    const sum = listen(out);
    if (session.tick % EVERY === 0 && apart === null && rec.heard[session.tick / EVERY - 1] !== sum) apart = session.tick;
  }
  return { times, state: player.apart, heard: apart };
}

async function replay(folder: string, which: string) {
  const runs = +option('runs', '2'), save = option('times', '');
  for (const f of files(folder, which)) {
    const rec = load(folder, f), level = await levelFor(rec.recipe.mission);
    let least: Float32Array | null = null;
    const wrong: string[] = [];
    for (let n = 0; n < runs; n++) {
      const { times, state, heard } = again(rec, level());
      if (state !== null) wrong.push(`state apart since step ${state}`);
      if (heard !== null) wrong.push(`events apart since step ${heard}`);
      // The same game does the same work every time. The least time is what it costs, the rest is this machine.
      least = least ? least.map((v, i) => Math.min(v, times[i])) : times;
    }
    if (save) { mkdirSync(save, { recursive: true }); writeFileSync(join(save, f.replace('.rec.gz', '.times')), new Uint8Array(least!.buffer)); }
    const sorted = [...least!].sort((a, b) => a - b);
    console.log(`${f.replace('.rec.gz', '').padEnd(24)} ${String(rec.ticks).padStart(6)} steps  ${wrong.length ? [...new Set(wrong)].join(', ') : `the same at all ${rec.marks.length} marks`}  middle ${sorted[sorted.length >> 1].toFixed(1)}  99 % ${sorted[Math.floor(sorted.length * 0.99)].toFixed(1)}  most ${sorted.at(-1)!.toFixed(1)}  over 12 ms ${sorted.filter((v) => v > 12).length}`);
    if (wrong.length) process.exitCode = 1;
  }
}

interface Node { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] }
async function why(folder: string, which: string) {
  const over = +option('over', '12'), known = option('times', '');
  for (const f of files(folder, which)) {
    const rec = load(folder, f), level = await levelFor(rec.recipe.mission), inspector = new Inspector();
    inspector.connect();
    const post = (m: string, p?: object) => new Promise<any>((yes, no) => inspector.post(m as never, p as never, (e: unknown, r: unknown) => (e ? no(e) : yes(r))));
    const saved = join(known, f.replace('.rec.gz', '.times')), least = known && existsSync(saved) ? new Float32Array(new Uint8Array(readFileSync(saved)).buffer) : null, steps: [tick: number, from: number, to: number][] = [], first = level();
    await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 250 });
    const clock = Number(process.hrtime.bigint() / 1000n) - performance.now() * 1000;
    await post('Profiler.start');
    again(rec, first, (tick, ms, from) => steps.push([tick, from * 1000 + clock, (from + ms) * 1000 + clock]));
    const { profile } = await post('Profiler.stop') as { profile: { nodes: Node[]; startTime: number; samples: number[]; timeDeltas: number[] } };
    const byId = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map<number, number>();
    for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const label = (n: Node) => { const { functionName: name, url, lineNumber } = n.callFrame; return url ? `${name || 'anonymous'} ${url.replace(`file://${ROOT}`, '')}:${lineNumber + 1}` : name; };
    const stack = new Map<number, string[]>(), up = (id: number): string[] => { let s = stack.get(id); if (!s) { const p = parent.get(id); stack.set(id, (s = [label(byId.get(id)!), ...(p === undefined ? [] : up(p))])); } return s; };
    type Sum = { own: Map<string, number>; all: Map<string, number> };
    const sum = (): Sum => ({ own: new Map(), all: new Map() }), whole = sum(), slow = new Map<number, Sum>();
    let t = profile.startTime, k = 0, inside = 0;
    profile.samples.forEach((id, i) => {
      t += profile.timeDeltas[i];
      while (k < steps.length && steps[k][2] < t) k++;
      if (k >= steps.length || steps[k][1] > t) return;
      const [tick, a, b] = steps[k], part = profile.timeDeltas[i + 1] ?? 0, s = up(id), into = [whole];
      inside += part;
      if ((least ? least[tick] : (b - a) / 1000) > over) { let one = slow.get(tick); if (!one) slow.set(tick, (one = sum())); into.push(one); }
      for (const m of into) { m.own.set(s[0], (m.own.get(s[0]) ?? 0) + part); for (const l of new Set(s)) m.all.set(l, (m.all.get(l) ?? 0) + part); }
    });
    inspector.disconnect();
    writeFileSync(join(option('into', folder), f.replace('.rec.gz', '.why.json')), JSON.stringify({ file: f, inside, whole: { own: [...whole.own], all: [...whole.all] }, slow: [...slow].map(([tick, m]) => ({ tick, ms: least?.[tick] ?? (steps[tick][2] - steps[tick][1]) / 1000, own: [...m.own], all: [...m.all] })) }));
    console.log(`${f}  ${slow.size} steps over ${over} ms, ${(inside / 1e6).toFixed(0)} s in steps`);
  }
}

type Found = { file: string; inside: number; whole: { own: [string, number][]; all: [string, number][] }; slow: { tick: number; ms: number; own: [string, number][]; all: [string, number][] }[] };
/** `why` on every recording first. Percent of the time inside the simulation. */
function top(folder: string) {
  const all = readdirSync(folder).filter((f) => f.endsWith('.why.json')).sort().map((f) => JSON.parse(readFileSync(join(folder, f), 'utf8')) as Found);
  if (!all.length) throw new Error('Nothing here. Run why first.');
  const inside = all.reduce((n, w) => n + w.inside, 0), own = new Map<string, number>(), calls = new Map<string, number>();
  for (const w of all) { for (const [k, v] of w.whole.own) own.set(k, (own.get(k) ?? 0) + v); for (const [k, v] of w.whole.all) calls.set(k, (calls.get(k) ?? 0) + v); }
  const ours = (k: string) => /^\S.* (src\/(sim|shared)|content)\//.test(k);
  console.log('| function | itself | with what it calls |\n|---|---:|---:|');
  for (const [k, v] of [...own].filter(([k]) => ours(k)).sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`| \`${k}\` | ${((100 * v) / inside).toFixed(1)} % | ${((100 * calls.get(k)!) / inside).toFixed(1)} % |`);
  console.log('\n| recording | step | ms | where the time goes |\n|---|---:|---:|---|');
  for (const { f, s } of all.flatMap((w) => w.slow.map((s) => ({ f: w.file.replace('.rec.gz', ''), s }))).sort((a, b) => b.s.ms - a.s.ms)) {
    const sum = s.own.reduce((n, [, v]) => n + v, 0);
    console.log(`| ${f} | ${s.tick} | ${s.ms.toFixed(0)} | ${s.all.filter(([k, v]) => ours(k) && !k.startsWith('tick src/sim/index') && v > 0.3 * sum).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k.replace(/src\/(sim|shared)\/|content\/missions\/|\.ts:\d+/g, '')} ${((100 * v) / sum).toFixed(0)} %`).join(', ') || 'nothing above a third'} |`);
  }
}
function table(before: string, after: string) {
  const read = (d: string, f: string) => new Float32Array(new Uint8Array(readFileSync(join(d, f))).buffer), list = readdirSync(before).filter((f) => f.endsWith('.times') && existsSync(join(after, f))).sort(), all = [0, 0, 0, 0, 0, 0];
  if (!list.length) throw new Error('No times in both folders');
  console.log('| mission | mean step, ms | longest, ms | over 12 ms | over 33 ms |\n|---|---|---|---|---|');
  for (const m of new Set(list.map((f) => f.split('.')[0]))) {
    const [a, b] = [before, after].map((d) => { let n = 0, sum = 0, most = 0, long = 0, late = 0; for (const f of list) if (f.startsWith(`${m}.`)) for (const v of read(d, f)) { n++; sum += v; most = Math.max(most, v); if (v > 12) long++; if (v > 33) late++; } return { mean: sum / n, sum, most, long, late }; });
    [a.sum, b.sum, a.long, b.long, a.late, b.late].forEach((v, i) => (all[i] += v));
    console.log(`| ${m} | ${a.mean.toFixed(2)} → ${b.mean.toFixed(2)} | ${a.most.toFixed(0)} → ${b.most.toFixed(0)} | ${a.long} → ${b.long} | ${a.late} → ${b.late} |`);
  }
  console.log(`| **all** | ${(all[0] / 1000).toFixed(0)} s → ${(all[1] / 1000).toFixed(0)} s | | ${all[2]} → ${all[3]} | ${all[4]} → ${all[5]} |`);
}

if (mode === 'record') await record(args[0]);
else if (mode === 'replay') await replay(args[0], args[1] ?? '');
else if (mode === 'why') await why(args[0], args[1] ?? '');
else if (mode === 'top') top(args[0]);
else if (mode === 'table') table(args[0], args[1]);
