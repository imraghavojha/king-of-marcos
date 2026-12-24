import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState } from '../../../src/shared/types.ts';
import { forget, host, mark, since } from '../06-home-court/host.ts';
import { building, inTower, spot, TARGETS, WINDOWS, type Side, floorOf } from './places.ts';
import { drop, hurl, living } from './tower.ts';
import { lines } from './lines.ts';

// Their engines throw at whatever hangs red. A roll from the fifth floor, any window on six, five or four, a horn, three stones.
type C = MissionContext;
export const SIDES: Side[] = ['front', 'nets', 'bridge'];
export const ROLLS = ['roll0', 'roll1', 'roll2'];
/** Where the cloth lies ready on the fifth floor. */
export const rolls = [spot(5, -7.4, 3, 0.9), spot(5, 1.4, 3.4, 0.9), spot(5, 7.6, -5, 0.9)];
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
    if (w.level !== level) return;
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < near) [near, best] = [d, i];
  });
  return best;
}
export function hang(c: C, i: number) {
  const g = host(c), { at, side } = WINDOWS[i];
  c.counters['cloth/window'] = i;
  forget(c, 'cloth/hung');
  for (const k of ['horn', 0, 1, 2, 'l0', 'l1', 'l2']) forget(c, 'cloth/' + k);
  mark(c, 'cloth/hung');
  c.act({ signal: 'cloth/hung' });
  c.act({ signal: 'cloth/' + side });
  c.act({ signal: 'cloth/window/' + i });
  // The glass goes first.
  const panes = g.world.boxes.filter((q) => q.b === building && q.panel.kind === 'window' && g.world.hp[q.owner] > 0 && Math.hypot(q.panel.center[0] - at[0], q.panel.center[1] - at[1], q.panel.center[2] - at[2]) < 1.6).map((q) => q.id);
  drop(c, panes);
}
export function cloth(c: C) {
  const n = c.counters, busy = since(c, 'cloth/hung') >= 0 && since(c, 'cloth/hung') < 9;
  // Anybody may take a roll. There is more where it came from.
  for (const id of ROLLS) {
    const prop = c.prop(id);
    if (!prop) continue;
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
function stones(c: C) {
  const t = since(c, 'cloth/hung');
  if (t < 0 || t > 9) return;
  const side = WINDOWS[c.counters['cloth/window']].side, to = TARGETS[side];
  if (t >= HORN && mark(c, 'cloth/horn')) blow(c);
  LAND.forEach((land, k) => {
    if (t >= land - FLIGHT && mark(c, 'cloth/' + k)) {
      c.act({ signal: 'stone/loose' });
      // The front is thrown at by the two in front of it, the hill side by the one on the hill.
      hurl(c, side === 'front' ? (k === 1 ? 'engineWest' : 'engineSouth') : k === 1 ? 'engineWest' : 'engineHill', to[k], FLIGHT, 8.5, 420);
    }
    if (t >= land && mark(c, 'cloth/l' + k)) land3(c, side, k);
  });
}
function land3(c: C, side: Side, k: number) {
  c.act({ signal: 'stone/hit' });
  if (k === 0) {
    if (side === 'nets') for (const id of ['net4', 'net6', 'net8']) c.act({ course: id, open: false });
    if (side === 'front' && !taken(c, 'front')) c.act({ piece: 'heap', do: 'start' });
  }
  if (k < 2) return;
  const first = mark(c, 'took/' + side);
  mark(c, 'cloth/done');
  c.act({ signal: 'cloth/took/' + side });
  if (!first) return;
  // What the stones have not reached does not stay to see whether there are more.
  mark(c, 'run/' + { front: 'front', nets: 'climbers', bridge: 'bridge' }[side]);
  if (side === 'front') c.act(lines.front);
  if (side === 'nets') c.act(lines.nets);
  if (side === 'bridge') c.act(lines.bridge);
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
    if (!due || SIDES.every((s) => taken(c, s)) || !mark(c, 'guard/hangs')) return;
    c.act(lines.guardCloth);
    const side = SIDES.find((s) => !taken(c, s))!, i = WINDOWS.findIndex((w) => w.level === level && w.side === side && Math.abs(side === 'front' ? w.x : w.y - (side === 'nets' ? 4.3 : -3)) < 4);
    c.counters['guard/window'] = i;
    c.act({ person: 'guard', to: WINDOWS[i].at, pace: 'run' });
    return;
  }
  const i = c.counters['guard/window'], { at } = WINDOWS[i];
  if (c.counters['guard/hung']) return;
  if ((Math.hypot(guard.position[0] - at[0], guard.position[2] - at[2]) < 2 || since(c, 'guard/hangs') > 14) && !(since(c, 'cloth/hung') >= 0 && since(c, 'cloth/hung') < 9)) {
    c.counters['guard/hung'] = 1;
    hang(c, i);
    c.act({ person: 'guard', mode: 'follow' });
  }
}
