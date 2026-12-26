// The curve of a mission: danger, noise, travel, talk and the big moment, minute by minute.
//
//   npm run lab -- curve 01            One mission, two games alone. Its picture and its two worst stretches.
//   npm run lab -- curve all           All sixteen under each other on one sheet.
//   npm run lab -- curve all --crews 1,2,4      The same games also with two and four players, and a table: downs, time, idle players.
//   --seeds 2   --minutes 20 (at most)   --out folder
//
// People from person.ts play, with nothing made easier. Whoever gets no further for two minutes is put at the goal, and if that does
// not help the next act begins: a curve needs an end. The picture shows where (a small triangle).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { UNITS, CHARACTERS } from '../../src/shared/constants.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';
import { actOf, isComplete, isRestore, led, place } from '../../src/lab/adapter.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import { levelFor, simBuild } from './level.ts';
import { person, type Skill } from './person.ts';
import { pool, worker } from './pool.ts';

export interface Turn { mission: string; seed: number; crew: number; minutes: number; /** How good they are. Nothing: the good shot (person.ts). */ who?: Skill }
/** One number for each second of the game, seen from the first player unless it says otherwise. */
export interface Curve extends Turn {
  seconds: number;
  finished: boolean;
  /** 0 to 1: men awake within 40 m (14 is full) and health lost in the last ten seconds (60 is full), half each. */
  danger: number[];
  hurt: number[];
  noise: number[];
  /** Metres per second. */
  speed: number[];
  /** Somebody speaks. */
  talk: number[];
  /** The big moment runs. */
  big: number[];
  /** Nothing at all happens to him in this second. */
  empty: number[];
  /** What kind of fight it is, or ''. */
  kind: string[];
  acts: [second: number, id: string][];
  /** Put at the goal, or the next act begun for them. */
  helped: number[];
  downs: number[];
  restarts: number[];
  /** By player: seconds without anything to do while a friend is in a fight, seconds further than 40 m from everybody, downs. */
  idle: number[];
  alone: number[];
  fell: number[];
}
export interface Stretch { what: 'nothing happens' | 'the same fight'; from: number; to: number; act: string; kind: string; /** In how many of the games of this mission, in the same act. */ games?: number }

const RANGED = new Set(['crossbowman', 'longbowman', 'firePot', 'siphoneer', 'netter', 'pavise']), SHIELDS = new Set(['manAtArms', 'knight']);
const wordsOf = (line: string) => line.split(/\s+/).length, flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Signals of the engine that nobody notices as an event. */
const SILENT = /^(director|habits|answer\/.*\/over|encounter|goal\/.*\/gone|restore)/;

export function play(turn: Turn, level: () => SimOptions & { mission: Mission }, enough = 420, /** Sees every step, for somebody who counts something else in the same game. */ each?: (game: Session['game'], events: readonly SimEvent[]) => void): Curve {
  const who = CHARACTERS.slice(0, turn.crew).map((character, id) => ({ id, character, name: '' }));
  const session = new Session({ mission: turn.mission, seed: turn.seed, players: who } as Recipe, level()), { game } = session, people = who.map((_, i) => person(game, turn.seed + i * 31, i, turn.who)), cpu = process.cpuUsage();
  const c: Curve = { ...turn, seconds: 0, finished: false, danger: [], hurt: [], noise: [], speed: [], talk: [], big: [], empty: [], kind: [], acts: [], helped: [], downs: [], restarts: [], idle: who.map(() => 0), alone: who.map(() => 0), fell: who.map(() => 0) };
  const first = game.s, busy = who.map(() => -999), fired = who.map(() => -999);
  let s = { tick: 0, players: first.players, soldiers: first.army.view, vehicles: first.vehicles, objective: first.objective, props: first.props, people: first.people, pickups: first.pickups } as Snapshot, events: SimEvent[] = [];
  let act = '', speaks = 0, happens = -99, wound = 0, least = Infinity, nearer = 0, before: Vec3 = [...first.players[0].position], was: Vec3 | null = null;
  const goals = new Set<string>();
  const health = who.map(() => 100);
  while (session.tick < turn.minutes * 1800) {
    if (session.tick % 300 === 0) { const used = process.cpuUsage(cpu); if ((used.user + used.system) / 1e6 > enough) break; }
    const to = led(game, s), frames = people.map((p) => p.play(to));
    ({ snapshot: s, events } = session.step(frames, ...people.map((p) => p.look)));
    const t = session.tick, second = Math.floor(t / 30), g = game.s;
    each?.(game, events);
    for (const e of events) {
      if (e.type === 'brought') people[s.players.findIndex((p) => p.id === e.player)]?.brought(e.yaw);
      if (e.type === 'line') { speaks = Math.max(speaks, t) + 18 + 11 * wordsOf(e.id); happens = t; }
      if (e.type === 'mission' && !SILENT.test(e.phase)) happens = t;
      if (e.type === 'shot') busy[e.shooter] = fired[e.shooter] = t;
      if (e.type === 'pickup' || e.type === 'supply' || e.type === 'stunt' || e.type === 'pocket') { busy[e.player] = t; if (e.player === 0) happens = t; }
      if (e.type === 'explosion' && flat(e.position, s.players[0].position) < 60) happens = t;
      if (e.type === 'playerDowned') { c.fell[e.player]++; if (e.player === 0 || turn.crew > 1) c.downs.push(second); }
    }
    if (isRestore(events)) c.restarts.push(second);
    s.players.forEach((p, i) => { if (p.health < health[i]) { if (!i) wound += health[i] - p.health; busy[i] = t; } health[i] = p.health; });
    if (actOf(s) !== act) { act = actOf(s); if (act) c.acts.push([second, act]); least = Infinity; nearer = t; happens = t; goals.clear(); }
    if (isComplete(events) || !s.objective) { c.finished = true; break; }

    // ---- Do they get on? ----
    const goal = to.objective?.target, me = s.players[0];
    // Whoever has stood at one goal cannot come nearer than that to the next. One that jumps back to where it was in this act is no next one, and one that walks is the same.
    if (goal && !(was && flat(goal, was) < 3)) { const key = goal.map((v) => Math.round(v / 3)).join(); if (!goals.has(key)) { goals.add(key); least = Infinity; nearer = t; } }
    was = goal ? [...goal] : null;
    if (goal) { const d = Math.min(...s.players.map((p) => flat(p.position, goal))); if (d < least - 3) { least = d; nearer = t; } }
    if (t - nearer === 3600 && goal) { s.players.forEach((_, i) => place(game, i, [goal[0] + (i % 2) * 1.2, goal[1], goal[2] + (i >> 1) * 1.2])); c.helped.push(second); }
    if (t - nearer > 5400) {
      const next = g.step + 1;
      if (game.mission.acts?.length) g.next = game.mission.acts[next]?.id ?? 'complete';
      else if (next < game.mission.objectives.length) game.runtime.begin(next); else break;
      c.helped.push(second); nearer = t;
    }
    if (t % 30) continue;

    // ---- One second ----
    const a = g.army, v = a.view, around: number[] = s.players.map(() => 0), kinds: Record<string, number> = {};
    let awake = 0, waiting = 0;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0)) continue;
      const posed = !!v.pose[i] || !!a.passive[i];
      s.players.forEach((p, k) => {
        const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) + Math.abs(v.y[i] - p.position[1]) * 0.7;
        if (posed) { if (!k && d < 32) waiting++; return; }
        if (d < 25) around[k]++;
        if (k || d > 40) return;
        awake++;
        const unit = UNITS[v.unit[i]], name = v.engine[i] ? 'engine' : a.boss[i] ? 'boss' : v.flags[i] & 8 || unit === 'cavalry' ? 'riders' : unit === 'dog' ? 'dogs' : RANGED.has(unit) ? 'archers' : SHIELDS.has(unit) ? 'shields' : 'foot';
        kinds[name] = (kinds[name] ?? 0) + (name === 'boss' || name === 'engine' ? 6 : name === 'riders' ? 2 : 1);
      });
    }
    // A group that follows a plan is that fight, whoever else is there.
    const band = g.bands?.find((b) => b.formed && b.slots.some((i) => a.hp[i] > 0 && Math.hypot(v.x[i] - me.position[0], v.z[i] - me.position[2]) < 40));
    c.hurt.push(Math.min(100, wound));
    const recent = c.hurt.slice(-10).reduce((n, x) => n + x, 0), room = game.land && game.land.near(me.position, 2) >= 0 ? game.land.kind(game.land.near(me.position, 2)) : 'street';
    c.danger.push(+(0.5 * Math.min(1, awake / 14) + 0.5 * Math.min(1, recent / 60)).toFixed(3));
    c.noise.push(Math.round(Math.min(150, g.noise)));
    // Somebody put elsewhere has not run there.
    const metres = flat(me.position, before); c.speed.push(+(metres > 45 ? 0 : metres).toFixed(1)); before = [...me.position];
    c.talk.push(speaks > t ? 1 : 0);
    const moment = !!g.acts?.big && g.acts.big.step >= 0 && !g.acts.big.over;
    c.big.push(moment ? 1 : 0);
    const fight = awake > 1 || recent > 0;
    c.kind.push(!fight ? '' : `${me.vehicle !== null ? 'driving' : room === 'room' ? 'indoors' : room === 'roof' ? 'on a roof' : 'in the open'}, ${band ? `the ${band.plan}` : Object.entries(kinds).sort((x, y) => y[1] - x[1])[0]?.[0] ?? 'foot'}`);
    c.empty.push(!awake && !recent && !waiting && speaks <= t && !moment && me.vehicle === null && t - happens > 90 && t - busy[0] > 90 && g.noise < 25 ? 1 : 0);
    s.players.forEach((p, i) => {
      const friends = s.players.filter((q) => q !== p), works = p.carrying || p.dragging !== undefined || p.vehicle !== null || g.kit[i].rescue > 0 || g.kit[i].tend > 0 || p.stunt;
      if (friends.length && Math.min(...friends.map((q) => flat(q.position, p.position))) > 40) c.alone[i]++;
      if (p.health > 0 && !works && !around[i] && t - busy[i] > 240 && Math.hypot(p.velocity[0], p.velocity[2]) < 1.5 && s.players.some((_, k) => k !== i && around[k] > 1)) c.idle[i]++;
    });
    wound = 0;
  }
  c.seconds = Math.round(session.tick / 30);
  return c;
}

/** Longer than a minute without anything, or three minutes of the same kind of fight. The longest first. */
export function stretches(c: Curve): Stretch[] {
  const out: Stretch[] = [], at = (second: number) => c.acts.filter(([t]) => t <= second).at(-1)?.[1] ?? '';
  for (let i = 0; i < c.empty.length; i++) {
    let j = i;
    while (j < c.empty.length && c.empty[j]) j++;
    if (j - i > 60) out.push({ what: 'nothing happens', from: i, to: j, act: at(i + 1), kind: '' });
    i = Math.max(i, j);
  }
  // What it mostly was in the ten seconds around: one man with a crossbow does not make another fight.
  const mostly = c.kind.map((_, i) => { const n: Record<string, number> = {}; for (const k of c.kind.slice(Math.max(0, i - 7), i + 8)) if (k) n[k] = (n[k] ?? 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''; });
  for (let i = 0; i < mostly.length; i++) {
    const kind = mostly[i];
    if (!kind) continue;
    let j = i, last = i;
    // A breath of ten seconds does not make it another one either.
    for (; j < mostly.length && (mostly[j] === kind || j - last <= 10); j++) if (mostly[j] === kind) last = j;
    if (last - i > 180) out.push({ what: 'the same fight', from: i, to: last, act: at(i + 1), kind });
    i = last;
  }
  return out.sort((a, b) => (b.to - b.from) / (b.what === 'nothing happens' ? 60 : 180) - (a.to - a.from) / (a.what === 'nothing happens' ? 60 : 180));
}
/** The two worst of a mission. What came in several games counts for more than what came once. */
export function worst(games: Curve[], n = 2): Stretch[] {
  const all = games.flatMap((c, k) => stretches(c).map((s) => ({ ...s, k }))), seen = new Set<string>(), out: Stretch[] = [];
  const score = (s: Stretch) => ((s.to - s.from) / (s.what === 'nothing happens' ? 60 : 180)) * (s.games ?? 1);
  for (const s of all) s.games = new Set(all.filter((o) => o.what === s.what && o.act === s.act).map((o) => o.k)).size;
  for (const s of all.sort((a, b) => score(b) - score(a))) { const key = s.what + s.act; if (!seen.has(key) && out.length < n) { seen.add(key); out.push(s); } }
  return out;
}

const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
/** Fifteen seconds around each second, so that one sees the shape and not each man. */
const smooth = (l: number[], reach = 7) => l.map((_, i) => mean(l.slice(Math.max(0, i - reach), i + reach + 1)));
/** The shape alone: 40 points from beginning to end, however long it takes. */
const shape = (c: Curve) => { const l = smooth(c.danger, 15); return Array.from({ length: 40 }, (_, i) => mean(l.slice(Math.floor((i * l.length) / 40), Math.max(1, Math.floor(((i + 1) * l.length) / 40))))); };
export function alike(a: Curve, b: Curve): number {
  const [x, y] = [shape(a), shape(b)], [mx, my] = [mean(x), mean(y)], dot = (p: number[], mp: number, q: number[], mq: number) => p.reduce((n, v, i) => n + (v - mp) * (q[i] - mq), 0);
  return dot(x, mx, y, my) / Math.sqrt(Math.max(1e-9, dot(x, mx, x, mx) * dot(y, my, y, my)));
}
/** Between its calm and its wild parts, 0 to 1. Under 0.2 it is flat. */
export function swing(c: Curve): number { const l = smooth(c.danger).sort((a, b) => a - b); return (l[Math.floor(l.length * 0.92)] ?? 0) - (l[Math.floor(l.length * 0.12)] ?? 0); }

// ---- The picture ----

const INK = '#191919', SOFT = '#666666', LINE = '#e6e6e6', DANGER = '#257de0', BIG = '#f47230', TALK = '#00b894', BAD = '#c62828';
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const LEFT = 215, WIDE = 1215, ROW = 158, PLOT = 74;
function runs(l: number[]): [number, number][] { const out: [number, number][] = []; for (let i = 0; i < l.length; i++) if (l[i]) { let j = i; while (j < l.length && l[j]) j++; out.push([i, j]); i = j; } return out; }
function row(c: Curve, y: number, minutes: number, notes: string[]): string {
  const x = (s: number) => LEFT + (s / (minutes * 60)) * WIDE, base = y + PLOT, h = (v: number) => base - v * (PLOT - 14), l = smooth(c.danger), end = x(l.length), out: string[] = [];
  for (let m = 0; m <= minutes; m += 1) if (m % 5 === 0) out.push(`<line x1="${x(m * 60)}" x2="${x(m * 60)}" y1="${y + 8}" y2="${base + 30}" stroke="${LINE}"/>`);
  out.push(`<line x1="${LEFT}" x2="${end}" y1="${base}" y2="${base}" stroke="#bdbdbd"/>`);
  // Danger
  const line = l.map((v, i) => `${x(i).toFixed(1)},${h(v).toFixed(1)}`).join(' ');
  out.push(`<polygon points="${LEFT},${base} ${line} ${end.toFixed(1)},${base}" fill="${DANGER}" fill-opacity="0.16"/><polyline points="${line}" fill="none" stroke="${DANGER}" stroke-width="2" stroke-linejoin="round"/>`);
  for (const d of c.downs) out.push(`<path d="M${x(d) - 3.5} ${y + 4.5}l7 7m0 -7l-7 7" stroke="${INK}" stroke-width="1.8"/>`);
  // Lanes: talk and the big moment, then how loud it is and how fast he goes, as shades of grey.
  for (const [a, b] of runs(c.big)) out.push(`<rect x="${x(a)}" y="${base + 5}" width="${Math.max(3, x(b) - x(a))}" height="6" rx="2" fill="${BIG}"/>`);
  for (const [a, b] of runs(c.talk)) out.push(`<rect x="${x(a)}" y="${base + 13}" width="${Math.max(2, x(b) - x(a))}" height="5" rx="1" fill="${TALK}"/>`);
  for (const [values, full, dy] of [[c.noise, 120, 20], [c.speed, 7, 26]] as const) for (let i = 0; i < values.length; i += 6) { const v = Math.min(1, mean(values.slice(i, i + 6)) / full); if (v > 0.06) out.push(`<rect x="${x(i).toFixed(1)}" y="${base + dy}" width="${(x(6) - x(0) + 0.2).toFixed(1)}" height="5" fill="#333" fill-opacity="${(v * 0.75).toFixed(2)}"/>`); }
  // Acts
  c.acts.forEach(([t, id], i) => { const next = x(c.acts[i + 1]?.[0] ?? l.length), at = x(t); if (i) out.push(`<line x1="${at}" x2="${at}" y1="${y + 12}" y2="${base}" stroke="#9a9a9a"/>`); if (next - at > id.length * 6.2) out.push(`<text x="${at + 4}" y="${y + 22}" font-size="11" fill="${SOFT}">${esc(id)}</text>`); });
  for (const t of c.helped) out.push(`<path d="M${x(t) - 4} ${base + 1}l8 0l-4 -7z" fill="${SOFT}"/>`);
  // What is wrong
  let free = 0;
  for (const s of stretches(c).slice(0, 4).sort((a, b) => a.from - b.from)) {
    const a = x(s.from), b = x(s.to), label = `${clock(s.to - s.from)} ${s.what === 'nothing happens' ? 'nothing happens' : s.kind}`, at = Math.max(a, free);
    out.push(`<path d="M${a + 1} ${base + 34}v5H${b - 1}v-5" fill="none" stroke="${BAD}" stroke-width="1.8"/>`);
    out.push(`<text x="${at}" y="${base + 52}" font-size="11.5" fill="${INK}">${esc(label)}</text>`); free = at + label.length * 6.1 + 12;
  }
  out.push(`<text x="0" y="${y + 24}" font-size="15" font-weight="600" fill="${INK}">${esc(c.mission)}</text>`);
  out.push(...[`${clock(c.seconds)}${c.finished ? '' : ', not to the end'}`, ...notes].slice(0, 4).map((n, i) => `<text x="0" y="${y + 43 + i * 16}" font-size="12" fill="${SOFT}">${esc(n)}</text>`));
  return out.join('\n');
}
export function sheet(list: { curve: Curve; notes: string[] }[], title: string): string {
  const minutes = Math.max(5, Math.ceil(Math.max(...list.map((c) => c.curve.seconds)) / 60)), top = 104, height = top + list.length * ROW + 34, width = LEFT + WIDE + 24;
  const key: [string, string][] = [[`<rect width="14" height="10" y="-9" fill="${DANGER}" fill-opacity="0.35"/><path d="M0 -9h14" stroke="${DANGER}" stroke-width="2"/>`, 'danger: men awake within 40 m, and health lost'], [`<rect width="14" height="6" y="-8" rx="2" fill="${BIG}"/>`, 'big moment'], [`<rect width="14" height="5" y="-7" fill="${TALK}"/>`, 'somebody speaks'], ['<rect width="14" height="5" y="-7" fill="#333" fill-opacity="0.6"/>', 'upper grey: noise, lower grey: speed'], [`<path d="M2 -9l7 7m0 -7l-7 7" stroke="${INK}" stroke-width="1.8"/>`, 'down'], [`<path d="M1 -2l8 0l-4 -7z" fill="${SOFT}"/>`, 'stuck and helped on'], [`<path d="M1 -8v5h12v-5" fill="none" stroke="${BAD}" stroke-width="1.8"/>`, 'over 1 min of nothing, over 3 min of one fight']];
  let x = 0;
  const legend = key.map(([mark, text]) => { const at = x; x += 42 + text.length * 6.3; return `<g transform="translate(${at} 62)">${mark}<text x="20" y="0" font-size="12" fill="${SOFT}">${esc(text)}</text></g>`; }).join('');
  const ticks = Array.from({ length: Math.floor(minutes / 5) + 1 }, (_, i) => `<text x="${LEFT + ((i * 5) / minutes) * WIDE}" y="${top - 8}" font-size="12" fill="${SOFT}" text-anchor="middle">${i * 5} min</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width + 48}" height="${height}" viewBox="-24 0 ${width + 48} ${height}" font-family="Inter, -apple-system, Helvetica, Arial, sans-serif"><rect x="-24" width="${width + 48}" height="${height}" fill="#fff"/><text x="0" y="34" font-size="21" font-weight="600" fill="${INK}">${esc(title)}</text>${legend}${ticks}\n${list.map((c, i) => row(c.curve, top + i * ROW, minutes, c.notes)).join('\n')}\n<text x="0" y="${height - 12}" font-size="12" fill="${SOFT}">Bots played these games. They show the shape, not whether it is fun.</text></svg>`;
}
async function picture(svg: string, file: string) {
  writeFileSync(`${file}.svg`, svg);
  const { chromium } = await import('playwright'), browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    const [, width, height] = svg.match(/width="(\d+)" height="(\d+)"/)!, page = await browser.newPage({ viewport: { width: +width, height: Math.min(+height, 4000) }, deviceScaleFactor: 1.5 });
    await page.setContent(`<body style="margin:0">${svg}</body>`);
    await page.locator('svg').screenshot({ path: `${file}.png` });
  } finally { await browser.close(); }
}

/** Downs, time and idle players for each size of crew. */
export function crews(games: Curve[]): string[] {
  const sizes = [...new Set(games.map((g) => g.crew))].sort(), rows: string[] = [], names = [...new Set(games.map((g) => g.mission))];
  const cell = (l: Curve[]) => { if (!l.length) return '-'.padStart(31); const minutes = l.reduce((n, g) => n + (g.seconds / 60) * g.crew, 0); return `${((l.reduce((n, g) => n + g.fell.reduce((a, b) => a + b, 0), 0) / minutes) * 10).toFixed(1).padStart(7)}${clock(mean(l.map((g) => g.seconds))).padStart(8)}${l.every((g) => g.finished && !g.helped.length) ? ' ' : '*'}${`${Math.round((100 * l.reduce((n, g) => n + g.idle.reduce((a, b) => a + b, 0), 0)) / (minutes * 60))}%`.padStart(6)}${`${Math.round((100 * l.reduce((n, g) => n + g.alone.reduce((a, b) => a + b, 0), 0)) / (minutes * 60))}%`.padStart(7)}  `; };
  rows.push(' '.repeat(26) + sizes.map((n) => `${n} player${n > 1 ? 's' : ''}`.padEnd(31)).join(''), ' '.repeat(26) + sizes.map(() => '  downs    time    idle  apart ').join(''));
  for (const m of [...names, 'all']) rows.push(m.padEnd(26) + sizes.map((n) => cell(games.filter((g) => g.crew === n && (m === 'all' || g.mission === m)))).join(''));
  rows.push('', 'downs: for each player in 10 minutes. time: * somebody was helped on or it did not end. idle: nothing to do while a friend fights. apart: over 40 m from everybody.');
  return rows;
}

export async function curve(args: string[], project: string): Promise<number> {
  const option = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, name = args[0] ?? '', all = name === 'all';
  const missions = all ? CAMPAIGN : CAMPAIGN.filter((id) => id === name || id.startsWith(`${name.padStart(2, '0')}-`));
  if (!missions.length) { console.error(`Which mission? npm run lab -- curve 01, or curve all\n${CAMPAIGN.join('\n')}`); return 2; }
  const seeds = Number(option('seeds', '2')), sizes = option('crews', '1').split(',').map(Number), minutes = Number(option('minutes', '20')), out = option('out', join(project, 'reports/curves'));
  // Alone in every seed, together once.
  const turns: Turn[] = missions.flatMap((mission) => sizes.flatMap((crew) => Array.from({ length: crew === 1 ? seeds : 1 }, (_, i) => ({ mission, seed: i + 1, crew, minutes }))));
  const games: Curve[] = [];
  mkdirSync(out, { recursive: true });
  await pool<Turn, Curve>(fileURLToPath(import.meta.url), turns, simBuild(), (t, c) => { games.push(c); console.log(`${t.mission}, ${t.crew} player${t.crew > 1 ? 's' : ''}, seed ${t.seed}: ${clock(c.seconds)}${c.finished ? '' : ', not to the end'}${c.helped.length ? `, helped on ${c.helped.length} times` : ''}`); }, true, turns.length > 8 ? 2 : 3);
  writeFileSync(join(out, all ? 'all.json' : `${missions[0]}.json`), JSON.stringify(games));
  const show = missions.map((m) => games.filter((g) => g.mission === m && g.crew === Math.min(...sizes))), faults: string[] = [];
  const twins = show.flatMap((a, i) => show.slice(i + 1).map((b) => ({ a: a[0], b: b[0], r: alike(a[0], b[0]) }))).filter((p) => p.r > 0.75).sort((a, b) => b.r - a.r);
  const list = show.map((games) => {
    const [c] = games, notes: string[] = [`${c.downs.length} downs, ${c.restarts.length} restarts`], twin = twins.find((t) => t.a === c || t.b === c);
    if (swing(c) < 0.2) { notes.push('flat'); faults.push(`${c.mission} is flat: ${swing(c).toFixed(2)} between its calm and its wild parts`); }
    if (twin) notes.push(`like ${(twin.a === c ? twin.b : twin.a).mission.slice(0, 14)} (${twin.r.toFixed(2)})`);
    return { curve: c, notes };
  });
  for (const t of twins) faults.push(`${t.a.mission} and ${t.b.mission} have the same curve: ${t.r.toFixed(2)}`);
  for (const l of list) await picture(sheet([l], `The curve of ${l.curve.mission}`), join(out, l.curve.mission));
  if (all) await picture(sheet(list, 'Sixteen missions, played alone'), join(out, 'all'));
  console.log(`\n${show.map((l) => `${l[0].mission}\n${worst(l).map((s) => `   ${clock(s.to - s.from)} ${s.what}${s.kind ? ` (${s.kind})` : ''}, from ${clock(s.from)} in "${s.act}", ${s.games} of ${l.length} games`).join('\n') || '   nothing to complain about'}`).join('\n')}`);
  if (faults.length) console.log(`\n${faults.join('\n')}`);
  if (sizes.length > 1) console.log(`\n${crews(games).join('\n')}`);
  console.log(`\nPictures: ${out}`);
  return 0;
}

let level: { id: string; load: ReturnType<typeof levelFor> } | undefined;
worker<Turn, Curve>(import.meta.url, async (t) => { if (level?.id !== t.mission) level = { id: t.mission, load: levelFor(t.mission) }; return play(t, await level.load); });
