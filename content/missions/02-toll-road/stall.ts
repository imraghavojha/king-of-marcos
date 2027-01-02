import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { Button, type Vec3 } from '../../../src/shared/types.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { UNDERPASS } from './places.ts';

// The gate lies in the road, two cars drive through it, and the first one dies in the opening. Its battery had lit the sign for two nights.
// The other one stands behind it and cannot pass. So: push. By hand, faster with more hands, or with the bumper of whatever has one.
type C = MissionContext;
/** Just past the fallen leaves, and where the road has begun to fall and it rolls by itself. */
const FROM = 2553.2, TO = 2577, LANE = UNDERPASS, LONG = TO - FROM;
/** Where one waits for them: beside the opening, and not in front of the bumper. */
export const BESIDE: Vec3 = [2560, -31.1, -407];
/** By hand, in seconds, for one who has the others beside him. */
const PUSH = 13;
const DEAD = 92, EAST = -Math.PI / 2;
export const props = [{ id: 'stall/push', at: [FROM - 2.9, -29.9, LANE] as Vec3, via: 'use' as const, radius: 2.6, work: PUSH, says: 'Hold: push', actions: [] as Action[] }];
export const closed: Action[] = [{ setProp: 'stall/push', active: false }];

export const stalled = (c: C) => c.counters['stall/at'] !== undefined && c.counters['stall/over'] === undefined;
export const rolls = (c: C) => since(c, 'stall/over');
/** The car as long as it comes, its back as soon as it stands. */
export const stallBeacon = (c: C): Vec3 => (stalled(c) ? c.prop('stall/push')!.position : BESIDE);
/** How far it has come, 0 to 1. */
export const pushed = (c: C) => Math.min(1, c.work('stall/push') + (c.counters['stall/more'] ?? 0) / LONG);

function starts(c: C) {
  if (!mark(c, 'stall/over')) return;
  for (const id of ['one', 'two']) { const v = c.vehicle(id); if (v?.held === DEAD) delete v.held; }
  for (const t of host(c).s.tanks) delete t.shut;
  c.act({ setProp: 'stall/push', active: false });
  c.act({ signal: 'stall/starts' });
}
/** Where his hands are on it, metres behind the middle of the thing to push, and how fast he goes there, m/s. */
const HANDS = 0.66, GOES = 3.4;
/**
 * Whoever holds the key goes up to the bumper and stays at it while it rolls. By himself he walks only over an even floor, and here lies the gate: he stood on it with his hands empty and the car rolled
 * away from him. His own stick still counts more: whoever pulls it goes where he wants.
 */
function walksAlong(c: C) {
  const g = host(c), prop = g.mission.props!.findIndex((p) => p.id === 'stall/push'), at = g.s.props[prop].position;
  for (const [i, p] of g.s.players.entries()) {
    const { frame, grip } = g.s.kit[i];
    if (!Array.isArray(grip) || grip[0] !== 'prop' || grip[1] !== prop || !(frame.buttons & Button.use) || Math.hypot(frame.moveX, frame.moveY) > 0.1) continue;
    if (!(p.health > 0) || p.stance !== 'stand' || p.vehicle !== null || p.boards || p.stunt || p.floored || p.carrying) continue;
    // Each at his own place along it.
    const X = at[0] - HANDS - p.position[0], Z = at[2] + (g.s.players.length > 1 ? [-0.35, 0.35, -1.05, 1.05][i % 4] : 0) - p.position[2], d = Math.hypot(X, Z), fast = Math.min(GOES, d * 6) / (d || 1);
    // Once he is there he goes as fast as it rolls.
    const x = Math.min(GOES, X * fast + (d < 0.8 ? LONG / PUSH : 0)) - p.velocity[0], z = Z * fast - p.velocity[2], much = Math.hypot(x, z), part = Math.min(1, 1.2 / (much || 1));
    if (much > 0.15) c.act({ throw: [x * part, 0, z * part], player: p.id, near: [...p.position], radius: 1.5, stands: true, now: true });
  }
}
/** Lives in every act. Outside its own somebody has got it going. */
export function stall(c: C) {
  const n = c.counters, v = c.vehicle('one');
  if (n['stall/over'] !== undefined) return;
  if (c.id !== 'stall') { if (stalled(c)) starts(c); return; }
  if (!v?.health) return starts(c);
  if (!stalled(c)) {
    // In the opening, or wherever in front of it something holds it up.
    const caught = v.position[0] > FROM - 19 && since(c, 'stuck/one') > 1.5;
    if (v.position[0] < FROM - 1 && !caught) { if (c.elapsed > 60) starts(c); return; }
    // Somebody who drove it himself was through before it noticed.
    if (v.position[0] > TO - 14 || Math.abs(v.position[2] - LANE) > 6) return starts(c);
    mark(c, 'stall/at');
    n['stall/x'] = v.position[0];
    n['stall/z'] = v.position[2];
    delete v.route;
    v.held = DEAD;
    c.act({ setProp: 'stall/push', active: true });
    for (const p of c.players) if (p.vehicle === v.id) exit(host(c), p);
    c.act({ signal: 'stall/dies' });
    c.act(lines.stallDies);
  }
  // Rosa is at the wheel behind him, and gives it to nobody now.
  const two = c.vehicle('two');
  if (two && two.held === undefined && Math.abs(two.speed) < 0.5 && !two.occupants.length) two.held = DEAD;
  const g = host(c), prop = c.prop('stall/push')!;
  // Whoever took the gas along has two bottles on the car that all of them have to stand behind. One stray round of their own and all who pushed lay there, and after
  // every new start again. Until it runs a bullet does nothing to them.
  for (const t of g.s.tanks) if (t.on === v.id || (two && t.on === two.id)) t.shut = true;
  walksAlong(c);
  let theirs = c.work('stall/push') > (n['stall/was'] ?? 0);
  n['stall/was'] = c.work('stall/push');
  // With a bumper. It touches, and whoever drives feels that there is something in front of him.
  for (const t of g.s.vehicles) {
    const gap = v.position[0] - t.position[0], close = outline[v.kind].back + outline[t.kind].front + 0.15, driver = t.occupants[0];
    if (t === v || !t.health || driver === undefined || Math.abs(t.position[2] - v.position[2]) > 2 || gap < 3 || gap > close + 0.35) continue;
    const { frame } = g.s.kit[g.playerIndex(driver)];
    if (frame.moveY < 0.2) continue;
    n['stall/more'] = (n['stall/more'] ?? 0) + Math.min(3.2 / 30, Math.max(0, close + 0.1 - gap));
    theirs = true;
    t.speed = Math.min(t.speed, 3.2);
    if (mark(c, 'said/bumper')) c.act(lines.stallBumper);
  }
  // The doors open, and those who can stand push. So one sees what there is to do, and where there is room for one more. By themselves it takes them twenty-five seconds.
  if (since(c, 'stall/at') > 1.6 && mark(c, 'stall/all')) c.act({ signal: 'stall/all' });
  if (since(c, 'stall/at') > 4) n['stall/more'] = (n['stall/more'] ?? 0) + (theirs ? 0.35 : 1.1) / 30;
  const k = pushed(c), x = n['stall/x'] + (TO - n['stall/x']) * k, z = n['stall/z'] + (LANE - n['stall/z']) * Math.min(1, k * 6);
  v.position = [x, g.world.groundHeight(x, z, v.position[1] + 0.8), z];
  v.yaw = EAST;
  v.rotation = [0, Math.sin(EAST / 2), 0, Math.cos(EAST / 2)];
  v.speed = 0;
  v.velocity = [0, 0, 0];
  prop.position = [x - 2.9, v.position[1] + 1.2, z];
  if (k > 0.5 && k < 0.92 && mark(c, 'said/rolling')) c.act(lines.stallRolls);
  if (k >= 1 || c.used('stall/push')) { starts(c); c.act(lines.stallStarts); }
}
