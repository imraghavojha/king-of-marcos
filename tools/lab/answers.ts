// Does the army answer somebody with strong habits, and does he see it? One whole mission, one line.
//
//   node --experimental-strip-types --no-warnings tools/lab/answers.ts 02-toll-road --habits still,blast --seed 1 --crew 1 --minutes 12
//   ... | node --experimental-strip-types --no-warnings tools/lab/answers.ts sum
//
// The habits come from the mission before, so at half strength. What we want: one answer seen in every second mission, never two at once.
import { CHARACTERS } from '../../src/shared/constants.ts';
import { readFileSync } from 'node:fs';
import { HABITS, type HabitId } from '../../src/shared/habits.ts';
import type { Snapshot } from '../../src/shared/types.ts';
import { led } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { army } from '../../src/sim/answers.ts';
import { levelFor } from './level.ts';
import { person } from './person.ts';

const args = process.argv.slice(2), option = (name: string, or: string) => { const i = args.indexOf('--' + name); return i < 0 ? or : args[i + 1]; };
async function game(mission: string) {
  const strong = option('habits', 'still,blast').split(',') as HabitId[], seed = +option('seed', '1'), crew = +option('crew', '1'), habits = HABITS.map((h) => (strong.includes(h) ? 50 : 0));
  const players = CHARACTERS.slice(0, crew).map((character, id) => ({ id, character, name: '', habits }));
  const session = new Session({ mission, seed, players }, (await levelFor(mission))()), { game } = session, people = players.map((_, i) => person(game, seed + i * 31, i)), first = game.s;
  let s = { tick: 0, players: first.players, soldiers: first.army.view, vehicles: first.vehicles, objective: first.objective, props: first.props, people: first.people, pickups: first.pickups } as Snapshot;
  const seen: string[] = [];
  let sent = 0, both = 0, wanted = 0, groups = 0;
  const known = new Set<string>();
  while (session.tick < +option('minutes', '12') * 1800 && game.s.objective) {
    const r = session.step(people.map((p) => p.play(led(game, s))), ...people.map((p) => p.look));
    s = r.snapshot;
    for (const e of r.events) {
      if (e.type !== 'mission') continue;
      if (/^answer\/.*\/seen$/.test(e.phase)) seen.push(`${e.phase.split('/')[1]} ${Math.floor(session.tick / 1800)}:${String(Math.floor((session.tick % 1800) / 30)).padStart(2, '0')}`);
      if (e.phase.startsWith('encounter/')) groups++;
    }
    const m = army(game), alive = m.bearers.filter((b) => b.slots.some((i, k) => game.s.army.view.id[i] === b.ids[k] && game.s.army.hp[i] > 0));
    for (const b of alive) { const key = b.id + b.ids[0]; if (!known.has(key)) { known.add(key); sent++; } }
    if (m.on) wanted++;
    if (new Set(alive.map((b) => b.id)).size > 1) both++;
  }
  console.log(`ANSWERS ${JSON.stringify({ mission, crew, seed, habits: strong.join(), minutes: +(session.tick / 1800).toFixed(1), groups, wanted: Math.round(wanted / 30), sent, became: army(game).tally, both: Math.round(both / 30), seen })}`);
}
if (args[0] === 'sum') {
  const list = readFileSync(0, 'utf8').split('\n').filter((l) => l.startsWith('ANSWERS ')).map((l) => JSON.parse(l.slice(8)));
  console.log(`${'mission'.padEnd(26)}games  seen in  groups sent  two at once`);
  for (const m of [...new Set(list.map((g) => g.mission)), 'all']) { const l = list.filter((g) => m === 'all' || g.mission === m); console.log(m.padEnd(26) + String(l.length).padStart(5) + `${Math.round((100 * l.filter((g) => g.seen.length).length) / l.length)}%`.padStart(9) + (l.reduce((n, g) => n + g.sent, 0) / l.length).toFixed(1).padStart(13) + `${l.reduce((n, g) => n + g.both, 0)} s`.padStart(13)); }
} else await game(args[0]);
