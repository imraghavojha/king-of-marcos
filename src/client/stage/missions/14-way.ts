import type { Vec3 } from '../../../shared/types.ts';
import { areas, targets } from '../../../../content/missions/14-office-hours/places.ts';
import { before, chalk } from '../../../../content/missions/14-office-hours/way.ts';
import { clamp, face, type Frame } from '../score.ts';

// What shows the way in front of the gun (content/missions/14-office-hours/way.ts). The men and what they point at are the simulation's.
// Here is the line the surveyor has drawn for them on the grass, and the match: it glows, it comes down, it goes out, it comes down again.
const GUN: Vec3 = [areas.gun.center[0], areas.gun.center[1] + 1.75, areas.gun.center[2]];
/** One stroke for every half second of the hoist, except where the barrel rests. */
const STROKES = Array.from({ length: 65 }, (_, i) => i / 2).filter((t) => !targets.some((x) => t > x.from && t <= x.to));

export function way(f: Frame) {
  if (!f.is('store', 'gun', 'learned') || !f.s.players.some((p) => Math.hypot(p.position[0] - GUN[0], p.position[2] - GUN[2]) < 90)) return;
  for (const [i, t] of STROKES.entries()) f.put('way/chalk' + i, 'stripe', chalk(t), { yaw: face(chalk(t), GUN) + Math.PI / 2, size: i % 4 ? 0.22 : 0.4, far: 60 });
  // Where it rests: as many pegs as it is the how-manieth, and a cross to stand on.
  for (const [k, x] of targets.entries()) {
    const at = chalk(x.from), yaw = face(at, GUN);
    for (const s of [-1, 1]) f.put(`way/cross${k}${s}`, 'stripe', f.at(at, 0, 0.004), { yaw: yaw + s * 0.785, size: 0.6, far: 70 });
    for (let n = 0; n <= k; n++) f.put(`way/peg${k}${n}`, 'toyPeg', f.at(at, 0.35 * (n - k / 2), 0, 1.15, yaw), { yaw, size: 2.2, far: 60 });
  }
  // The match belongs to the breech, and the breech goes round.
  const shot = f.has('gun/fired'), lit = f.has('gun/lit');
  if (shot || lit || f.is('store', 'learned')) return;
  const aim = f.s.props?.find((p) => p.id === 'aim')?.position ?? before(0, 20), yaw = face(GUN, aim), dud = f.has('way/dud') ? f.age('way/dud') : -1;
  // Down in a good second. After the first time it is out, and he strikes another one.
  const arm = f.has('way/arm') && f.age('way/arm') < 1.6 && !(dud >= 0 && dud < f.age('way/arm')) ? clamp(f.age('way/arm') / 1.3) : 0;
  const at = f.at(GUN, 0.35 - 0.3 * arm, 0.75 - 0.35 * arm * arm, 2.35 - 0.65 * arm, yaw);
  if (dud >= 0 && dud < 4) { for (let i = 0; i < 3; i++) { const t = dud - i * 0.35; if (t > 0 && t < 2.6) f.put('way/puff' + i, 'steam', f.at(at, 0.1 * Math.sin(i * 2.4 + t), 0.1 + t * 0.7), { size: 0.35 + t * 0.4, far: 80 }); } return; }
  f.put('way/match', 'flame', at, { size: 0.35 + 0.5 * arm, far: 90 });
  f.light('way/glow', at, 90 + 900 * arm + 20 * Math.sin(f.t * 17), 3 + 4 * arm, 0xff9a4a, 110);
}
