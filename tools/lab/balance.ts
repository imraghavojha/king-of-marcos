// How the missions feel in numbers: how long, how often down, how much is left to shoot with, how hard, where nobody goes, what nobody uses.
// The lab asks "can it break?". This asks "is it any good?", so nobody here is invincible and nothing is refilled.
// node --experimental-strip-types --no-warnings tools/lab/balance.ts play [01 07 | all] --budget 480 --at-once 4 --seeds 6 [--people 1: only those]
//   Plays for that many seconds and stops. The next call goes on where this one stopped. Games are kept in reports/balance/<build>.jsonl.
// node … tools/lab/balance.ts tell        Writes the tables into docs/BALANCE.md, below the line that says so. The text above it is by hand.
// node … tools/lab/balance.ts ask 04      Everything about one mission, longer than the document has room for.
import { spawn, type ChildProcess } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { InputFrame, SimEvent, Snapshot, Vec3, WeaponId } from '../../src/shared/types.ts';
import { acts as actsOf, actOf, hasActs, isComplete, isQuiet, isRestore, startAt } from '../../src/lab/adapter.ts';
import type { Session } from '../../src/lab/session.ts';
import { Game, type Mission, type SimOptions } from '../../src/sim/index.ts';
import { startingReserve, WEAPON_STATS } from '../../src/shared/weapons.ts';
import { AMBITIOUS, disobey, PLAYERS, seeker, type Name } from './players.ts';
import { person } from './person.ts';
import { roadDriver } from './balance-road.ts';
import { Rules } from './rules.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), FOLDER = join(process.env.LAB_REPORTS || join(ROOT, 'reports'), 'balance');
export const HARDNESS = ['easy', 'regular', 'hard'] as const;
export type Hardness = (typeof HARDNESS)[number];
/** `person` plays as people do and is what the numbers are about. `seeker` is a person who never misses. The others misbehave, see players.ts. */
export type Who = Name | 'person' | 'seeker';
export interface Job { mission: string; who: Who; crew: number; hardness: Hardness; seed: number }
const nameOf = (j: Job) => `${j.mission} ${j.who} ${j.crew} ${j.hardness} ${j.seed}`;

/** One act in one game. Times are ticks, thirty a second. */
export interface Part {
  id: string; ticks: number;
  /** done: left as meant. lost: five restarts without getting on. stuck: no news from the mission for four minutes, which often means that somebody is still fighting their way there. late: the time was up. */
  how: 'done' | 'lost' | 'stuck' | 'late';
  downs: number; helped: number; restarts: number; /** Ticks of play that the restarts threw away. */ redo: number; /** Where somebody went down. */ fell: [number, number][]; hurt: number; kills: number; shots: number;
  /** Rounds left in all guns when it ended, as a share of what they hold when full, average of the players. Null: nobody had a gun. */
  ammo: number | null;
  /** Ticks (sum of the players) with an enemy within 25 m and not a single round, and ticks with an enemy within 25 m at all. */
  dry: number; near: number;
  /** Intensity 0 to 1 in ten equal parts of the act, and shares of the time in which it is below 0.1 and above 0.75. */
  heat: number[]; calm: number; hot: number;
  /** Squares of 4 m that somebody stood on, and the storey, "x,z,y" in steps of 4, 4 and 3 m. */
  cells: string[];
}
export interface Played { job: Job; parts: Part[]; /** Mean intensity in every half minute of the whole game. */ line: number[]; finished: boolean; seconds: number; used: Record<string, number>; /** Knows which of the things on the ground was taken. Older games only guessed it. */ took?: true; broken: { rule: string; act: string; what: string }[]; cost: number; crash?: string; /** The lab gave up because it took too long to work out. That says nothing about the mission, and no table counts it. */ cut?: true }

const MISBEHAVE = 5400, STUCK = 7200, LOST = 5, ACT = 21_600, GAME = 63_000, COMPUTING = 2400;
/** Minutes. A game gives up after COMPUTING seconds by itself, but it only looks at the clock between two steps. */
const HANGS = 60;
export const CELL = 4, STOREY = 3;

/** The director's own feeling (feel in director.ts), so that old missions without it can be compared. */
class Heat {
  now: number[] = [];
  private tick = 0;
  after(g: Game, events: readonly SimEvent[]) {
    const { players, army: a } = g.s, v = a.view, { now } = this, at = (id: number) => players.findIndex((p) => p.id === id);
    for (const e of events) {
      if (e.type === 'playerHurt') now[at(e.player)] = Math.min(1, (now[at(e.player)] ?? 0) + e.amount / 110);
      if (e.type === 'playerDowned') now[at(e.player)] = 1;
      if (e.type === 'soldierDeath') players.forEach((p, k) => { now[k] = Math.min(1, (now[k] ?? 0) + 0.03 * Math.max(0, Math.min(1, (15 - Math.hypot(e.position[0] - p.position[0], e.position[2] - p.position[2])) / 10))); });
    }
    if (++this.tick % 6) return;
    players.forEach((p, k) => {
      let close = 0, engaged = false;
      for (let i = 0; i < v.count; i++) {
        if (a.hp[i] <= 0 || v.pose[i] || a.passive[i]) continue;
        const d = (v.x[i] - p.position[0]) ** 2 + (v.z[i] - p.position[2]) ** 2 + 4 * (v.y[i] - p.position[1]) ** 2;
        if (d < 400) engaged = true;
        if (d < 64) close++;
      }
      now[k] = p.health > 0 ? Math.max(0, Math.min(1, (now[k] ?? 0) + 0.014 * Math.min(6, close) - (engaged ? 0.006 : 0.018))) : p.stance === 'dead' ? 0 : 1;
    });
  }
  get most() { return Math.max(0, ...this.now.filter((h) => h !== undefined)); }
}

/** Everything of this kind that is written down in a mission, however deep. What a function would add at run time is not found. */
function written(mission: Mission, key: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [], seen = new Set<unknown>();
  const walk = (v: unknown) => { if (!v || typeof v !== 'object' || ArrayBuffer.isView(v) || seen.has(v)) return; seen.add(v); if (!Array.isArray(v) && key in v) out.push(v as Record<string, unknown>); for (const x of Object.values(v)) walk(x); };
  walk([mission.setup, mission.acts, mission.objectives]);
  return out;
}
const place = (mission: Mission, at: unknown): Vec3 => (typeof at === 'string' ? mission.areas[at]?.center : at as Vec3) ?? [0, 0, 0];
/** What a mission offers. `used` in a game counts under the same names. */
export function offers(mission: Mission): { gifts: { name: string; at: Vec3 }[]; props: string[]; cars: string[]; beats: string[]; guns: string[] } {
  const gifts = new Map<string, Vec3>(), cars = new Set<string>();
  for (const a of written(mission, 'reward')) { const at = place(mission, a.at); gifts.set(`${String(a.reward)} at ${Math.round(at[0])}, ${Math.round(at[2])}`, at); }
  for (const a of written(mission, 'vehicle')) if ('at' in a) cars.add(String(a.tag ?? a.vehicle));
  for (const act of mission.acts ?? []) for (const kind of act.cars ?? []) cars.add(kind);
  // A beat without actions does its work inside its condition. It never fires, and that says nothing.
  const beats = [...(mission.acts ?? []).flatMap((a) => (a.beats ?? []).filter((b) => b.actions.length).map((b) => `${a.id}/${b.id}`)), ...mission.objectives.flatMap((o) => (o.triggers ?? []).map((_, i) => `${o.id}/${i + 1}`))];
  const guns = new Set<string>([...(mission.weapons ?? ['pistol', 'pumpShotgun', 'huntingRifle', 'knife']), ...[...gifts.keys()].map((n) => n.split(' at ')[0]).filter((n) => n in WEAPON_STATS)]);
  return { gifts: [...gifts].map(([name, at]) => ({ name, at })), props: (mission.props ?? []).map((p) => p.id), cars: [...cars], beats, guns: [...guns] };
}

const isGun = (w: WeaponId) => WEAPON_STATS[w].reload.length > 0;
/** Rounds in all guns, and how many there would be in full ones. */
function rounds(g: Game, i: number): [number, number] {
  const p = g.s.players[i], k = g.s.kit[i];
  let have = 0, full = 0;
  if (!p.unarmed) k.guns.forEach((w, j) => { if (!isGun(w)) return; have += j === k.slot ? p.ammo + p.reserve : Math.max(0, k.clips[j]) + k.spare[j]; full += WEAPON_STATS[w].magazine + startingReserve(w); });
  return [have, full];
}

/** Plays one mission from the beginning as far as it goes. An act that cannot be passed is written down as such, and the next one begins. */
export function play(job: Job, level: () => SimOptions & { mission: Mission }, most = GAME): Played {
  const cpu = process.cpuUsage(), cost = () => { const { user, system } = process.cpuUsage(cpu); return (user + system) / 1e6; };
  // Asking for the time costs time.
  let spent = 0;
  const parts = new Map<string, Part & { list: number[]; seen: Set<string> }>(), used: Record<string, number> = {}, use = (name: string, n = 1) => { used[name] = (used[name] ?? 0) + n; };
  const line: number[] = [], heat = new Heat(), broken: Played['broken'] = [], told = new Set<string>();
  const names = (['raghav', 'aadin', 'raghav', 'aadin'] as const).slice(0, job.crew).map((character, id) => ({ id, character, name: '' }));
  const { mission } = level(), order = actsOf(mission).map((a) => a.id), { gifts } = offers(mission);
  let tick = 0, sum = 0, finished = false, cut = false, crash: string | undefined, from: string | undefined;

  games: while (tick < most) {
    const g = new Game({ mission: job.mission, seed: job.seed * 7 + 1, difficulty: job.hardness, players: names }, level()), clock = { tick: 0, game: g }, rules = new Rules(clock as unknown as Session);
    if (from) {
      startAt(g, from);
      // A car is locked until an act unlocks it on arrival. startAt() leaves that act out, and the truck of mission 11 never moved again.
      if (hasActs(mission)) for (const a of mission.acts!.slice(0, order.indexOf(from))) for (const x of a.arrive ?? []) if ('throttle' in x) g.runtime.act(x);
    }
    const minds = names.map((_, i) => person(g, job.seed * 10 + i, i)), wheels = names.map(roadDriver), bot = job.who === 'person' ? null : job.who === 'seeker' ? seeker(g, job.seed) : disobey(job.who as Name, g, job.seed), forever = job.who === 'seeker' || AMBITIOUS.includes(job.who as Name);
    let s: Snapshot = { tick: 0, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups }, act = actOf(s), entered = tick, news = tick, failed = 0;
    const heard = new Set<string>(), base = tick;
    const part = () => { let p = parts.get(act); if (!p) parts.set(act, (p = { id: act, ticks: 0, how: 'late', downs: 0, helped: 0, restarts: 0, redo: 0, fell: [], hurt: 0, kills: 0, shots: 0, ammo: null, dry: 0, near: 0, heat: [], calm: 0, hot: 0, cells: [], list: [], seen: new Set() })); return p; };
    const leave = (how: Part['how']) => {
      const p = part(), full = g.s.players.map((_, i) => rounds(g, i)).filter(([, all]) => all > 0);
      p.how = how; p.ammo = full.length ? full.reduce((n, [have, all]) => n + Math.min(1, have / all), 0) / full.length : null;
    };
    const next = () => { from = order[order.indexOf(act) + 1]; return from !== undefined; };
    try {
      while (tick < most) {
        const misbehaves = bot && (forever || tick < MISBEHAVE);
        const frames: InputFrame[] = names.map((_, i) => {
          if (misbehaves && (i === 0 || (i === 1 && job.who === 'pair'))) return bot.play(s, i);
          const f = minds[i].play(s);
          wheels[i](s, i, f);
          return f;
        });
        names.forEach(({ id }, i) => g.input(id, { ...frames[i], seq: clock.tick + 1 }));
        const before = g.s.time, lay = [...g.s.pickups], { snapshot, events } = g.tick();
        s = snapshot; tick++; clock.tick++;
        // How long a step takes is not asked here: four games at once would answer something else.
        rules.after(s, events, frames, 0);
        if (clock.tick % 1800 === 0) rules.reach(s);
        heat.after(g, events);
        const h = heat.most;
        sum += h;
        if (tick % 900 === 0) { line.push(+(sum / 900).toFixed(2)); sum = 0; }

        const p = part(), v = s.soldiers, now = actOf(s);
        p.ticks++; p.list.push(h);
        if (h < 0.1) p.calm++; if (h > 0.75) p.hot++;
        for (const e of events) {
          if (e.type === 'playerDowned') { p.downs++; const { position: q } = s.players.find((x) => x.id === e.player)!; p.fell.push([Math.round(q[0]), Math.round(q[2])]); }
          else if (e.type === 'playerRevived') p.helped++;
          else if (e.type === 'playerHurt') p.hurt += e.amount;
          else if (e.type === 'soldierDeath') p.kills++;
          else if (e.type === 'shot') { p.shots++; use(`gun ${e.weapon}`); }
          else if (e.type === 'pickup' || e.type === 'supply') {
            const what = e.type === 'pickup' ? e.weapon : e.reward, at = s.players.find((q) => q.id === e.player)!.position, far = (q: Vec3) => Math.hypot(q[0] - at[0], q[2] - at[2]);
            // Which one is gone from the ground: he gets it from seven metres away, so where he stands says nothing.
            const [gone] = lay.filter((k) => k.reward === what && !g.s.pickups.includes(k)).sort((a, b) => far(a.position) - far(b.position)), gift = gone && gifts.find((k) => k.name.startsWith(`${what} at`) && Math.hypot(k.at[0] - gone.position[0], k.at[2] - gone.position[2]) < 1);
            use(gift ? `gift ${gift.name}` : `found ${what}`);
          }
          if (e.type === 'line' ? !heard.has(e.id) : e.type === 'mission' && !/^(encounter|director|special)\/|^restore$/.test(e.phase) && !heard.has(e.phase)) { heard.add(e.type === 'line' ? e.id : (e as { phase: string }).phase); news = tick; }
        }
        if (isRestore(events)) { p.restarts++; p.redo += Math.max(0, before - g.s.time); failed++; }
        if (tick % 10 === 0) for (const [i, q] of s.players.entries()) {
          if (q.health <= 0) continue;
          p.seen.add(`${Math.floor(q.position[0] / CELL)},${Math.floor(q.position[2] / CELL)},${Math.round(q.position[1] / STOREY)}`);
          let close = false;
          for (let j = 0; j < v.count && !close; j++) close = g.s.army.hp[j] > 0 && !v.pose?.[j] && !g.s.army.passive[j] && Math.hypot(v.x[j] - q.position[0], v.z[j] - q.position[2]) < 25;
          if (close) { p.near += 10; if (!rounds(g, i)[0]) p.dry += 10; }
          if (q.vehicle !== null) { const car = s.vehicles.find((c) => c.id === q.vehicle) as { tag?: string; kind: string } | undefined; if (car) { use(`car ${car.tag ?? car.kind}`, 10); if (car.tag) use(`car ${car.kind}`, 10); } }
        }
        if (tick % 30 === 0) {
          for (const id of g.s.used) used[`prop ${id}`] = 1;
          if (hasActs(mission)) {
            // The same rule as in offers(): without actions it does its work inside its condition.
            const known = new Set((mission.acts ?? []).flatMap((a) => (a.beats ?? []).filter((b) => b.actions.length).map((b) => `${a.id}/${b.id}`)));
            for (const [id, on] of Object.entries(g.s.acts.beats)) if (on && known.has(id)) used[`beat ${id}`] = 1;
          }
          else g.s.fired.forEach((on, i) => { if (on) used[`beat ${now}/${i + 1}`] = 1; });
        }
        if (isComplete(events)) { leave('done'); finished = from === undefined; break games; }
        if (now !== act) { leave('done'); act = now; entered = news = tick; failed = 0; continue; }
        if (!(tick % 30)) spent = cost();
        const how = failed >= LOST ? 'lost' : tick - news > STUCK && !(bot && !forever && tick < MISBEHAVE + STUCK) ? 'stuck' : tick - entered > ACT ? 'late' : null;
        if (spent > COMPUTING) { cut = true; break games; }
        if (how) { leave(how); if (!next()) break games; break; }
        if (tick >= most) leave('late');
      }
    } catch (error) { crash = error instanceof Error ? `${error.message} ${error.stack?.split('\n')[1]?.trim().replace(/\(?file:\/\/.*\/(src|content|tools)\//, '($1/') ?? ''}` : String(error); leave('late'); broken.push({ rule: 'crash', act, what: crash }); break; }
    finally { for (const f of rules.found) { const key = `${f.rule} ${f.act}`; if (!told.has(key)) { told.add(key); broken.push({ rule: f.rule, act: f.act, what: f.what }); } } }
    if (tick === base) break;
  }
  return {
    job, line, finished, took: true, seconds: Math.round(tick / 30), used, broken, cost: +cost().toFixed(1), ...(crash && { crash }), ...(cut && { cut }),
    parts: [...parts.values()].map(({ list, seen, ...p }) => ({ ...p, hurt: Math.round(p.hurt), ammo: p.ammo === null ? null : +p.ammo.toFixed(2), calm: +(p.calm / p.ticks).toFixed(2), hot: +(p.hot / p.ticks).toFixed(2), cells: [...seen], heat: Array.from({ length: 10 }, (_, k) => { const a = Math.floor((k * list.length) / 10), b = Math.max(a + 1, Math.floor(((k + 1) * list.length) / 10)), some = list.slice(a, b); return +(some.reduce((x, y) => x + y, 0) / (some.length || 1)).toFixed(2); }) })),
  };
}

/**
 * All games in the order in which they are worth playing: a round has every mission with a person in all twelve settings, and every other
 * player in one setting, which moves on with each round. After twelve rounds everybody has played everything.
 */
export function jobs(missions: readonly string[], seeds: number): Job[] {
  const out: Job[] = [], settings = HARDNESS.flatMap((hardness) => [1, 2, 3, 4].map((crew) => ({ hardness, crew }))), others: Who[] = ['seeker', ...PLAYERS];
  for (let seed = 1; seed <= seeds; seed++) for (let n = 0; n < 12; n++) for (const mission of missions) {
    // Steps of five through twelve settings: neighbours differ in both.
    out.push({ mission, who: 'person', ...settings[(n * 5) % 12], seed });
    const who = others[n], set = settings[(n * 5 + seed * 7) % 12];
    out.push({ mission, who, hardness: set.hardness, crew: who === 'pair' ? Math.max(2, set.crew) : set.crew, seed });
  }
  return out;
}

export const readGames = (file: string): Played[] => (existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Played) : []);

const args = process.argv.slice(2), option = (name: string, or: number) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : Number(args[i + 1]); };

/** One of the processes. Plays what it is given. */
async function work() {
  const { levelFor } = await import('./level.ts'), levels = new Map<string, Awaited<ReturnType<typeof levelFor>>>();
  process.on('message', (job: Job | 'stop') => void (async () => {
    if (job === 'stop') process.exit();
    let level = levels.get(job.mission);
    if (!level) levels.set(job.mission, (level = await levelFor(job.mission)));
    process.send!(play(job, level));
  })().catch((error) => { console.error(job, error); process.exit(1); }));
  process.on('disconnect', () => process.exit());
  process.send!('ready');
}

async function playAll() {
  const [{ CAMPAIGN }, { simBuild }] = await Promise.all([import('../../content/missions/index.ts'), import('./level.ts')]), build = simBuild(), file = join(FOLDER, `${build}.jsonl`);
  const numbers = new Set(args.flatMap((a, i) => (a.startsWith('--') ? [i, i + 1] : []))), wanted = args.slice(1).filter((_, i) => !numbers.has(i + 1)), missions = !wanted.length || wanted.includes('all') ? CAMPAIGN : CAMPAIGN.filter((id) => wanted.some((w) => id.startsWith(w)));
  mkdirSync(FOLDER, { recursive: true });
  // A game that never came back is an endless loop in one step, and would be one again.
  const hung = file.replace(/jsonl$/, 'hung.txt'), done = new Set([...readGames(file).map((r) => nameOf(r.job)), ...(existsSync(hung) ? readFileSync(hung, 'utf8').split('\n').filter(Boolean) : [])]), all = jobs(missions, option('seeds', 6)).filter((j) => !option('people', 0) || j.who === 'person'), list = all.filter((j) => !done.has(nameOf(j)));
  const end = Date.now() + option('budget', 480) * 1000;
  let played = 0;
  console.log(`Build ${build}: ${all.length - list.length} of ${all.length} games are there, playing on`);
  await Promise.all(Array.from({ length: option('at-once', 3) }, () => new Promise<void>((resolve) => {
    let child: ChildProcess, busy: Job | null = null, watch: NodeJS.Timeout | undefined;
    const give = () => { busy = Date.now() < end ? list.shift() ?? null : null; child.send(busy ?? 'stop');
      clearTimeout(watch);
      if (busy) watch = setTimeout(() => { console.error(`HANGS: ${nameOf(busy!)} has not come back for ${HANGS} minutes. One step of the game never ends`); appendFileSync(hung, `${nameOf(busy!)}\n`); child.kill('SIGKILL'); }, HANGS * 60_000);
    };
    const begin = () => {
      child = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', fileURLToPath(import.meta.url), 'work'], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
      child.on('message', (m: Played | 'ready') => { if (m !== 'ready') { appendFileSync(file, `${JSON.stringify(m)}\n`); played++; } give(); });
      child.on('exit', (code, signal) => { clearTimeout(watch); if (busy) { console.error(`${nameOf(busy)} broke its process: ${code ?? signal}`); begin(); } else resolve(); });
    };
    begin();
  })));
  console.log(`${played} games more, ${list.length} to go`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (args[0] === 'work') await work();
  else if (args[0] === 'play') await playAll();
  // Not awaited: that file needs this one, and would wait for it for ever.
  else void import('./balance-tell.ts').then((m) => m.tell(args));
}
