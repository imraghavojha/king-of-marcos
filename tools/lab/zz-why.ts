// Scratch: why nobody shoots at the men on the truck
import { Session } from '../../src/lab/session.ts';
import { led } from '../../src/lab/adapter.ts';
import { person } from './person.ts';
import { level } from './zz-garage.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { eyeHeight } from '../../src/shared/movement.ts';
const make = await level();
const session = new Session({ mission: '11-last-mile', seed: 1, act: 'garage', players: [{ id: 0, character: 'raghav', name: '' }] }, make()), g = session.game.s as any, w = person(session.game, 1, 0), W = session.game.world as any;
let s: any = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups };
while (session.tick < 60 * 30) {
  const f = w.play(led(session.game, s)); ({ snapshot: s } = session.step([f], w.look));
  const p = g.players[0], v = g.army.view, e = [p.position[0], p.position[1] + eyeHeight(p) - 0.09, p.position[2]];
  if (session.tick % 12) continue;
  const men: string[] = [];
  for (let j = 0; j < v.count; j++) { if (!(g.army.hp[j] > 0)) continue; const d = Math.hypot(v.x[j] - e[0], v.z[j] - e[2]); if (d > 12) continue; const c = [v.x[j], v.y[j] + 1.15, v.z[j]]; men.push(`${v.id[j]} d${d.toFixed(1)} pose${v.pose[j]} ${ANIMS[v.anim[j]]} covered:${W.covered(e[0], e[1], e[2], c[0], c[1], c[2])} hp${g.army.hp[j]}`); }
  if (men.length) console.log((session.tick / 30).toFixed(1), p.stance, 'stunt', p.stunt?.kind, 'veh', p.vehicle, p.weapon, p.ammo, 'btn', f.buttons, 'low', !!s.weaponsLowered, 'fight', w.seen.fighting, 'unarmed', p.unarmed, '|', men.join(' ; '));
}
