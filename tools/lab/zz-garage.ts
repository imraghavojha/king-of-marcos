// Scratch of mission 11: the garage by itself, judged by the seven kinds of player. zz-garage.ts [seeds, 1,2,3] [habit]
import { fileURLToPath } from 'node:url';
import { levelFor, simBuild } from './level.ts';
import { pool, worker } from './pool.ts';
import { counted, HABITS, looks, verdicts, verdictText, watch, type Habit, type Told1 } from './moments.ts';
import { big, garage, moment, RIDE } from '../../content/missions/11-last-mile/garage.ts';
import { enter } from '../../src/sim/vehicles.ts';
import { host } from '../../content/missions/06-home-court/host.ts';
import type { MissionContext } from '../../src/sim/mission.ts';

const ID = '11-last-mile', at = RIDE.from;
export async function level() {
  const make = await levelFor(ID);
  return () => {
    const o = make() as any;
    o.mission = { ...o.mission, course: garage, structures: [], props: [], people: [], start: [at[0] - 3, at[1], at[2]], starts: undefined, startOnGround: true,
      setup: [{ weather: 'clear', hour: 15.4 }, { vehicle: 'pickup', at: [...at], tag: 'truck', yaw: RIDE.keys[0].turn![0] }], areas: { ...o.mission.areas, garage: { center: [...at], radius: 16 } }, roads: undefined,
      acts: [{ id: 'garage', goal: 'Hold on', region: ['garage'], beacon: null, big, quiet: true, done: (c: MissionContext) => c.big === 'over',
        beats: [{ id: 'ride', actions: [], when: (c: MissionContext) => { const g = host(c); if (!c.big) for (const p of c.players) if (p.vehicle === null) { p.position = [...at]; enter(g, p); } moment(c); return false; } }] }] };
    return o;
  };
}
interface Turn { habit: Habit; seed: number }
type Out = Told1 & { misses: string[]; ok: boolean; best: string; brought: number; health: string; ends: string };
const build = simBuild();
if (process.argv[2] !== '--worker' && process.argv[1].endsWith('zz-garage.ts')) {
  const seeds = (process.argv[2] ?? '1,2,3').split(',').map(Number), told: Out[] = [], turns: Turn[] = seeds.flatMap((seed) => HABITS.filter((h) => !process.argv[3] || h === process.argv[3]).map((habit) => ({ habit, seed })));
  await pool<Turn, Out>(fileURLToPath(import.meta.url), turns, build, (t, o) => { told.push(o); console.log(`${t.seed} ${t.habit.padEnd(16)} ${o.ok ? 'saw it' : 'MISSED'} ${o.ends}\n    ${o.best}${o.misses.map((m) => '\n    - ' + m).join('')}`); });
  if (!process.argv[3]) console.log('\n' + verdictText(verdicts(told)));
}
let ready: Awaited<ReturnType<typeof level>> | undefined;
worker<Turn, Out>(import.meta.url, async ({ habit, seed }) => {
  ready ??= await level();
  const w = watch(ID, ready, build, habit, seed, 'garage'), l = looks(w);
  return { place: 'garage', seed, habit, never: w.misses.find((m) => m.rule !== 'moment missed')?.what ?? '', looks: l, misses: w.misses.map((m) => `${m.what} @${(m.tick / 30).toFixed(1)}s at ${m.at.map((n) => n.toFixed(0)).join()}`), ok: !counted(w).length, best: l.map((x) => `${x.player ? '2:' : ''}${x.step} ${Math.round(x.share * 100)}% of ${x.secs.toFixed(1)}`).join(', '), brought: 0, health: '', ends: `${(w.recording.ticks / 30).toFixed(0)} s` };
});
