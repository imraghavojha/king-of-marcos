import { unseenNear } from '../../../src/sim/entrance.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { wound } from '../../../src/sim/combat.ts';
import { more } from '../../../src/sim/bosses/way.ts';
import { heed } from '../../../src/shared/stride.ts';
import { stepTo } from '../../../src/sim/lure.ts';
import { guardOf } from '../../../src/sim/pressure.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, cases, depthOf, eaters, indoors, rack, room, stock } from './places.ts';
import { alive, flat, how } from './table.ts';
import { lines } from './lines.ts';

// The Quartermaster, once supper is over. He counts what is in your gun, aloud, from behind his flour, and comes out when
// it is empty. Take the flour away, let him count wrong, or take his book. In the kitchen he cuts the sacks open: in that
// dust nobody should fire a shot, him included. He never dies of it. He sits down and counts.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Behind the trolley: from the table nobody can hit him, from beside the counter somebody can. Later beside the stoves. */
const COVER: Vec3 = room(-2.45, 1.95), STOVE: Vec3 = room(0.2, 5.6), /** Open floor between the two. His corner is narrow, and left to himself he climbs the units in it. */ FLOOR: Vec3 = room(-0.3, 3.15);
const HIDES = 1, OUT = 2, DUST = 3;
/** Metres. */
const LADLE = 2.5;
const OUT_FOR = 6.5, /** Seconds without a shot after which he has had enough of waiting. */ BORED = 17, DUST_FOR = 13, /** Seconds from his first step out, the walk to the open floor included. */ SEEN = 5, DUST_AGAIN = 15, CLOUD = 3.4;
export const beaten = (c: C) => c.counters.beaten !== undefined;
const enter = (c: C, to: number) => { c.counters.host = to; c.counters['host/at'] = c.tick; };

/** How many of the eight get up against you. */
const against = (c: C) => (c.counters['tb/end'] && how(c) !== 'late' ? Math.max(2, c.counters.spoons ?? 0) : eaters.length);
/** The others keep their seats while the house comes down. Whoever is hurt, or has you standing over him, gets up and goes. */
export function settle(c: C) {
  if (beaten(c)) return;
  const g = host(c), a = g.s.army, v = a.view, from = against(c);
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] > 0 && v.pose[i] === 1 && a.groups[a.group[i]] === 'riggers') a.calm[i] = 1;
    const k = a.hp[i] > 0 ? /^eater(\d)$/.exec(a.groups[a.group[i]] ?? '') : null;
    if (!k || +k[1] < from || c.counters['left/' + k[1]] !== undefined) continue;
    a.calm[i] = 1;
    if (a.hp[i] < a.max[i] || alive(c).some((p) => flat(p.position, [v.x[i], 0, v.z[i]]) < 3.2)) { mark(c, 'left/' + k[1]); pose(g, i, 'flee'); }
    else if (!v.pose[i] || v.pose[i] === 2) pose(g, i, 'sit');
  }
}

export function rise(c: C) {
  if (!mark(c, 'risen')) return;
  // Every spoon that is down is a man who gets up. Whoever is still eating has made up his mind.
  const n = against(c);
  for (let i = 0; i < n; i++) c.act({ group: 'eater' + i, pose: 'join' });
  if (n < eaters.length) c.act(cue('guards/stay'));
  for (const group of ['door', 'guard']) c.act({ group, pose: 'join' });
  // From the table nobody sees that corner. Whoever stands right in front of it does: then he comes from where nobody is looking.
  const from = alive(c).some((p) => flat(p.position, COVER) < 6) ? unseenNear(host(c), COVER) : undefined;
  c.act({ spawn: { unit: 'boss', boss: 'quartermaster', at: from && flat(from, COVER) < 26 ? from : COVER, group: 'host', contingent: 'redBoar', pose: 'patrol', yaw: 0 } });
  c.act({ spawn: { unit: 'pavise', at: room(-0.3, 2.3), group: 'shields', count: Math.min(3, 1 + c.players.length), contingent: 'redBoar', fixed: true } });
  enter(c, HIDES);
}

/** Moves him over the floor of the house. Only while he hides, so that nobody but this file has a say then. */
function towards(c: C, i: number, to: Vec3, pace: number) {
  const g = host(c), v = g.s.army.view, { land, world } = g, at: Vec3 = [v.x[i], v.y[i], v.z[i]], { counters: n } = c;
  if (flat(at, to) < 0.35) { v.anim[i] = anim.brace; return; }
  if (c.tick % 10 === 0 || n['host/x'] === undefined) {
    const from = land.near(at, 3), goal = from < 0 ? -1 : land.near(to, 3, land.part[from]);
    let way: ArrayLike<number> | null | undefined = null;
    if (goal >= 0) { land.spread(from, 60, goal); way = land.route(goal); }
    const k = way && way.length > 3 ? 3 : 0;
    [n['host/x'], n['host/z']] = way && way.length > 2 ? [way[k], way[k + 2]] : [to[0], to[2]];
  }
  const dx = n['host/x'] - at[0], dz = n['host/z'] - at[2], d = Math.hypot(dx, dz) || 1, k = Math.min(1, pace / 30 / d), X = at[0] + dx * k, Z = at[2] + dz * k, Y = world.groundHeight(X, Z, at[1] + 0.5);
  v.yaw[i] = Math.atan2(-dx, -dz);
  if (Y - at[1] < 0.7 && at[1] - Y < 1.3 && !world.blocked(X, Y, Z, 0.28, 1.7)) [v.x[i], v.y[i], v.z[i]] = [X, Y, Z];
  v.anim[i] = anim.walk;
  v.phase[i] = (v.phase[i] + pace * 0.017) % 1;
}
/** Who holds a gun that he can hear being emptied. */
const shooters = (c: C) => alive(c).filter((p) => flat(p.position, areas.pass.center) < 26 && (indoors(p.position, 9)));
const empty = (p: PlayerState) => p.ammo === 0 || p.reloading;
export const cloudy = (c: C) => { const t = since(c, 'dust'); return t >= 0 && t < DUST_FOR && c.counters['dust/lit'] === undefined; };

export function stores(c: C) {
  const him = c.boss('quartermaster');
  if (!him || beaten(c)) return;
  // They have gone, and he has a house to put in order.
  if (c.id !== 'supper' && c.id !== 'house' && !alive(c).some((p) => indoors(p.position, 9))) return;
  const g = host(c), a = g.s.army, v = a.view, i = v.id.indexOf(him.id), { counters: n } = c;
  if (i < 0) return;
  const at: Vec3 = [v.x[i], v.y[i], v.z[i]];
  // Four rifles are through with him in a second, before he has counted a single round. He has no more health for that, but
  // nobody shoots him past something he has not done yet: first he stands in the open, then he opens the flour.
  const least = n.dust !== undefined ? 0 : since(c, 'host/came') < SEEN ? 0.6 : 0.4;
  if (a.hp[i] > 0) a.hp[i] = Math.max(a.hp[i], a.max[i] * least);
  const drop = (key: string, used: boolean, what: Action[], under: Vec3, reach: number) => {
    if (!used || !mark(c, key)) return;
    for (const x of what) c.act(x);
    c.act(lines.shelf);
    // The second time he has heard it coming.
    if (flat(at, under) < reach && !(since(c, 'fell/hit') >= 0 && since(c, 'fell/hit') < 6)) { n['fell/hit'] = c.tick; wound(g, i, 150, [0, -4, 0], 'crush'); }
  };
  // The strap holds what he stands behind.
  drop('fell/cases', c.used('cutBand'), [cases, { collapse: stock.id, panels: [0] }, cue('cases/spill')], areas.spill.center, 4.6);
  drop('fell/rack', c.used('pullChain') || c.used('shootLatch'), [rack, cue('rack/fall')], areas.beneath.center, 3.4);
  // His book, in somebody else's hands.
  // Nobody can take it before he has once come out from behind the flour: first there has to be a man who counts.
  const book = g.s.props.find((p) => p.id === 'book')!;
  if (!c.used('book')) book.active = n['host/came'] !== undefined;
  if (c.used('book') && mark(c, 'book/taken')) { c.act(lines.ledger); c.act(cue('book/taken')); n['book/at'] = c.tick; }
  if (since(c, 'book/taken') > 2.6 && !beaten(c)) return down(c, i, at, true);
  // A shelf on his head brings him out from behind it. What happens to him happens on the open floor, where everybody sees it.
  if (a.hp[i] > 0 && a.hp[i] < 90 && n['host/came'] !== undefined && n['host/walks'] === undefined) return down(c, i, at, false);
  const shaken = n['fell/hit'] === c.tick;

  const mode = n.host ?? HIDES, t = since(c, 'host/at'), guns = shooters(c), inside = alive(c).some((p) => indoors(p.position) && depthOf(p.position) > 0.9);
  for (const e of g.events) if (e.type === 'shot') n['shot/at'] = c.tick;
  count(c, guns);
  // When he hands back to combat his shields must still yield if he is
  // pinned against one of them. On the open floor only separate close contacts.
  const space = mode === OUT && n['host/walks'] === undefined ? 0.4 : 0.65;
  for (let j = 0; j < v.count; j++) {
    const x = v.x[j] - at[0], z = v.z[j] - at[2], d = Math.hypot(x, z);
    if (j === i || !(a.hp[j] > 0) || d > space || Math.abs(v.y[j] - at[1]) > 1.2) continue;
    stepTo(g, j, d > 0.05 ? [v.x[j] + x / d, v.y[j], v.z[j] + z / d] : room(-1.4, 2.6), 0.06, j);
  }
  if (mode === HIDES || mode === DUST) {
    if (v.pose[i] !== 8) { pose(g, i, 'patrol'); a.steady[i] = 4e9; a.calm[i] = 1; }
    a.stun[i] = a.vx[i] = a.vz[i] = 0;
    towards(c, i, mode === DUST ? STOVE : COVER, 2.6);
  }
  if (mode === HIDES) {
    if (t > 1.5 && mark(c, 'said/behind')) c.act(lines.behind);
    const dry = guns.find((p) => empty(p) && depthOf(p.position) < 3), quiet = Math.min(t, n['shot/at'] === undefined ? 99 : since(c, 'shot/at'));
    if (shaken || (t > 2.5 && (dry || inside || (guns.length && quiet > BORED)))) {
      if (!shaken) { if (dry) c.act(lines.none); else if (!inside) c.act(lines.saving); else if (mark(c, 'said/behind')) c.act(lines.behind); }
      c.act(cue('host/out'));
      mark(c, 'host/came');
      enter(c, OUT);
      n['host/walks'] = c.tick;
    }
  } else if (mode === OUT && n['host/walks'] !== undefined) {
    // On his own feet as far as the open floor. Then he is a man like the others.
    a.stun[i] = a.vx[i] = a.vz[i] = 0;
    const walks = since(c, 'host/walks');
    towards(c, i, FLOOR, 3.4);
    if (flat(at, FLOOR) < 0.5 || walks > 3) {
      // If the passage stays blocked, fight from here. The next turn
      // starts from the last step he could actually take.
      delete n['host/walks'];
      pose(g, i, 'join');
      a.steady[i] = 0;
      n['host/at'] = c.tick;
    }
  } else if (mode === OUT) {
    // The army gives every blow the time for one step aside, and takes it out of the pause. His ladle is longer than that, and whoever got away has to come back.
    const was = n['host/wind'] ?? 0;
    if (a.wind[i] > was) { a.wind[i] += more(LADLE) - heed(); a.windup[i] += more(LADLE) - heed(); }
    else if (was && !a.wind[i]) a.delay[i] += heed() + more(LADLE);
    n['host/wind'] = a.wind[i];
    // Caught on something: down from it, and round it.
    if (a.jam[i] > 45) { pose(g, i, 'patrol'); a.steady[i] = 4e9; a.calm[i] = 1; a.jam[i] = 0; n['host/walks'] = c.tick; return; }
    // Under half he goes to his stoves, and opens the sacks.
    if (a.hp[i] < a.max[i] * 0.62 && since(c, 'host/came') > SEEN) { enter(c, DUST); c.act(cue('host/back')); }
    else if (t > OUT_FOR && !inside && n['fell/cases'] === undefined && !guns.some(empty)) { enter(c, HIDES); c.act(cue('host/back')); }
  } else {
    if (flat(at, STOVE) < 1.2 && !cloudy(c) && (n.dust === undefined || since(c, 'dust') > DUST_FOR + DUST_AGAIN || n['dust/lit'] !== undefined && since(c, 'dust/lit') > DUST_AGAIN)) {
      n.dust = c.tick;
      delete n['dust/lit'];
      [n['dust/x'], n['dust/z']] = [at[0], at[2]];
      if ((n['said/dust'] = (n['said/dust'] ?? 0) + 1) < 3) c.act(lines.dust);
      c.act(cue('dust/up'));
      for (const k of ['a', 'b', 'c']) c.act(cue('dust/' + k));
    }
    // He does not stay in it for ever: it gets thin, and he comes.
    if (t > 11 && !cloudy(c) && since(c, 'dust') < DUST_FOR + 6) { pose(g, i, 'join'); a.steady[i] = 0; enter(c, OUT); a.hp[i] = Math.min(a.hp[i], a.max[i] * 0.6); }
  }
  if (cloudy(c) && since(c, 'dust') > 1.2) {
    const mid: Vec3 = [n['dust/x'], COVER[1], n['dust/z']];
    if (g.events.some((e) => (e.type === 'shot' && flat(e.origin, mid) < CLOUD) || ((e.type === 'soldierHit' || (e.type === 'impact' && e.energy > 60)) && flat(e.position, mid) < CLOUD) || (e.type === 'explosion' && flat(e.position, mid) < CLOUD + 2))) {
      n['dust/lit'] = c.tick;
      c.act(cue('dust/lit'));
      c.act({ blast: [mid[0], mid[1] + 1.2, mid[2]], radius: CLOUD + 0.6, damage: 60 });
      if (flat(at, mid) < CLOUD) wound(g, i, 120, [0, 3, 0], 'blast');
    }
  }
}
/** He says what is left in the gun that is nearest to him. It is always right. */
function count(c: C, guns: PlayerState[]) {
  const { counters: n } = c, p = guns.sort((a, b) => flat(a.position, areas.pass.center) - flat(b.position, areas.pass.center))[0];
  if (!p || c.kills < 0) return;
  // Three times, so that they know what he does. After that now and then.
  const was = n['heard/ammo'] ?? 99, by = n['heard/by'];
  n['heard/ammo'] = p.ammo;
  n['heard/by'] = p.id;
  if (by !== p.id || p.ammo >= was || p.reloading) return;
  for (const [left, line] of [[5, lines.five], [2, lines.two]] as const) if (was > left && p.ammo <= left && p.ammo > 0 && !(since(c, 'said/left') >= 0 && since(c, 'said/left') < ((n['said/often'] ?? 0) < 3 ? 2 : 20))) { n['said/often'] = (n['said/often'] ?? 0) + 1; n['said/left'] = c.tick; c.act(line); }
}
/** Both hands on her bolt and the face to a steel door. Whoever wants something from you then has to come up to you: nobody
 * shoots you from where you cannot see him. */
export function atBolt(c: C) {
  const g = host(c);
  for (const p of alive(c)) if (p.use === 'work' && flat(p.position, areas.ice.center) < 3.4) guardOf(g, p).shot = Math.max(guardOf(g, p).shot, c.tick + 45);
}
/** He sits down and counts where the fight ended. Nobody who still fights fights for him. */
function down(c: C, i: number, at: Vec3, book: boolean) {
  c.counters['beaten/x'] = at[0];
  c.counters['beaten/z'] = at[2];
  mark(c, 'beaten');
  c.retire(host(c).s.army.view.id[i], true);
  c.act(cue('host/beaten'));
  c.act(book ? lines.bookBeaten : lines.beaten);
  // The inactive ledger carries his seat in snapshots, including a late join.
  c.act({ moveProp: 'book', at });
  c.act({ setProp: 'book', active: false });
  for (let k = 0; k < eaters.length; k++) c.act({ group: 'eater' + k, pose: 'flee' });
  c.act({ group: 'shields', pose: 'flee' });
}
/** His men run out from under the roof. He does not leave thirty-one sacks alone. */
export function staysBehind(c: C) {
  const him = c.boss('quartermaster'), v = host(c).s.army.view, i = him ? v.id.indexOf(him.id) : -1;
  if (i >= 0 && !beaten(c)) down(c, i, [v.x[i], v.y[i], v.z[i]], false);
}
