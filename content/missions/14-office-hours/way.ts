import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { hurt as wound } from '../../../src/sim/combat.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cast, doing, engage, hurt, leave, one, play, rise, tell, towards } from '../10-epiphany/cast.ts';
import { lines } from './lines.ts';
import { areas, OLD_MAIN, targets, TURN } from './places.ts';
import { barrel, fired, turned } from './works.ts';

// A way through "gun" without a shot: in front of the gun. Wherever its barrel points everybody runs, so the only empty place on the lawn is
// the one before its muzzle. Whoever stands there with nothing in his hands that bangs is no longer an enemy but a target, and the whole army
// stops to see the master hit him. The barrel goes round, and he has to go with it: at fourteen metres a walk to the wagons, a jog to the
// camp, a stroll to the tower. A ball that hits nothing has to be accounted for on paper, so the master waits until there is something behind
// him. Then the arm goes down and everybody puts his hands over his ears. The first time the match goes out, and whoever has jumped aside has to
// be back before they lose their patience. The second time it does not, and there are three and a half seconds.
// All memory is in the saved counters, and the picture hears of it by signals way/<what>. It hangs on life.ts and needs nothing of works.ts.
type C = MissionContext;
const [GX, GY, GZ] = areas.gun.center;
/** Along the barrel's line: from where, how far, and how many radians beside it still count. Whoever is in it may stray further. */
const FROM = 5.5, TO = 42, IN = 0.17, STAY = 0.3;
/** Seconds: in the line before they stop, out of it before they go on, how long nobody falls for it again after a shot. */
const NOTICE = 0.4, LOST = 2.2, SULK = 5;
/** When the barrel begins to move they all stop, make a ring round an empty place before it, and he points there. So long they wait for somebody to come. */
const HUSH = 7;
/** So long he has to have been in it before the master has blown on his match, and so long the arm takes on its way down. */
const READY = 4, ARM = 1.3;
/** After the first match has gone out: how long they laugh, and how long it takes him to light another one. */
const LAUGH = 2.6, AGAIN = 6;
/** How far away they still stop, and how near they come to see it: the longer it goes on, the nearer. */
const CROWD = 60, RING = 12, CLOSE = 5.5;
const val = (c: C, key: string) => c.counters[key] ?? 0;
const has = (c: C, key: string) => c.counters[key] !== undefined;
const round = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** `r` metres before the muzzle when the hoist has run for `t` seconds. Negative: behind the breech. */
export const before = (t: number, r: number): Vec3 => { const y = barrel(t); return [GX - Math.sin(y) * r, GY, GZ - Math.cos(y) * r]; };
/** The chalk line on the grass, thirteen metres from the gun, and how high the grass is there after every second of the hoist. */
export const CHALK = 13;
const GRASS = [15.28, 15.25, 15.23, 15.22, 15.2, 15.18, 15.15, 15.12, 15.09, 15.06, 15.06, 15.06, 15.06, 15.06, 15.07, 15.16, 15.31, 15.47, 15.65, 15.84, 16.02, 16.21, 16.21, 16.21, 16.21, 16.21, 16.26, 16.32, 16.38, 16.42, 16.46, 16.49, 16.5];
export const chalk = (t: number): Vec3 => { const k = Math.min(GRASS.length - 2, Math.floor(t)), [x, , z] = before(t, CHALK); return [x, GRASS[k] + (GRASS[k + 1] - GRASS[k]) * Math.min(1, t - k), z]; };
/** Radians beside the barrel's line, and metres from the gun. */
function beside(c: C, x: number, z: number): [number, number] {
  return [round(Math.atan2(GX - x, GZ - z) - barrel(turned(c))), Math.hypot(x - GX, z - GZ)];
}
/** What it rests on at this moment, or -1. Between two of them there is only grass behind whoever stands there. */
export const resting = (t: number) => targets.findIndex((x, i) => t >= x.from && (t <= x.to || (i === targets.length - 1 && t >= x.from)));
/** Lines the author may add to lines.ts. As long as they are not there nobody says anything. */
const say = (c: C, id: 'dare' | 'follow' | 'aside') => { const l = (lines as Record<string, { speaker: string; line: string }>)[id]; if (l && mark(c, 'way/said/' + id)) c.act(l); };

/** Somebody alive in the line, and the gun can see him. */
function inLine(c: C, wide: number) {
  const w = host(c).world;
  return c.players.find((p) => {
    const [x, y, z] = p.position, [a, d] = beside(c, x, z);
    if (p.health <= 0 || Math.abs(a) > wide || d < FROM || d > TO || Math.abs(y - GY) > 7) return false;
    const [ox, , oz] = before(turned(c), 3), dx = x - ox, dy = y + 1.2 - GY - 1.7, dz = z - oz, n = Math.hypot(dx, dy, dz);
    return w.ray(ox, GY + 1.7, oz, dx / n, dy / n, dz / n, n - 0.5) < 0;
  });
}

/** Everybody who is after them stops and looks on. `them`: whom they look at. */
function crowd(c: C, them: Vec3, ears: boolean, empty: boolean) {
  const g = host(c), { world } = g, a = g.s.army, v = a.view, ring = Math.max(CLOSE, RING - val(c, 'way/walked') / 30 * 0.35), out = since(c, 'way/dud'), laugh = out >= 0 && out < LAUGH;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || a.boss[i] || v.engine[i] || a.climb[i] || a.vy[i] || a.stun[i]) continue;
    const id = v.id[i], key = 'way/man/' + id, mine = has(c, key), dx = v.x[i] - them[0], dz = v.z[i] - them[2], d = Math.hypot(dx, dz);
    // The barrel is stronger than being curious, and so is a red flag.
    if (v.pose[i] === poses.indexOf('flee') || has(c, 'life/flag/' + id)) { delete c.counters[key]; continue; }
    if (!mine) {
      // Whoever comes round the corner later runs on until he sees it, and stops then.
      if (v.pose[i] || d > CROWD || (c.tick + id) % 4 || world.covered(v.x[i], v.y[i] + 1.6, v.z[i], them[0], them[1] + 1.4, them[2])) continue;
      c.counters[key] = c.tick;
      pose(g, i, 'patrol');
      a.steady[i] = 4e9;
    }
    if (c.tick - c.counters[key] < 6 + (id * 7) % 14) continue;
    if (ears) { doing(c, i, 'duck', [GX, GY, GZ]); continue; }
    // From behind they push forward to see something, but nobody goes before the muzzle for it.
    if (laugh) { doing(c, i, id % 3 ? 'cheer' : 'point', id % 2 ? [GX, GY, GZ] : them); continue; }
    if (d > ring + (id % 5)) {
      const to: Vec3 = [v.x[i] - (dx / d) * 1.2, v.y[i], v.z[i] - (dz / d) * 1.2], [side, far] = beside(c, to[0], to[2]);
      if (far > 6 && Math.abs(side) > 0.5 && !world.blocked(to[0], v.y[i] + 0.5, to[2], 0.35, 1.1)) { towards(c, i, to, 2.2); continue; }
    }
    const beat = (c.tick / 30 + id * 1.7) % 9;
    // That is the place. Not here, there.
    if (empty) { doing(c, i, beat < 5 ? 'point' : beat < 6.5 ? 'shout' : 'stand', them); continue; }
    doing(c, i, beat < 1.6 ? 'cheer' : beat < 3 ? 'point' : beat < 4 ? 'shout' : 'stand', beat > 6.5 ? [GX, GY, GZ] : them);
  }
}
/** The show is over, and they remember what they are there for. After the shot they have something else to do: it was their own powder. */
function release(c: C, how: 'join' | 'flee') {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    const key = 'way/man/' + v.id[i];
    if (!has(c, key)) continue;
    delete c.counters[key];
    if (a.hp[i] <= 0) continue;
    a.steady[i] = 0;
    if (v.pose[i] && v.pose[i] !== poses.indexOf('flee')) pose(g, i, how);
  }
  // Nobody runs for ever, see regroup in works.ts.
  if (how === 'flee') c.counters.regroup = Math.max(c.counters.regroup ?? 0, c.tick + 270);
}

const MASTER = 'way/master', AWAY: Vec3[] = [[-741, 16, 66], [-739, 14.6, 52], [-742, 13.3, 22]];
function master(c: C, them: Vec3 | undefined, going: number, there = true) {
  const t = turned(c), post = before(t, -2.9), shot = since(c, 'gun/fired'), line = before(t, 14), dud = since(c, 'way/dud'), idle = (c.tick / 30) % 16;
  if (hurt(c, MASTER)) { rise(c, MASTER); return; }
  if (shot >= 0) {
    // He looks where it has gone. Then he sees where it has gone.
    if (shot < 5) play(c, MASTER, 0, [[0, 'duck'], [0.5, 'cheer', undefined, line], [2.2, 'stand', undefined, line], [3.6, 'duck', undefined, line]], shot); else leave(c, MASTER, AWAY, 3.6);
    return;
  }
  if (has(c, 'gun/lit') || (has(c, 'life/flag/used') && !has(c, 'life/flag/down'))) { play(c, MASTER, 0, [[0, 'duck', undefined, line]], 0); return; }
  if (going >= 0) { play(c, MASTER, 0, [[0, 'work', post, before(t, 1)]], going); return; }
  // It is the match. It has never been the master.
  if (dud >= 0 && dud < AGAIN - 1) { play(c, MASTER, 0, [[0, 'stand', post, before(t, 1)], [0.8, 'work', undefined, before(t, 1)], [4, 'salute', undefined, them ?? line]], dud); return; }
  if (them && (!there || since(c, 'way/on') < 0)) { play(c, MASTER, 0, [[0, 'shout', post, c.nearest(post)?.position], [1.2, 'point', undefined, them], [4.5, 'shout', undefined, c.nearest(post)?.position], [5.6, 'point', undefined, them]], since(c, 'way/hush') % 8, 2.6); return; }
  if (them) { play(c, MASTER, 0, [[0, 'shout', post, them], [1.4, 'point', undefined, them], [3, 'salute', undefined, them]], since(c, 'way/on'), 2.6); return; }
  // Nobody there. He walks round with it, for it is his, and looks along it.
  if (t > 0) play(c, MASTER, 0, [[0, 'stand', post, line], [5, 'salute', undefined, line], [9, 'point', undefined, line], [11, 'stand', undefined, line]], idle, 2);
  else play(c, MASTER, 0, [[0, 'work', post, before(0, 1)], [6, 'salute', undefined, OLD_MAIN], [10, 'stand', undefined, OLD_MAIN], [13, 'point', undefined, before(5, 14)]], idle);
}

function ends(c: C, why: 'lost' | 'shot') {
  if (has(c, 'way/on')) c.act({ signal: 'way/off' });
  for (const key of ['way/on', 'way/out', 'way/arm']) delete c.counters[key];
  release(c, why === 'shot' ? 'flee' : 'join');
}

export const wayMen: Action[] = [one(MASTER, 'engineer', before(0, -2.9))];
export function way(c: C) {
  const n = c.counters, g = host(c);
  if (mark(c, 'way')) engage(c, MASTER);
  if (c.id !== 'gun') { if (has(c, 'way/on')) ends(c, 'lost'); master(c, undefined, -1); return; }
  // The flag has had him on the ground with all the others. Now he is his own master again.
  if (has(c, 'life/flag/down') && mark(c, 'way/again')) engage(c, MASTER);
  const t = turned(c), there = cast(c, MASTER).length > 0, on = has(c, 'way/on'), lit = has(c, 'gun/lit');
  if (fired(c)) {
    // Whoever still stands there has been told by everybody.
    if (mark(c, 'way/ball') && has(c, 'way/lights')) for (const p of c.players) {
      const [a, d] = beside(c, p.position[0], p.position[2]);
      if (d > 3 && d < TO && Math.cos(a) > 0 && Math.abs(Math.sin(a)) * d < 1.4 && Math.abs(p.position[1] - GY) < 5) wound(g, p, 75, [GX, GY + 1.7, GZ], true);
    }
    if (on && since(c, 'gun/fired') > 0.6) ends(c, 'shot');
    master(c, undefined, -1);
    return;
  }
  // The chain runs on for two seconds after the match, see gun in works.ts. What he has aimed at stays aimed at.
  if (has(c, 'way/turn') && !fired(c)) n['gun/turn'] = n['way/turn'];
  const who = t > 0 && there ? (lit ? c.nearest([GX, GY, GZ]) : inLine(c, on ? STAY : IN)) : undefined, loud = c.noise > 24 || (on && !lit && hurt(c, MASTER));
  if (who) { n['way/seen'] = Math.min(NOTICE * 30, val(c, 'way/seen') + 1); delete n['way/out']; } else { n['way/seen'] = 0; if (on) mark(c, 'way/out'); }
  // The wedge shot to pieces is as good as a shot at them.
  if (loud || (has(c, 'life/wedge/split') && since(c, 'life/wedge/split') < 1)) n['way/sulk'] = c.tick;
  const sulks = since(c, 'way/sulk'), calm = sulks < 0 || sulks > SULK;
  // It moves! Nobody has ordered that.
  if (there && calm && !lit && t > 0 && mark(c, 'way/hush')) { mark(c, 'way/on'); c.act({ signal: 'way/hush' }); }
  const hush = since(c, 'way/hush'), waits = hush >= 0 && hush < HUSH && !has(c, 'way/came');
  if (who && has(c, 'way/on') && val(c, 'way/seen') >= NOTICE * 30 && mark(c, 'way/came')) { c.act({ signal: 'way/on' }); say(c, 'dare'); }
  if (loud) { if (on) ends(c, 'lost'); if (!there) return; }
  else if (!on) {
    if (who && !lit && val(c, 'way/seen') >= NOTICE * 30 && calm) { mark(c, 'way/on'); mark(c, 'way/came'); c.act({ signal: 'way/on' }); say(c, 'dare'); }
  } else if (!lit && !waits && (since(c, 'way/out') > (since(c, 'way/dud') < LAUGH && has(c, 'way/dud') ? LAUGH : LOST) || !there)) ends(c, 'lost');
  if (!has(c, 'way/on')) { master(c, undefined, -1); return; }

  // Nobody in the line: it is the place they look at.
  const them = who ? who.position : before(t + 0.4, 13);
  if (who) n['way/walked'] = val(c, 'way/walked') + 1;
  if (val(c, 'way/walked') > 75) say(c, 'follow');
  // They would all like to see it. If the chain stands still, one of them starts it.
  const hoist = c.prop('hoist');
  if (hoist?.active && has(c, 'gun/first') && t < TURN) { if (since(c, 'way/chain') < 0) mark(c, 'way/chain'); else if (since(c, 'way/chain') > 2.5) { delete n['way/chain']; c.act({ setProp: 'hoist', active: false }); } } else delete n['way/chain'];
  // Something is behind him, and the match burns. The arm goes down, and so does everybody else.
  const k = resting(t), left = k < 0 ? 0 : k === targets.length - 1 ? Infinity : targets[k].to - t, moving = n['gun/runs'] === 1, dud = has(c, 'way/dud');
  const again = !dud || (since(c, 'way/dud') > AGAIN && (k !== n['way/dud/at'] || k === targets.length - 1 || !moving));
  if (!lit && !has(c, 'way/arm') && who && k >= 0 && again && val(c, 'way/walked') > READY * 30 && (left > ARM + 0.2 || !moving) && !c.used('fuse')) { mark(c, 'way/arm'); c.act({ signal: 'way/arm' }); say(c, 'aside'); }
  const arm = since(c, 'way/arm');
  if (arm >= ARM && !lit) {
    if (!dud) { mark(c, 'way/dud'); n['way/dud/at'] = k; delete n['way/arm']; c.act({ signal: 'way/dud' }); }
    // The same door by which the prisoner lights it herself, see gun in works.ts: 'fuse/hers', and it is over in the next tick.
    else { tell(c, 'way/lights'); n['way/turn'] = val(c, 'gun/turn'); n['fuse/hers'] = Math.min(n['fuse/hers'] ?? Infinity, c.tick - 60); }
  }
  crowd(c, them, arm >= 0 || lit, !who);
  master(c, them, arm, !!who);
}
