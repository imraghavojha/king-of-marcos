// Prints how a walk home goes, second by second: node ... tests/missions/road-04-time.ts [players] [hide]
import mission from '../../content/missions/04-new-year/index.ts';
import { bowl, local } from '../../content/missions/04-new-year/places.ts';
import { DOOR, PEOPLE, ROAD, WAYS, front, members, sleeps } from '../../content/missions/04-new-year/road.ts';
import { Button } from '../../src/shared/types.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
const level = await levelFor(mission.id), way = WAYS.fires, flat = (a: any, b: any) => Math.hypot(a[0] - b[0], a[2] - b[2]);
for (const [name, lifts, fights] of [['lifts, does not fight', true, false], ['never lifts', false, false], ['lifts, fights', true, true]] as const) {
  const g = new Game({ mission: mission.id, seed: 5, players: [{ id: 0, character: 'raghav', name: '' }] }, level());
  g.tick(); enterAct(g, mission.acts!.findIndex((a) => a.id === ROAD));
  const down = (x: number, z: number) => { const q = bowl(x, z); return [q[0], g.world.groundHeight(q[0], q[2], -34), q[2]] as [number, number, number]; };
  g.s.players[0].position = down(DOOR[0], DOOR[1]); PEOPLE.forEach((id, i) => { g.runtime.person(id)!.position = down(83 - (i % 3), 10 + i); });
  g.runtime.act({ moveProp: 'love', at: [30, 0, 0] });
  let leg = 0, hurt = 0, hp = 100, seq = 0; const c = g.s.counters, said: string[] = []; console.log('##', name);
  for (let t = 0; t < 260 * 30 && !said.includes('complete'); t++) {
    const p = g.s.players[0], [x, , z] = local(p.position), f = front(g.runtime);
    if (leg < way.length && Math.hypot(way[leg][0] - x, way[leg][1] - z) < 1.6) leg++;
    const s = sleeps(g.runtime), lies = c['rd/h/laid'] !== undefined && c['rd/h/again'] === undefined && !p.carrying && s ? g.runtime.person(s)!.position : null, passing = c['rd/h/above'] !== undefined && c['rd/h/passed'] === undefined;
    const v = g.s.army.view; let foe = -1, near = 25; for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.pose[i]) { const d = flat([v.x[i], 0, v.z[i]], p.position); if (d < near) { near = d; foe = i; } }
    const to = lifts && lies ? lies : bowl(way[Math.min(leg, way.length - 1)][0], way[Math.min(leg, way.length - 1)][1]), go = !passing && (flat(to, p.position) > 1) && (lies || !f || flat(f, p.position) < 6);
    let buttons = passing ? Button.crouch : 0, yaw = Math.atan2(p.position[0] - to[0], p.position[2] - to[2]);
    if (lifts && lies && flat(lies, p.position) < 1.8 && t % 20 === 0) buttons |= Button.use;
    if (fights && foe >= 0) { yaw = Math.atan2(p.position[0] - v.x[foe], p.position[2] - v.z[foe]); if (p.carrying) { if (near < 9 && t % 20 === 0) buttons |= Button.use; } else buttons |= near < 2.4 ? (t % 14 < 2 ? Button.melee : 0) : Button.aim | (t % 9 < 2 ? Button.fire : 0); }
    g.input(0, { seq: ++seq, moveX: 0, moveY: go && !(fights && foe >= 0) ? 1 : 0, yaw, pitch: 0, weaponSlot: 0, buttons });
    for (const e of g.tick().events) { if (e.type === 'mission') { said.push(e.phase); if (e.phase.startsWith('road/') || e.phase === 'complete') console.log((t / 30).toFixed(1).padStart(6), e.phase); } if (e.type === 'playerHurt') hurt++; }
    if (t % 300 === 0) console.log((t / 30).toFixed(0).padStart(6), 'me', x.toFixed(0) + '/' + z.toFixed(0), 'front', f && local(f).map((q) => q.toFixed(0)).join('/'), 'pace', g.s.stroll, 'hp', p.health, p.stance, 'gap', c['rd/h/gap']?.toFixed(0), 'with', members(g.runtime).length, 'foe', foe >= 0 ? near.toFixed(0) : '-');
  }
  console.log('wounds', hurt, 'end', said.includes('complete'), 'brought', c['rd/brought']);
}
