import type { Vec3 } from '../../../src/shared/types.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { hidden } from '../../../src/sim/director.ts';
import { grips, propInReach } from '../../../src/sim/offers.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas } from './places.ts';
import { lines } from './lines.ts';
import { walk } from './walk.ts';

// What everybody wears, and what that makes them. In somebody else's coat and with empty hands one can walk through a whole
// army that has come to see a play. Which coat decides who bows, who obeys, and how one gets the four off that stage.
type C = MissionContext;
/** Your own coat. The king's. A sergeant's. A tree. */
export const PARTS = ['coats', 'king', 'sergeant', 'tree'] as const;
export type Part = (typeof PARTS)[number];
export const RACKS: { part: Part; at: keyof typeof areas; say: Action }[] = [
  { part: 'coats', at: 'dressingA', say: lines.coats }, { part: 'king', at: 'rackKing', say: lines.asKing }, { part: 'sergeant', at: 'rackSergeant', say: lines.asSergeant }, { part: 'tree', at: 'rackTree', say: lines.asTree },
];
/** What this player goes as, or nothing. */
export const part = (c: C, id: number): Part | undefined => PARTS[(c.counters['wears/' + id] ?? 0) - 1];
/** Somebody has put something on. From then on all of them have. */
export const costume = (c: C) => c.counters['cast/coats'] !== undefined;
/** The army knows that they are not actors. */
export const loud = (c: C) => c.counters['play/stopped'] !== undefined;
/** They are in the play: in costume, nobody has noticed, and no fight on. */
export const played = (c: C) => costume(c) && !loud(c);
/** For a while nobody acts. Then it is a play again, if they still have a part in it. */
export const boo = (c: C, seconds = 18) => { c.counters['brawl'] = c.tick; c.counters['brawl/for'] = seconds; };
const brawl = (c: C) => { const t = since(c, 'brawl'), most = c.counters['brawl/for'] ?? 18; return t >= 0 && t < most && (t < 2 || most > 18 || c.alive('extras') + c.alive('company') > 1); };
/** The acts in which there is somebody to act for. */
const ACTING = ['queue', 'wardrobe', 'call', 'play', 'storm', 'wood', 'battle', 'swords'];

/** Read the completion while the player's hand is still on the rack. */
export function dresses(c: C) {
  const g = host(c), m = c.counters, open = ACTING.includes(c.id);
  // An act-only resume at inspection has already passed the costume rail.
  // Otherwise the waiting party starts armed, and the ushers attack during the roll call.
  if (c.id === 'call' && m['play/began'] === undefined && !loud(c) && mark(c, 'cast/coats')) c.act({ signal: 'part/coats' });
  for (const { part: which, at, say } of RACKS) {
    // One coat of each. It is back on the hook once everybody has gone from there, for whoever wants another part.
    const taken = which !== 'coats' && c.players.some((p) => part(c, p.id) === which);
    const hook = c.prop('coat/' + which), free = taken ? false : open && !c.near(areas[at].center as Vec3, 5) ? true : !open ? false : hook?.active;
    if (hook && hook.active !== free) c.act({ setProp: hook.id, active: !!free });
    const id = 'coat/' + which;
    const when = g.events.some((e) => e.type === 'mission' && e.phase === id) ? c.tick : g.s.told.find((t) => t.id === id)?.at;
    if (when === undefined || when <= (m['coat/' + which] ?? -1)) continue;
    m['coat/' + which] = when;
    const i = g.s.props.findIndex((p) => p.id === id);
    const who = c.players.find((p) => grips(g, p, 'prop', i) && propInReach(g, p, i, 0.3)) ?? c.near(areas[at].center as Vec3, 4) ?? c.players[0], first = !costume(c);
    c.act({ setProp: 'coat/' + which, active: false });
    m['wears/' + who.id] = PARTS.indexOf(which) + 1;
    c.act({ signal: 'wears/' + which });
    if (first) { mark(c, 'cast/coats'); c.act({ signal: 'part/coats' }); }
    if (mark(c, 'said/' + which)) c.act(say);
  }
  // The others do not stand about: each of them takes what is left, and can change it like anybody else. So does somebody who joins late.
  if (costume(c)) for (const p of c.players) if (m['wears/' + p.id] === undefined) {
    const free = PARTS.findIndex((_, i) => !c.players.some((q) => m['wears/' + q.id] === i + 1));
    m['wears/' + p.id] = Math.max(0, free) + 1;
  }
  shows(c);
}
/** Hands down as long as they act. Whoever raises a gun in front of sixty people has stopped acting. */
export function hands(c: C, caught: () => void) {
  const g = host(c), m = c.counters, want = played(c) && !brawl(c) && ACTING.includes(c.id);
  // There the moment itself says when they are down.
  if (c.id === 'death') { m['hands'] = 0; return; }
  if (want && m['hands'] === 1 && !g.s.weaponsLowered) {
    // Sewn shut. It takes a moment to get it out, and that is long enough to think again. Once.
    if (m['sewn'] !== undefined && (mark(c, 'sewn/tore') || since(c, 'sewn/tore') < 0.7)) { c.act({ weaponsLowered: true }); if (since(c, 'sewn/tore') === 0) c.act({ signal: 'life/needle/holds' }); return; }
    m['hands'] = 0;
    return caught();
  }
  if (want === !!m['hands']) return;
  m['hands'] = want ? 1 : 0;
  // The step into a big moment lowers them by itself, and is not ours.
  if (want || g.s.weaponsLowered) c.act({ weaponsLowered: want });
}

/** Three things nobody has to be told about: a crown, a sash, a tree. They sit on whoever has them, wherever that is. */
export const WORN = ['king', 'sergeant', 'tree'] as const;
function shows(c: C) {
  for (const which of WORN) {
    const who = costume(c) ? c.players.find((p) => part(c, p.id) === which) : undefined, prop = c.prop('worn/' + which);
    if (!prop) continue;
    if (prop.active !== !!who) c.act({ setProp: prop.id, active: !!who });
    if (who) prop.position = [who.position[0], who.position[1] + 1, who.position[2]];
  }
}

/**
 * What the coat does to the men. Whoever was after somebody in a leather jacket finds an actor in his place, and stops:
 * one does not hit an actor on the evening of the play. Before a crown they kneel. For a sergeant they stand up straight.
 * At a tree nobody looks. When a scene goes wrong the extras fight, and the rest of the house thinks it is the best one yet.
 * As soon as somebody has stopped acting they remember what they are for.
 */
const FLEES = poses.indexOf('flee'), HELD = 4e9, NOT = ['company', 'extras', 'herald/company'];
export function manners(c: C) {
  const g = host(c), a = g.s.army, v = a.view, wild = played(c) && brawl(c), on = wild || c.id === 'death' || (g.s.weaponsLowered && played(c));
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || a.boss[i] || v.engine[i]) continue;
    const group = a.groups[a.group[i]] ?? '';
    if (group.startsWith('seats') || group.startsWith('life/') || group === 'inspector') continue;
    if (wild && NOT.includes(group)) continue;
    // A rider keeps his seat. He only stops riding people down.
    if (v.flags[i] & 8) {
      if (on && !v.pose[i] && !a.passive[i]) { a.passive[i] = 1; a.steady[i] = HELD; a.special[i] = a.wind[i] = 0; }
      else if (!on && a.steady[i] === HELD) { a.passive[i] = 0; a.steady[i] = 0; }
      continue;
    }
    const held = v.pose[i] === 8 && a.steady[i] === HELD;
    if (!on) { if (held && (c.id !== 'page') && !NOT.includes(group)) { pose(g, i, 'join'); a.steady[i] = 0; } continue; }
    if (!v.pose[i] && a.passive[i] === 0) {
      pose(g, i, 'patrol'); a.steady[i] = HELD; a.calm[i] = 1;
      // One sound of mail settling for the file, even if they stop a tick apart.
      if (c.counters['men/stop'] === undefined || since(c, 'men/stop') >= 0.5) {
        c.counters['men/stop'] = c.tick;
        c.act({ signal: 'men/stop' });
      }
    }
    // Whoever runs off does not kneel on the way.
    if (!v.pose[i] || v.pose[i] === FLEES) continue;
    const p = c.near([v.x[i], v.y[i], v.z[i]], 4.5), as = p && part(c, p.id);
    if (as && as !== 'tree') v.yaw[i] = Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2]);
    if (as === 'king') v.anim[i] = ANIMS.indexOf('kneel');
    else if (as === 'sergeant') v.anim[i] = ANIMS.indexOf('brace');
    else if (v.pose[i] === 8 && a.steady[i] === HELD) v.anim[i] = ANIMS.indexOf('idle');
  }
}

/** Sixty people have just seen four of them die, and get up. Whoever of the household still believed in the play believes in that. */
export function haunted(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  let gone = 0;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && (v.pose[i] === 8 || v.flags[i] & 8) && a.steady[i] === HELD && !NOT.includes(a.groups[a.group[i]] ?? '')) { pose(g, i, 'flee'); a.steady[i] = 0; if (v.flags[i] & 8) a.passive[i] = 0; gone++; }
  if (gone) c.act({ signal: 'men/haunted' });
  return gone;
}
/** Guests from the queue outside who have wandered up onto the stage are shown off it before a scene. Whoever comes on would run into them. */
export function clears(c: C) {
  const a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !a.boss[i] && (a.groups[a.group[i]] ?? '').endsWith('/street') && Math.hypot(v.x[i] - areas.wings.center[0], v.z[i] - areas.wings.center[2]) < 8 && Math.abs(v.y[i] - areas.wings.center[1]) < 2.5) { pose(host(c), i, 'flee'); a.passive[i] = a.steady[i] = 0; }
}
/** The last scene has no part for ushers and carters. Whoever of them has been drawn up here by the fight before it, or comes later, goes off. */
export function off(c: C) {
  if (c.id !== 'death') return;
  const g = host(c), a = g.s.army, v = a.view, { center: [x, , z], radius } = areas.theatre;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || a.boss[i] || v.engine[i] || v.flags[i] & 8 || !v.pose[i] || v.pose[i] === FLEES || a.steady[i] !== HELD) continue;
    if (Math.hypot(v.x[i] - x, v.z[i] - z) < radius) { pose(g, i, 'flee'); a.steady[i] = 0; }
  }
}
/** Whoever has run away has got away as soon as nobody sees him. Otherwise they all end up in the same corner of the workshop. */
export function gone(c: C) {
  if (c.tick % 20) return;
  const g = host(c), a = g.s.army, v = a.view, runs = poses.indexOf('flee');
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || v.pose[i] !== runs || a.boss[i] || (a.groups[a.group[i]] ?? '').startsWith('seats')) continue;
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]];
    if (!c.near(at, 7) && hidden(g, ...at)) c.retire(v.id[i]);
  }
}
/**
 * Fleeing is away from the nearest player. On a stage that ends at the back wall: one cowered in the middle of the last scene until it was over, another beside the
 * dock. Whoever has stood there for a second takes the way out behind the wings, by the nearer side.
 */
export function shown(c: C) {
  if (c.id !== 'death' && c.id !== 'fall') return;
  const g = host(c), a = g.s.army, v = a.view, m = c.counters, runs = poses.indexOf('flee'), { center: [x, , z], radius } = areas.theatre;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || v.pose[i] !== runs || a.boss[i] || a.thrown[i] || a.climb[i] || Math.hypot(v.x[i] - x, v.z[i] - z) > radius) continue;
    const id = 'out/' + v.id[i], group = a.groups[a.group[i]] ?? '';
    if (group.startsWith('seats') || group === 'company') continue;
    if (m[id] === undefined) {
      if (!['cower', 'idle', 'kneel'].includes(ANIMS[v.anim[i]])) { delete m[id + '/still']; continue; }
      m[id + '/still'] ??= c.tick;
      if (since(c, id + '/still') < 1) continue;
      const [w, e] = [areas.dockWest.center, areas.dockEast.center].map((q) => Math.hypot(q[0] - v.x[i], q[2] - v.z[i]));
      m[id] = w < e ? 1 : 2;
    }
    const to = (m[id] === 1 ? areas.shop : areas.studio).center as Vec3;
    if (!walk(c, i, to, 1.5, 3.4 / 30, id)) continue;
    // The mission walks him out. The army would go on driving him away from the players, and the two pulled at him until he stayed.
    a.coast[i] = 0;
    a.vx[i] = a.vz[i] = 0; v.anim[i] = ANIMS.indexOf('run'); v.phase[i] = (v.phase[i] + 0.06) % 1;
  }
}
