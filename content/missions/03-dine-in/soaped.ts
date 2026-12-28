import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bay, washYaw } from './places.ts';
import { lines } from './lines.ts';
import { alive, flat } from './table.ts';
import { atWash, slotsOf } from './ride.ts';

// One of theirs has come out of the foam and sat down on the kerb, with soap in both eyes. He hears somebody and takes them
// for his own. When the riders look, he answers for everybody, once: he cannot see who everybody is. Whoever hurts him has
// nobody to answer for him. When two lights come round the corner, he is the one who asks whether it is morning.
type C = MissionContext;
export const KERB: Vec3 = bay(3, -5.6);
/** Seconds the riders believe him. */
const BELIEVED = 5;
const well = (c: C) => c.counters['soap/hurt'] === undefined && slotsOf(c, 'soaped').length > 0;
export function soaped(c: C) {
  if (!atWash(c) || c.elapsed < 0.4) return;
  // From the moment they are in there: whoever comes out finds him on the kerb already.
  if (c.counters['soap/at'] === undefined) {
    if (c.sees(KERB, 60) && !(c.id === 'hide' && c.elapsed > 1.5)) return;
    mark(c, 'soap/at');
    c.act({ spawn: { unit: 'levy', at: KERB, group: 'soaped', pose: 'sit', fixed: true, yaw: washYaw, contingent: 'pilgrims' } });
  }
  const g = host(c), a = g.s.army, [i] = slotsOf(c, 'soaped');
  if (i === undefined) return;
  // Who cannot see does not fight, whatever goes on round him.
  a.passive[i] = 1;
  if (a.hp[i] < a.max[i]) { if (mark(c, 'soap/hurt')) c.act({ group: 'soaped', pose: 'flee' }); return; }
  if (a.view.pose[i] !== 1) pose(g, i, 'sit');
  if (c.id === 'hide' && c.elapsed > 5 && c.counters['soap/told'] === undefined && alive(c).some((p) => flat(p.position, KERB) < 9) && mark(c, 'soap/hears')) c.act(lines.whoIsIt);
  if (c.id === 'home' && since(c, 'home/hers') > 4.4 && mark(c, 'soap/morning')) c.act(lines.morning);
}
/** Somebody up there has seen something. True for as long as he is believed. */
export function answers(c: C): boolean {
  if (c.counters['soap/told'] === undefined) { if (!well(c)) return false; mark(c, 'soap/told'); c.act({ signal: 'soap/told' }); c.act(lines.onlyMe); }
  return since(c, 'soap/told') < BELIEVED;
}
