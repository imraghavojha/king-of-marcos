// node --import ./tests/fixtures/legacy-speed.mjs --experimental-strip-types --no-warnings tools/lab/two-hands.ts 08 [--seed 1] [--crew 1] [--minutes 20]
// Does the army move a man in the same step in which the mission moves him? A whole game by the bot. Nothing of the game is changed: every stage of a step is called as always, and before and after it is asked where everybody stands.
// `steps`: steps of one man in which both moved him by more than half a centimetre. `against`: in how many of them they pulled apart. `cases`: the same man again after a second is another case.
import { CAMPAIGN } from '../../content/missions/index.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { Snapshot } from '../../src/shared/types.ts';
import { isComplete, led } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from './level.ts';
import { person } from './person.ts';

const args = process.argv.slice(2), option = (name: string, or: number) => { const i = args.indexOf('--' + name); return i < 0 ? or : Number(args[i + 1]); };
const found = CAMPAIGN.find((m) => (typeof m === 'string' ? m : m.id).startsWith(args[0])), mission = typeof found === 'string' ? found : found!.id;
const LEAST = 0.005, seed = option('seed', 1), who = Array.from({ length: option('crew', 1) }, (_, id) => ({ id, name: '', character: CHARACTERS[id % CHARACTERS.length] }));
/** Stages in which the army plans where a man goes. */
const ARMY = new Set(['army', 'answersTick', 'jobTick', 'leaveTick', 'hunt', 'press', 'dreadTick', 'watch', 'come back', 'arrivals', 'feed']);
/** The mission's own code. The squads walk their rounds in `watch`, and that is the army. */
const own = (name: string) => name === 'act big' || name === 'act order' || name.startsWith('beat ');
const session = new Session({ mission, seed, players: who }, (await levelFor(mission))()), { game } = session, bots = who.map((_, i) => person(game, seed + i * 31, i));

interface Row { steps: number; against: number; cases: number; at: string }
const rows = new Map<string, Row>(), last = new Map<string, number>();
let hands = new Map<number, { x: number; z: number; how: string }>(), moved = new Set<number>(), walked = 0, time = -1;
const safe = game.safe.bind(game);
game.safe = (name, run) => {
  const mine = ARMY.has(name);
  if (!mine && !own(name)) return safe(name, run);
  const { s } = game, a = s.army, v = a.view, n = v.count, ids = v.id.slice(0, n), x = v.x.slice(0, n), z = v.z.slice(0, n), pose = v.pose.slice(0, n), herd = a.herd.slice(0, n);
  const lured = new Set(s.lures.map((l) => l.slot));
  if (s.time !== time) { hands = new Map(); moved = new Set(); time = s.time; }
  safe(name, run);
  if (game.s !== s) return;
  for (let i = 0; i < n; i++) {
    if (v.id[i] !== ids[i] || !(a.hp[i] > 0)) continue;
    const dx = v.x[i] - x[i], dz = v.z[i] - z[i], far = Math.hypot(dx, dz);
    // More than a metre is no step: he was put somewhere.
    if (far < LEAST || far > 1) continue;
    if (mine) {
      const how = name !== 'army' ? name : lured.has(i) ? 'lure' : herd[i] ? 'herd' : pose[i] === 7 ? 'flight' : pose[i] ? 'posed' : 'fight', was = hands.get(ids[i]);
      hands.set(ids[i], { x: dx + (was?.x ?? 0), z: dz + (was?.z ?? 0), how: was?.how ?? how });
      continue;
    }
    if (moved.has(ids[i])) continue;
    moved.add(ids[i]);
    walked++;
    const army = hands.get(ids[i]);
    if (!army) continue;
    const key = `${army.how.padEnd(11)} ${game.runtime.id}: ${a.groups[a.group[i]] ?? '?'}`, row = rows.get(key) ?? { steps: 0, against: 0, cases: 0, at: '' };
    row.steps++;
    if (army.x * dx + army.z * dz < 0) row.against++;
    if (s.time - (last.get(key + ids[i]) ?? -99) > 30) { row.cases++; row.at ||= `step ${s.time} [${x[i].toFixed(1)}, ${v.y[i].toFixed(1)}, ${z[i].toFixed(1)}] army ${army.x.toFixed(3)} ${army.z.toFixed(3)} mission ${dx.toFixed(3)} ${dz.toFixed(3)} pose ${pose[i]}`; }
    last.set(key + ids[i], s.time);
    rows.set(key, row);
  }
};
const g0 = game.s;
let s: Snapshot = { tick: 0, players: g0.players, soldiers: g0.army.view, vehicles: g0.vehicles, objective: g0.objective, props: g0.props, people: g0.people, pickups: g0.pickups }, done = '';
while (session.tick < option('minutes', 20) * 1800 && !done) {
  const to = led(game, s), { snapshot, events } = session.step(bots.map((p) => p.play(to)), ...bots.map((p) => [...p.look] as [number, number]));
  s = snapshot;
  for (const e of events) if (e.type === 'brought') bots[s.players.findIndex((p) => p.id === e.player)]?.brought(e.yaw);
  if (isComplete(events)) done = 'finished';
}
const list = [...rows].sort((a, b) => b[1].steps - a[1].steps), sum = (k: 'steps' | 'against' | 'cases') => list.reduce((n, [, r]) => n + r[k], 0), by = new Map<string, number>();
for (const [key, r] of list) by.set(key.split(' ')[0], (by.get(key.split(' ')[0]) ?? 0) + r.steps);
console.log(`${mission} seed ${seed}, ${(session.tick / 1800).toFixed(1)} min, ${done || 'not finished in ' + game.runtime.id}: steps ${sum('steps')}, against ${sum('against')}, cases ${sum('cases')}, mission walked ${walked} steps | ${[...by].map(([k, n]) => `${k} ${n}`).join(', ')}`);
for (const [key, r] of list.slice(0, option('rows', 14))) console.log(`   ${String(r.steps).padStart(6)} ${String(r.against).padStart(6)} ${String(r.cases).padStart(4)}  ${key}  ${r.at}`);
