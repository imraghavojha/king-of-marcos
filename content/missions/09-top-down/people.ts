import type { MissionContext } from '../../../src/sim/mission.ts';
import { spawn } from '../../../src/sim/army.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, building, levels, NET, nets, spot, storey, TO } from './places.ts';
import { taken } from './cloth.ts';
import { drop, highest, hurl, living, lowest, warned } from './tower.ts';
import { lines } from './lines.ts';

// Who lives here, as far as it needs more than a group in the act.
type C = MissionContext;

/** What was open before anybody came: holes in three floors, and the bays the nets hang in front of. Found by place, because numbers change with the model. */
export function openings(c: C) {
  if (!mark(c, 'openings')) return;
  const w = host(c).world, panels: number[] = [];
  const at = (kind: string, [x, y, z]: readonly number[], r: number) => {
    for (const q of w.boxes) if (q.b === building && q.owner === w.panelBase(building)! + q.id && q.panel.kind === kind && Math.abs(q.panel.center[1] - y) < 1.2 && Math.hypot(q.panel.center[0] - x, q.panel.center[2] - z) < r) panels.push(q.id);
  };
  for (const [level, x, y] of HOLES) at('floor', spot(level, x, y), 0.9);
  for (const n of nets) for (const kind of ['window', 'wall']) at(kind, spot(n.level, 10.6, n.y, 1.83), 0.8);
  drop(c, panels);
}
/** Middle of a slab that a stone has taken out, on 10, 7 and 6. */
export const HOLES: [level: number, x: number, y: number][] = [[10, 5, 2.7], [7, -11, -9.9], [6, 5, -9.9]];

/** Floors that are meant to be empty, or where only those should be who belong there. The engine would put somebody everywhere. */
export function empty(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.engine[i]) continue;
    const name = a.groups[a.group[i]] ?? '', n = storey(v.y[i]);
    if (!name.endsWith('/street')) continue;
    if (n === 9 || n === 3 || n === 12) c.retire(v.id[i]);
  }
}

// ---- Climbers. They come up the outside, hand over hand, and can be shot off it. The nets catch them.
const PACE = 1.25;
export function climbers(c: C) {
  const g = host(c), a = g.s.army, v = a.view, n = c.counters;
  let up = 0;
  for (let i = 0; i < v.count; i++) {
    const key = 'climb/' + v.id[i], net = nets[(n[key] ?? 0) - 1];
    if (!net || !(a.hp[i] > 0)) continue;
    if (taken(c, 'nets')) {
      a.hp[i] = Math.min(a.hp[i], 1);
      continue;
    }
    up++;
    const t = (c.tick - n[key + '/t']) / 30, top = levels[net.level - 1], y = levels[2] + PACE * t;
    if (y >= top) {
      [v.x[i], v.y[i], v.z[i]] = spot(net.level, 9.6, net.y, 0.02);
      delete n[key];
      pose(g, i, 'join');
      continue;
    }
    const [x, , z] = spot(3, NET, net.y + 0.12 * Math.sin(t * 2.6));
    v.x[i] = x;
    v.y[i] = y;
    v.z[i] = z;
    v.yaw[i] = TO.ponds;
  }
  if (taken(c, 'nets') || c.tick < (n['climb/next'] ?? 0) || up > 1 + c.players.length || (n['climb/sent'] ?? 0) >= 14 + 4 * c.players.length) return;
  // Only to a floor somebody is on or will come through, and never to one that is about to go.
  const low = lowest(c), high = highest(c);
  if (low > 9 || high < 4 || c.intensity > 0.75) return;
  const open = nets.filter((k) => k.level >= low - 1 && k.level <= high + 1 && !(k.level === 8 && warned(c, 4)) && !(k.level === 6 && warned(c, 5)));
  n['climb/next'] = c.tick + 30 * (11 - Math.min(4, c.players.length));
  if (!open.length || v.count >= v.id.length - 1) return;
  const net = open[(n['climb/sent'] ?? 0) % open.length], unit = (n['climb/sent'] ?? 0) % 4 === 3 ? 'hookman' : 'climber';
  spawn(g, { unit, at: spot(3, NET, net.y), group: 'climbers', fixed: true, pose: 'work', yaw: TO.ponds });
  n['climb/sent'] = (n['climb/sent'] ?? 0) + 1;
  // The last one that was added, wherever the engine found room for him.
  let last = -1;
  const code = a.groups.indexOf('climbers');
  for (let i = 0; i < v.count; i++) if (a.group[i] === code && a.hp[i] > 0 && (last < 0 || v.id[i] > v.id[last])) last = i;
  if (last < 0) return;
  n['climb/' + v.id[last]] = nets.indexOf(net) + 1;
  n['climb/' + v.id[last] + '/t'] = c.tick;
}

// ---- The night guard
export function guard(c: C) {
  const n = c.counters, p = c.person('guard');
  if (!p) return;
  if (!n['guard/found']) {
    if (c.near(p.position, 3.2)) {
      mark(c, 'guard/found');
      c.act({ signal: 'guard/found' });
      c.act(lines.guard);
      return;
    }
    // He has seen the ceiling come down on ten. He goes by himself, late, and says so in the van.
    if (highest(c) < 8 && mark(c, 'guard/left')) c.act({ person: 'guard', to: 'loom', pace: 'run' });
    if (warned(c, 3) && mark(c, 'guard/gone')) c.act({ person: 'guard', mode: 'hide' });
    return;
  }
  if (since(c, 'guard/found') > 5.5 && mark(c, 'guard/follows')) c.act({ person: 'guard', mode: 'follow' });
  // Wherever the floor has taken them, he has found another way by the time they look round.
  const friend = living(c)[0];
  if (friend && mark(c, 'guard/tick')) n['guard/lost'] = 0;
  if (friend && since(c, 'guard/follows') > 0 && since(c, 'guard/hangs') < 0) {
    const far = Math.abs(p.position[1] - friend.position[1]) > 6;
    n['guard/lost'] = far ? (n['guard/lost'] ?? 0) + 1 : 0;
    if (n['guard/lost'] > 150 && friend.stance === 'stand') {
      const level = storey(friend.position[1]), at = level < 12 && level > 1 ? (Math.hypot(...[0, 2].map((k) => friend.position[k] - areas.eightA.center[k])) > 6 ? spot(level, -7.1, -0.4) : spot(level, 1.1, -0.4)) : friend.position;
      if (!c.looks(at, 40)) {
        p.position = [...at];
        n['guard/lost'] = 0;
      }
    }
  }
}

// ---- The hospital. Nobody fights in it unless a player does.
export function hospital(c: C) {
  const inside = living(c).filter((p) => storey(p.position[1]) === 3 && c.inside('ward'));
  if (!inside.length || since(c, 'ward/shot') >= 0) return;
  if (mark(c, 'ward/seen')) c.act({ signal: 'ward/seen' });
  if (c.near('surgeon', 7) && mark(c, 'ward/asked')) c.act(lines.surgeon);
  if (!inside.some((p) => c.posture(p.id) === 'fire') || !mark(c, 'ward/shot')) return;
  c.act({ signal: 'ward/shot' });
  c.act({ group: 'wounded', pose: 'join' });
  c.act({ spawn: { unit: 'levy', at: 'steps', count: 2, group: 'ranks', fixed: true, pose: 'guard', wakes: 'seen' } });
}

// ---- The lesson of the second act: one of theirs climbs in with a red banner, stands in the window, and is hit by his own side.
const POST = { x: 9.5, y: 3.1 };
export function banner(c: C) {
  const n = c.counters;
  if (since(c, 'banner/up') < 0) {
    const p = living(c).find((p) => { const l = storey(p.position[1]); return (l === 10 || l === 9) && c.near(spot(l, -3, 2.6), 9); });
    if (!p || taken(c, 'nets')) return;
    const level = storey(p.position[1]);
    if (warned(c, level > 9 ? 2 : 3) || c.near(spot(level, POST.x, POST.y), 7)) return;
    mark(c, 'banner/up');
    n['banner/level'] = level;
    c.act({ spawn: { unit: 'bearer', at: spot(level, POST.x, POST.y), group: 'banner', fixed: true, pose: 'spectate', yaw: TO.hill } });
    c.act({ signal: 'banner/up' });
    return;
  }
  const at = spot(n['banner/level'], POST.x, POST.y, 1), t = since(c, 'banner/up');
  if (t > 1.6 && mark(c, 'banner/horn')) c.act({ signal: 'cloth/horn' });
  if (t > 3 && mark(c, 'banner/thrown')) {
    c.act({ signal: 'stone/loose' });
    hurl(c, 'engineHill', spot(n['banner/level'], 11, POST.y, 1.4), 2.4);
  }
  if (t > 5.4 && mark(c, 'banner/hit')) {
    c.act({ signal: 'stone/hit' });
    c.act({ blast: at, radius: 3.4, damage: 260, kind: 'boulder' });
  }
  if (t > 7.4 && t < 20 && mark(c, 'said/banner') && c.near(at, 30)) c.act(lines.bearer);
}

// ---- Running away, one after the other and the last row first. Sixty men who turn at the same moment run into each other.
const RUN: Record<string, number> = { front: 1.6, ranks: 1.2, bridge: 5, wounded: 12, sewers: 16, climbers: 6 };
const FLEE = 7;
export function run(c: C, ...groups: string[]) {
  for (const id of groups) mark(c, 'run/' + id);
}
export function runners(c: C) {
  const g = host(c), a = g.s.army, v = a.view, [ex, , ez] = areas.steps.center;
  for (const id in RUN) {
    if (since(c, 'run/' + id) < 0) continue;
    const code = a.groups.indexOf(id), want = Math.floor(((c.tick - c.counters['run/' + id]) + 1) / RUN[id]) - Math.floor((c.tick - c.counters['run/' + id]) / RUN[id]);
    for (let n = 0; n < want; n++) {
      let next = -1, far = -1;
      for (let i = 0; i < v.count; i++) {
        if (a.group[i] !== code || !(a.hp[i] > 0) || v.pose[i] === FLEE || c.counters['ran/' + v.id[i]]) continue;
        const d = Math.hypot(v.x[i] - ex, v.z[i] - ez);
        if (d > far) [far, next] = [d, i];
      }
      if (next < 0) break;
      c.counters['ran/' + v.id[next]] = 1;
      pose(g, next, 'flee');
    }
  }
}
