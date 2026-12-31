import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { hidden } from '../../../src/sim/director.ts';
import { kickAway } from '../../../src/sim/kick.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim as A, unit as U } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { edge } from './bridge.ts';
import { coach } from './crowd.ts';
import { lines } from './lines.ts';

// The drive home. A player has the wheel, eighteen people sit behind him, and the first thing in the road is the tower. What happens
// beside the bus is here. How it drives belongs to the engine, and the wreck itself is drawn and pushed aside in src/client/stage/siege.
type C = MissionContext;
/** Where the way goes through the middle of the wreck. */
export const WRECK: Vec3 = edge(27, 12, 13);
/** Shaking and noise as the bus goes in. It stands in nobody's way. */
export const jolt: Piece = { id: 'jolt', at: [WRECK[0], WRECK[1] + 0.8, WRECK[2]], blocks: [], keys: [{ t: 0.1 }], cues: [{ t: 0.03, what: 'break', energy: 0.7, dust: 0.5 }] };
/** Those who came to look at what is left of their tower. They stand in the road. */
export const GAWKERS: [at: Vec3, yaw: number][] = [[[-617.6, 12.2, -75.6], -2.5], [[-620.4, 11.7, -79.4], -2.4], [[-622.8, 11.3, -80.4], -2.7], [[-626.2, 10.9, -86.8], -2.4], [[-629.8, 10.5, -88.6], -2.3], [[-634.4, 10.3, -94.2], -2]];
const { front: LONG, wide: WIDE } = outline.bus;

/** The bus while somebody of the crew sits at its wheel. */
const driven = (c: C) => { const bus = coach(c); return bus?.occupants.length ? bus : undefined; };
/** Metres of a place in front of the bus's middle, and to its right. */
const seen = (bus: { position: Vec3; yaw: number }, x: number, z: number): [ahead: number, side: number] => {
  const dx = -Math.sin(bus.yaw), dz = -Math.cos(bus.yaw), u = x - bus.position[0], v = z - bus.position[2];
  return [u * dx + v * dz, -u * dz + v * dx];
};
/** They stand by the road before anybody drives along it: after the tower has gone down each comes where nobody looks, and whoever is still missing when the bus sets off comes then. */
export function gawk(c: C) {
  const goes = c.id === 'out' && (driven(c)?.speed ?? 0) > 1.5;
  if (!goes && ((c.id === 'tower' && c.counters['tower/down'] === undefined) || c.tick % 5)) return;
  const g = host(c), units = ['levy', 'engineer', 'levy', 'manAtArms', 'levy', 'engineer'] as const;
  GAWKERS.forEach(([[x, near, z], yaw], i) => {
    const y = g.world.groundHeight(x, z, near + 0.8);
    if (c.counters['gawk/' + i] !== undefined || (!goes && !(hidden(g, x, y, z) && c.players.every((p) => Math.hypot(p.position[0] - x, p.position[2] - z) > 30)))) return;
    mark(c, 'gawk/' + i);
    c.act({ spawn: { unit: units[i], at: [x, y, z], yaw, count: 1, fixed: true, group: 'gawkers', contingent: 'guild', pose: 'spectate', wakes: 'hurt' } });
  });
}
/** Nobody stands still in front of a bus. Some look up later than others, and one or two too late. */
function jumps(c: C, bus: { position: Vec3; yaw: number; speed: number }) {
  if (bus.speed < 4) return;
  const { army } = host(c).s, v = army.view, dx = -Math.sin(bus.yaw), dz = -Math.cos(bus.yaw);
  for (let i = 0; i < v.count; i++) {
    if (!(army.hp[i] > 0) || v.engine[i] || army.boss[i] || army.stun[i] || army.vy[i] || Math.abs(v.y[i] - bus.position[1]) > 2) continue;
    const [ahead, side] = seen(bus, v.x[i], v.z[i]);
    // The pike is there for exactly this.
    if (ahead < LONG || ahead > LONG + bus.speed * (0.45 + (v.look[i] % 5) * 0.12) || Math.abs(side) > WIDE + 0.8 || (v.unit[i] === U.spearman && !v.pose[i])) continue;
    const key = 'jump/' + v.id[i];
    if (!mark(c, key)) continue;
    const way = Math.abs(side) < 0.2 ? (v.look[i] & 1 ? 1 : -1) : Math.sign(side);
    if (v.pose[i]) pose(host(c), i, 'join');
    army.stun[i] = 15;
    army.vx[i] = -dz * way * 11 + dx * 2;
    army.vz[i] = dx * way * 11 + dz * 2;
    army.vy[i] = 1.6;
    v.yaw[i] = Math.atan2(-army.vx[i], -army.vz[i]);
    c.act({ signal: 'bus/jump' });
  }
}

// ---- The one at the door
/** Outside, on the right, behind the front wheel: where the door is. */
const HOLD: Vec3 = [WIDE + 0.32, 0.5, -3.4], CLINGS = 11, LEAPS = 0.6;
const slot = (c: C) => { const id = c.counters['door/id'], v = host(c).s.army.view; if (id === undefined) return -1; for (let i = 0; i < v.count; i++) if (v.id[i] === id) return i; return -1; };
export const clinging = (c: C) => c.counters['door/on'] !== undefined && c.counters['door/off'] === undefined;
/** One of those who jumped aside has found something to hold on to. He goes when it brakes hard, when he is hurt, or when his arms do. */
function door(c: C, bus: NonNullable<ReturnType<typeof coach>>) {
  const g = host(c), { army } = g.s, v = army.view;
  if (c.counters['door/on'] === undefined) {
    if (bus.speed < 4 || since(c, 'bus/wreck') < 0.6) return;
    let best = -1, near = 3.4;
    for (let i = 0; i < v.count; i++) {
      if (!(army.hp[i] > 0) || v.engine[i] || army.boss[i] || army.vy[i] || v.unit[i] === U.cavalry || v.unit[i] === U.dog || Math.abs(v.y[i] - bus.position[1]) > 1.6) continue;
      const [ahead, side] = seen(bus, v.x[i], v.z[i]);
      if (Math.abs(ahead + HOLD[2]) > 2 || side < WIDE || side > near) continue;
      best = i;
      near = side;
    }
    // Only a real runner alongside the door can reach it.
    if (best < 0) return;
    c.counters['door/id'] = v.id[best];
    mark(c, 'door/on');
    c.act({ signal: 'door/on' });
    c.act(lines.door);
  }
  const i = slot(c), t = since(c, 'door/on');
  if (i < 0) { mark(c, 'door/off'); return; }
  // A shove or a collision can separate him from the bus before the
  // next step. Once the hand has lost the rail, the ride is over.
  const [ahead, side] = seen(bus, v.x[i], v.z[i]);
  const separated = Math.hypot(ahead + HOLD[2], side - HOLD[0], v.y[i] - bus.position[1] - HOLD[1]) > (t < LEAPS ? 3.6 : 1.8);
  const last = c.counters['door/speed'] ?? bus.speed, brakes = last - bus.speed > 0.34 && last > 5;
  c.counters['door/speed'] = bus.speed;
  c.counters['door/brakes'] = brakes ? (c.counters['door/brakes'] ?? 0) + 1 : 0;
  if (separated || !(army.hp[i] > 0) || army.hp[i] < (c.counters['door/hp'] ?? army.hp[i]) || t > CLINGS || (t > 1 && c.counters['door/brakes'] > 5) || !bus.occupants.length) {
    mark(c, 'door/off');
    c.act({ signal: 'door/off' });
    army.stun[i] = 0;
    army.passive[i] = 0;
    if (!separated && army.hp[i] > 0 && c.players[0]) kickAway(g, c.players[0], i, Math.cos(bus.yaw), -Math.sin(bus.yaw));
    if (bus.occupants.length) c.act(lines.ticket);
    return;
  }
  c.counters['door/hp'] = army.hp[i];
  const s = Math.sin(bus.yaw), k = Math.cos(bus.yaw), swing = 0.1 * Math.sin(c.tick * 0.31);
  // From where he stood he leaps at it, and only then he hangs there.
  if (c.counters['door/x'] === undefined) {
    [c.counters['door/x'], c.counters['door/y'], c.counters['door/z']] = [side, v.y[i] - bus.position[1], -ahead];
  }
  const u = Math.min(1, t / LEAPS), e = u * u * (3 - 2 * u), way = (from: number, to: number) => from + (to - from) * e;
  const x = way(c.counters['door/x'], HOLD[0] + swing), z = way(c.counters['door/z'], HOLD[2]);
  v.x[i] = bus.position[0] + x * k + z * s;
  v.y[i] = bus.position[1] + way(c.counters['door/y'], HOLD[1] + 0.05 * Math.sin(c.tick * 0.5)) + 1.2 * u * (1 - u);
  v.z[i] = bus.position[2] - x * s + z * k;
  v.yaw[i] = bus.yaw + Math.PI / 2;
  v.anim[i] = A.climb;
  v.phase[i] = 0.5 + 0.2 * Math.sin(c.tick * 0.23);
  // He does nothing else, and the bus he hangs on does not run him over.
  army.passive[i] = 1;
  army.stun[i] = 3;
  army.vx[i] = army.vy[i] = army.vz[i] = 0;
}

/** Every tick of the way out. */
export function drive(c: C) {
  const bus = driven(c), { counters } = c;
  if (!bus) { if (clinging(c)) { const any = coach(c); if (any) door(c, any); } return; }
  if (mark(c, 'bus/driven')) c.act({ signal: 'bus/driven' });
  // The pedal, for whoever sits there and waits for somebody else to drive.
  counters['bus/still'] = Math.abs(bus.speed) < 0.6 ? (counters['bus/still'] ?? 0) + 1 : 0;
  if (Math.abs(bus.speed) > 2) mark(c, 'bus/moving');
  if (counters['bus/moving'] === undefined && counters['bus/still'] > 150 && mark(c, 'said/pedal')) c.act(lines.pedal);
  const [ahead, side] = seen(bus, WRECK[0], WRECK[2]);
  if (ahead > 0 && ahead < 23 && Math.abs(side) < 14 && bus.speed > 2 && mark(c, 'said/wood')) c.act(lines.wood);
  if (Math.hypot(WRECK[0] - bus.position[0], WRECK[2] - bus.position[2]) < LONG + 6 && bus.speed > 2 && mark(c, 'bus/wreck')) {
    c.act({ signal: 'bus/wreck' });
    c.act({ piece: 'jolt', do: 'start' });
  }
  jumps(c, bus);
  if (since(c, 'bus/wreck') >= 0 && c.counters['door/off'] === undefined) door(c, bus);
}
