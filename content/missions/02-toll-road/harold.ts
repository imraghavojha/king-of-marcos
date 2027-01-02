import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// Eleven people have paid, and ten stand in the dining room. Harold has worked here for thirty-one years. He sits in the walk-in with the buns.
// Somebody knocks. If nobody does, Rosa does. He comes out in any case: he only wants to be asked.
type C = MissionContext;
/** In the back corner of the kitchen. */
export const WALKIN: Vec3 = [2370.6, -28.1, -353.8];
export const props = [{ id: 'harold/knock', at: [WALKIN[0] + 0.6, WALKIN[1] + 1.2, WALKIN[2] - 0.6] as Vec3, via: 'use' as const, radius: 2.4, says: 'Knock', actions: [] as Action[] }];
export const closed: Action[] = [{ setProp: 'harold/knock', active: false }];

const TELLS = [[4.2, lines.haroldTen], [7.4, lines.haroldWhere]] as const;
const TALKS = [[0.4, lines.haroldTaken], [2.8, lines.haroldLeaving], [6, lines.haroldBuns], [9, lines.haroldNo], [11, lines.haroldCarries]] as const;
/** From the moment they let somebody in. */
const ASKED = 9.4, ALONE = 15, OUT = 13.6;

/** Pause the conversation while the last listener is away, including
 * the delay before Rosa knocks for them. The bar itself stays lifted. */
export function listening(c: C) {
  const n = c.counters, elapsed = c.tick - (n['diner/last'] ?? c.tick);
  n['diner/last'] = c.tick;
  if (c.near('bar', 6) || c.near('dining', 12) || c.near(WALKIN, 3)) return true;
  for (const key of ['door/asks', 'harold/at', 'harold/asked', 'harold/knocked'])
    if (n[key] !== undefined) n[key] += elapsed;
  return false;
}

/** Only in its own act: whoever has let them out from elsewhere finds him among the others. */
export function harold(c: C) {
  const n = c.counters;
  if (c.id !== 'strip' || n.freed === undefined || n['harold/out'] !== undefined || !listening(c)) return;
  mark(c, 'harold/at');
  TELLS.forEach(([at, line], k) => { if (since(c, 'harold/at') >= at && mark(c, 'harold/tells/' + k)) c.act(line); });
  if (since(c, 'harold/at') < ASKED) return;
  if (mark(c, 'harold/asked')) { c.act({ setProp: 'harold/knock', active: true }); c.act({ signal: 'harold/asked' }); }
  if (n['harold/knocked'] === undefined) {
    if (!c.used('harold/knock') && since(c, 'harold/asked') < ALONE) return;
    mark(c, 'harold/knocked');
    c.act({ setProp: 'harold/knock', active: false });
    c.act({ signal: 'harold/knocked' });
  }
  TALKS.forEach(([at, line], k) => { if (since(c, 'harold/knocked') >= at && mark(c, 'harold/talks/' + k)) c.act(line); });
  if (since(c, 'harold/knocked') >= OUT && mark(c, 'harold/out')) c.act({ signal: 'harold/out' });
}
export const haroldWaits = (c: C) => c.id === 'strip' && c.counters['harold/asked'] !== undefined && c.counters['harold/knocked'] === undefined;
export const everybody = (c: C) => c.counters.freed !== undefined && c.counters['harold/out'] !== undefined;
