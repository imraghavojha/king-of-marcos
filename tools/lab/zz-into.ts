// Scratch of mission 11: from the chase through the garage into the run with the lab's player. zz-into.ts <crew> <seed> [act] [seconds]
import { Session } from '../../src/lab/session.ts';
import { isComplete, led } from '../../src/lab/adapter.ts';
import { person } from './person.ts';
import { levelFor } from './level.ts';
import { track } from '../../content/missions/11-last-mile/wheel.ts';
import { IN } from '../../content/missions/11-last-mile/into.ts';
import { enter } from '../../src/sim/vehicles.ts';
const [crew, seed, act = 'load', most = 420] = [+process.argv[2], +process.argv[3], process.argv[4], +(process.argv[5] ?? 420)], names = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const session = new Session({ mission: '11-last-mile', seed, act, players: names.slice(0, crew).map((character, id) => ({ id, character, name: '' })) }, (await levelFor('11-last-mile'))() as any), g = session.game.s as any, who = names.slice(0, crew).map((_, i) => person(session.game, seed + i * 31, i));
let s: any = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: any[] = [], now = '', began = 0, hurt = 0, downs = 0, brought = 0, on = false, jumped = false;
const f = (n: number) => n.toFixed(0);
while (session.tick < most * 30 && !isComplete(events)) {
  ({ snapshot: s, events } = session.step(who.map((w) => w.play(led(session.game, s))), ...who.map((w) => w.look)));
  const t = session.tick / 30, id = session.game.mission.acts![g.step]?.id ?? '', car = g.vehicles.find((v: any) => v.tag === 'truck' || v.tag === 'ride' && v.position[1] > -500), p = g.players[0];
  for (const e of events) { if (e.type === 'playerHurt') hurt += e.amount; if (e.type === 'playerDowned') downs++; if (e.type === 'brought') brought++; if (e.type === 'mission' && (e.phase === 'restore' || e.phase.startsWith('big/'))) console.log(`  ${t.toFixed(1)} ${e.phase}`); }
  for (const e of events) if (e.type === 'brought') who[g.players.findIndex((q: any) => q.id === e.player)]?.brought(e.yaw);
  if (id !== now) { if (now) console.log(`${now}: ${(t - began).toFixed(0)} s, lost ${hurt.toFixed(0)}, downs ${downs}, brought ${brought}`); now = id; began = t; hurt = downs = brought = 0; }
  const sits = g.players.some((q: any) => car && q.vehicle === car.id); if (sits !== on) { on = sits; console.log(`  ${t.toFixed(1)} ${on ? 'on the truck' : 'off the truck'}`); }
  // JUMP=1150: eight seconds after the theft the truck is at that point of its road, with everybody on it.
  if (process.env.JUMP && now === 'chase' && t - began > 8 && !jumped) { jumped = true; const r = track(IN), n = +process.env.JUMP, w = session.game.world as any; g.counters['truck/at'] = n; car.position = [r.x[n], w.groundHeight(r.x[n], r.z[n], 30), r.z[n]]; car.yaw = Math.atan2(r.x[n] - r.x[n + 1], r.z[n] - r.z[n + 1]); car.speed = 10; for (const q of g.players) { if (q.vehicle !== null) { const o = g.vehicles[q.vehicle]; o.occupants = o.occupants.filter((x: number) => x !== q.id); q.vehicle = null; } q.position = [...car.position]; enter(session.game, q); } }
  if (now === 'chase' && t - began > 500) { console.log('the chase does not end'); break; }
  if (session.tick % 300 === 0) console.log(`  ${f(t)} ${id} me ${p.position.map(f)} hp${f(p.health)} ${p.stance} car ${p.vehicle} | truck ${car?.position.map(f)} v${f(car?.speed ?? 0)} ${car?.tag} occ ${car?.occupants} at ${f(g.counters['truck/at'] ?? 0)} her ${g.counters.her}`);
}
console.log(`${now}: ${(session.tick / 30 - began).toFixed(0)} s, lost ${hurt.toFixed(0)}, downs ${downs}, brought ${brought}`);
