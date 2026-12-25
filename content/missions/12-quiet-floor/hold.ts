import type { MissionContext, Prop } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { many } from '../nearer.ts';

// The alarmed door. Men were always sent for, but the engine set them down forty metres off, and they went round the whole building:
// the door was open before they came. So they have three ways in of their own, out of sight and eight seconds away. One is stopped with a
// table for a while, the readers hold another if they are with you, and at last the fire that comes down the stair takes one away for good.
type C = MissionContext;
interface Way { id: string; /** Out of sight, the first that nobody sees. */ from: Vec3[]; /** What one pushes into it, and where. */ bar?: Vec3; /** With three and four: at the doors themselves, two or three seconds nearer. */ near: Vec3[] }
export const WAYS: Way[] = [
  { id: 'west', from: [[-441, 3.18, 70], [-442, 3.18, 80], [-444, 3.18, 62]], bar: [-430.5, 3.18, 59.5], near: [[-433.5, 3, 63.5], [-433.5, 3.1, 57.5], [-436.5, 3, 63.5]] },
  { id: 'east', from: [[-388, 3.18, 74], [-387, 3.18, 88], [-385, 3.18, 64]], bar: [-398, 3.18, 60.5], near: [[-392.5, 3.18, 69.5], [-389.5, 3.18, 68.5], [-392.5, 3.18, 73.5]] },
  { id: 'stair', from: [[-421, 3.18, 91], [-412, 3.18, 91], [-424, 3.18, 86]], near: [[-419.5, 3.18, 80.5], [-424.5, 3.18, 79.5]] },
];
export const barProps: Prop[] = WAYS.flatMap(({ id, bar }) => (bar ? [{ id: 'bar/' + id, at: bar, via: 'use' as const, radius: 2.2, work: 1.6, actions: [] }] : []));
/** Seconds after the push, and by which way. The last ones are on their way when the lock lets go. */
const COMES: [at: number, way: number][] = [[3, 0], [13, 1], [23, 2], [33, 0], [42, 1], [51, 2], [58, 0], [65, 1]];
/** With three and four: the same eight, two and two. The second comes from another side eight seconds after the first, and then there is a pause. */
const PAIRS = [3, 11, 25, 33, 44, 52, 58, 65];
/** Seconds that a table lasts, and that four people who have read aloud for a week can hold a door. */
const LASTS = 17, READERS = 24,
  /** From here on nobody comes down the stair any more. */
  BURNS = 46;
const MEN: UnitId[] = ['levy', 'manAtArms', 'spearman', 'levy', 'crossbowman', 'lantern'];

/** Is this way shut just now? */
function shut(c: C, k: number) {
  const { counters } = c, { id, bar } = WAYS[k];
  if (id === 'stair') return since(c, 'pushed') > BURNS;
  if (bar && counters['bar/' + id] !== undefined && since(c, 'bar/' + id) < LASTS) return true;
  return id === 'east' && counters.readers !== undefined && since(c, 'pushed') < READERS;
}
export function hold(c: C) {
  const { counters } = c, g = host(c), t = since(c, 'pushed'), crew = c.players.length;
  if (t < 0 || counters['door/open'] !== undefined) return;
  if (mark(c, 'bars')) for (const p of barProps) c.act({ setProp: p.id, active: true });
  for (const { id, bar } of WAYS) {
    if (bar && c.used('bar/' + id) && mark(c, 'bar/' + id)) c.act({ signal: `bar/${id}/stands` });
    if (bar && since(c, 'bar/' + id) >= LASTS && mark(c, `bar/${id}/broken`)) c.act({ signal: `bar/${id}/breaks` });
  }
  if (counters.readers !== undefined && mark(c, 'hold/readers')) c.act({ signal: 'readers/hold' });
  if (counters['hold/readers'] !== undefined && t > READERS && mark(c, 'hold/readers/over')) c.act({ signal: 'readers/gives' });
  if (t > BURNS) {
    if (mark(c, 'hold/fire')) c.act({ signal: 'hold/fire' });
    if (c.tick % 30 === 0 && g.s.fires.length < 36) g.s.fires.push({ position: [-420 + ((c.tick / 30) % 3) * 2, 3.18, 87], radius: 1.6, ticks: 200 });
  }
  COMES.forEach(([then, k], n) => {
    const at = many(c) ? PAIRS[n] : then;
    if (t < at || counters['hold/' + n] !== undefined) return;
    // A way that is shut is not given up. They wait behind it, and one hears them. The others are sent by the other way, a little later.
    let way = k;
    if (shut(c, k)) {
      if (mark(c, `hold/${n}/knocks`)) c.act({ signal: `hold/${WAYS[k].id}/knocks` });
      way = WAYS.findIndex((_, j) => !shut(c, j));
      if (t < at + 5 || way < 0) return;
    }
    const alive = c.alive('column'), room = 7 + 4 * (crew - 1) - alive, count = Math.min(room, 2 + crew - (n ? 0 : 1) + (n > 4 ? 1 : 0));
    if (count < 1) return;
    const from = [...(many(c) ? WAYS[way].near : []), ...WAYS[way].from].find((p) => hidden(g, p[0], p[1], p[2]));
    // Somebody looks into every corner of it. A moment later he does not.
    if (!from) return;
    mark(c, 'hold/' + n);
    c.act({ signal: `hold/${WAYS[way].id}/comes` });
    for (let i = 0; i < count; i++) c.act({ spawn: { unit: MEN[(n + i) % MEN.length], at: [from[0] + (i % 2) * 1.3, from[1], from[2] + (i >> 1) * 1.4], group: 'column', fixed: true, contingent: 'lantern' } });
  });
}
