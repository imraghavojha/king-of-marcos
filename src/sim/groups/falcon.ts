import type { Game } from '../index.ts';
import { anim as A, unit as U } from '../state.ts';
import type { Group } from './types.ts';
import { age, become, draw, hideout, march, part, rush, say, sees, send, shatter, spot, track, turn, type Kind, type Quarry } from './core.ts';

// The bird finds him, the dogs drive him, the archers shoot at whatever the bird hangs over. Each of the three is easy to
// deal with. Without the bird the others are blind: smoke, a roof or a shut door hide him, water ends the dogs.

const MASTER = 0,
  DOG = 1,
  BOW = 2,
  FAR = [24, 34],
  /** He has to be under the bird for so long before anything comes. */
  FOUND = 45,
  DRIVE = 170,
  TELL = { easy: 60, regular: 48, hard: 39 },
  GAP = { easy: 170, regular: 135, hard: 105 },
  PAUSE = { easy: 110, regular: 80, hard: 60 },
  /** Ticks without a sight of him until they give up. */
  LOST = 330;

/** What keeps the bird from him. */
export function hides(g: Game, q: Quarry): 'blind' | 'water' | null {
  const p = q.p.position,
    w = g.world;
  if (w.waterHeight(p[0], p[2]) > p[1] + 0.45 || q.p.swimming) return 'water';
  if (w.sheltered(p[0], p[1] + 1.9, p[2], p[1] + 40)) return 'blind';
  if (g.s.smoke.some((c) => Math.hypot(c.position[0] - p[0], c.position[2] - p[2]) < c.radius && Math.abs(c.position[1] - p[1]) < 3)) return 'blind';
  return null;
}

export const falcon: Kind = {
  id: 'falconDogs',
  start(g, b) {
    const v = g.s.army.view;
    b.parts = b.men.map((i) => (v.unit[i] === U.falconer ? MASTER : v.unit[i] === U.dog ? DOG : BOW));
  },
  tick(g, b, q) {
    const s = g.s,
      a = s.army,
      v = a.view,
      level = s.difficulty,
      t = age(g, b),
      [master] = part(b, MASTER),
      dogs = part(b, DOG),
      bows = part(b, BOW),
      p = q.p.position,
      hidden = hides(g, q);
    if (master === undefined) return shatter(g, b, 'losses', 55, 30);
    // The bird, or the lure on his arm, has been shot.
    if (a.disabled[master]) return shatter(g, b, 'blind', 45, 35);
    if (!dogs.length && !bows.length) return shatter(g, b, 'losses');

    // One bird, always in the air once they have come.
    let bird = s.birds.find((o) => o.soldier === master + 1);
    if (b.state !== 'forming') {
      if (!bird && s.birds.length < 16) s.birds.push((bird = { soldier: master + 1, position: [v.x[master], v.y[master] + 2.4, v.z[master]], target: q.p.id, ticks: 210 }));
      if (bird) {
        bird.ticks = 210;
        bird.target = q.p.id;
        // Without a sight of him it only circles, higher up.
        if (hidden) bird.position[1] = Math.max(bird.position[1], p[1] + 6);
      }
    }
    const over = !!bird && !hidden && Math.hypot(bird.position[0] - p[0], bird.position[2] - p[2]) < 3.2;
    if (over) {
      b.n = Math.min(FOUND, b.n + 1);
      b.stuck = 0;
    } else {
      b.n = Math.max(0, b.n - 2);
      if (b.state !== 'forming' && hidden) b.stuck++;
    }
    if (b.stuck > LOST) return shatter(g, b, hidden === 'water' ? 'water' : 'blind', 0, 0);

    turn(b, q, 0.05);
    const stay = (bow: number) => {
        // Their master need not see him: his bird does.
        if (s.time % 45 === 1 && b.state !== 'striking') {
          const [x, z] = spot(b, 0, -1.2),
            to = b.state !== 'forming' && q.d > 14 ? hideout(g, x, b.y, z, q.p, 7) : null;
          b.wasX = to ? to[0] : x;
          b.wasZ = to ? to[2] : z;
        }
        send(master, b.wasX, b.wasZ, b.yaw, 3.2, t < 24 ? A.throw : A.idle);
        bows.forEach((i, n) => send(i, ...spot(b, (n - (bows.length - 1) / 2) * 2 + (bows.length === 1 ? 1.3 : 0), 0.5), b.yaw, 3.2, a.delay[i] ? A.reload : bow));
      },
      heel = () => dogs.forEach((i, n) => send(i, ...spot(b, (n - (dogs.length - 1) / 2) * 1.1, 1.8), b.yaw, 6, A.idle));

    if (b.state === 'forming') {
      stay(A.idle);
      heel();
      if (t > 45) {
        become(g, b, 'coming');
        say(g, b, 'hunt/whistle/group', 4);
        b.next = s.time + PAUSE[level];
      }
      return;
    }
    if (b.state === 'coming') {
      stay(A.idle);
      heel();
      if (s.time % 6 === 0 && (q.d > FAR[1] || !sees(g, b.x, b.y, b.z, q.p)) && q.d > 12) march(g, b, q, 0.6);
      if (b.strikes > 7) return shatter(g, b, 'spent');
      if (s.time >= b.next && b.n >= FOUND) {
        become(g, b, 'striking');
        say(g, b, 'hunt/whistle/group', 1.5);
        // The dogs do not come straight at him. They come from the side, and drive him along the front of the archers.
        const side = (b.strikes & 1 ? 1 : -1) * 1.2,
          from = Math.atan2(-q.dx, -q.dz);
        b.atX = p[0] + Math.sin(from + side) * 9;
        b.atZ = p[2] + Math.cos(from + side) * 9;
        b.mark = 0;
      }
      return;
    }
    if (b.state === 'striking') {
      stay(A.brace);
      // First to his side. Then each dog knows by itself what to do. In the water they stop at the edge and bark.
      if (hidden === 'water') heel();
      else if (!b.mark) {
        dogs.forEach((i, n) => send(i, b.atX + n * 0.8, b.atZ, Math.atan2(b.atX - p[0], b.atZ - p[2]), 8, A.attackLow));
        if (t > 75 || dogs.some((i) => Math.hypot(v.x[i] - b.atX, v.z[i] - b.atZ) < 2.5)) b.mark = s.time;
      } else rush(g, b, dogs, q.p, 7.6);
      // An archer looses only at what the bird hangs over.
      if (over && bows.length && t > 30 && t < DRIVE - TELL[level] && !bows.some((i) => a.wind[i] || a.delay[i]) && bows.some((i) => sees(g, v.x[i], v.y[i], v.z[i], q.p))) {
        say(g, b, 'quad/bows-up/group');
        draw(g, b, bows, q.p, TELL[level]);
      }
      if (hidden) for (const i of bows) a.wind[i] = 0;
      else track(g, b, bows, 0.5, 45);
      if (t > DRIVE) become(g, b, 'open');
      return;
    }
    // Open: he whistles them back, and the bird comes down to be fed.
    stay(A.idle);
    heel();
    if (bird) bird.position[1] = Math.min(bird.position[1], p[1] + 2.4);
    if (t === 2) say(g, b, 'hunt/whistle/group', 1.5);
    if (t > GAP[level]) {
      become(g, b, 'coming');
      b.next = s.time + PAUSE[level];
    }
  },
  worth: (_g, b, n) => (b.parts[n] === MASTER ? 0 : 0.9),
  after: [50, 30],
};
