// Scratch of mission 12: the alarmed door. When does it ring, what is still waiting to be sent, who has been sent, and how near do they come?
import { Game } from '../../src/sim/index.ts';
import { levelFor } from './level.ts';
import { seeker } from './players.ts';
for (const [crew, seed] of [[1, 1], [1, 2], [4, 1], [4, 2]]) {
  const o = (await levelFor('12-quiet-floor'))() as any, names = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
  const g = new Game({ mission: '12-quiet-floor', seed, players: names.slice(0, crew).map((character, id) => ({ id, name: '', character })) }, o), bot = seeker(g, seed);
  g.s.next = 'door';
  const out: string[] = []; let begun = -1;
  for (let t = 0; t < 170 * 30; t++) {
    const s = { tick: g.s.time, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups } as any;
    if (t > 2) for (let i = 0; i < crew; i++) g.input(i, bot.play(s, i));
    for (const e of g.tick().events) if (e.type === 'mission' && /^(door|exit|switch|cable|alkek|encounter|breakIn)/.test(e.phase)) out.push(`${(t / 30).toFixed(0)}:${e.phase}`);
    if (g.s.objective?.id === 'names') break;
    if (begun < 0 && g.s.counters.pushed !== undefined) begun = t;
    if (t % 150 === 0 && (begun >= 0 || t % 600 === 0)) {
      const a = g.s.army, v = a.view, k = a.groups.indexOf('column'), p = g.s.players[0].position, men = [...a.group.subarray(0, v.count).keys()].filter((i) => k > 0 && a.group[i] === k && a.hp[i] > 0);
      out.push(`[${(t / 30).toFixed(0)}s at ${p.map((n) => n.toFixed(0)).join()} waiting ${g.s.acts.sends.length} calm ${Math.max(0, (g.s.acts.calmUntil - g.s.time) / 30).toFixed(0)} column ${men.length}${men.length ? ' near ' + Math.min(...men.map((i) => Math.hypot(v.x[i] - p[0], v.z[i] - p[2], v.y[i] - p[1]))).toFixed(0) + ' pose ' + men.map((i) => v.pose[i]).join('') : ''}]`);
    }
  }
  console.log(`crew ${crew} seed ${seed}, ends in ${g.s.objective?.id}: ${out.join(' ')}`);
}
