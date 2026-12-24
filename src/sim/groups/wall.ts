import type { Game } from '../index.ts';
import { anim as A, unit as U } from '../state.ts';
import { guardOf, rules } from '../pressure.ts';
import { UNITS } from '../../shared/constants.ts';
import type { Band } from './types.ts';
import { age, become, fence, idle, line, march, measure, say, send, shake, shatter, shift, spot, stab, stairs, turn, type Kind, type Quarry } from './core.ts';

// A front of shields with two or three crossbows behind it. It comes a step at a time, on a beat you can hear.
// Then the shields swing aside like shutters, all together, the crossbows shoot once between them, and for a second
// and a half the wall stands open. That is the moment. Round its end, among its feet and with a boot it breaks at any time.

const SHIELD = 0,
  BOW = 1,
  BEAT = 24,
  STEP = 0.95,
  /** Metres between two men, closed and open. */
  SHUT = 0.74,
  WIDE = 1.2,
  /** How close it comes before each volley. Every time a little closer, and in the end to arm's length. */
  STOPS = [14, 11.5, 9, 7, 4.5, 1.6],
  /** Ticks from the shutters to the shot, and after it until they are shut again. */
  TELL = { easy: 46, regular: 36, hard: 28 },
  GAP = { easy: 66, regular: 50, hard: 40 },
  /** Between two volleys. */
  PAUSE = { easy: 165, regular: 130, hard: 105 };

/** Everybody to his place. `out`: 0 shut, 1 open. */
function places(g: Game, b: Band, out: number, moving: boolean) {
  const v = g.s.army.view,
    all = line(g, b, SHIELD),
    small = all.filter((i) => v.unit[i] !== U.pavise),
    half = small.length >> 1,
    // The shields that nothing goes through stand in the middle. The ends are the weak side.
    shields = [...small.slice(0, half), ...all.filter((i) => v.unit[i] === U.pavise), ...small.slice(half)],
    bows = line(g, b, BOW),
    gap = SHUT + (WIDE - SHUT) * out,
    files = Math.max(1, Math.min(shields.length, Math.floor(b.room / gap + 1.01))),
    rows = Math.ceil(shields.length / files);
  shields.forEach((i, n) => {
    // Neighbours by side, dealt into rows, so nobody crosses the line.
    const row = n % rows,
      wide = Math.ceil((shields.length - row) / rows),
      file = Math.floor(n / rows) - (wide - 1) / 2,
      [x, z] = spot(b, file * gap, -row * 0.95),
      // Edge on, a shield covers nobody. Half of them turn left and half right.
      swing = out > 0.5 ? (file < 0 || (file === 0 && i & 1) ? 1.5 : -1.5) : 0;
    send(i, x, z, b.yaw + swing, moving ? 3.4 : 2.6, out > 0.5 ? A.brace : A.shieldWall);
  });
  bows.forEach((i, n) => {
    // Between two shields, never behind one.
    const file = n - (bows.length - 1) / 2,
      side = files % 2 ? (file % 1 ? file : file + (n % 2 ? 0.5 : -0.5)) : file % 1 ? file + 0.5 : file,
      [x, z] = spot(b, side * gap, -rows * 0.95 + (out > 0.5 ? 0.35 : -0.15));
    send(i, x, z, b.yaw, 3.4, g.s.army.delay[i] ? A.reload : A.kneel);
  });
  return shields;
}
const clear = (g: Game, b: Band, q: Quarry) =>
  !g.world.covered(b.x, b.y + 1.5, b.z, q.p.position[0], q.p.position[1] + 1.1, q.p.position[2]);

export const wall: Kind = {
  id: 'shieldWall',
  start(g, b) {
    b.parts = b.men.map((i) => (g.s.army.view.unit[i] === U.crossbowman ? BOW : SHIELD));
    b.next = g.s.time + BEAT;
    const { army: a } = g.s;
    // They carry the big shields before them instead of planting them.
    for (const i of b.men)
      if (a.view.unit[i] === U.pavise) {
        a.view.shield[i] = 15;
        a.view.flags[i] |= 1;
        a.deployed[i] = 1;
      }
  },
  tick(g, b, q) {
    const s = g.s,
      a = s.army,
      v = a.view,
      level = s.difficulty,
      t = age(g, b),
      bows = b.men.filter((_, n) => b.parts[n] === BOW),
      stop = bows.length ? STOPS[Math.min(STOPS.length - 1, b.strikes)] : 1.6;
    // The loose walls of walls.ts keep away from a player who has a real one before him.
    guardOf(g, q.p).wall = s.time + 60;
    delete s.walls[q.p.id];
    if (s.time % 10 === 0) measure(g, b, Math.max(2, b.men.length) * SHUT);
    if (b.men.length - bows.length < 2) return shatter(g, b, 'losses');

    // Somebody at its side. It turns, but slower than he can walk round it, and nobody holds a shield both ways.
    let beside = 0;
    for (const p of s.players) {
      if (p.health <= 0) continue;
      const dx = p.position[0] - b.x,
        dz = p.position[2] - b.z,
        d = Math.hypot(dx, dz);
      if (d < 13 && d > 0.5 && Math.abs(p.position[1] - b.y) < 2 && -dx * Math.sin(b.yaw) - dz * Math.cos(b.yaw) < 0.2 * d) beside++;
    }
    if (beside) {
      if (b.n++ === 0) say(g, b, 'spears/set/turn');
      shake(g, b, 1.35, 'flank');
    } else b.n = Math.max(0, b.n - 1);
    if (b.nerve <= 0) return;

    if (b.state === 'forming') {
      turn(b, q, 0.05);
      places(g, b, 0, true);
      let there = 0;
      for (const i of b.men) if (Math.hypot(v.x[i] - b.x, v.z[i] - b.z) < b.men.length * 0.5 + 1.2) there++;
      if (t > 40 && (there >= b.men.length * 0.8 || t > 160)) {
        become(g, b, 'coming');
        say(g, b, 'spears/set/group');
        b.next = s.time + PAUSE[level];
      }
      return;
    }
    if (b.state === 'coming') {
      turn(b, q, 0.012);
      const lost = idle(g, b),
        seen = clear(g, b, q),
        steep = Math.abs(q.p.position[1] - b.y) > 1.7 || stairs(g, b);
      if (s.time % BEAT === 0 && (q.d > stop || !seen)) {
        // Before steps, a doorway or a ditch it stops, shields up, and shuts whoever is on the other side in.
        const narrow = b.room < 1.4,
          held = (steep && q.d < 16) || (narrow && q.d < 9);
        if (held || !march(g, b, q, Math.min(STEP, Math.max(0.3, q.d - stop)))) b.stuck += BEAT;
        else {
          b.stuck = Math.max(0, b.stuck - 12);
          // Every step is one sound of many feet.
          say(g, b, 'group/shieldWall/step');
        }
      } else if (s.time % BEAT === 0 && q.d < stop - 2.5 && b.strikes) {
        const [x, z] = spot(b, 0, -0.8);
        shift(g, b, x, z);
      }
      // Ten seconds before a staircase are enough. Then they lower the shields and climb like everybody else.
      if (b.stuck > 180 || (lost > 240 && !seen)) return shatter(g, b, 'ground');
      const shields = places(g, b, 0, true);
      fence(g, b, shields);
      if (s.time >= b.next && seen && q.off < 0.6 && q.d < 27 && (bows.length ? q.d > 3 : q.d < 2.6)) {
        if (bows.length) {
          become(g, b, 'striking');
          say(g, b, 'bolts/brace/group');
          const rule = rules(g);
          guardOf(g, q.p).shot = s.time + rule.shots;
          for (const i of bows) {
            if (a.stun[i]) continue;
            stab(g, i, q.p, TELL[level]);
            a.delay[i] = 0;
            g.events.push({ type: 'rangedWarning', soldier: v.id[i], player: q.p.id, unit: UNITS[v.unit[i]], position: [v.x[i], v.y[i] + 1.4, v.z[i]], ticks: TELL[level] });
          }
        } else b.next = s.time + 60;
      }
      return;
    }
    if (b.state === 'striking') {
      places(g, b, 1, false);
      // Everybody they can see gets his share. The first bolt goes where he stands, the others beside him.
      const seen = s.players.filter((p) => {
        const dx = p.position[0] - b.x,
          dz = p.position[2] - b.z,
          d = Math.hypot(dx, dz);
        return p.health > 0 && d < 30 && -dx * Math.sin(b.yaw) - dz * Math.cos(b.yaw) > 0.7 * d;
      });
      bows.forEach((i, n) => {
        const left = a.wind[i];
        if (left < 8 || !seen.length) return;
        const p = seen[n % seen.length],
          row = Math.floor(n / seen.length),
          far = Math.max(0.5, Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i])),
          rx = (p.position[2] - v.z[i]) / far,
          rz = -(p.position[0] - v.x[i]) / far,
          // Behind somebody who is moving, never in his way. A step aside is enough.
          runs = p.velocity[0] * rx + p.velocity[2] * rz,
          off = row * 1.1 * (Math.abs(runs) > 0.8 ? -Math.sign(runs) : row & 1 ? 1 : -1);
        a.target[i] = p.id;
        a.aimX[i] = p.position[0] + rx * off;
        a.aimY[i] = p.position[1] + 1;
        a.aimZ[i] = p.position[2] + rz * off;
      });
      if (t > TELL[level] + 2 || !bows.some((i) => a.wind[i])) {
        // Shot, or shot down before he could.
        if (t > 14) become(g, b, 'open');
      }
      return;
    }
    if (b.state === 'open') {
      places(g, b, t < GAP[level] ? 1 : 0, false);
      if (t > GAP[level] + 10) {
        become(g, b, 'coming');
        say(g, b, 'spears/set/group');
        b.next = s.time + PAUSE[level];
      }
    }
  },
  worth: (g, b, n) => (b.parts[n] === BOW ? 0.8 : 1),
};
