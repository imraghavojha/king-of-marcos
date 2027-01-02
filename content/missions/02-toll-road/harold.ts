import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { guardOf } from '../../../src/sim/pressure.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { areas } from './places.ts';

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

/** The strip along the far wall, with its window: thirteen metres from the middle of the room, and in the house all the same. Whoever stood there was sent round the house to the door, and they stopped talking. */
const farWall = ([x, y, z]: Vec3) => x > 2363 && x < 2370 && z > -364.5 && z < -353 && Math.abs(y - areas.dining.center[1]) < 2.5;
const off = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[2] - q[2]);
/** Somebody is near enough to them. */
export const hears = (c: C) => !!(c.near('bar', 6) || c.near('dining', 12) || c.near(WALKIN, 3)) || c.players.some((p) => p.health > 0 && farWall(p.position));
/** The same for one of them. */
const listens = (at: Vec3) => off(at, areas.bar.center) < 6 || off(at, areas.dining.center) < 12 || off(at, WALKIN) < 3 || farWall(at);
/** Pause the conversation while the last listener is away, including
 * the delay before Rosa knocks for them. The bar itself stays lifted. */
export function listening(c: C) {
  const n = c.counters, elapsed = c.tick - (n['diner/last'] ?? c.tick);
  n['diner/last'] = c.tick;
  if (hears(c)) return true;
  for (const key of ['door/asks', 'harold/at', 'harold/asked', 'harold/knocked'])
    if (n[key] !== undefined) n[key] += elapsed;
  return false;
}

/** Seconds after his own last shot or blow in which he is fighting and not listening. */
const FIGHTS = 3;
/**
 * They ask through a shut door, and he has to stand still before it, with his back to the car park: he was shot from a hundred to fourteen meanwhile. Whoever listens is left alone by those behind him until
 * somebody has knocked at Harold's door, Rosa if nobody else does: their lines wait for each other, and what the goal says then is on the screen some twenty seconds after it is set. Whoever shoots or strikes is in a fight like anywhere else.
 */
export function spared(c: C) {
  if (c.id !== 'strip' || c.counters['door/asks'] === undefined || since(c, 'harold/knocked') > 2) return;
  const g = host(c);
  for (const [i, p] of g.s.players.entries()) {
    const k = g.s.kit[i], last = Math.max(k.fireTick, k.meleeTick);
    if (!(p.health > 0) || p.vehicle !== null || (last >= 0 && g.s.time - last < FIGHTS * 30) || !listens(p.position)) continue;
    const guard = guardOf(g, p), until = g.s.time + 20;
    guard.shot = Math.max(guard.shot, until);
    guard.strike = Math.max(guard.strike, until);
    guard.grab = Math.max(guard.grab, until);
    guard.shove = Math.max(guard.shove, until);
  }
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
export const everybody = (c: C) => c.counters.freed !== undefined && c.counters['harold/out'] !== undefined;
