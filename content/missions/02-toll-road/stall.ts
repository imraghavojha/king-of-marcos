import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { UNDERPASS } from './places.ts';

// The gate lies in the road, two cars drive through it, and the first one dies in the opening. Its battery had lit the sign for two nights.
// The other one stands behind it and cannot pass. So: push. By hand, faster with more hands, or with the bumper of whatever has one.
type C = MissionContext;
/** Just past the fallen leaves, and where the road has begun to fall and it rolls by itself. */
const FROM = 2553.2, TO = 2585.5, LANE = UNDERPASS, LONG = TO - FROM;
/** Where one waits for them: beside the opening, and not in front of the bumper. */
export const BESIDE: Vec3 = [2560, -31.1, -407];
/** By hand and alone, in seconds. */
const PUSH = 34;
const DEAD = 92, EAST = -Math.PI / 2;
export const props = [{ id: 'stall/push', at: [FROM - 2.9, -29.9, LANE] as Vec3, via: 'use' as const, radius: 2.6, work: PUSH, actions: [] as Action[] }];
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
  let theirs = c.work('stall/push') > (n['stall/was'] ?? 0);
  n['stall/was'] = c.work('stall/push');
  // With a bumper. It keeps its distance, and whoever drives feels that there is something in front of him.
  for (const t of g.s.vehicles) {
    const gap = v.position[0] - t.position[0], driver = t.occupants[0];
    if (t === v || !t.health || driver === undefined || Math.abs(t.position[2] - v.position[2]) > 2 || gap < 3 || gap > 6.4) continue;
    const { frame } = g.s.kit[g.playerIndex(driver)];
    if (frame.moveY < 0.2) continue;
    n['stall/more'] = (n['stall/more'] ?? 0) + Math.min(3.2 / 30, 6.4 - gap);
    theirs = true;
    t.speed = Math.min(t.speed, 3.2);
    if (mark(c, 'said/bumper')) c.act(lines.stallBumper);
  }
  // Nobody pushes: Walt gets out. He is sixty-three.
  if (theirs || n['stall/last'] === undefined) n['stall/last'] = c.tick;
  if (since(c, 'stall/last') > (n['said/waltPushes'] === undefined ? 14 : 4)) {
    n['stall/more'] = (n['stall/more'] ?? 0) + 0.55 / 30;
    if (mark(c, 'said/waltPushes')) { c.act({ signal: 'stall/walt' }); c.act(lines.stallWalt); }
  }
  // It takes too long, and there are eight people under those blankets.
  if (since(c, 'stall/at') > 26) {
    n['stall/more'] = (n['stall/more'] ?? 0) + 0.7 / 30;
    if (mark(c, 'stall/all')) { c.act({ signal: 'stall/all' }); c.act(lines.stallAll); }
  }
  const k = pushed(c), x = n['stall/x'] + (TO - n['stall/x']) * k, z = n['stall/z'] + (LANE - n['stall/z']) * Math.min(1, k * 6);
  v.position = [x, g.world.groundHeight(x, z, v.position[1] + 0.8), z];
  v.yaw = EAST;
  v.rotation = [0, Math.sin(EAST / 2), 0, Math.cos(EAST / 2)];
  v.speed = 0;
  v.velocity = [0, 0, 0];
  prop.position = [x - 2.9, v.position[1] + 1.2, z];
  // Not over Ines or Walt, who may have spoken just now.
  const quiet = (key: string, s: number) => n[key] === undefined || since(c, key) > s;
  if (k > 0.5 && k < 0.92 && quiet('stall/all', 4) && quiet('said/waltPushes', 3.8) && mark(c, 'said/rolling')) c.act(lines.stallRolls);
  if (k >= 1 || c.used('stall/push')) { starts(c); c.act(lines.stallStarts); }
}
