import type { Vec3 } from '../../../src/shared/types.ts';
import { dreads } from '../../../src/sim/dread.ts';
import { gesture, gestures, type Cue, type Gesture } from '../../../src/sim/gesture.ts';
import { eachSoldier, host, since } from '../06-home-court/host.ts';
import { calm, squad, type C } from '../06-home-court/small.ts';
import { areas, hall, inHall, LAKE } from './places.ts';
import { CUP, LINE, POOL, TEACHER } from './life.ts';
import { isSaved } from './saved.ts';

// What these men do with their hands while nobody disturbs them (tools/characters/army/GESTURES.md). Whoever startles them has the time
// they need to get up: half a second for the one who naps on the pier, a breath more for the one with his boot open.

const towards = (from: Vec3, to: Vec3) => Math.atan2(from[0] - to[0], from[2] - to[2]);
/** Man `n` of a group does this, or nothing any more. Only as long as he minds his own business. */
function hands(c: C, id: string, does: Gesture | null, look?: Vec3, more: { n?: number; to?: Vec3 } = {}) {
  const m = calm(c, id), g = host(c), n = more.n ?? 0;
  if (!m || n >= m.q.count || g.s.army.hp[m.i + n] <= 0) return;
  const v = g.s.army.view, i = m.i + n;
  gesture(g, i, does, { to: more.to, yaw: does && look ? towards([v.x[i], v.y[i], v.z[i]], look) : undefined });
}
const every = (c: C, seconds: number, from: number, long: number) => { const t = (c.tick / 30) % seconds; return t >= from && t < from + long; };
/** They are home, all three. */
const CUES: Cue[] = [{ group: 'home', does: 'cheer', from: 'cable/home', seconds: 6 }];
const TANKS = hall(-5, 0.23, -4), DECKS = hall(20.3, -3.62, -16.4);

export function busy(c: C) {
  const k = c.counters, still = c.big === '' && k['left/stares'] === undefined;
  // 6 What he pours into the lake is for somebody. Then he waits on his knees for the answer.
  if (k.cups !== undefined) { const t = ((c.tick - k.cups) / 30) % 40, shared = since(c, 'cup/shared'); hands(c, 'waiter', still && t > 28 && t < 37 && !(shared >= 0 && shared < 12) ? 'pray' : null, CUP); }
  // In front of the glass tanks, and upstairs before the windows. When the room begins to move the rows get up.
  const lobby = squad(c, 'lobbymen');
  if (lobby) for (let n = 0; n < lobby.count; n++) hands(c, 'lobbymen', still ? 'pray' : null, TANKS, { n });
  const g = host(c), rows = g.s.army.groups.indexOf('choir');
  // Once the room lets go each of them understands it in his own time (LETS_GO in room.ts). Nobody else tells them to get up.
  if (rows > 0 && c.big !== 'over') eachSoldier(c, (i) => { if (g.s.army.group[i] === rows && g.s.army.view.pose[i] && !dreads(g, i) && !isSaved(c, g.s.army.view.id[i]) && (still || c.big !== 'listen')) gesture(g, i, still ? 'kneel' : null); });
  // The slow one. A New Year's party has gone home from here, and somebody has to sweep it up.
  hands(c, 'slow', still ? 'sweep' : null);
  // On the stairs, with half the lake in his boot.
  hands(c, 'stairs', still && every(c, 38, 9, 10) ? 'laces' : null);
  // 4 A wet coat over both arms, there or back again.
  const guest = calm(c, 'guest'), there = since(c, 'guest/there'), brings = (k['guest/n'] ?? 0) % 2 === 0;
  if (guest) hands(c, 'guest', still && (there >= 0 && there < 9 ? (brings ? there > 3 : there < 2.4) : brings) ? 'parcel' : null);
  // 5 Hand over hand, until something takes it from him.
  if (k.line !== undefined) {
    const t = ((c.tick - k.line) / 30) % 46, lets = still && !c.used('line');
    hands(c, 'sounder', lets && t < 26 ? 'haul' : lets && t >= 28 && t < 29 ? 'back' : null, LINE, { to: t < 26 && since(c, 'line') > 40 ? DECKS : undefined });
  }
  // 10 One step back out of the cold, every time but the fourth, and then somebody is proud of him.
  const lesson = since(c, 'lesson/in'), floats = k['lesson/ring'] !== undefined || (k['lesson/n'] ?? 0) % 4 === 0, shot = since(c, 'lesson/shot');
  hands(c, 'pupil', lesson > 3 && lesson < 4 && !floats ? 'back' : null, TEACHER);
  hands(c, 'teacher', lesson > 1 && lesson < 5 && floats && !(shot >= 0 && shot < 8) ? 'cheer' : null, [POOL[1][0], LAKE, POOL[1][2]]);
  // On the last pier two are enough to keep watch.
  hands(c, 'pierMen', 'nap', undefined, { n: 1 });
  // The keeper holds up something small to his lamp, until somebody stands before him.
  hands(c, 'keeper', since(c, 'keeper/shows') < 0 ? 'tend' : null, areas.lamp.center);
  gestures(g, CUES);
}
