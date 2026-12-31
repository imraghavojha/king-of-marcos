// Everybody alive is somewhere, and that is a number.
//
// One NaN was enough (mission 10, 25 December: ten runners who changed cells). The finder does not see such a man, because every comparison with him is false,
// and for the same reason no quick reject of the walls works on him any more: the game crawls and never ends. So the gate looks after every step, and the
// first man without a place ends the game with his name and the act.
//
// Not looked at: the people of the stage, whom only the picture moves.
import { Session } from '../../src/lab/session.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { actOf } from '../../src/lab/adapter.ts';

/** The first living soldier, player, companion or vehicle with a coordinate that is not a finite number. */
export function nowhere(s: Session['game']['s']): string | undefined {
  const lost = (...at: number[]) => !at.every(Number.isFinite), a = s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && lost(v.x[i], v.y[i], v.z[i], v.yaw[i])) return `${a.groups[a.group[i]] ?? '?'}/${UNITS[v.unit[i]]}, soldier ${v.id[i]}, is at ${v.x[i]} ${v.y[i]} ${v.z[i]}, yaw ${v.yaw[i]}`;
  for (const p of s.players) if (p.health > 0 && lost(...p.position)) return `player ${p.character} is at ${p.position.join(' ')}`;
  for (const p of s.people) if (lost(...p.position)) return `${p.id}, a ${p.kind}, is at ${p.position.join(' ')}`;
  for (const c of s.vehicles) if (lost(...c.position)) return `${c.kind} ${c.id} is at ${c.position.join(' ')}`;
}

/** Since src/sim/finite.ts the game itself puts such a man back where he stood, in the same step, and says so once. That is a net and no cure, so it ends the game here as well. */
function putBack(s: Session['game']['s'], since: number): string | undefined {
  const a = s.army, v = a.view;
  for (const [key, at] of Object.entries(s.counters)) {
    const [net, kind, id] = key.split('/');
    if (net !== 'broken' || id === undefined || kind === 'piece' || at < since) continue;
    if (kind !== 'soldier') return `${kind} ${id} was nowhere and has been put back`;
    const i = v.id.indexOf(Number(id));
    if (i >= 0 && i < v.count && a.hp[i] > 0) return `${a.groups[a.group[i]] ?? '?'}/${UNITS[v.unit[i]]}, soldier ${id}, was nowhere and has been put back`;
  }
}

/** Plays what `run` plays and ends the game at the first step after which somebody is nowhere. The finder itself stays as it is: all counts are made with one file. */
export async function placed<T>(run: () => Promise<T>): Promise<T> {
  const step = Session.prototype.step;
  Session.prototype.step = function (this: Session, ...given: Parameters<typeof step>) {
    const since = this.game.s.time, out = step.apply(this, given), who = nowhere(this.game.s) ?? putBack(this.game.s, since);
    if (who) throw new Error(`act ${actOf(out.snapshot) || 'none'}, step ${this.tick}: ${who}`);
    return out;
  };
  try { return await run(); } finally { Session.prototype.step = step; }
}
