import type { Game } from '../index.ts';
import { anim as A, unit as U } from '../state.ts';
import type { Group } from './types.ts';
import { age, become, line, march, measure, part, rush, say, send, shatter, spot, turn, type Kind, type Quarry } from './core.ts';

// Smoke, and behind it more and more feet. Then for a second nothing. Then all of them at once, at a run, to the place
// where he stood when it went quiet. Whoever is somewhere else by then sees a dozen men without breath.

const CENSER = 0,
  MAN = 1,
  /** Metres between him and the edge of the smoke. */
  EDGE = 15,
  CLOUDS = 5,
  GATHER = { easy: 270, regular: 225, hard: 180 },
  /** It goes quiet. Then the cry, and after it the first of them comes out. */
  QUIET = 30,
  CRY = { easy: 33, regular: 24, hard: 18 },
  RUSH = 165,
  GAP = { easy: 135, regular: 105, hard: 80 },
  /** Fire this close to the edge and nobody stays in there. */
  FIRE = 2.6;
const WINDY = 'storm',
  /** In a storm a cloud lasts two seconds. */
  BLOWN = 60;

export const smoke: Kind = {
  id: 'smokeRush',
  start(g, b) {
    b.parts = b.men.map((i) => (g.s.army.view.unit[i] === U.censer ? CENSER : MAN));
  },
  tick(g, b, q) {
    const s = g.s,
      a = s.army,
      v = a.view,
      level = s.difficulty,
      t = age(g, b),
      [censer] = part(b, CENSER),
      men = line(g, b, MAN),
      inside = (r: number) => (o: { position: readonly number[] }) => Math.hypot(o.position[0] - b.x, o.position[2] - b.z) < r;
    // Dry wool and hot smoke: a fire at the edge and they are out of it, each on his own.
    if (b.state !== 'open' && b.state !== 'forming' && s.fires.some((f) => inside(5)(f) || men.some((i) => Math.hypot(v.x[i] - f.position[0], v.z[i] - f.position[2]) < f.radius + FIRE)))
      return shatter(g, b, 'fire', 66, 20);
    if (s.time % 10 === 0) measure(g, b, 5);

    const files = Math.max(2, Math.min(5, Math.floor(b.room / 0.9) + 1)),
      hide = (anim: number, ahead = -1) =>
        men.forEach((i, n) => {
          const row = Math.floor(n / files),
            wide = Math.min(files, men.length - row * files);
          send(i, ...spot(b, ((n % files) - (wide - 1) / 2) * 0.95, ahead - row), b.yaw, 3.6, anim);
        });
    // On the way they carry a cloud before them. It follows the man with the censer.
    if (censer !== undefined && !(b.state === 'coming' && b.mark) && (b.state === 'forming' || b.state === 'coming') && (s.time - b.born) % 45 === 1 && s.smoke.length < 32)
      s.smoke.push({ soldier: censer + 1, position: [v.x[censer], v.y[censer] + 1, v.z[censer]], radius: 3.4, ticks: s.weather === WINDY ? 30 : 110 });
    if (b.state === 'forming') {
      turn(b, q, 0.06);
      hide(A.idle);
      if (censer !== undefined) send(censer, ...spot(b, 0, 0.9), b.yaw, 3.4, A.operate);
      if (t > 40) {
        become(g, b, 'coming');
        b.next = s.time + GATHER[level];
        b.mark = 0;
      }
      return;
    }
    if (b.state === 'coming') {
      // Up to the right distance first, then the smoke.
      if (!b.mark) {
        turn(b, q, 0.05);
        const near = q.d <= EDGE + 6;
        if (s.time % 6 === 0 && !near && !march(g, b, q, 0.62)) b.stuck += 6;
        hide(A.idle);
        if (censer !== undefined) send(censer, ...spot(b, 0, 0.9), b.yaw, 3.6, A.operate);
        if (b.stuck > 150) return shatter(g, b, 'ground');
        if (!near) {
          b.next = s.time + GATHER[level];
          return;
        }
        if (censer === undefined) return shatter(g, b, 'losses');
        b.mark = s.time;
        say(g, b, 'hood/steam/group');
      }
      hide(A.idle);
      const k = s.time - b.mark,
        every = Math.floor((GATHER[level] - 60) / CLOUDS),
        n = Math.floor(k / every);
      if (censer !== undefined) {
        send(censer, ...spot(b, (n % 2 ? 1 : -1) * Math.min(2, n) * 0.9, 1.2), b.yaw, 2.4, A.operate);
        if (k % every === 1 && n < CLOUDS && s.smoke.length < 32) {
          const side = n === 0 ? 0 : ((n + 1) >> 1) * (n & 1 ? 1 : -1) * 2,
            [x, z] = spot(b, side, 1.4),
            left = GATHER[level] - k + QUIET + CRY[level] + 40;
          // Nobody's cloud: it hangs where it was let go.
          s.smoke.push({ soldier: 60000 + (s.serial++ % 5000), position: [x, b.y + 1.1, z], radius: 3.5, ticks: s.weather === WINDY ? BLOWN : left });
          say(g, b, 'hood/steam/group');
        }
      }
      // More and more feet, so he hears how many they are.
      if (k % 45 === 20) say(g, b, 'spears/set/smoke');
      if (s.time >= b.next) {
        if (!s.smoke.some(inside(7))) {
          // Blown away or blasted. There they stand.
          return shatter(g, b, 'blast', 40, 40);
        }
        become(g, b, 'striking');
        say(g, b, 'host/silence/group');
        b.mark = 0;
      }
      return;
    }
    if (b.state === 'striking') {
      const go = QUIET + CRY[level];
      if (t < go) {
        hide(A.brace, -0.4);
        if (censer !== undefined) send(censer, ...spot(b, 2.6, -1), b.yaw, 3, A.kneel);
        if (t === QUIET) {
          say(g, b, 'host/charge/group');
          // To this place, wherever he is when they get there.
          b.atX = q.p.position[0];
          b.atZ = q.p.position[2];
          g.events.push({ type: 'rangedWarning', soldier: b.ids[0], player: q.p.id, unit: 'levy', position: [b.x, b.y + 1.4, b.z], ticks: CRY[level] });
        }
        return;
      }
      if (censer !== undefined) send(censer, v.x[censer], v.z[censer], b.yaw, 0, A.kneel);
      let there = 0;
      const dx = b.atX - b.x,
        dz = b.atZ - b.z,
        d = Math.max(1, Math.hypot(dx, dz));
      const caught: number[] = [];
      men.forEach((i, n) => {
        const far = Math.hypot(v.x[i] - b.atX, v.z[i] - b.atZ),
          him = Math.hypot(v.x[i] - q.p.position[0], v.z[i] - q.p.position[2]);
        if (far < 3) there++;
        if (him < 6) {
          caught.push(i);
          return;
        }
        const off = (n - (men.length - 1) / 2) * 0.9;
        send(i, b.atX - (dz / d) * off, b.atZ + (dx / d) * off, Math.atan2(-dx, -dz), 5.6, A.run);
      });
      // Whoever is still about when they get there has all of them round him.
      if (caught.length) rush(g, b, caught, q.p);
      if (t > go + RUSH || (!caught.length && there > men.length / 2 && t > go + 60)) {
        become(g, b, 'open');
        b.x = b.atX;
        b.z = b.atZ;
        b.y = g.world.groundHeight(b.x, b.z, q.p.position[1] + 1);
      }
      return;
    }
    // Open: bent over, hands on their knees.
    men.forEach((i, n) => send(i, v.x[i], v.z[i], Math.atan2(-q.dx, -q.dz), 0, n % 3 ? A.kneel : A.idle));
    if (censer !== undefined) send(censer, v.x[censer], v.z[censer], b.yaw, 0, A.kneel);
    if (t > GAP[level]) shatter(g, b, 'spent');
  },
  worth: (_g, b, n) => (b.parts[n] === CENSER ? 0.8 : 0.9),
  after: [55, 28],
};
