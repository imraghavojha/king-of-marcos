import type { Vec3 } from '../../../src/shared/types.ts';
import { unseen } from './army.ts';
import { host, mark, since } from './host.ts';
import { cue, flat, nearest, on, up, type C } from './small.ts';
import { column, eight, gather, waits, watch } from './lead.ts';
import { lines } from './lines.ts';

// Seven come home. The eighth is a student who cannot run without what is in locker twenty-two, and has gone back for it. It is the same
// changing room one has just led four people past, only that they are looking through it now, and that the corridor belongs to them.
export const ONE = 'student';
/** Behind the last lockers, on the floor. */
export const NOOK: Vec3 = [606.7, -36.11, 141.7];
/** At the other end of the room, on the far side of the lantern. */
export const LOCKER: Vec3 = [621.6, -35.1, 133];
/** They have been sent to look: one in front of the lockers, one through the weights. The one who was here before still walks as well. */
export const LOOK: { id: string; route: Vec3[] }[] = [
  { id: 'look0', route: [[622.5, -36.1, 139], [614, -36.1, 138.4]] },
  { id: 'look1', route: [[614.6, -36.1, 119], [614.6, -36.1, 128.5]] },
];
/** Seconds until they have the door open again that somebody has just slammed. */
const GIVES = 7;
/** Seconds she has to get to her corner. After that she is put there while nobody looks, or found wherever she is. */
const LATE = 30;
/** Whom she follows. */
const leads = (c: C) => up(c).find((p) => p.id === c.counters['one/with']) ?? nearest(c, kid(c));
const kid = (c: C) => c.person(ONE)?.position ?? NOOK;
export const found = (c: C) => since(c, 'one/found') >= 0;
/** What she went back for. */
export const breath = (c: C) => since(c, 'one/runs') >= 0;
/** Through the weights: whoever has been there on Tuesdays knows it. */
const ROUND: { until: number; at: Vec3 }[] = [{ until: 131.5, at: [615, -36.1, 130] }, { until: 115.4, at: [614.6, -36.1, 114.2] }, { until: 104.5, at: [600.5, -36.05, 102] }];
export function wayBack(c: C): Vec3 {
  const corner = flat(kid(c), NOOK) < 2 ? NOOK : kid(c);
  if (!found(c)) return since(c, 'one') > LATE ? corner : NOOK;
  if (!c.used('locker')) return LOCKER;
  if (!breath(c)) return corner;
  // Hers, and not anybody's: with a friend on the court the mark skipped every turn and the two at the lockers saw it through the walls.
  const guide = leads(c), z = guide?.position[2] ?? 200, leg = ROUND.find((l) => z > l.until);
  // She is behind somebody or she is not: lost at fourteen metres, found again at seven. With one line for both the marker turns round on it, thirty times a second.
  const away = guide ? flat(kid(c), guide.position) : 99;
  if (away > 14) c.counters['one/lost'] = 1; else if (away < 7) delete c.counters['one/lost'];
  return !leg ? waits(0) : c.counters['one/lost'] ? kid(c) : leg.at;
}
export function missing(c: C) {
  const t = since(c, 'one');
  if (mark(c, 'one')) {
    for (const id of eight) if (id === ONE) c.act({ person: id, to: NOOK, pace: 'run' }); else gather(c, id);
  }
  // They have it open again, and walk in as if it were theirs. Nobody goes back along the corridor.
  if (t > GIVES && mark(c, 'one/gives')) { cue(c, 'one/gives'); for (const [herd, z] of [['van', 121], ['host2', 125]] as const) c.act({ herd, way: [[598.2, -36.1, 152], [598.2, -36.1, z]], pace: 1.7, width: 1.2 }); }
  column(c);
  // A friend's word or a hand on her arm ends the order. She turns round and goes on.
  const she = c.person(ONE), lost = !found(c) && !!she && she.mode !== 'carry' && flat(she.position, NOOK) >= 2;
  // placed: after half a minute, and only while no player sees the place she leaves nor the one she comes to.
  if (lost && t > LATE && unseen(c, ...she.position) && unseen(c, ...NOOK)) { c.act({ person: ONE, mode: 'wait' }); she.position = [...NOOK]; }
  else if (lost && t > 1 && c.tick % 60 === 0 && !host(c).s.errands[ONE]) c.act({ person: ONE, to: NOOK, pace: 'run' });
  const child = kid(c), them = found(c) && breath(c) ? [child] : [];
  for (const id of ['cross', 'look0', 'look1']) watch(c, id, 'one/seen/' + id, them, () => true, 'pool');
  const near = up(c).find((p) => flat(p.position, child) < 2.6);
  if (near && t > 2 && (t > LATE || flat(child, NOOK) < 2) && mark(c, 'one/found')) { cue(c, 'one/found'); c.act(lines.inhaler); }
  on(c, 'locker', found(c) && !c.used('locker'));
  if (c.used('locker') && mark(c, 'one/locker')) cue(c, 'one/locker');
  // Whoever has it in his hand, not whoever sits with her. If he is down, it lies there and anybody has brought it.
  const has = up(c).find((p) => p.id === c.usedBy('locker')), brought = has ? flat(has.position, child) < 2.6 : !!near;
  if (brought && c.used('locker') && mark(c, 'one/runs')) { cue(c, 'one/breathes'); c.act(lines.breathes); }
  if (!breath(c)) return;
  // With whoever is nearest. Somebody who goes down does not take her along.
  const lead = nearest(c, child);
  if (c.tick % 30 === 0 && lead && c.counters['one/with'] !== lead.id) { c.counters['one/with'] = lead.id; c.act({ person: ONE, mode: 'follow', player: lead.id }); }
}
/** She is through the gate. Or it has taken so long that she has found the way herself. */
/** Nobody has gone for her for so long: then she comes by herself. */
const ALONE = 110;
export const returned = (c: C) => (!found(c) && since(c, 'one') > ALONE) || (breath(c) && kid(c)[2] < 105 && up(c).some((p) => p.position[2] < 106)) || since(c, 'one/runs') > 70;
