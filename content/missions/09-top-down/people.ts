import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { spawn } from '../../../src/sim/army.ts';
import { FALLS } from '../../../src/sim/slabs.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim, unit } from '../../../src/sim/state.ts';
import { eachSoldier, forget, host, mark, since } from '../06-home-court/host.ts';
import { areas, flat, FURNITURE, inTower, levels, NET, nets, spot, storey, TO, floorOf } from './places.ts';
import { blow, taken } from './cloth.ts';
import { highest, hurl, living, lowest, standing, warned } from './tower.ts';
import { leaning, settled, split } from './lean.ts';
import { lines } from './lines.ts';
import { calm } from './voice.ts';
import { cut, riding } from './shaft.ts';
import { heard, reaches } from './above.ts';

// Who lives here, as far as it needs more than a group in the act.
type C = MissionContext;

/** Floors that are meant to be empty, or where only those should be who belong there. The engine would put somebody everywhere. */
export function empty(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.engine[i]) continue;
    const name = a.groups[a.group[i]] ?? '', n = storey(v.y[i]);
    if (!name.endsWith('/street')) continue;
    if (n === 9 || n === 3 || n === 2 || n === 12) c.retire(v.id[i]);
  }
}

/**
 * Whoever thinks he has seen something walks over to look. The engine remembers four ways for that, and with a fifth man they
 * all work out theirs again on every step. A hundred and eighty in ranks see a lot, so four go and the others only look.
 */
export function curious(c: C) {
  const { lures } = host(c).s, walks = (l: (typeof lures)[number]) => l.goes || l.stage === 'back' || l.stage === 'look';
  if (lures.length < 4) return;
  let going = 0;
  for (const l of lures) if (walks(l) && ++going > 4 && (l.stage === 'hear' || l.stage === 'stare')) l.goes = false;
  // Each of the four has a way of his own if they come first.
  lures.sort((p, q) => Number(walks(q)) - Number(walks(p)));
}

// ---- Climbers. They come up the outside, hand over hand, and can be shot off it. The nets catch them.
const PACE = 1.25;
export function climbers(c: C) {
  const g = host(c), a = g.s.army, v = a.view, n = c.counters;
  let up = 0;
  const own = a.groups.indexOf('climbers');
  for (let i = 0; i < v.count; i++) {
    if (a.group[i] !== own) continue;
    const key = 'climb/' + v.id[i], net = nets[(n[key] ?? 0) - 1];
    if (!net) continue;
    if (!(a.hp[i] > 0)) {
      delete n[key];
      delete n[key + '/t'];
      continue;
    }
    if (taken(c, 'nets')) {
      // The broken net cannot support him. Leave gravity and the landing
      // to the same fall as a soldier knocked off a stair.
      delete n[key];
      delete n[key + '/t'];
      a.hp[i] = Math.min(a.hp[i], 1);
      pose(g, i, 'join');
      a.vy[i] = FALLS;
      continue;
    }
    up++;
    const t = (c.tick - n[key + '/t']) / 30, top = levels[net.level - 1], y = levels[2] + PACE * t;
    // Hand over hand up the rope, then through the opening. The last
    // 1.42 metres used to happen in one tick.
    const across = Math.min(NET - 9.6, Math.max(0, (y - top) * 2));
    const [x, , z] = spot(3, NET - across, net.y + 0.12 * Math.sin(t * 2.6) * (1 - across / (NET - 9.6)));
    v.x[i] = x;
    v.y[i] = Math.min(y, top + 0.02);
    v.z[i] = z;
    v.yaw[i] = TO.ponds;
    v.anim[i] = anim.climb;
    v.phase[i] = (t * 1.3) % 1;
    a.vy[i] = 0;
    if (across >= NET - 9.6) {
      delete n[key];
      delete n[key + '/t'];
      pose(g, i, 'join');
    }
  }
  if (taken(c, 'nets') || c.tick < (n['climb/next'] ?? 0) || up > 1 + c.players.length || (n['climb/sent'] ?? 0) >= 14 + 4 * c.players.length) return;
  // Only to a floor somebody is on or will come through, and never to one that is about to go.
  const low = lowest(c), high = highest(c);
  if (low > 9 || high < 4 || c.intensity > 0.75) return;
  const open = nets.filter((k) => !(k.level === 8 && !settled(c)) && k.level >= low - 1 && k.level <= high + 1 && !(k.level === 8 && warned(c, 4)) && !(k.level === 6 && warned(c, 5)));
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

// ---- Standing still
/** He stops where he is and looks. Two who were just passing each other would stand in one another from then on: the second goes half a metre further. */
export function freeze(c: C, i: number) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let j = 0; j < v.count; j++) if (j !== i && a.hp[j] > 0 && v.pose[j] && Math.abs(v.y[i] - v.y[j]) < 0.5 && Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.45) { c.counters['apart/' + v.id[i]] = 7; break; }
  // On his feet. Whoever has the pose of an onlooker gets a crate to sit on, and when they ran there were fifty empty ones in front of the falling house.
  pose(g, i, 'patrol');
  a.calm[i] = 1;
}
/**
 * Whoever is dazed while he is stuck: the engine counts up to five and then looks for free ground around him, but a dazed man is not
 * counted on, so it looks in every step, 7 ms each time (army.ts, `a.jam[i] === 5`). One further, and it looks once a second.
 */
export function dazed(c: C) {
  const a = host(c).s.army;
  for (let i = 0; i < a.view.count; i++) if (a.jam[i] === 5 && a.stun[i]) a.jam[i] = 6;
}
// ---- The night guard
/** He has something to do first, on the only floor where nothing has happened. */
export const signing = (c: C) => since(c, 'guard/found') >= 0 && since(c, 'guard/follows') < 0;
/** The window with the engines in it, and his book. Seconds he stays at each. */
export const ROUND = { pane: 5.5, book: 6 };
/** The glass is in the way: nearer than a metre and a half he does not get to it. */
const THERE = 1.9;
type Stop = keyof typeof ROUND;
const STOPS = Object.keys(ROUND) as Stop[];
/** He goes to whatever nobody has done for him yet. Whoever has walked past him to the window has saved him the way there, and he sees that. */
function round(c: C, p: NonNullable<ReturnType<MissionContext['person']>>, waits: boolean) {
  const n = c.counters, did = (k: Stop) => since(c, 'guard/' + k) >= 0, his = (k: Stop) => n['guard/did/' + k] !== undefined;
  for (const k of STOPS) {
    const q = c.prop('round/' + k), open = !did(k);
    if (q && !c.used(q.id) && q.active !== open) c.act({ setProp: q.id, active: open });
    if (c.used('round/' + k) && mark(c, 'guard/' + k)) c.act({ signal: 'guard/' + k });
  }
  // What one writes is always the same.
  if (c.work('round/book') > 0.1 && since(c, 'guard/book') < 0 && calm(c, 2) && mark(c, 'said/ask')) c.act(lines.ask);
  if (waits && since(c, 'guard/found') > 4 && calm(c, 1) && mark(c, 'guard/signs')) c.act(lines.signs);
  const at = STOPS[(n['guard/to'] ?? 0) - 1], signs = since(c, 'guard/signs');
  if (at && !did(at)) {
    const there = areas[at].center, gone = since(c, 'guard/way');
    const here = Math.hypot(p.position[0] - there[0], p.position[2] - there[2]) < THERE && Math.abs(p.position[1] - there[1]) < 1.5;
    // Something has held him up. He sets out again, and what he has not done stays open for whoever is nearer.
    if (!here && gone > 25) forget(c, 'guard/way'), mark(c, 'guard/way'), c.act({ person: 'guard', to: at, pace: 'walk' });
    if (gone > 1 && here) {
      mark(c, 'guard/did/' + at);
      mark(c, 'guard/' + at);
      c.act({ signal: 'guard/' + at });
    }
  } else if (signs > 1 && (!at || !his(at) || since(c, 'guard/did/' + at) > ROUND[at])) {
    const open = STOPS.filter((k) => !did(k)), next = open.find((k) => !c.work('round/' + k)) ?? open[0];
    if (next) {
      n['guard/to'] = STOPS.indexOf(next) + 1;
      forget(c, 'guard/way');
      mark(c, 'guard/way');
      c.act({ person: 'guard', to: next, pace: 'walk' });
    } else mark(c, 'guard/rounded');
  }
  if (since(c, 'guard/pane') > 1.2 && since(c, 'guard/pane') < 15 && calm(c, 1) && mark(c, 'said/thumps')) c.act(lines.thumps);
  if (since(c, 'guard/book') > (his('book') ? 2.6 : 0.3) && mark(c, 'said/nothing')) c.act(lines.nothing);
  if ((!waits || since(c, 'guard/rounded') > 1.5 || signs > 84) && mark(c, 'guard/follows')) {
    c.act({ person: 'guard', mode: 'follow' });
    for (const k of STOPS) if (!c.used('round/' + k)) c.act({ setProp: 'round/' + k, active: false });
  }
}
/** With friends the marker shows what he has not come to yet, so that nobody has to be told. Whoever is alone is led to him, as before. */
export function roundGoal(c: C): Vec3 | string {
  const his = STOPS[(c.counters['guard/to'] ?? 0) - 1], open = living(c).length > 1 && since(c, 'guard/signs') > 2 ? STOPS.filter((k) => k !== his && since(c, 'guard/' + k) < 0) : [];
  const next = open.find((k) => !c.work('round/' + k)) ?? open[0], q = next && c.prop('round/' + next);
  return q ? [q.position[0], q.position[1] - 0.9, q.position[2]] : (c.person('guard')?.position ?? 'book');
}
export function guard(c: C) {
  const n = c.counters, p = c.person('guard');
  if (!p) return;
  if (!n['guard/found']) {
    if (reaches(c)) {
      mark(c, 'guard/found');
      c.act({ signal: 'guard/found' });
      c.act(lines.guard);
      return;
    }
    // If nobody opened his room, he cannot appear at the loom later.
    if (settled(c) && mark(c, 'guard/left')) c.act({ person: 'guard', mode: 'hide' });
    return;
  }
  // Six nights, and the last one is not signed for. Only while there is somebody up here to wait for him.
  if (highest(c) >= 9) delete n['guard/left-alone'];
  else mark(c, 'guard/left-alone');
  // His last round first, the way he has gone it for six nights.
  const waits = since(c, 'guard/left-alone') < 14 && !split(c);
  if (!n['guard/follows']) round(c, p, waits);
  const { objective } = host(c).s;
  if (objective && c.id === 'down') objective.goal = signing(c) ? 'Walk his last round' : 'Reach the red floor';
}

const SURGEON = unit.surgeon;
export const surgeon = (c: C) => {
  const a = host(c).s.army, code = a.groups.indexOf('wounded');
  if (code >= 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === code && a.view.unit[i] === unit.surgeon && a.hp[i] > 0) return i;
  return -1;
};
/** However loud it gets now: whoever cannot stand cannot stand. */
function stayDown(c: C) {
  const g = host(c), a = g.s.army, v = a.view, code = a.groups.indexOf('wounded');
  if (code >= 0) for (let i = 0; i < v.count; i++) if (a.group[i] === code && a.hp[i] > 0 && !v.pose[i] && !c.counters['ward/up/' + v.id[i]]) pose(g, i, v.unit[i] === SURGEON ? 'work' : 'sit'), (a.calm[i] = 1);
}
// ---- The hospital. Nobody fights in it unless a player does.
export function hospital(c: C) {
  const inside = living(c).filter((p) => floorOf(p) === 3 && c.inside('ward'));
  const n = c.counters;
  if (since(c, 'ward/shot') >= 0) return stayDown(c);
  if (surgeon(c) >= 0) n['ward/doctor'] ??= c.tick;
  if (!inside.length) return;
  if (mark(c, 'ward/seen')) c.act({ signal: 'ward/seen' });
  // Somebody who fell past here an hour ago has not been asked. His patience is counted from this, and it would be used up when they come.
  if (c.id === 'ward' && surgeon(c) >= 0 && c.near('surgeon', 7) && mark(c, 'ward/asked')) c.act(lines.surgeon);
  // He is dead before he could ask: nobody is left who would, and it is as if they had shot their way in.
  if (c.id === 'ward' && n['ward/doctor'] !== undefined && surgeon(c) < 0 && c.elapsed >= 3 && since(c, 'ward/asked') < 0 && mark(c, 'ward/shot')) return void c.act({ signal: 'ward/shot' });
  if (since(c, 'ward/pact') >= 0) return;
  const g = host(c), a = g.s.army, v = a.view, code = a.groups.indexOf('wounded');
  // Once they have an agreement, a shot at somebody else who has come up the stairs does not end it. One of the wounded does.
  let hurt = 0;
  if (code >= 0) for (let i = 0; i < v.count; i++) if (a.group[i] === code && a.hp[i] < a.max[i]) hurt++;
  // Whoever comes down with a crash still has his finger on it.
  // Or he is still at it with somebody who has come down after him. From three seconds after he has stepped out of it, it counts.
  const crash = c.id === 'lift' || (c.id === 'ward' && c.elapsed < 3);
  // And what has gone astray until then nobody holds against him.
  if (crash) return void (c.counters['ward/hurt'] = hurt);
  const hit = hurt > (c.counters['ward/hurt'] ?? 0);
  if (!hit && (since(c, 'ward/lit') >= 0 || !inside.some((p) => c.posture(p.id) === 'fire')) || !mark(c, 'ward/shot')) return;
  c.act({ signal: 'ward/shot' });
  // Two of them can still hold a sword. The others stay where they lie.
  for (let i = 0, two = 2; i < v.count && two; i++) {
    if (a.group[i] !== code || !(a.hp[i] > 0) || !v.pose[i] || v.unit[i] === SURGEON) continue;
    pose(g, i, 'join');
    mark(c, 'ward/up/' + v.id[i]);
    two--;
  }
}

// ---- The lesson of the second act: one of theirs climbs in with a red banner, stands in the window, and is hit by his own side.
const POST = { x: 9.5, y: 3.1 };
export function banner(c: C) {
  const n = c.counters;
  if (since(c, 'banner/up') < 0) {
    const p = living(c).find((p) => { const l = floorOf(p); return l === 10 && !heard(c) && c.near(spot(l, -3, 2.6), 9); });
    if (!p || taken(c, 'nets')) return;
    const level = floorOf(p);
    if (warned(c, level > 9 ? 2 : 3) || c.near(spot(level, POST.x, POST.y), 7)) return;
    mark(c, 'banner/up');
    n['banner/level'] = level;
    c.act({ spawn: { unit: 'bearer', at: spot(level, POST.x, POST.y), group: 'banner', fixed: true, pose: 'guard', yaw: TO.hill } });
    c.act({ signal: 'banner/up' });
    return;
  }
  const at = spot(n['banner/level'], POST.x, POST.y, 1), t = since(c, 'banner/up');
  if (t > 1.6 && mark(c, 'banner/horn')) blow(c);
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
const RUN: Record<string, number> = { front: 1.6, ranks: 1.2, bridge: 5, climbers: 6, saws: 6, 'life/listener/0': 6 };
const FLEE = 7;
/** His own walk, and only the mission leads him. He stands when he stands. */
export const ON_FOOT = 8;
export function run(c: C, ...groups: string[]) {
  for (const id of groups) mark(c, 'run/' + id);
}
/**
 * The rows stand between the carts and a house that is about to come down. Away from the player is against its wall: there they crouched in each other until it fell on them, and others
 * before a parked car. So they run round it, each by the nearer side, as a crowd with a way (herd.ts), and whoever is out of sight there is gone.
 */
const AWAY: Record<string, Vec3[]> = {
  'rows/west': [[97, -34.5, 78], [84, -31, 60], [66, -21, 40]],
  'rows/east': [[152, -34.8, 101], [176, -35.3, 92], [188, -35.5, 70]],
};
const wayOut = (c: C, i: number) => { const v = host(c).s.army.view, far = ([x, , z]: Vec3) => Math.hypot(v.x[i] - x, v.z[i] - z); return far(AWAY['rows/west'][0]) < far(AWAY['rows/east'][0]) ? 'rows/west' : 'rows/east'; };
function sendOff(c: C, i: number) {
  const g = host(c), a = g.s.army, id = wayOut(c, i);
  let code = a.groups.indexOf(id);
  if (code < 0) code = a.groups.push(id) - 1;
  a.group[i] = code;
  // The first of them opens the way, the others join him.
  if (!g.s.herds.some((h) => h.group === code)) return void c.act({ herd: id, way: AWAY[id], width: 12 });
  joins(c, i);
}
function joins(c: C, i: number) {
  const g = host(c), a = g.s.army;
  pose(g, i, 'flee');
  a.herd[i] = 1;
  a.coast[i] = a.startle[i] = 0;
}
/** Some metres of room on his way out, a little to the side if need be. */
function room(c: C, i: number) {
  const g = host(c), a = g.s.army, v = a.view, x = v.x[i], z = v.z[i], [X0, , Z0] = AWAY[wayOut(c, i)][0], ahead = Math.atan2(X0 - x, Z0 - z), beside: number[] = [];
  for (let j = 0; j < v.count; j++) if (j !== i && a.hp[j] > 0 && Math.abs(v.x[j] - x) < 4.2 && Math.abs(v.z[j] - z) < 4.2) beside.push(j);
  return [0, 0.5, -0.5, 1.1, -1.1].some((turn) => [0.6, 1.2, 1.8].every((d) => {
    const X = x + Math.sin(ahead + turn) * d, Z = z + Math.cos(ahead + turn) * d;
    return beside.every((j) => Math.hypot(v.x[j] - X, v.z[j] - Z) > 0.5) && !g.world.blocked(X, g.world.groundHeight(X, Z, v.y[i] + 0.4), Z, 0.25, 1.6);
  }));
}
export function runners(c: C) {
  const g = host(c), a = g.s.army, v = a.view, [ex, , ez] = areas.steps.center;
  for (const id in RUN) {
    if (since(c, 'run/' + id) < 0) continue;
    const code = a.groups.indexOf(id), want = Math.floor(((c.tick - c.counters['run/' + id]) + 1) / RUN[id]) - Math.floor((c.tick - c.counters['run/' + id]) / RUN[id]);
    for (let n = 0; n < want; n++) {
      // In the rows whoever is nearest to the way out goes first, so that nobody has the next row before him. Each is asked every seventh tick (the two rhythms of RUN repeat after eight and after six: then some would never be asked), and as long as he has no room he stands.
      const rows = id === 'front' || id === 'ranks', list: number[] = [], far = (i: number) => { const [X, , Z] = rows ? AWAY[wayOut(c, i)][0] : [ex, 0, ez]; return (rows ? -1 : 1) * Math.hypot(v.x[i] - X, v.z[i] - Z); };
      for (let i = 0; i < v.count; i++) {
        if (a.group[i] !== code || !(a.hp[i] > 0) || (id === 'climbers' && a.vy[i] <= FALLS) || v.pose[i] === FLEE || c.counters['ran/' + v.id[i]] || (rows && (c.tick + i) % 7)) continue;
        list.push(i);
      }
      const next = list.sort((i, j) => far(j) - far(i) || i - j).find((i) => !rows || room(c, i));
      if (next === undefined) break;
      c.counters['ran/' + v.id[next]] = 1;
      if (rows) sendOff(c, next);
      else pose(g, next, 'flee');
    }
    // Any noise makes the engine put a running man back on guard. These have heard enough.
    for (let i = 0; i < v.count; i++) {
      if (a.group[i] !== code || !(a.hp[i] > 0) || c.counters['ran/' + v.id[i]] !== 1) continue;
      a.startle[i] = 0;
      if (v.pose[i] !== FLEE) pose(g, i, 'flee');
    }
  }
  for (const id in AWAY) {
    const code = a.groups.indexOf(id);
    if (code >= 0) for (let i = 0; i < v.count; i++) if (a.group[i] === code && a.hp[i] > 0 && (v.pose[i] !== FLEE || !a.herd[i])) joins(c, i);
  }
}

/** Follow one flight, retiring only beyond the far landing. Both downward flights
 * on four are barricaded. The men there can still get back to five. */
const STAIRS = [-7.1, 1.1], SEW = 4.4 / 30;
export function stairs(c: C, i: number, k: string, stair: number, up = false) {
  const n = c.counters, g = host(c), v = g.s.army.view, s = STAIRS[(n[k + '/stair'] ??= stair)];
  // Clear the jamb before turning across the corridor on the next floor.
  const side = up ? -1 : 1, out = s + side * 0.95, back = s - side * 0.95;
  const way: [number, number][] = [[out, 1.7], [out, 0], [out, -7.4], [back, -7.4], [back, 1.5], [s - side * 2.5, 1.8]];
  const at = Math.floor(n[k] ?? 0), [x, y] = inTower(v.x[i], v.z[i]);
  // Whatever wakes them, they do not turn round.
  if (v.pose[i] !== 4) pose(g, i, 'work');
  // The flights below five may be gone. Then there is nowhere to run to.
  if (cut(c) && v.y[i] < levels[4] + 0.5 && v.y[i] > levels[2] + 0.6) {
    v.anim[i] = anim.cower;
    return false;
  }
  if (at >= way.length) {
    c.retire(v.id[i]);
    return true;
  }
  const dx = way[at][0] - x, dy = way[at][1] - y, d = Math.hypot(dx, dy);
  if (d < 0.35) {
    n[k] = at + 1;
    return false;
  }
  const [X, Z] = flat(x + (dx / d) * SEW, y + (dy / d) * SEW), h = g.world.groundHeight(X, Z, v.y[i] + 0.5);
  v.yaw[i] = Math.atan2(v.x[i] - X, v.z[i] - Z);
  v.x[i] = X;
  v.z[i] = Z;
  if (Math.abs(h - v.y[i]) < 0.8) v.y[i] = h;
  v.anim[i] = anim.flee;
  v.phase[i] = (v.phase[i] + 0.03) % 1;
  return false;
}
/** The sewers do not fight. They take the stairs that are farther from whoever has come in, one behind the other, and are gone. */
export function sewers(c: C) {
  const n = c.counters, g = host(c), a = g.s.army, v = a.view, code = a.groups.indexOf('sewers');
  if (code < 0 || since(c, 'five/seen') < 0) return;
  if (n['five/stair'] === undefined) {
    const p = living(c).find((p) => floorOf(p) === 5) ?? living(c)[0], x = p ? inTower(p.position[0], p.position[2])[0] : 0;
    n['five/stair'] = Math.abs(x - STAIRS[0]) > Math.abs(x - STAIRS[1]) ? 0 : 1;
  }
  let order = 0;
  for (let i = 0; i < v.count; i++) {
    if (a.group[i] !== code || !(a.hp[i] > 0)) continue;
    if (v.pose[i] !== 4) pose(g, i, 'work');
    if (since(c, 'five/seen') < 0.6 + 0.55 * order++) continue;
    if (stairs(c, i, 'sew/' + v.id[i], n['five/stair'])) return;
  }
}

/** Soldiers know nothing of the rubble that has come up in front of the steps, and would walk against it for ever. So its squares are taken off their map. */
export function rubble(c: C) {
  if (!c.counters['took/front'] && c.piece('heap') <= 0) return;
  const { land } = host(c);
  // A check point or a stone near by can bring them back, so this looks again.
  if (c.tick % 20) return;
  for (let j = 0; j < land.count; j++) {
    const [x, y] = inTower(land.x[j], land.z[j]);
    if (Math.abs(x + 3.3) > 7.6 || y < 29.5 || y > 39 || land.y[j] > levels[0] + 1.5) continue;
    for (let d = 0; d < 8; d++) {
      const to = land.links[j * 8 + d];
      if (to < 0) continue;
      land.links[j * 8 + d] = -1;
      land.cuts++;
      for (let e = 0; e < 8; e++) if (land.links[to * 8 + e] === j) land.links[to * 8 + e] = -1;
    }
  }
}
