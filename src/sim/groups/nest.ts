import { registerPlan, type Band } from '../bands.ts';

// A post that looks at whoever makes noise. One draws their eyes, the other gets close: they see and shoot nobody else
// until he stands beside them. Alone, a bottle, a brick or a telephone does what a friend would do.
// { band: 'group', plan: 'nest' } for men who stand somewhere already.

interface Nest {
  /** Where each man stands, by slot. */
  posts: Record<number, [number, number]>;
  /** Tick and place of the last thing they heard. */
  heard: number;
  /** Id of the last player who made himself heard, -1 before that. */
  who: number;
  x: number;
  z: number;
}
const LATE = 105;
/** The player they mean, if he has made noise lately. */
function loud({ g }: Band) {
  let best = -1,
    last = g.s.time - LATE;
  g.s.players.forEach((p, k) => {
    const { fireTick } = g.s.kit[k];
    if (p.health > 0 && fireTick >= 0 && fireTick > last) [best, last] = [k, fireTick];
  });
  return best;
}
registerPlan({
  id: 'nest',
  roles: [{ id: 'bow', units: ['crossbowman', 'longbowman'], least: 1 }, { id: 'shield', units: ['pavise', 'manAtArms', 'spearman', 'levy', 'sergeant', 'knight'] }],
  begin: (c): Nest => {
    const v = c.g.s.army.view;
    return { posts: Object.fromEntries(c.men.map((i) => [i, [v.x[i], v.z[i]]])), heard: c.g.s.time, who: -1, x: c.player.position[0], z: c.player.position[2] };
  },
  think(c, n: Nest) {
    const { s } = c.g,
      k = loud(c);
    if (k >= 0 && s.time >= n.heard) {
      const p = s.players[k];
      [n.heard, n.x, n.z] = [s.kit[k].fireTick, p.position[0], p.position[2]];
      if (n.who !== p.id) c.enter('turn');
      n.who = p.id;
    }
    // They stand behind something already, and nobody runs out from there.
    for (const i of c.men) {
      c.call(i);
      s.army.coverUntil[i] = Math.min(s.army.coverUntil[i], s.time);
    }
    if (c.phase === 'turn' && c.age > 20) c.enter('watch');
  },
  // A second and a half they look there, and at nobody else.
  notices(c, n: Nest, at) {
    n.who = -1;
    [n.heard, n.x, n.z] = [c.g.s.time + 45, at[0], at[2]];
    c.enter('turn');
  },
  place(c, i, n: Nest, out) {
    const v = c.g.s.army.view,
      [x, z] = n.posts[i] ?? [v.x[i], v.z[i]];
    Object.assign(out, { x, z, pace: Math.hypot(x - v.x[i], z - v.z[i]) > 0.5 ? 2 : 0, yaw: Math.atan2(v.x[i] - n.x, v.z[i] - n.z) });
  },
  // Only at whoever they are looking at, and only while he makes himself heard.
  aims: (_, n: Nest) => n.who,
  strikes: (c, i, n: Nest) => n.who >= 0 && c.g.s.players[c.g.crowd.near[i]]?.id === n.who && c.g.s.time >= n.heard && c.g.s.time - n.heard < LATE,
  // Somebody else beside them, and it is over.
  broken: (c) => {
    const v = c.g.s.army.view;
    return c.g.s.players.some((p) => p.health > 0 && c.men.some((i) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 4));
  },
  after: 'run',
});
