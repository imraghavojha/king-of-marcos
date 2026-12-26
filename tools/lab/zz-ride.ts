// Scratch of mission 11: how dangerous the ride through the garage is, and whether anybody comes off the truck. zz-ride.ts <crew> <seeds…>
import { Session } from '../../src/lab/session.ts';
import { isComplete, led } from '../../src/lab/adapter.ts';
import { toLocal } from '../../src/shared/course.ts';
import { person } from './person.ts';
import { level } from './zz-garage.ts';
import { JUMPS } from '../../content/missions/11-last-mile/garage.ts';
const [crew, ...seeds] = process.argv.slice(2).map(Number), make = await level(), names = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
for (const seed of seeds) {
  const session = new Session({ mission: '11-last-mile', seed, act: 'garage', players: names.slice(0, crew).map((character, id) => ({ id, character, name: '' })) }, make()), g = session.game.s as any, k = session.game.world.course!, who = names.slice(0, crew).map((_, i) => person(session.game, seed + i * 31, i));
  let s: any = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: any[] = [];
  let hurt = 0, downs = 0, shots = 0, brought = 0, restarts = 0, far = 0, quiet = 0, longest = 0, blows = 0; const log: string[] = [], came = new Set<string>(), off = new Set<string>(); let step = '';
  while (session.tick < 150 * 30 && !isComplete(events)) {
    ({ snapshot: s, events } = session.step(who.map((w) => w.play(led(session.game, s))), ...who.map((w) => w.look)));
    const t = session.tick / 30, big = g.acts.big;
    let felt = false;
    for (const e of events) {
      if (e.type === 'playerHurt') { hurt += e.amount; blows++; felt = true; } if (e.type === 'playerDowned') { downs++; log.push(`${t.toFixed(1)}s player ${e.player} down in ${step}`); } if (e.type === 'shot' && e.shooter < crew) { shots++; felt = true; }
      if (e.type === 'brought') { brought++; if (big?.step >= 0) log.push(`${t.toFixed(1)}s brought ${e.player}`); }
      if (e.type === 'mission') { if (e.phase === 'restore') { restarts++; log.push(`${t.toFixed(1)}s restart`); } if (e.phase.startsWith('big/')) step = e.phase.slice(4); }
    }
    if (big && big.step >= 0 && !big.over) { quiet = felt ? 0 : quiet + 1; longest = Math.max(longest, quiet); const pose = k.pose(k.piece('bed'), g.time); for (const p of g.players) { const l = toLocal(pose, p.position); if (g.time - k.state.starts[0] > 60) far = Math.max(far, Math.hypot(l[0], l[2] - 1.6)); } }
    for (let n = 0; n < JUMPS.length; n++) { if (g.counters[`jump/${n}/lands`] !== undefined) came.add(`${n}`); if (g.counters[`jump/${n}`] === -1) off.add(`${n}`); }
  }
  console.log(`crew ${crew} seed ${seed}: ${isComplete(events) ? 'finished' : 'NOT FINISHED'} after ${(session.tick / 30).toFixed(0)} s, health lost ${hurt} in ${blows} blows, downs ${downs}, restarts ${restarts}, shots ${shots}, brought ${brought}, farthest from the bed's middle ${far.toFixed(1)} m, longest without shot or blow ${(longest / 30).toFixed(1)} s, jumped on ${came.size} (${[...came].join()}), had no room ${[...off].join() || 'none'}, health ${g.players.map((p: any) => p.health).join()}${log.slice(0, 14).map((l) => '\n   ' + l).join('')}`);
}
