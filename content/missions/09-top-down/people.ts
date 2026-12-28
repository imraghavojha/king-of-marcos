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
  pose(g, i, 'spectate');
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
/** Two in one place, whatever brought them there: one steps aside. The engine keeps those who walk apart, but not from one who stands and looks. */
export function apart(c: C) {
  if (c.tick % 3) return;
  const g = host(c), a = g.s.army, v = a.view;
  if (c.tick % 15 === 0)
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || v.engine[i]) continue;
      for (let j = 0; j < i; j++) {
        const x = v.x[i] - v.x[j], z = v.z[i] - v.z[j];
        if (x * x + z * z > 0.07 || !(a.hp[j] > 0) || v.engine[j] || Math.abs(v.y[i] - v.y[j]) > 0.5) continue;
        // The one who has nothing to do there. Whoever works or sits stays where his work is.
        const k = v.pose[i] ? j : i, runs = [k, i, j].find((q) => v.pose[q] === FLEE || (!v.pose[q] && a.panic[q] > 0));
        if (!v.pose[k] || v.pose[k] === 6) c.counters['apart/' + v.id[k]] = 12;
        // Two have run into the same corner, and their legs would push them back into it for ever. After two seconds one gives up and sits down beside it.
        if (runs === undefined) continue;
        // Only where he has not moved from the spot meanwhile: in a crowd that runs they brush past each other all the time.
        const n = c.counters, key = 'corner/' + v.id[runs], stays = Math.hypot(v.x[runs] - n[key + '/x'], v.z[runs] - n[key + '/z']) < 0.5;
        if (!stays) [n[key], n[key + '/x'], n[key + '/z']] = [0, v.x[runs], v.z[runs]];
        if (++n[key] < 4) continue;
        for (const k of [key, key + '/x', key + '/z']) delete n[k];
        c.counters['ran/' + v.id[runs]] = CORNERED;
        c.counters['apart/' + v.id[runs]] = 12;
        pose(g, runs, 'sit');
      }
    }
  for (const key in c.counters) {
    if (!key.startsWith('apart/')) continue;
    const i = v.id.indexOf(+key.slice(6)), left = c.counters[key]--;
    if (left <= 0 || i < 0 || !(a.hp[i] > 0)) { delete c.counters[key]; continue; }
    // Away from whoever is too close, or to a side of his own, wherever there is floor at the same height.
    let dx = 0, dz = 0, crowd = false;
    for (let j = 0; j < v.count; j++) {
      const x = v.x[i] - v.x[j], z = v.z[i] - v.z[j], d = Math.hypot(x, z);
      if (j === i || !(a.hp[j] > 0) || d > 0.6 || Math.abs(v.y[i] - v.y[j]) > 0.5) continue;
      crowd = true;
      const turn = v.id[i] * 2.4, near = 0.6 - d;
      dx += d > 0.02 ? (x / d) * near : Math.cos(turn);
      dz += d > 0.02 ? (z / d) * near : Math.sin(turn);
    }
    if (!crowd) { delete c.counters[key]; continue; }
    // The ground under him, and not his feet: on a ramp the engine lets them stand almost half a metre deep in it.
    const way = Math.atan2(dz, dx), floor = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.6);
    for (const turn of [0, 0.8, -0.8, 1.6, -1.6, 2.6]) {
      const x = v.x[i] + 0.1 * Math.cos(way + turn), z = v.z[i] + 0.1 * Math.sin(way + turn), y = g.world.groundHeight(x, z, v.y[i] + 0.6);
      if (Math.abs(y - floor) > 0.15) continue;
      [v.x[i], v.y[i], v.z[i]] = [x, y, z];
      break;
    }
  }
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
    if (gone > 1 && (Math.hypot(p.position[0] - there[0], p.position[2] - there[2]) < THERE || gone > 25)) {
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
    // While the house splits nobody can get up to him any more, and nobody should turn his back on it to try.
    if ((host(c).s.acts.big?.step ?? -1) >= 0 && !settled(c) && mark(c, 'guard/shut')) {
      p.position = [...areas.loom.center];
      c.act({ person: 'guard', mode: 'hide' });
    }
    // The door springs open when the tower splits. He goes by himself, late, and says so in the van.
    if (settled(c) && highest(c) < 8 && mark(c, 'guard/left')) {
      p.position = [...areas.loom.center];
      c.act({ person: 'guard', mode: 'wait' });
    }
    if (warned(c, 3) && mark(c, 'guard/gone')) c.act({ person: 'guard', mode: 'hide' });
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
  // Wherever the floor has taken them, he has found another way by the time they look round.
  const friends = standing(c), friend = friends.find((q) => q.id === p.player) ?? friends[0];
  if (friend && mark(c, 'guard/tick')) n['guard/lost'] = 0;
  if (friend && !riding(c) && leaning(c) < 0 && since(c, 'guard/follows') > 0 && since(c, 'guard/hangs') < 0) {
    const far = Math.abs(p.position[1] - friend.position[1]) > 6;
    n['guard/lost'] = far ? (n['guard/lost'] ?? 0) + 1 : 0;
    if (n['guard/lost'] > 150 && friend.stance === 'stand') {
      const level = floorOf(friend), at = level < 12 && level > 1 ? (Math.hypot(...[0, 2].map((k) => friend.position[k] - areas.eightA.center[k])) > 6 ? spot(level, -7.1, -0.4) : spot(level, 1.1, -0.4)) : behind(c, friend);
      // After fifteen seconds without him it matters more that he is there than that nobody sees him come.
      if (!c.sees(at, 40) || n['guard/lost'] > 450) {
        p.position = [...at];
        n['guard/lost'] = 0;
      }
    }
  }
}

const SURGEON = unit.surgeon;
/** Three steps behind somebody, if one can stand there, else where he stands himself. */
export function behind(c: C, p: { position: Vec3; yaw: number }): Vec3 {
  const { world } = host(c), [x, y, z] = p.position;
  for (const far of [3.6, 2.8, 2]) {
    const X = x + Math.sin(p.yaw) * far, Z = z + Math.cos(p.yaw) * far, Y = world.groundHeight(X, Z, y + 0.5);
    if (Math.abs(Y - y) < 0.6 && !world.blocked(X, Y, Z, 0.3, 1.7) && !world.covered(x, y + 1, z, X, Y + 1, Z)) return [X, Y, Z];
  }
  return [x, y, z];
}
/** However loud it gets now: whoever cannot stand cannot stand. */
function stayDown(c: C) {
  const g = host(c), a = g.s.army, v = a.view, code = a.groups.indexOf('wounded');
  if (code >= 0) for (let i = 0; i < v.count; i++) if (a.group[i] === code && a.hp[i] > 0 && !v.pose[i] && !c.counters['ward/up/' + v.id[i]]) pose(g, i, v.unit[i] === SURGEON ? 'work' : 'sit'), (a.calm[i] = 1);
}
// ---- The hospital. Nobody fights in it unless a player does.
export function hospital(c: C) {
  const inside = living(c).filter((p) => floorOf(p) === 3 && c.inside('ward'));
  if (since(c, 'ward/shot') >= 0) return stayDown(c);
  if (!inside.length) return;
  if (mark(c, 'ward/seen')) c.act({ signal: 'ward/seen' });
  // Somebody who fell past here an hour ago has not been asked. His patience is counted from this, and it would be used up when they come.
  if (c.id === 'ward' && c.near('surgeon', 7) && mark(c, 'ward/asked')) c.act(lines.surgeon);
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
    c.act({ spawn: { unit: 'bearer', at: spot(level, POST.x, POST.y), group: 'banner', fixed: true, pose: 'spectate', yaw: TO.hill } });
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
/** In `ran/`: he has got as far as he can. Nobody sends him on. */
const CORNERED = 2;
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
        if (a.group[i] !== code || !(a.hp[i] > 0) || (id === 'climbers' && a.vy[i] <= FALLS) || v.pose[i] === FLEE || c.counters['ran/' + v.id[i]]) continue;
        const d = Math.hypot(v.x[i] - ex, v.z[i] - ez);
        if (d > far) [far, next] = [d, i];
      }
      if (next < 0) break;
      c.counters['ran/' + v.id[next]] = 1;
      pose(g, next, 'flee');
    }
    // Any noise makes the engine put a running man back on guard. These have heard enough.
    for (let i = 0; i < v.count; i++) {
      if (a.group[i] !== code || !(a.hp[i] > 0) || c.counters['ran/' + v.id[i]] !== 1) continue;
      a.startle[i] = 0;
      if (v.pose[i] !== FLEE) pose(g, i, 'flee');
    }
  }
}

/** Somebody who flees runs straight away from the first player, and stops for good at the first car. So: round it, and not two abreast. */
export function sidestep(c: C) {
  const g = host(c), a = g.s.army, v = a.view, from = c.players[0]?.position;
  if (!from) return;
  for (let i = 0; i < v.count; i++) {
    if (v.pose[i] !== FLEE || !(a.hp[i] > 0) || (c.tick + i) % 4) continue;
    const away = Math.atan2(v.x[i] - from[0], v.z[i] - from[2]), y0 = v.y[i];
    if (Math.hypot(v.x[i] - from[0], v.z[i] - from[2]) > 150) {
      c.retire(v.id[i]);
      continue;
    }
    const free = (turn: number, far: number) => {
      const x = v.x[i] + Math.sin(away + turn) * far, z = v.z[i] + Math.cos(away + turn) * far, y = g.world.groundHeight(x, z, y0 + 0.4);
      return Math.abs(y - y0) < 0.6 && !g.world.blocked(x, y, z, 0.3, 1.6) ? ([x, y, z] as const) : null;
    };
    // Each has a side he prefers, so that the crowd opens like a fan.
    const lean = ((v.id[i] * 7) % 11) / 11 - 0.5, side = v.id[i] % 2 ? 1 : -1;
    if (free(0, 0.65)) {
      const at = free(Math.sign(lean) * 1.5, Math.abs(lean) * 0.3);
      if (at) [v.x[i], v.y[i], v.z[i]] = at;
      continue;
    }
    for (const turn of [0.8, -0.8, 1.5, -1.5, 2.2, -2.2]) {
      const at = free(turn * side, 0.55);
      if (!at) continue;
      [v.x[i], v.y[i], v.z[i]] = at;
      v.yaw[i] = away + turn * side + Math.PI;
      break;
    }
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

/** The engine takes a table top for a floor and puts people on it, who then cannot get down. So they stand beside it. */
export function tables(c: C) {
  if (c.tick % 15) return;
  const v = host(c).s.army.view;
  eachSoldier(c, (i, X, Y, Z) => {
    const level = storey(Y);
    if (v.engine[i] || Y - levels[level - 1] < 0.35) return;
    const [x, y] = inTower(X, Z), on = FURNITURE.find((q) => q.level === level && q.surface === 'wood')?.list.find(([a, b, , half]) => Math.abs(x - a) < half[0] + 0.1 && Math.abs(y - b) < half[2] + 0.1);
    if (!on) return;
    const beside = on[1] + (y > on[1] ? 1 : -1) * (on[3][2] + 0.45);
    [v.x[i], v.y[i], v.z[i]] = spot(level, x, beside, 0.02);
  });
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
