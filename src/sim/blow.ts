import { TICK_RATE } from '../shared/constants.ts';
import type { Blow } from '../shared/blow.ts';
import type { Vec3 } from '../shared/types.ts';
import type { Game } from './index.ts';

/** What a mission says that comes down, and is no piece. Known to everybody from this tick on, like the fall of a piece. */
export function announce(g: Game, at: Vec3, { in: seconds, radius, force, out, kind = 'above', far, speed }: { in: number; radius: number; force: number; out?: Vec3; kind?: Blow['kind']; far?: number; speed?: number }) {
  const c = g.world.course, now = g.s.time;
  if (!c) throw new Error('A blow needs a course, if only an empty one: course: {}');
  const calls = (c.state.calls ?? []).filter((o) => o.hit > now - 900), n = calls.filter((o) => o.from === now).length;
  c.state.calls = [...calls, { id: 1e6 + now * 8 + n, from: now, hit: now + Math.max(1, Math.round(seconds * TICK_RATE)), at: [...at] as Vec3, out: out ?? [at[0], at[1] + 12, at[2]], radius, force, kind, ...(far !== undefined && { far }), ...(speed !== undefined && { speed }) }];
}
