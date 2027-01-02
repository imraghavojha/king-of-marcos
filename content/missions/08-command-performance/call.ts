import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { turnTo } from '../../../src/sim/lure.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas } from './places.ts';
import { loud, part } from './wardrobe.ts';
import { lines } from './lines.ts';
import { walk } from './walk.ts';

// Behind the west wing, half a minute before they are on. A sergeant with a list has everybody in a line and looks them over.
// He has seen the four only once, from behind, so he goes by the coat. An actor is told to bow. Before a king he bows himself.
// A sergeant is one of his own. And at a tree he stops, because it is the only thing here with a place to hang his helmet.
type C = MissionContext;
const LINE = areas.dockWest.center as Vec3;
/** The room behind the workshop. From nowhere in the queue can one look into it. In the workshop itself he stood there all at once, between the carpenter and whoever holds the mirror. */
export const FROM: Vec3 = [153.6, LINE[1], 246.4];
/** The way in from the workshop, round the end of the partition and not through it. */
const DOOR: Vec3 = [144.8, LINE[1], 250.3];
/** Where the last one of them stands, for the light. */
export const queueUp = (c: C): Vec3 | null => (c.id === 'call' ? LINE : null);
export const passed = (c: C) => c.counters['call/done'] !== undefined;
const ASK = 6.5;

const queues = (p: C['players'][number]) => p.health > 0 && Math.hypot(p.position[0] - LINE[0], p.position[2] - LINE[2]) < 4.5;
/** Whom he looks at now: the one he has begun with, or else the nearest of those in the queue whom he has not seen.
 * He went by their numbers, and stood waiting for the fourth, who was off for a walk, while the others were beside him. */
function next(c: C, i: number) {
  const m = c.counters, v = host(c).s.army.view, far = (p: C['players'][number]) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) + (queues(p) ? 0 : 99);
  const open = c.players.filter((p) => m['call/seen' + p.id] === undefined), begun = open.find((p) => m['call/at' + p.id] !== undefined);
  return begun ?? open.sort((p, q) => far(p) - far(q) || p.id - q.id)[0];
}

/** One tick of it. `him` is a man like any other, only that he does not fight: a shot at him ends the play like any shot. */
export function call(c: C) {
  if (c.id !== 'call' || passed(c)) return;
  const m = c.counters, g = host(c), a = g.s.army, v = a.view;
  if (loud(c)) { m['call/done'] = c.tick; return; }
  if (mark(c, 'call/came')) c.act({ spawn: { unit: 'sergeant', at: FROM, group: 'inspector', pose: 'patrol', fixed: true, passive: true } });
  const i = [...Array(v.count).keys()].find((k) => a.hp[k] > 0 && a.groups[a.group[k]] === 'inspector');
  if (i === undefined) { if (since(c, 'call/came') > 1) m['call/done'] = c.tick; return; }
  const n = m['call/n'] ?? 0, p = next(c, i), go = (to: Vec3, near: number) => {
    const dx = to[0] - v.x[i], dz = to[2] - v.z[i], d = Math.hypot(dx, dz), step = Math.min(Math.max(0, d - near), 1.6 / 30);
    if (step <= 0.001) turnTo(g, i, Math.atan2(-dx, -dz), 0.14);
    // Round the corner of a wall and round the open flap of the ramp, and not through them.
    const walks = step > 0.001 && walk(c, i, to, near, step, 'call');
    v.anim[i] = ANIMS.indexOf(walks ? 'walk' : 'idle');
    if (walks) v.phase[i] = (v.phase[i] + 0.045) % 1;
    // Where there is no way on he asks from where he stands.
    return step <= 0.001 || (!walks && d < 3);
  };
  // Nobody has to hold still for longer than one can bear. He goes off when he has seen everybody, or the horn goes.
  if (!p || since(c, 'call/came') > 40) {
    m['call/done'] = c.tick;
    c.act({ signal: 'call/through' });
    if (c.players.some(queues)) c.act(lines.through);
    c.act({ group: 'inspector', pose: 'flee' });
    return;
  }
  const here = queues(p);
  if (m['call/in'] === undefined) { if (go(DOOR, 0.3)) m['call/in'] = c.tick; return; }
  const as = part(c, p.id), key = 'call/at' + p.id;
  // Leaving ends the request. No shove at empty air, and no bow carried over to the next actor.
  if (!here && m[key] !== undefined) {
    delete m['call/bowed'];
    m['call/seen' + p.id] = c.tick;
    m['call/n'] = n + 1;
    return;
  }
  if (m[key] === undefined) {
    const visible = here && !g.world.covered(v.x[i], v.y[i] + 1.5, v.z[i], p.position[0], p.position[1] + 1.3, p.position[2]);
    // With a wall between them arm's length is not close enough: it looks for a wall only as far as he still has to go, and pushed against this one.
    if (!go(here ? p.position : [LINE[0] + 1.2, LINE[1], LINE[2]], visible ? 2.6 : here ? 0.4 : 1.15) || !visible) return;
  }
  if (mark(c, key)) { c.act({ signal: 'call/looks/' + (as ?? 'coats') }); c.act(as === 'king' ? lines.lookKing : as === 'sergeant' ? lines.lookSergeant : as === 'tree' ? lines.lookTree : lines.lookActor); }
  const t = since(c, key), bows = p.stance === 'crouch' || p.stance === 'dive';
  v.anim[i] = ANIMS.indexOf(as === 'king' ? 'kneel' : as === 'sergeant' ? 'brace' : as === 'tree' && t < 1.6 ? 'operate' : t < 2 ? 'point' : 'idle');
  if (as === 'coats' || !as) {
    // He wants to see one bow. Whoever will not gets shown how, by the neck.
    if (bows && t > 0.8 && mark(c, 'call/bowed')) c.act(lines.bowed);
    if (!bows && t > ASK - 0.6 && m['call/bowed'] === undefined && mark(c, 'call/shown' + p.id)) { v.anim[i] = ANIMS.indexOf('kneel'); c.act({ signal: 'call/shoves' }); c.act(lines.shown); }
    if (t > ASK || (m['call/bowed'] !== undefined && since(c, 'call/bowed') > 1.6)) { delete m['call/bowed']; m['call/seen' + p.id] = c.tick; m['call/n'] = n + 1; }
  } else if (t > 4) { m['call/seen' + p.id] = c.tick; m['call/n'] = n + 1; }
}
