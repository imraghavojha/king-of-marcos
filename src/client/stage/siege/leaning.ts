import { ladderFoot, LADDERS } from '../../../../content/missions/13-bus-loop/bridge.ts';
import { uses, type Pose } from '../../core/uses.ts';
import type { Frame } from '../score.ts';
import { gives, shoved } from '../shove.ts';

/** Turn of something that faces out over the parapet. */
export const OUT = 2.352;
/** Metres from the foot of a ladder to the ends of its rails, just over the parapet, and to each side of its middle. */
const RAILS = 12.93, WIDE = 0.23;
/** Ladder i on the wall of the garage. It swings up in front of it, knocks against it, stands, goes out with the hands of whoever pushes it, and then over backwards. Not there: undefined. */
export function leaning(f: Frame, i: number): Pose | undefined {
  const { id } = LADDERS[i], up = f.age('ladders/up'), early = f.has('tower/bridge') && !f.has('ladders/up') ? f.age('tower/bridge') - 3.4 : -1, over = f.has('big/falls') ? f.age('big/falls') : -1, pushed = f.has(id + '/topple') ? f.age(id + '/topple') : over;
  if (!(up >= 0 || early > 0) || pushed > 40 || (id !== 'ladderNear' && !f.has('ladders/both'))) return;
  const rise = up >= 0 ? 1 : Math.min(1, early / 1.1), s = rise * rise * (3 - 2 * rise), knock = up >= 0 && up < 0.6 ? Math.sin(up * 26) * 0.02 * (1 - up / 0.6) : 0, fall = pushed > 0 ? Math.min(1.72, 0.04 * (Math.exp(pushed * 2.6) - 1)) : 0;
  return uses.tell('tower/' + id, { use: id, done: pushed > 0, ...shoved(RAILS, RAILS, WIDE), pose: (n) => ({ position: ladderFoot(i), yaw: OUT, pitch: -0.194 + (1 - s) * 1.6 + knock + Math.max(fall, gives(RAILS, n)) }) });
}
