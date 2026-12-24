// Scratch: plays the breach with the lab's person and says second by second what happens. trace.ts [players] [seed] [act]
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../lab/level.ts';
import { person } from '../lab/person.ts';
import { contender } from '../lab/plays.ts';
import { led } from '../../src/lab/adapter.ts';
const [count = '1', seed = '1', act = 'breach'] = process.argv.slice(2), chars = ['raghav', 'aadin', 'mohit', 'dhruv'];
const level = (await levelFor('16-first-day'))();
const session = new Session({ mission: '16-first-day', seed: +seed, players: chars.slice(0, +count).map((character, id) => ({ id, character, name: '' })), act } as never, level as never), g = session.game, s = g.s;
const who = chars.slice(0, +count).map((_, i) => person(g, +seed + i * 31, i)), wins = who.map((_, i) => contender(g, i));
let snap: any = { tick: 0, players: s.players, soldiers: s.army.view, vehicles: s.vehicles, objective: s.objective, props: s.props, people: s.people, pickups: s.pickups }, was = '', since = 0;
const t0 = Date.now(), al = (name: string) => { const a = s.army, k = a.groups.indexOf(name); let n = 0; if (k > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k && a.hp[i] > 0) n++; return n; };
while (session.tick < 30 * 260 && (s.objective?.id === act)) {
  const frames = who.map((w, i) => wins[i](w.play(led(g, snap)), (yaw: number) => { w.gaze = [yaw, 0]; }));
  let events: any[];
  ({ snapshot: snap, events } = session.step(frames as never, ...who.map((w) => w.look)) as any);
  for (const e of events) { if (e.type === 'brought') who[s.players.findIndex((p) => p.id === e.player)]?.brought(e.yaw); if (e.type === 'mission' || e.type === 'brought' || e.type === 'playerDowned' || e.type === 'line' || e.type === 'stunt') console.log((session.tick / 30).toFixed(1).padStart(6), '   ', e.type, e.phase ?? e.kind ?? e.id ?? '', e.player ?? ''); }
  const step = (s.acts as any).big?.step ?? -2;
  if (String(step) !== was) { was = String(step); since = session.tick; console.log((session.tick / 30).toFixed(1).padStart(6), 'STEP', step); }
  if (session.tick % 30 === 0) console.log((session.tick / 30).toFixed(1).padStart(6), s.players.map((p) => p.position.map((v) => v.toFixed(1)).join(',') + ' hp' + Math.round(p.health) + ' ' + p.stance + (p.stunt ? '/' + p.stunt.kind : '') + (p.swept ? ' ~' + p.swept : '')).join(' | '), 'light', al('light'), 'press', al('press'), 'hold', al('holders'), 'asslt', al('assault'), 'fallen', s.counters['breach/fallen'] ?? 0);
}
console.log('end', s.objective?.id, (session.tick / 30).toFixed(1), 's, took', Date.now() - t0, 'ms');
