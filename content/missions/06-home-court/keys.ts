import type { Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from './host.ts';
import { calm, cue, move, on, pressed, squad, violence, type C } from './small.ts';
import { areas } from './places.ts';
import { BARS } from './life.ts';
import { lines } from './lines.ts';

// Eight people, four pens, one ring of keys, and it hangs on the belt of a man who is learning to tie his shoes. While he kneels at the
// bars somebody can take it off him, and then he has no idea until he needs it. Or he is woken, and then it has to be taken from him.
export const have = (c: C) => c.counters['keys/have'] !== undefined;
/** After so long on his feet he throws them down and runs: a chase after one man round a hall full of others is no goal. */
const KEEPS = 40;
/** Everybody at the table and on the towers gets up. */
export function wake(c: C) {
  if (!mark(c, 'wake')) return;
  c.act({ group: 'towers', pose: 'join' });
  c.act({ group: 'mess', pose: 'join' });
}
/** Loud in the hall, or one of theirs is up already: from then on it is loud. */
export function loud(c: C) {
  if (c.counters.wake !== undefined) return;
  const up = ['mess', 'towers'].some((id) => { const q = squad(c, id); return !!q?.awake; });
  if (up || violence(c, areas.court.center, 36)) wake(c);
}
export function keys(c: C) {
  const k = c.counters, { army } = host(c).s, v = army.view, man = calm(c, 'jailer'), q = squad(c, 'jailer');
  if (have(c)) return on(c, 'keys', false);
  if (pressed(c, 'keys')) {
    mark(c, 'keys/have');
    cue(c, 'keys/have');
    c.act(man && k['shoe/at'] === undefined ? lines.took : lines.keys);
    return on(c, 'keys', false);
  }
  const kneels = since(c, 'laces/at'), alive = !!q && army.hp[q.first] > 0;
  if (q && alive) { k['keys/x'] = v.x[q.first]; k['keys/y'] = v.y[q.first]; k['keys/z'] = v.z[q.first]; }
  const at: Vec3 = [k['keys/x'] ?? BARS[0], (k['keys/y'] ?? BARS[1]) + (alive ? 0.9 : 0.15), k['keys/z'] ?? BARS[2]];
  if (alive && !man && mark(c, 'keys/awake')) cue(c, 'keys/rattle');
  if (alive && since(c, 'keys/awake') > KEEPS && mark(c, 'keys/thrown')) { cue(c, 'keys/thrown'); c.act({ group: 'jailer', pose: 'flee' }); k['keys/tx'] = at[0]; k['keys/ty'] = at[1] - 0.75; k['keys/tz'] = at[2]; }
  const thrown = k['keys/thrown'] !== undefined;
  if (c.tick % 5 === 0) move(c, 'keys', thrown ? [k['keys/tx'], k['keys/ty'], k['keys/tz']] : at);
  on(c, 'keys', thrown || !alive || (!!man && ((kneels > 1 && kneels < 12) || since(c, 'shoe/at') > 1)));
}
