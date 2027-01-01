import { lines } from './lines.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import { launch } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim, unit } from '../../../src/sim/state.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { floorOf, inTower, spot } from './places.ts';
import { near, turn, walk } from './life.ts';
import { freeze, ON_FOOT } from './people.ts';
import { living } from './tower.ts';

// Over the bridge with one of theirs on one's back, between two rows of crossbows that go down one after the other. One of those who
// hold them is a boy, and his hand shakes. This is not a fight, and nothing in here can make it one: only whoever raises a gun can.
type C = MissionContext;
type At = [x: number, y: number];
/** The middle of the way across, and how far to either side of it they stand. */
const lane = (x: number) => -0.6 - 0.18 * (x - 14), SIDE = 2;
/** Two and two, from the house to the hill. */
export const place = (k: number, of: number): At => {
  const pairs = Math.max(1, Math.ceil(of / 2)), x = 22.5 + (11 * Math.floor(k / 2)) / Math.max(1, pairs - 1);
  return [x, lane(x) + (k % 2 ? SIDE : -SIDE)];
};
/** Metres before him at which one lowers it, and before the boy at which his hand begins to shake. */
const LOWERS = 5.5, SEES = 9;
/** Seconds the hand shakes, that one has to stand still, and after which somebody has had enough of it anyway. */
export const SHAKES = 2.4, STILL = 1.6, ENOUGH = 14;
/** Seconds between two bolts beside somebody who walks on. None of them ever hits: the surgeon has given his word for that. */
const AGAIN = 3.4;

const men = (c: C) => {
  const a = host(c).s.army, code = a.groups.indexOf('bridge'), list: number[] = [];
  if (code >= 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === code && a.hp[i] > 0) list.push(i);
  return list;
};
const at = (c: C, i: number): At => { const v = host(c).s.army.view; return inTower(v.x[i], v.z[i]); };
const own = (p: PlayerState): At => inTower(p.position[0], p.position[2]);

/** Into the planks beside him, on the side where nobody of his is. */
function bolt(c: C, i: number, p: PlayerState) {
  const v = host(c).s.army.view, [x, y] = own(p), others = living(c).filter((q) => q !== p).map(own);
  const spots: At[] = [[x + 0.5, y + 1.1], [x + 0.5, y - 1.1], [x + 1.3, y]], free = spots.find((q) => others.every((o) => near(o, q) > 1)) ?? spots[2];
  const to = spot(3, ...free, 0.02), from: Vec3 = [v.x[i], v.y[i] + 1.4, v.z[i]], d = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), speed = 46;
  // In front of his own bow, and flat onto the floor.
  const dir = [0, 1, 2].map((k) => (to[k] - from[k]) / Math.max(0.1, d)), o = from.map((q, k) => q + 0.5 * dir[k]) as Vec3;
  launch(host(c), 'bolt', o, dir.map((q) => q * speed) as Vec3, true, 0, 0);
  c.act({ signal: 'bridge/bolt' });
}

/**
 * Until then they keep the bridge, whatever they hear from the house. The shots on the roof wake all six of them, and awake they were
 * sent away as soon as it was to be quiet on nine: nobody has ever stood here when the last man came.
 */
export function keep(c: C) {
  const g = host(c), v = g.s.army.view;
  for (const i of men(c)) if (!v.pose[i] && !living(c).some((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 14 && Math.abs(p.position[1] - v.y[i]) < 3)) freeze(c, i);
}

/** From the shaking hand until the bow is down nobody talks into it. */
export const tense = (c: C) => since(c, 'bridge/shakes') >= 0 && since(c, 'bridge/pushed') < 0;
/** Let through, and still between them: later than that nobody has to be told to walk on. */
export const through = (c: C) => since(c, 'bridge/pushed') > 0.8 && living(c).some((p) => p.carrying === 'last' && own(p)[0] > 10 && own(p)[0] < 36);

export function bridge(c: C) {
  const g = host(c), a = g.s.army, v = a.view, n = c.counters, list = men(c);
  if (!list.length) return;
  const carrier = living(c).find((p) => p.carrying === 'last'), walks = living(c).filter((p) => { const [x] = own(p); return x > 8 && x < 40 && floorOf(p) === 3; });
  // They stand here now. As long as they still had their round to walk, it pulled them away from their places and this put them back, ten metres at a time.
  const group = a.groups.indexOf('bridge');
  for (const q of g.s.acts.squads) if ((q.going || q.awake) && a.group[q.first] === group) Object.assign(q, { awake: false, going: undefined, way: [], calm: true, wary: true });
  const on = carrier && walks.includes(carrier) ? own(carrier) : undefined, first = walks[0];
  if (walks.length && mark(c, 'bridge/raised')) c.act({ signal: 'bridge/raised' });
  // ---- The boy
  const boyId = n['bridge/boy'], boy = boyId === undefined ? -1 : list.find((i) => v.id[i] === boyId) ?? -1, shakes = since(c, 'bridge/shakes'), pushed = since(c, 'bridge/pushed');
  if (on && shakes < 0) {
    const ahead = list.filter((i) => v.unit[i] === unit.crossbowman && at(c, i)[0] > 27).sort((i, j) => at(c, i)[0] - at(c, j)[0])[0];
    if (ahead !== undefined && at(c, ahead)[0] - on[0] < SEES && at(c, ahead)[0] > on[0]) {
      n['bridge/boy'] = v.id[ahead];
      mark(c, 'bridge/shakes');
      c.act({ signal: 'bridge/shakes' });
    }
  }
  if (shakes >= SHAKES && since(c, 'bridge/up') < 0 && pushed < 0) {
    // Down again, or out of it: then nothing has happened.
    if (!carrier || !on || boy < 0) return void (mark(c, 'bridge/up'), mark(c, 'bridge/pushed'));
    mark(c, 'bridge/up');
    n['bridge/last'] = c.tick;
    for (const i of list) delete n['bridge/low/' + v.id[i]];
    bolt(c, boy, carrier);
    c.act({ signal: 'bridge/up' });
    c.act(lines.holdStill);
  }
  const up = since(c, 'bridge/up');
  // Whoever is about to push it down is on his way before one knows it.
  const friend = boy < 0 ? -1 : list.filter((i) => i !== boy).sort((i, j) => near(at(c, i), at(c, boy)) - near(at(c, j), at(c, boy)))[0] ?? -1;
  if (up >= 0 && pushed < 0) {
    const stands = !carrier || Math.hypot(carrier.velocity[0], carrier.velocity[2]) < 0.6;
    n['bridge/still'] = stands ? (n['bridge/still'] ?? 0) + 1 : 0;
    if (on && !stands && c.tick - n['bridge/last'] > AGAIN * 30) {
      n['bridge/last'] = c.tick;
      const next = list.filter((i) => v.unit[i] === unit.crossbowman).sort((i, j) => near(at(c, i), on) - near(at(c, j), on))[0];
      if (next !== undefined) bolt(c, next, carrier!);
    }
    if (n['bridge/still'] > STILL * 30 || up > ENOUGH || boy < 0 || (carrier && !on)) mark(c, 'bridge/pushed'), c.act({ signal: 'bridge/pushed' });
  }

  // ---- What each of them does
  list.forEach((i, k) => {
    const id = v.id[i], [x, y] = at(c, i), post = place(k, list.length), low = 'bridge/low/' + id;
    a.passive[i] = a.calm[i] = 1;
    // Out of the heap they have stood in, to either side, before anybody is out there.
    if (i !== friend || up < 0 || pushed > 4) {
      if (near([x, y], post) > 0.1) {
        const there = spot(3, ...post);
        if (!c.sees([v.x[i], v.y[i], v.z[i]], 60) && !c.sees(there, 60)) [v.x[i], v.y[i], v.z[i]] = there;
        else if (!walk(c, i, 3, post)) return;
      }
    }
    // Led by this script, on their feet. An onlooker sits, and up here is nothing to sit on.
    if (v.pose[i] !== ON_FOOT) pose(g, i, 'patrol');
    a.passive[i] = a.calm[i] = 1;
    if (!first) return void (v.anim[i] = anim.idle);
    const looks = on ?? own(first);
    if (i === boy && shakes >= 0 && (pushed < 0 || pushed < 0.5)) {
      turn(c, i, looks);
      const wild = up < 0 ? Math.min(1, shakes / 1.2) : 0.5;
      v.anim[i] = anim.shoot;
      // The clip holds it at the shoulder from 0.36 to 0.54 and lets go at 0.58.
      v.phase[i] = n['bridge/last'] !== undefined && up < 0.45 ? 0.58 + up * 0.9 : 0.42 + 0.03 * wild * Math.sin(c.tick * 1.9);
      v.yaw[i] += 0.035 * wild * Math.sin(c.tick * 2.3) + 0.02 * wild * Math.sin(c.tick * 0.9);
      return;
    }
    if (i === friend && up >= 0 && pushed < 4) {
      // Beside him, a hand on the bow, and down with it. He does not look at him.
      const [bx, by] = at(c, boy), beside: At = [bx - 0.75, by + (by > lane(bx) ? 0.25 : -0.25)];
      if (up > 0.7 && !walk(c, i, 3, beside)) return;
      if (pushed >= 0) {
        turn(c, i, [bx, by]);
        v.anim[i] = pushed < 1.4 ? anim.grab : anim.idle;
        return;
      }
    }
    turn(c, i, looks);
    // One after the other, as he comes past them. After the bolt it needs the boy's to go down first.
    if (on && !(up >= 0 && pushed < 0.6 + 0.28 * k) && (pushed >= 0 || on[0] > x - LOWERS) && n[low] === undefined) {
      n[low] = c.tick;
      if (mark(c, 'bridge/lowers')) c.act({ signal: 'bridge/lowers' });
    }
    if (n[low] === undefined) (v.anim[i] = anim.shoot), (v.phase[i] = 0.42);
    // Lowered, and whoever has him right in front of him takes a knee.
    else v.anim[i] = on && near(on, [x, y]) < 3.4 && c.tick - n[low] > 12 ? anim.pray : anim.idle;
  });
}
