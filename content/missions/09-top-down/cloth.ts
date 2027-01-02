import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { eachSoldier, forget, host, mark, since } from '../06-home-court/host.ts';
import { building, inTower, levels, SEWN, spot, TARGETS, WINDOWS, type Side, floorOf } from './places.ts';
import { drop, hurl, living, lowest } from './tower.ts';
import { lines } from './lines.ts';

// Their engines throw at whatever hangs red. A roll from the fifth floor, any window on six, five or four, a horn, three stones.
type C = MissionContext;
/** Not over the bridge: the men on it are the ones who lower their crossbows later on. */
export const SIDES: Side[] = ['front', 'nets'];
/** What the marker suggests: first the side they come up all night, then the front, and once more the front, where the next row stands. */
const FIRST: Side[] = ['nets', 'front'];
/** The third hit takes the stairs. */
export const LAST = 3;
export const ROLLS = ['roll0', 'roll1', 'roll2'];
/** Where the cloth lies ready on the fifth floor. */
export const rolls = SEWN.map(([x, y]) => spot(5, x, y, 0.9));
/** They have to turn the engines first when they have been made fools of once. */
const TURNS = 6;
const turning = (c: C) => ((c.counters['cloth/times'] ?? 0) === 1 ? TURNS : 0);
/** Over the front a second time: the first three blocks are gone, and the stones come down between the next three. */
const NEXT = [spot(1, -3, 49, -2), spot(1, -12, 50, -2), spot(1, 7, 49, -2)];
const HORN = 1.5, LAND = [5, 6, 7], FLIGHT = 2.6;

export const carrying = (c: C, p: PlayerState) => c.counters['cloth/' + p.id] !== undefined;
/** Seconds since the third stone of any cloth came down where somebody had asked for it. */
export const answered = (c: C) => since(c, 'cloth/done');
export const taken = (c: C, side: Side) => c.counters['took/' + side] !== undefined;

/** The window somebody stands at, on a side the engines can see. */
function window(p: PlayerState) {
  const level = floorOf(p);
  if (level < 4 || level > 6) return -1;
  const [x, y] = inTower(p.position[0], p.position[2]);
  let best = -1, near = 2.6;
  WINDOWS.forEach((w, i) => {
    if (w.level !== level || !SIDES.includes(w.side)) return;
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < near) [near, best] = [d, i];
  });
  return best;
}
export function hang(c: C, i: number) {
  const g = host(c), { at, side } = WINDOWS[i];
  c.counters['cloth/window'] = i;
  forget(c, 'cloth/hung');
  c.counters['cloth/wait'] = turning(c);
  c.counters['cloth/hands'] = 0;
  for (const k of ['horn', 's0', 's1', 's2', 'l0', 'l1', 'l2']) forget(c, 'cloth/' + k);
  c.counters['cloth/again'] = taken(c, side) ? 1 : 0;
  mark(c, 'cloth/hung');
  c.act({ signal: 'cloth/hung' });
  c.act({ signal: 'cloth/' + side });
  c.act({ signal: 'cloth/window/' + i });
  // The glass goes first.
  const panes = g.world.boxes.filter((q) => q.b === building && q.panel.kind === 'window' && g.world.hp[q.owner] > 0 && Math.hypot(q.panel.center[0] - at[0], q.panel.center[1] - at[1], q.panel.center[2] - at[2]) < 1.6).map((q) => q.id);
  drop(c, panes);
}
export function cloth(c: C) {
  const n = c.counters, busy = hanging(c), low = lowest(c) <= 7;
  // Anybody may take a roll. There is more where it came from.
  for (const id of ROLLS) {
    const prop = c.prop(id);
    if (!prop) continue;
    // From further up nobody can get at them, and whoever tries leaves through a window.
    if (!c.used(id) && since(c, 'took/' + id) < 0 && prop.active !== low) c.act({ setProp: id, active: low });
    if (!prop.active && since(c, 'took/' + id) < 0 && c.used(id)) {
      mark(c, 'took/' + id);
      const p = c.nearest(prop.position);
      if (p) {
        n['cloth/' + p.id] = c.tick;
        c.act({ signal: 'cloth/taken' });
        c.act({ signal: 'cloth/on/' + p.id });
        if (mark(c, 'said/cloth')) c.act(lines.cloth);
      }
    }
    if (since(c, 'took/' + id) > 4) {
      forget(c, 'took/' + id);
      c.act({ setProp: id, active: true });
    }
  }
  // Somebody has left for good with one on his shoulder. Whoever comes in his place has not taken any.
  for (let id = 0; id < 5; id++) if (n['cloth/' + id] !== undefined && !c.players.some((p) => p.id === id)) { delete n['cloth/' + id]; c.act({ signal: 'cloth/off/' + id }); }
  let at = -1, who: PlayerState | undefined;
  for (const p of c.players) {
    if (!carrying(c, p)) continue;
    if (p.health <= 0) {
      delete n['cloth/' + p.id];
      c.act({ signal: 'cloth/off/' + p.id });
      continue;
    }
    const w = window(p);
    if (w >= 0 && at < 0) [at, who] = [w, p];
  }
  const prop = c.prop('hang'), used = !!prop && !prop.active && n['hang/armed'] === 1;
  if (used && who) {
    n['hang/armed'] = 0;
    delete n['cloth/' + who.id];
    c.act({ signal: 'cloth/off/' + who.id });
    hang(c, at);
  } else {
    const ready = at >= 0 && !busy;
    // What he has tied at one window is not tied at the next.
    if (ready && n['hang/at'] !== at) { n['hang/at'] = at; delete n['work/hang']; }
    if (ready) c.act({ moveProp: 'hang', at: WINDOWS[at].at });
    if (prop && prop.active !== ready) c.act({ setProp: 'hang', active: ready });
    n['hang/armed'] = ready ? 1 : 0;
  }
  stones(c);
}
/** Their answer to anything red. The second signal is the one the sound already knows. */
export function blow(c: C) {
  c.act({ signal: 'cloth/horn' });
  c.act({ signal: 'host/recall' });
}
/** One hangs there and the stones have not all come. */
export const hanging = (c: C) => since(c, 'cloth/hung') >= 0 && since(c, 'cloth/hung') < 9 + (c.counters['cloth/wait'] ?? 0);
function stones(c: C) {
  const wait = c.counters['cloth/wait'] ?? 0, t = since(c, 'cloth/hung') - wait;
  if (since(c, 'cloth/hung') < 0 || t > 9) return;
  if (t < 0) return held(c);
  const side = WINDOWS[c.counters['cloth/window']].side, to = side === 'front' && c.counters['cloth/again'] ? NEXT : TARGETS[side];
  if (t >= HORN && mark(c, 'cloth/horn')) blow(c);
  LAND.forEach((land, k) => {
    if (t >= land - FLIGHT && mark(c, 'cloth/s' + k)) {
      c.act({ signal: 'stone/loose' });
      // The front is thrown at by the two in front of it, the hill side by the one on the hill.
      hurl(c, side === 'front' ? (k === 1 ? 'engineWest' : 'engineSouth') : k === 1 ? 'engineWest' : 'engineHill', to[k], FLIGHT, 8.5, 420);
    }
    if (t >= land && mark(c, 'cloth/l' + k)) land3(c, side, k);
  });
}
/** One of theirs who gets to that window and is left alone there for a moment pulls it in. */
function held(c: C) {
  const n = c.counters, i = n['cloth/window'], { at } = WINDOWS[i];
  let hands = 0;
  eachSoldier(c, (k, x, y, z) => { if (!host(c).s.army.view.pose[k] && Math.abs(y - at[1] + 1.3) < 1 && Math.hypot(x - at[0], z - at[2]) < 1.8) hands = 1; });
  n['cloth/hands'] = hands ? n['cloth/hands'] + 1 : 0;
  if (n['cloth/hands'] < 45) return;
  forget(c, 'cloth/hung');
  forget(c, 'cloth/torn');
  mark(c, 'cloth/torn');
  c.act({ signal: 'cloth/torn' });
  c.act({ signal: 'cloth/torn/' + i });
}
function land3(c: C, side: Side, k: number) {
  c.act({ signal: 'stone/hit' });
  if (k === 0) {
    if (side === 'nets') for (const id of ['net4', 'net6', 'net8']) c.act({ course: id, open: false });
    if (side === 'front' && !taken(c, 'front')) c.act({ piece: 'heap', do: 'start' });
  }
  if (k < 2) return;
  const first = mark(c, 'took/' + side);
  forget(c, 'cloth/done');
  mark(c, 'cloth/done');
  c.counters['cloth/times'] = (c.counters['cloth/times'] ?? 0) + 1;
  c.act({ signal: 'cloth/took/' + side });
  if (!first) return;
  // What the stones have not reached does not stay to see whether there are more.
  mark(c, 'run/' + (side === 'front' ? 'front' : 'climbers'));
  if (side === 'front') c.act(lines.front);
  if (side === 'nets') c.act(lines.nets);
}
/** Alone, the night guard hangs one himself, once somebody has shown him, or once he has watched them walk past it. */
export function helper(c: C) {
  if (c.players.length > 1 || !c.counters['guard/found'] || since(c, 'guard/hangs') > 40) return;
  const guard = c.person('guard'), p = living(c)[0];
  if (!guard || !p) return;
  const level = floorOf(p);
  if (since(c, 'guard/hangs') < 0) {
    if (level !== 5 && level !== 4) return;
    const due = answered(c) > 12 || (since(c, 'five/seen') > 50 && answered(c) < 0);
    if (!due || (c.counters['cloth/times'] ?? 0) >= LAST || !mark(c, 'guard/hangs')) return;
    c.act(lines.guardCloth);
    const side = open(c), i = WINDOWS.findIndex((w) => w.level === level && w.side === side && Math.abs(side === 'front' ? w.x : w.y - 4.3) < 4);
    c.counters['guard/window'] = i;
    c.act({ person: 'guard', to: WINDOWS[i].at, pace: 'run' });
    return;
  }
  const i = c.counters['guard/window'], { at } = WINDOWS[i];
  if (c.counters['guard/hung']) return;
  if ((Math.hypot(guard.position[0] - at[0], guard.position[2] - at[2]) < 2 || since(c, 'guard/hangs') > 14) && !hanging(c)) {
    c.counters['guard/hung'] = 1;
    hang(c, i);
    c.act({ person: 'guard', mode: 'follow' });
  }
}
/** Where nobody has asked for stones yet, not even with the one that hangs there now. Then the front, where the next row stands. */
const open = (c: C) => FIRST.find((s) => !taken(c, s) && !(hanging(c) && WINDOWS[c.counters['cloth/window']].side === s)) ?? 'front';
/** The lift is still shut. Desks block the pond flight on eight and the
 * hill flight on six. Change sides on the open landing, never mid-flight. */
function descent(p: PlayerState): Vec3 | undefined {
  const [x, h, z] = p.position, [across, depth] = inTower(x, z);
  for (const floor of [7, 6, 5]) {
    const bottom = levels[floor - 1], rise = (levels[floor] - bottom) / 2;
    if (h <= bottom + 0.35) continue;
    // Change to the pond side on seven, before the blocked flight on six.
    // Someone already descending by the other stair finishes that flight.
    const inFlight = depth < -1 && h < levels[floor] - 0.35;
    const stairs = (inFlight ? across > -3 : floor === 7) ? 1.1 : -7.1;
    if (h <= bottom + rise + 0.35) return spot(floor, stairs - 0.95, 1.5);
    // Clear the end of the central partition before looking down the run.
    // On the return side the same light through the rail led into the divider.
    if (!inFlight && (Math.abs(across - stairs - 0.95) > 1.15 || depth > 3))
      return spot(floor + 1, stairs + 0.95, 1.7);
    return spot(floor, stairs + 0.95, -7.4, rise);
  }
}
/** Where one goes: to a roll, and with it on the shoulder to the nearest window that has something under it. */
export function clothGoal(c: C) {
  const p = living(c).find((p) => carrying(c, p));
  const times = c.counters['cloth/times'] ?? 0;
  const goal = host(c).s.objective;
  const onFloor = living(c).find(q => Math.abs(q.position[1] - levels[4]) < 0.35);
  if (goal?.id === 'cloth') goal.goal = hanging(c) ? 'Stand clear' : p ? 'Hang at the window' :
    times >= LAST - 1 ? 'Clear the stairs' : onFloor ? 'Take red cloth' : 'Reach the red floor';
  if (times >= LAST || hanging(c)) return 'loom';
  if (!p) {
    if (!onFloor) {
      const lead = living(c).filter(q => q.health > 0).sort((a, b) => a.position[1] - b.position[1])[0];
      return lead ? descent(lead) ?? 'loom' : 'loom';
    }
    if (times >= LAST - 1) return 'loom';
    const dist = (v: Vec3) => Math.hypot(onFloor.position[0] - v[0], onFloor.position[2] - v[2]);
    return ROLLS.filter(id => c.prop(id)?.active).map(id => c.prop(id)!.position).sort((a, b) => dist(a) - dist(b))[0] ?? 'loom';
  }
  const level = Math.max(4, Math.min(6, floorOf(p))), at = inTower(p.position[0], p.position[2]), free = open(c);
  const list = WINDOWS.filter((w) => w.level === level && w.side === free), far = (w: (typeof list)[number]) => Math.hypot(w.x - at[0], w.y - at[1]);
  // Behind some windows stands a desk.
  const w = list.reduce((a, b) => (far(b) < far(a) ? b : a));
  return spot(level, w.side === 'front' ? w.x : 9.4, w.side === 'front' ? 10.6 : w.y);
}
