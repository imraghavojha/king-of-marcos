import type { Game } from '../index.ts';
import { anim as A, unit as U } from '../state.ts';
import type { Group } from './types.ts';
import { age, become, hideout, loose, march, part, rush, say, sees, send, shatter, spot, turn, wrap, type Kind, type Quarry } from './core.ts';

// The archers stay far away, behind something if there is anything, for they need not see him: they never aim at him. They aim
// at a place. First one arrow that whistles, and at the same
// time their own men step back out of it: whoever sees that knows what comes. Then it rains there for three seconds,
// and while he runs out of it the others come from the side. After that the archers have nothing left in their hands
// and pull their arrows out of the ground.

const FOOT = 0,
  BOW = 1,
  /** Metres between the archers and him. */
  FAR = [27, 40],
  /** Where the others wait, and at which side. */
  BESIDE = 13,
  WHISTLE = 20,
  /** From the whistle to the first arrow of the rain that comes down. */
  TELL = { easy: 105, regular: 84, hard: 69 },
  FLIGHT = 1.5,
  RAIN = 90,
  /** Half as wide as the place that is forbidden. */
  WIDE = 4.2,
  RUSH = 150,
  GAP = { easy: 170, regular: 140, hard: 110 },
  PAUSE = { easy: 150, regular: 110, hard: 80 };

const roofed = (g: Game, q: Quarry) => g.world.sheltered(q.p.position[0], q.p.position[1] + 1.9, q.p.position[2], q.p.position[1] + 40);

export const archers: Kind = {
  id: 'archersFoot',
  start(g, b) {
    b.parts = b.men.map((i) => (g.s.army.view.unit[i] === U.longbowman ? BOW : FOOT));
    // Its middle is where the archers stand.
  },
  tick(g, b, q) {
    const s = g.s,
      a = s.army,
      v = a.view,
      level = s.difficulty,
      t = age(g, b),
      bows = part(b, BOW),
      foot = part(b, FOOT),
      p = q.p.position;
    if (!bows.length) return shatter(g, b, 'losses');
    // Nobody shoots a longbow at somebody who stands beside him.
    for (const o of s.players)
      if (o.health > 0 && b.state !== 'forming' && bows.some((i) => Math.hypot(v.x[i] - o.position[0], v.z[i] - o.position[2]) < 7 && Math.abs(v.y[i] - o.position[1]) < 2))
        return shatter(g, b, 'flank', 70, 18);

    turn(b, q, 0.05);
    const row = (anim: (i: number) => number) =>
        bows.forEach((i, n) => send(i, ...spot(b, (n - (bows.length - 1) / 2) * 1.5, 0), b.yaw, 3.2, anim(i))),
      side = b.id & 1 ? 1 : -1,
      from = Math.atan2(-q.dx, -q.dz),
      /** They wait at his side, out of the way of the arrows. */
      wait = (r: number) =>
        foot.forEach((i, n) => {
          const x = p[0] + Math.sin(from + side * 0.95) * r + Math.cos(from + side * 0.95) * (n - (foot.length - 1) / 2) * 1.1,
            z = p[2] + Math.cos(from + side * 0.95) * r - Math.sin(from + side * 0.95) * (n - (foot.length - 1) / 2) * 1.1;
          if (!g.world.blocked(x, g.world.groundHeight(x, z, p[1] + 1), z, 0.28, 1.6)) send(i, x, z, Math.atan2(x - p[0], z - p[2]), 4.6, v.shield[i] ? A.shieldWall : A.brace);
        });

    if (b.state === 'forming') {
      row(() => A.idle);
      wait(BESIDE + 4);
      if (t === 2) say(g, b, 'hunt/ridge/group');
      if (t > 60) {
        become(g, b, 'coming');
        b.next = s.time + PAUSE[level];
      }
      return;
    }
    if (b.state === 'coming') {
      const roof = roofed(g, q);
      row(() => A.idle);
      // Under a roof he is safe from them, and the others go in for him.
      if (!roof) wait(BESIDE);
      if (s.time % 6 === 0) {
        if (q.d > FAR[1]) march(g, b, q, 0.6);
        else if (q.d < FAR[0] - 6) {
          const [x, z] = spot(b, 0, -0.5),
            y = g.world.groundHeight(x, z, b.y + 0.5);
          if (Math.abs(y - b.y) < 0.5 && !g.world.blocked(x, y, z, 0.4, 1.7)) [b.x, b.y, b.z] = [x, y, z];
        }
      }
      // A corner, a wall, a car. Whoever wants them has to come round it.
      if (s.time % 45 === 0 && q.d <= FAR[1] && q.d > 16 && sees(g, b.x, b.y, b.z, q.p)) {
        const to = hideout(g, b.x, b.y, b.z, q.p);
        if (to) [b.x, b.y, b.z] = to;
      }
      b.stuck = roof ? b.stuck + 1 : Math.max(0, b.stuck - 3);
      if (b.stuck > 420 || b.strikes > 6) return shatter(g, b, 'spent');
      if (s.time >= b.next && !roof && q.d > 14 && q.d < FAR[1] + 5 && q.p.vehicle === null) {
        become(g, b, 'striking');
        say(g, b, 'quad/bows-up/group');
        b.atX = p[0];
        b.atZ = p[2];
        b.mark = 0;
      }
      return;
    }
    if (b.state === 'striking') {
      const tell = TELL[level],
        shoot = tell - Math.round(FLIGHT * 30);
      // Their own men get out of it first.
      if (t < tell + RAIN - 45) wait(BESIDE + 5);
      else rush(g, b, foot, q.p);
      row((i) => (a.delay[i] ? A.reload : A.shoot));
      if (t === WHISTLE) {
        // The one that whistles hurts nobody. It comes down two steps beside him, and that is the middle.
        const i = bows[0];
        loose(g, i, [b.atX + Math.cos(from) * 1.8, p[1] + 0.1, b.atZ - Math.sin(from) * 1.8], 'arrow', 0, 1.1);
        g.events.push({ type: 'mission', id: g.mission.id, phase: 'host/arrow/group', at: [b.atX, p[1] + 2, b.atZ] });
        g.events.push({ type: 'rangedWarning', soldier: v.id[i], player: q.p.id, unit: 'longbowman', position: [v.x[i], v.y[i] + 1.4, v.z[i]], ticks: tell - WHISTLE });
      }
      if (t === shoot) say(g, b, 'quad/volley/group');
      if (t >= shoot && t < shoot + RAIN && (t - shoot) % 4 === 0) {
        const n = ((t - shoot) / 4) % bows.length,
          i = bows[n];
        if (!a.stun[i]) {
          // Evenly over the whole place, so that it is the place that is dangerous and not luck.
          const k = (t - shoot) / 4,
            r = WIDE * Math.sqrt((k + 0.5) / (RAIN / 4)),
            w = k * 2.39996 + b.strikes;
          const x = b.atX + Math.cos(w) * r,
            z = b.atZ + Math.sin(w) * r;
          loose(g, i, [x, g.world.groundHeight(x, z, p[1] + 1) + 0.1, z], 'arrow', 19, FLIGHT);
          v.phase[i] = 0;
        }
      }
      if (t > tell + RUSH) become(g, b, 'open');
      return;
    }
    // Open: bent down, pulling arrows out of the ground. The others let go of him two seconds later.
    row(() => A.kneel);
    if (t < 60) rush(g, b, foot, q.p);
    else wait(BESIDE);
    if (t > GAP[level]) {
      become(g, b, 'coming');
      b.next = s.time + PAUSE[level];
    }
  },
  worth: (_g, b, n) => (b.parts[n] === BOW ? 1.4 : 0.7),
};
