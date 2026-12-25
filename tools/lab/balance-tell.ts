import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Vec3 } from '../../src/shared/types.ts';
import { acts as actsOf, hasActs } from '../../src/lab/adapter.ts';
import { Game, type Mission, type SimOptions } from '../../src/sim/index.ts';
import { Land } from '../../src/sim/land.ts';
import { inside } from '../../src/sim/region.ts';
import { CELL, HARDNESS, offers, readGames, STOREY, type Part, type Played } from './balance.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), FOLDER = join(process.env.LAB_REPORTS || join(ROOT, 'reports'), 'balance'), DOC = join(ROOT, 'docs/BALANCE.md');
const LINE = '<!-- Everything below is written by `tools/lab/balance.ts tell`. Everything above is by hand. -->';

export const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : NaN);
/** The value below which this share of the list lies. */
export const at = (list: number[], share: number) => { const l = [...list].sort((a, b) => a - b); return l.length ? l[Math.min(l.length - 1, Math.floor(share * l.length))] : NaN; };
const clock = (s: number) => (Number.isNaN(s) ? '–' : `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`), percent = (v: number) => (Number.isNaN(v) ? '–' : `${Math.round(v * 100)} %`), one = (v: number) => (Number.isNaN(v) ? '–' : v.toFixed(1));
const spark = (heat: number[]) => heat.map((h) => '▁▂▃▄▅▆▇█'[Math.min(7, Math.floor(h * 8))]).join('');
const row = (...cells: (string | number)[]) => `| ${cells.join(' | ')} |`, head = (...cells: string[]) => [row(...cells), row(...cells.map(() => '---'))];
/** Table cells and code must survive names with a bar in them. */
const safe = (s: string) => s.replaceAll('|', '/');

interface Side { mission: string; all: Played[]; people: Played[] }
const parts = (games: Played[], id: string): Part[] => games.flatMap((g) => g.parts.filter((p) => p.id === id));

/** Which squares a mission has, by act, and which of them somebody ever stood on. */
function ground(level: () => SimOptions & { mission: Mission }, side: Side): { act: string; metres: number; seen: number; often: number; empty: { name: string; metres: number; at: Vec3 }[] }[] {
  const options = level(), { mission } = options, g = new Game({ mission: mission.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, options), modern = hasActs(mission);
  // Old missions know no regions. Their ground is where their steps happen, taken together.
  const names = [...new Set(mission.objectives.map((o) => o.area).filter((n): n is string => !!n))];
  const land = modern ? g.land : new Land(g.world, { ...mission, acts: [{ id: 'all', region: names, beacon: null, done: () => false }] });
  const list = modern ? mission.acts!.map((a) => ({ id: a.id, region: a.region })) : [{ id: 'all', region: names }];
  return list.map(({ id, region }, k) => {
    // Shared ground counts as seen whatever act it was seen in.
    const count = new Map<string, number[]>(), games = side.all.length;
    for (const game of side.all) for (const cell of new Set(game.parts.flatMap((p) => p.cells))) { const [x, z, y] = cell.split(',').map(Number), key = `${x},${z}`, had = count.get(key) ?? []; had.push(y); count.set(key, had); }
    const visits = (i: number) => { const y = land.y[i] / STOREY; let n = 0; for (const v of count.get(`${Math.floor(land.x[i] / CELL)},${Math.floor(land.z[i] / CELL)}`) ?? []) if (Math.abs(v - y) < 0.8) n++; return n; };
    const squares = [...land.of[k]], times = squares.map(visits), areas = region.map((name) => {
      const area = mission.areas[name], mine = squares.map((_, n) => n).filter((n) => inside(area, land.x[squares[n]], land.y[squares[n]], land.z[squares[n]]));
      return { name, metres: mine.length, seen: mine.filter((n) => times[n] > 0).length, at: area.center };
    });
    return { act: id, metres: squares.length, seen: times.filter((n) => n > 0).length / squares.length, often: times.filter((n) => n >= games * 0.05).length / squares.length, empty: areas.filter((a) => a.metres >= 200 && a.seen / a.metres < 0.05).map(({ name, metres, at }) => ({ name, metres, at })) };
  });
}

/** In how many of the games in which it could have been used. */
function uses(side: Side, mission: Mission) {
  const { gifts, props, cars, beats, guns } = offers(mission), share = (name: string, games: Played[]) => (games.length ? games.filter((g) => g.used[name]).length / games.length : NaN);
  const line = (kind: string, name: string, games = side.all) => ({ kind, name, share: share(`${kind} ${name}`, games), games: games.length });
  // A beat that waits in several acts under the same name is one thing. Old missions number theirs, and there the same number is not the same beat.
  const same = new Map<string, string[]>();
  for (const n of beats) { const name = hasActs(mission) ? n.slice(n.lastIndexOf('/') + 1) : n; same.set(name, [...(same.get(name) ?? []), n]); }
  return [
    ...gifts.map((k) => line('gift', k.name, side.all.filter((g) => g.took))), ...props.map((n) => line('prop', n)), ...cars.map((n) => line('car', n)),
...[...same].map(([name, all]) => { const acts = all.map((n) => n.slice(0, n.lastIndexOf('/'))), games = side.all.filter((g) => g.parts.some((p) => acts.includes(p.id))); return { kind: 'beat', name: all.length > 1 ? name : all[0], share: games.length ? games.filter((g) => all.some((n) => g.used[`beat ${n}`])).length / games.length : NaN, games: games.length }; }),
    // A knife makes no shot, so nobody can tell from here.
    ...guns.filter((n) => !['knife', 'poleaxe'].includes(n)).map((n) => line('gun', n)),
  ].filter((u) => u.games >= 10);
}

function rules(games: Played[]) {
  const found = new Map<string, { rule: string; act: string; what: string; games: Set<Played>; people: number }>();
  for (const g of games) for (const b of g.broken) { const key = `${b.rule}|${b.act}`, f = found.get(key) ?? { rule: b.rule, act: b.act, what: b.what, games: new Set<Played>(), people: 0 }; if (!f.games.has(g)) { f.games.add(g); if (g.job.who === 'person') f.people++; } found.set(key, f); }
  return [...found.values()].sort((a, b) => b.games.size - a.games.size);
}

function actRows(side: Side, mission: Mission): string[] {
  return actsOf(mission).map(({ id }) => {
    const list = parts(side.people, id), n = list.length, seconds = list.filter((p) => p.how === 'done').map((p) => p.ticks / 30);
    if (!n) return row(safe(id), 0, '', '', '', '', '', '', '', '');
    const ends = (['lost', 'stuck', 'late'] as const).map((how) => [how, list.filter((p) => p.how === how).length / n] as const).filter(([, v]) => v > 0).map(([how, v]) => `${percent(v)} ${how === 'stuck' ? 'no news' : how}`).join(', '), ammo = list.map((p) => p.ammo).filter((a): a is number => a !== null), near = list.reduce((a, p) => a + p.near, 0);
    return row(safe(id), n, `${clock(at(seconds, 0.5))} (${clock(at(seconds, 0.1))}–${clock(at(seconds, 0.9))})`, ends || 'all pass', one(mean(list.map((p) => p.downs))), one(mean(list.map((p) => p.restarts))), clock(mean(list.map((p) => p.redo / 30))), percent(at(ammo, 0.5)), near > 900 ? percent(list.reduce((a, p) => a + p.dry, 0) / near) : '–', `${spark(Array.from({ length: 10 }, (_, k) => mean(list.map((p) => p.heat[k]))))} ${percent(list.reduce((a, p) => a + p.calm * p.ticks, 0) / list.reduce((a, p) => a + p.ticks, 0))}`);
  });
}
const last = (g: Played) => g.parts.filter((p) => p.ammo !== null).at(-1)?.ammo ?? NaN;

export async function tell(args: string[]) {
  const [{ CAMPAIGN }, { levelFor, simBuild }] = await Promise.all([import('../../content/missions/index.ts'), import('./level.ts')]);
  // The games of this build, or of the one that is asked for: numbers of two builds never go into one table.
  const asked = args.indexOf('--build') < 0 ? '' : args[args.indexOf('--build') + 1], build = asked || simBuild(), file = join(FOLDER, `${build}.jsonl`);
  if (!existsSync(file)) { console.error(`No games for build ${build}. There are: ${existsSync(FOLDER) ? readdirSync(FOLDER).join(', ') : 'none'}`); process.exit(1); }
  const games = readGames(file).filter((g) => !g.cut), sides: Side[] = CAMPAIGN.map((mission) => { const all = games.filter((g) => g.job.mission === mission); return { mission, all, people: all.filter((g) => g.job.who === 'person') }; }).filter((s) => s.all.length);
  if (args[0] === 'ask') return void ask(sides.filter((s) => args.slice(1).some((w) => s.mission.startsWith(w))), levelFor);

  const out: string[] = [], hours = games.reduce((n, g) => n + g.seconds, 0) / 3600, seeds = new Set(games.map((g) => g.job.seed)).size;
  out.push(LINE, '', '## The numbers', '', `Build \`${build}\`, ${games.length} games, ${Math.round(hours)} hours of play, ${seeds} seed${seeds === 1 ? '' : 's'}. ${sides.reduce((n, s) => n + s.people.length, 0)} of them by people.`, '');
  out.push('### All missions', '', 'People only. The length counts games that went from the first to the last act without help. Downs are for each player, restarts and lost time for each game. Calm is the share of the time with an intensity below 0.1, hard above 0.75. Ammunition is what is left at the end.', '');
  out.push(...head('mission', 'games', 'to the end', 'length, middle (10–90 %)', 'downs', 'restarts', 'lost to them', 'ammunition', 'calm', 'hard', 'every half minute'));
  for (const s of sides) {
    const n = s.people.length, whole = s.people.filter((g) => g.finished).map((g) => g.seconds), ticks = s.people.flatMap((g) => g.parts), all = ticks.reduce((a, p) => a + p.ticks, 0), long = Math.min(40, Math.round(at(s.people.filter((g) => !whole.length || g.finished).map((g) => g.line.length), 0.5)));
    out.push(row(s.mission, n, percent(whole.length / n), `${clock(at(whole, 0.5))} (${clock(at(whole, 0.1))}–${clock(at(whole, 0.9))})`, one(mean(s.people.map((g) => g.parts.reduce((a, p) => a + p.downs, 0) / g.job.crew))), one(mean(s.people.map((g) => g.parts.reduce((a, p) => a + p.restarts, 0)))), clock(mean(s.people.map((g) => g.parts.reduce((a, p) => a + p.redo, 0) / 30))), percent(at(s.people.filter((g) => !whole.length || g.finished).map(last).filter((v) => !Number.isNaN(v)), 0.5)), percent(ticks.reduce((a, p) => a + p.calm * p.ticks, 0) / all), percent(ticks.reduce((a, p) => a + p.hot * p.ticks, 0) / all), spark(Array.from({ length: long }, (_, k) => mean(s.people.map((g) => g.line[k]).filter((v) => v !== undefined))))));
  }
  out.push('', '### How hard, and for how many', '', 'Restarts for each game, and the share that got to the end by itself.', '', ...head('mission', ...HARDNESS, 'one', 'two', 'three', 'four'));
  // Ten minutes of one player, so that groups and long games compare.
  const per = (list: Played[], what: (p: Part) => number) => (list.reduce((n, g) => n + g.parts.reduce((a, p) => a + what(p), 0), 0) / list.reduce((n, g) => n + g.seconds * g.job.crew, 0)) * 600, fights = sides.filter((s) => s.people.some((g) => g.parts.some((p) => p.downs))).flatMap((s) => s.people);
  const overall = (name: string, list: Played[]) => row(name, list.length, one(per(list, (p) => p.downs)), Math.round(per(list, (p) => p.hurt)), one(mean(list.map((g) => g.parts.reduce((a, p) => a + p.restarts, 0)))), percent(list.filter((g) => g.finished).length / list.length));
  const cell = (list: Played[]) => `${one(mean(list.map((g) => g.parts.reduce((a, p) => a + p.restarts, 0))))}, ${percent(list.filter((g) => g.finished).length / list.length)}`;
  for (const s of sides) out.push(row(s.mission, ...HARDNESS.map((h) => cell(s.people.filter((g) => g.job.hardness === h))), ...[1, 2, 3, 4].map((c) => cell(s.people.filter((g) => g.job.crew === c)))));
  out.push('', 'All missions together, for ten minutes of one player:', '', ...head('', 'games', 'downs', 'health lost', 'restarts for each game', 'to the end'), ...HARDNESS.map((h) => overall(h, fights.filter((g) => g.job.hardness === h))), ...[1, 2, 3, 4].map((c) => overall(`${c} playing`, fights.filter((g) => g.job.crew === c))));
  out.push('', '### The others', '', 'All missions together. Those who misbehave do so for three minutes, and then play like people.', '', ...head('who', 'games', 'to the end', 'restarts', 'downs for each player', 'rules broken for each game'));
  for (const who of [...new Set(games.map((g) => g.job.who))].sort()) { const l = games.filter((g) => g.job.who === who); out.push(row(who, l.length, percent(l.filter((g) => g.finished).length / l.length), one(mean(l.map((g) => g.parts.reduce((a, p) => a + p.restarts, 0)))), one(mean(l.map((g) => g.parts.reduce((a, p) => a + p.downs, 0) / g.job.crew))), one(mean(l.map((g) => g.broken.length))))); }
  out.push('', '### Which rule breaks how often', '', 'Share of all games of a mission in which it broke at least once. The rules are those of the lab, without the one about slow steps.', '');
  const names = [...new Set(games.flatMap((g) => g.broken.map((b) => b.rule)))].map((rule) => ({ rule, n: games.filter((g) => g.broken.some((b) => b.rule === rule)).length })).sort((a, b) => b.n - a.n);
  out.push(...head('mission', ...names.map((r) => r.rule)));
  for (const s of sides) out.push(row(s.mission, ...names.map(({ rule }) => { const n = s.all.filter((g) => g.broken.some((b) => b.rule === rule)).length; return n ? percent(n / s.all.length) : ''; })));
  out.push(row('**all**', ...names.map((r) => percent(r.n / games.length))));

  for (const s of sides) {
    const level = await levelFor(s.mission), { mission } = level(), used = uses(s, mission), broken = rules(s.all).filter((r) => r.games.size >= Math.max(2, s.all.length * 0.05)), land = ground(level, s);
    out.push('', `### ${s.mission}`, '', `${s.all.length} games, ${s.people.length} by people. The act table is about people, everything else about everybody.`, '', ...head(hasActs(mission) ? 'act' : 'step', 'games', 'time (10–90 %)', 'ends', 'downs', 'restarts', 'play lost', 'ammunition left', 'dry', 'intensity from begin to end, calm'), ...actRows(s, mission));
    // Acts on the same ground are one entry, and a place nobody goes to is named once.
    const same = new Map<string, typeof land>(), empty = new Map(land.flatMap((l) => l.empty.map((e) => [e.name, e] as const)));
    for (const l of land) { const key = `${l.metres}|${l.seen}`; same.set(key, [...(same.get(key) ?? []), l]); }
    out.push('', `**Ground.** ${[...same.values()].map((l) => `${l[0].act === 'all' ? 'Where the steps are' : l.map((x) => `\`${safe(x.act)}\``).join(', ')}: ${l[0].metres.toLocaleString('en')} m², ${percent(l[0].seen)} ever seen, ${percent(l[0].often)} in one game in twenty`).join('. ')}. ${empty.size ? `Nobody goes to ${[...empty.values()].sort((x, y) => y.metres - x.metres).map((e) => `\`${e.name}\` (${e.metres.toLocaleString('en')} m² at ${Math.round(e.at[0])}, ${Math.round(e.at[2])})`).join(', ')}.` : 'Every area is visited by somebody.'}`);
    const kinds = { gift: 'things to take', prop: 'things to work', car: 'cars', beat: 'beats', gun: 'guns' } as Record<string, string>, said = (list: typeof used) => Object.keys(kinds).map((kind) => { const l = list.filter((u) => u.kind === kind); return l.length ? `${kinds[kind]}: ${l.map((u) => `\`${safe(u.name)}\``).join(', ')}` : ''; }).filter(Boolean).join('; ');
    out.push('', `**Never used**, of ${used.length} things: ${said(used.filter((u) => !u.share)) || 'nothing'}.`, '', `**In fewer than one game in ten:** ${said(used.filter((u) => u.share > 0 && u.share < 0.1)) || 'nothing'}.`);
    out.push('', `**Rules:** ${broken.length ? broken.slice(0, 8).map((r) => `${r.rule} in \`${safe(r.act)}\` ${percent(r.games.size / s.all.length)} (${safe(r.what)})`).join('; ') : 'none in one game in twenty'}.`);
  }
  const old = existsSync(DOC) ? readFileSync(DOC, 'utf8').split(LINE)[0] : '# Balance\n\n';
  writeFileSync(DOC, `${old}${out.join('\n')}\n`);
  console.log(`docs/BALANCE.md: ${games.length} games, ${sides.length} missions`);
}

/** The long answer, on the screen. */
async function ask(sides: Side[], levelFor: (id: string) => Promise<() => SimOptions & { mission: Mission }>) {
  for (const s of sides) {
    const { mission } = (await levelFor(s.mission))();
    console.log(`\n${s.mission}: ${s.all.length} games, ${s.people.length} by people`);
    for (const { id } of actsOf(mission)) {
      const list = parts(s.people, id), near = new Map<string, number>();
      if (!list.length) continue;
      for (const [x, z] of parts(s.all, id).flatMap((p) => p.fell)) { const key = `${Math.round(x / 10) * 10}, ${Math.round(z / 10) * 10}`; near.set(key, (near.get(key) ?? 0) + 1); }
      console.log(`  ${id.padEnd(26)} kills ${one(mean(list.map((p) => p.kills)))}, shots ${one(mean(list.map((p) => p.shots)))}, hurt ${Math.round(mean(list.map((p) => p.hurt)))}, ammunition ${[0.1, 0.5, 0.9].map((q) => percent(at(list.map((p) => p.ammo ?? NaN).filter((v) => !Number.isNaN(v)), q))).join(' / ')}${near.size ? `; down at ${[...near].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${k} (${n})`).join('; ')}` : ''}`);
      for (const h of HARDNESS) { const l = s.people.filter((g) => g.job.hardness === h); console.log(`      ${h.padEnd(8)} ${[1, 2, 3, 4].map((c) => { const p = parts(l.filter((g) => g.job.crew === c), id); return `${c}: ${clock(at(p.map((x) => x.ticks / 30), 0.5))} ${one(mean(p.map((x) => x.restarts)))} restarts ${percent(p.filter((x) => x.how === 'done').length / p.length)}`; }).join(' | ')}`); }
    }
    for (const u of uses(s, mission).sort((a, b) => a.share - b.share)) if (u.share < 0.3) console.log(`  ${percent(u.share).padStart(5)} ${u.kind} ${u.name}`);
    for (const r of rules(s.all)) console.log(`  ${percent(r.games.size / s.all.length).padStart(5)} ${r.rule} in ${r.act} (${r.people} by people): ${r.what}`);
  }
}
