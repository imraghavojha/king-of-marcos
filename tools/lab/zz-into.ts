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
let calm = 0, look = ''; let s: any = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: any[] = [], now = '', began = 0, hurt = 0, downs = 0, brought = 0, on = false, jumped = false, rides = 0, from = 0, last = 0, still = 0;
const HAPPENS = /^(bed|riders|wagon|crew|cars|truck)\//;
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
  if (process.env.EVENTS && now === 'run') { const said = events.filter((e: any) => e.type === 'playerHurt' || (e.type === 'mission' && /^(riders|guest|bed\/(lands|falls)|trunk|ahead|said|big|restore)/.test(e.phase))); if (said.length) console.log('    ' + (t - began).toFixed(1), said.map((e: any) => e.phase ?? 'hurt').join(' ')); }
  // Riding along: what happens to him, and the longest time in which nothing does.
  if (now === 'chase' && on) {
    const signals = events.filter((e: any) => e.type === 'playerHurt' || (e.type === 'mission' && HAPPENS.test(e.phase)));
    if (process.env.EVENTS && signals.length) console.log('    ' + t.toFixed(1), signals.map((e: any) => e.phase ?? 'hurt').join(' '));
    const v = g.army.view, foes = (() => { let n = 0; for (let i = 0; i < v.count; i++) if (g.army.hp[i] > 0 && Math.hypot(v.x[i] - car.position[0], v.z[i] - car.position[2]) < 14 && g.army.groups[g.army.group[i]] === 'street') n++; return n; })(); if (process.env.EVENTS && foes && session.tick % 15 === 0) console.log(`    ${t.toFixed(1)} street men ${foes}`); if (foes) signals.push({ type: 'mission', phase: 'men' });
    if (!rides) (rides = from = last = t, still = 0);
    if (signals.length) { if (t - last > 8) console.log(`  ${t.toFixed(1)} after ${(t - last).toFixed(0)} s: ${signals.map((e: any) => e.type === 'playerHurt' ? 'hurt' : e.phase).join(' ')}`); still = Math.max(still, t - last); last = t; }
  }
  if (now === 'run' && t - began > 1) {
    const w = g.army.view, me = g.players[0], near = (() => { for (let i = 0; i < w.count; i++) if (g.army.hp[i] > 0 && Math.hypot(w.x[i] - me.position[0], w.z[i] - me.position[2]) < 18) return true; return false; })();
    if (near || events.some((e: any) => e.type === 'playerHurt' || (e.type === 'mission' && /^(bed|riders|wagon|guest|trunk|truck|hers|her)\//.test(e.phase)))) { if (t - calm > 7) console.log(`  run: ${(t - began).toFixed(0)} s, after ${(t - calm).toFixed(0)} s of nothing, driving ${me.vehicle !== null}`); calm = t; }
    const gaze = JSON.stringify(session.game.world.course?.state.gaze ?? null).slice(0, 60); if (gaze !== look) { look = gaze; console.log(`    lens ${(t - began).toFixed(1)} ${gaze.includes('8') && gaze.includes('road') ? '' : ''}${session.game.s.counters['lens/is'] ?? 0}`); }
  } else calm = t;
  if (!on) rides = 0;
  if (now === 'garage' && last) { still = Math.max(still, began - last); console.log(`riding along ${(began - from).toFixed(0)} s, longest nothing ${still.toFixed(0)} s`); last = 0; }
  if (now === 'garage' && process.env.CHASE) break;
  if (now === 'wagons' && process.env.RUN) break;
  if (now === 'chase' && t - began > 500) { console.log('the chase does not end'); break; }
  if (process.env.SLOW && now === 'chase' && on && session.tick % 15 === 0 && Math.abs(car.speed) < 8) console.log(`    slow ${t.toFixed(1)} ${car.position.map((n: number) => n.toFixed(1))} v${car.speed.toFixed(1)} yaw ${car.yaw.toFixed(2)} at ${g.counters['truck/at']} hangs ${g.counters['truck/hangs']}`);
  if (session.tick % 300 === 0) console.log(`  ${f(t)} ${id} [${(performance.now() / 1000).toFixed(0)} s] me ${p.position.map(f)} hp${f(p.health)} ${p.stance} car ${p.vehicle} | truck ${car?.position.map(f)} v${f(car?.speed ?? 0)} ${car?.tag} occ ${car?.occupants} at ${f(g.counters['truck/at'] ?? 0)} her ${g.counters.her}`);
}
console.log(`${now}: ${(session.tick / 30 - began).toFixed(0)} s, lost ${hurt.toFixed(0)}, downs ${downs}, brought ${brought}`);
