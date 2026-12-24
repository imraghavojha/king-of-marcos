// npm run lab -- armies pilgrims redBoar     Two contingents side by side: how do they fight? Without names: all six.
//   --seeds 6 (fights each)   --seconds 30 (longest)   --difficulty hard
// The same men, ground and player for both, so what differs is their way (src/sim/MANNERS.md). It says how they move, not whether it is fun.
import type { Contingent } from '../../src/sim/index.ts';
import { apart, clash, mean, NAMES, table, told, type Numbers, type Setting } from '../../tests/sim/manners.ts';

export async function armies(args: string[]): Promise<number> {
  const option = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; },
    wanted = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')), who = wanted.map((w) => NAMES.find((n) => n.toLowerCase().startsWith(w.toLowerCase())));
  if (who.includes(undefined)) { console.error(`Which contingents? ${NAMES.join(', ')}`); return 2; }
  const list = (who.length ? who : NAMES) as Contingent[], seeds = Number(option('seeds', '6')), seconds = Number(option('seconds', '30')), difficulty = option('difficulty', 'regular') as Setting['difficulty'];
  const scenes: [string, Setting][] = [
    ['At first sight: the first five seconds, nobody shoots', { to: 5, shoots: false }],
    ['Under fire: from three to ten seconds', { from: 3, to: 10 }],
    [`The fight: ten to ${seconds} seconds`, { from: 10, to: seconds }],
    ['Half of them fall at once: the four seconds after', { shoots: false, halfFalls: 5, from: 5.5, to: 9.5 }],
    ['Their sergeant falls: the four seconds after', { shoots: false, officerFalls: 5, from: 5.5, to: 9.5 }],
    ['He hides behind a wall: the ten seconds after', { shoots: false, hides: 4, from: 6, to: 16 }],
  ];
  for (const [name, setting] of scenes) {
    const rows = Object.fromEntries(list.map((c) => [c, mean(Array.from({ length: seeds }, (_, n) => clash(c, { ...setting, difficulty, seed: n + 1 })))])) as Record<string, Numbers>;
    console.log(`\n${name}\n${table(rows)}`);
    if (list.length === 2) console.log(`how different, in steps that one would notice: ${apart(rows[list[0]], rows[list[1]]).toFixed(1)} (2 and more: easy to tell)`);
  }
  const { share, taken } = told({ difficulty });
  console.log(`\nWho has seen each of the six three times knows after ten seconds who it is in ${Math.round(share * 100)} of 100 fights.${Object.keys(taken).length ? ` Mixed up: ${Object.entries(taken).map(([k, n]) => `${k} ${n}x`).join(', ')}.` : ''}`);
  return 0;
}
