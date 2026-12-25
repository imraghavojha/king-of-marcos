import type { Act, MissionContext } from '../../../src/sim/mission.ts';
import { host } from '../06-home-court/host.ts';

// One voice at a time. The client hands out the turns (src/client/core/turns.ts), and whatever has to wait too long there is never said. So the
// mission asks first: what is only said by the way waits for silence, and what has had its moment by then is left out. What somebody cannot go
// on without has `must` in lines.ts and waits for nobody.
type C = MissionContext;
/** Seconds a sentence takes to be said, or to be read. The same as in turns.ts. */
export const takes = (text: string) => Math.max(0.45 + 0.044 * text.length + 0.07 * (text.match(/[.!?…]/g)?.length ?? 0), 0.33 + text.length / 17);
/** Seconds nobody has said anything. Below zero: so long somebody is still talking. */
export const hushed = (c: C) => (c.tick - (c.counters['voice/until'] ?? -300)) / 30;
export const calm = (c: C, seconds = 0.4) => hushed(c) >= seconds;
/** Seconds of silence before anybody is reminded of what there is to do. */
const LULL = 3;
/** Last in every tick: who has said something in it, the mission or the friends. While somebody talks no friend begins of his own accord. */
function ears(c: C) {
  const { events, s } = host(c), n = c.counters;
  for (const e of events) if (e.type === 'line') n['voice/until'] = Math.max(c.tick, n['voice/until'] ?? 0) + Math.round(takes(e.id) * 30);
  if ((n['voice/until'] ?? 0) > c.tick) s.acts.crew.spoke = c.tick;
}
/** Every act listens like that, and nobody is reminded of anything while somebody talks to him. */
export const voiced = (acts: Act[]): Act[] => acts.map((act) => ({
  ...act,
  beats: [...(act.beats ?? []), { id: 'ears', once: false, when: (c: C) => (ears(c), false), actions: [] }],
  ...(act.nudge && { nudge: (c: C) => (calm(c, LULL) ? act.nudge!(c) : undefined) }),
}));
