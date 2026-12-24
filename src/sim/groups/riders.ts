import type { Game } from '../index.ts';
import type { Vec3 } from '../../shared/types.ts';
import { anim as A, unit as U, counter } from '../state.ts';
import { hurt } from '../combat.ts';
import { knock } from '../pressure.ts';
import type { Band } from './types.ts';
import { free, took } from './control.ts';
import { age, become, clear, fence, line, march, measure, news, part, runway, say, send, shake, shatter, spot, stairs, turn, type Kind, type Quarry } from './core.ts';

// Spears before him, riders at his side. The spears do not run at him, they only are in the way. The riders line up
// where they have a free run, wait until he has heard the horses, and go straight through the place where he stood.
// Then they need a long time to turn.

const SPEAR = 0,
  RIDER = 1,
  STOP = 10.5,
  STEP = 0.9,
  BEAT = 24,
  SPEED = 10.5,
  /** How far they ride on behind him, and how close to one is under it. */
  BEYOND = 12,
  UNDER = 1.1,
  DAMAGE = 34,
  TELL = { easy: 54, regular: 42, hard: 33 },
  GAP = { easy: 130, regular: 100, hard: 75 },
  PAUSE = { easy: 150, regular: 105, hard: 75 },
  /** A bang this close and the horses will not have it. */
  LOUD = 16;
const SIDES = [1.75, -1.75, 1.35, -1.35, 2.2, -2.2, 2.7, -2.7];

const AT = { y: 0 };
/** Is there a run from there through him and out on the other side? */
function run(g: Game, x: number, z: number, p: Vec3, y: number) {
  const dx = p[0] - x,
    dz = p[2] - z,
    d = Math.hypot(dx, dz);
  if (d < 10 || Math.abs(p[1] - y) > 1.2) return 0;
  const from = g.world.groundHeight(x, z, y + 1.2);
  // He may stand on something they would only ride past, or under.
  if (runway(g, x, from, z, dx / d, dz / d, d, undefined, undefined, AT) < d || Math.abs(AT.y - p[1]) > 1.3) return 0;
  return runway(g, x, from, z, dx / d, dz / d, d + BEYOND) - d;
}
/** Where they start. At his side, seen from the spears. */
function wing(g: Game, b: Band, q: Quarry, riders: readonly number[]) {
  const v = g.s.army.view,
    p = q.p.position,
    from = Math.atan2(-q.dx, -q.dz);
  let best = Infinity,
    found = false;
  for (const side of SIDES)
    for (const r of [23, 17, 12.5]) {
      const X = p[0] + Math.sin(from + side) * r,
        Z = p[2] + Math.cos(from + side) * r;
      if (run(g, X, Z, p, p[1]) < 3) continue;
      let cost = Math.abs(Math.abs(side) - 1.75) * 8 + (23 - r) * 0.8;
      for (const i of riders) cost += Math.hypot(v.x[i] - X, v.z[i] - Z) / riders.length;
      if (cost < best) {
        best = cost;
        b.atX = X;
        b.atZ = Z;
        found = true;
      }
      break;
    }
  return found;
}
/** Side by side, across the way they are going to ride. */
function abreast(b: Band, n: number, of: number, dx: number, dz: number): [number, number] {
  const off = (n - (of - 1) / 2) * 2.1;
  return [-dz * off, dx * off];
}

export const riders: Kind = {
  id: 'ridersFoot',
  start(g, b) {
    const v = g.s.army.view;
    b.parts = b.men.map((i) => (v.unit[i] === U.cavalry || v.flags[i] & 8 ? RIDER : SPEAR));
  },
  tick(g, b, q) {
    const s = g.s,
      a = s.army,
      v = a.view,
      level = s.difficulty,
      t = age(g, b),
      horses = part(b, RIDER),
      p = q.p.position;
    if (!horses.length) return shatter(g, b, 'unhorsed', 45, 30);
    for (const e of news(g))
      if (e.type === 'explosion' && horses.some((i) => Math.hypot(v.x[i] - e.position[0], v.z[i] - e.position[2]) < LOUD)) {
        say(g, b, 'horses/bolt/group');
        return shatter(g, b, 'panic', 45, 30);
      }
    if (horses.some((i) => a.burn[i])) return shatter(g, b, 'panic', 45, 30);

    // The spears.
    if (s.time % 10 === 0) measure(g, b, Math.max(2, b.men.length - horses.length) * 0.95);
    turn(b, q, b.state === 'forming' ? 0.06 : 0.03);
    const seen = clear(g, b, q),
      foot = line(g, b, SPEAR);
    if (b.state !== 'forming' && s.time % BEAT === 0 && (q.d > STOP || !seen) && !(q.d < 14 && stairs(g, b))) march(g, b, q, STEP);
    const files = Math.max(1, Math.min(foot.length, Math.floor(b.room / 0.95) + 1)),
      rows = Math.ceil(foot.length / files);
    foot.forEach((i, n) => {
      const row = n % rows,
        wide = Math.ceil((foot.length - row) / rows),
        [x, z] = spot(b, (Math.floor(n / rows) - (wide - 1) / 2) * 0.95, -row);
      send(i, x, z, b.yaw, 3.2, A.brace);
    });
    if (b.state !== 'forming') fence(g, b, foot);

    // The riders.
    let dx = p[0] - b.atX,
      dz = p[2] - b.atZ;
    const l = Math.max(0.1, Math.hypot(dx, dz));
    dx /= l;
    dz /= l;
    const wait = (anim: number) => {
      let there = 0;
      horses.forEach((i, n) => {
        const [ox, oz] = abreast(b, n, horses.length, dx, dz),
          d = Math.hypot(v.x[i] - b.atX - ox, v.z[i] - b.atZ - oz);
        if (d < 2.2) there++;
        send(i, b.atX + ox, b.atZ + oz, Math.atan2(-dx, -dz), d > 9 ? 7.5 : 3.6, anim);
      });
      return there;
    };
    if (b.state === 'forming') {
      if (t === 2) say(g, b, 'hunt/ridge/group');
      if (t % 30 === 2 && !wing(g, b, q, horses)) b.stuck += 30;
      wait(A.mounted);
      if (t > 45) {
        become(g, b, 'coming');
        b.next = s.time + PAUSE[level];
        say(g, b, 'spears/set/group');
      }
      return;
    }
    if (b.state === 'coming') {
      if (t % 20 === 0) {
        // He has moved, or got behind something they cannot ride through.
        const open = run(g, b.atX, b.atZ, p, p[1]);
        if ((open < 3 || l > 30) && !wing(g, b, q, horses)) b.stuck += 20;
        else b.stuck = Math.max(0, b.stuck - 10);
      }
      // Stairs, water, a fence: ten seconds of riding up and down, then every one of them for himself.
      if (b.stuck > 300) return shatter(g, b, 'ground');
      // Two are better than one, but nobody waits for ever for somebody who has to go round a car.
      const ready = wait(A.mounted);
      if (ready && (ready === horses.length || s.time > b.next + 150) && s.time >= b.next && q.p.vehicle === null && l > 9 && run(g, b.atX, b.atZ, p, p[1]) >= 3) {
        become(g, b, 'striking');
        b.mark = 0;
        g.events.push({ type: 'mission', id: g.mission.id, phase: 'horses/line/group', at: [b.atX, p[1] + 1.6, b.atZ] });
        for (const i of horses.slice(0, 1))
          g.events.push({ type: 'rangedWarning', soldier: v.id[i], player: q.p.id, unit: 'cavalry', position: [v.x[i], v.y[i] + 1.8, v.z[i]], ticks: TELL[level] });
      }
      return;
    }
    if (b.state === 'striking') {
      const tell = TELL[level];
      if (t < tell - 8) {
        // Still turning with him.
        wait(A.mounted);
        return;
      }
      if (t === tell - 8) {
        // From here the line is fixed. Whoever leaves it now is not under it.
        const far = l + Math.min(BEYOND, runway(g, b.atX, p[1], b.atZ, dx, dz, l + BEYOND) - l);
        b.wasX = b.atX;
        b.wasZ = b.atZ;
        b.atX += dx * far;
        b.atZ += dz * far;
      }
      let ex = b.atX - b.wasX,
        ez = b.atZ - b.wasZ;
      const far = Math.max(1, Math.hypot(ex, ez));
      ex /= far;
      ez /= far;
      if (t < tell) {
        horses.forEach((i) => send(i, v.x[i], v.z[i], Math.atan2(-ex, -ez), 0, A.mountedCharge));
        return;
      }
      let gone = true;
      horses.forEach((i, n) => {
        // Whoever did not stand in line stays where he is. Nobody is hit from where he heard nothing.
        if (Math.abs((v.x[i] - b.wasX) * ez - (v.z[i] - b.wasZ) * ex) > 4) return;
        const [ox, oz] = abreast(b, n, horses.length, ex, ez),
          X = b.atX + ox,
          Z = b.atZ + oz;
        if ((X - v.x[i]) * ex + (Z - v.z[i]) * ez > 0.6) gone = false;
        send(i, X, Z, Math.atan2(-ex, -ez), SPEED, A.mountedCharge);
        s.players.forEach((o, k) => {
          const [ax, ay, az] = [o.position[0] - v.x[i], o.position[1] - v.y[i], o.position[2] - v.z[i]];
          if (b.mark & (1 << k) || o.health <= 0 || o.vehicle !== null || Math.abs(ay) > 1.3) return;
          if (Math.abs(ax * ez - az * ex) > UNDER || Math.abs(ax * ex + az * ez) > 1.1) return;
          if (o.motion?.ticks && (o.motion.action === 'dive' || o.motion.action === 'roll')) return;
          b.mark |= 1 << k;
          hurt(g, o, DAMAGE, [v.x[i], v.y[i] + 1.6, v.z[i]], false, true);
          // Off his feet only if nothing else has had hold of him for a while.
          if (free(g, o)) {
            knock(o, ex, ez, 9, 2.6);
            took(g, o, 'horse');
          }
          counter(s, 'group/ridersFoot/hit');
        });
      });
      if (gone || t > tell + (far / SPEED) * 30 + 25) {
        become(g, b, 'open');
        b.wasX = b.x;
        b.wasZ = b.z;
      }
      return;
    }
    // Open: at a walk, their backs to him, far from the spears.
    horses.forEach((i, n) => {
      const turnBack = Math.max(0, t - 30) / GAP[level];
      send(i, b.atX + (n - (horses.length - 1) / 2) * 2.1 * dz, b.atZ - (n - (horses.length - 1) / 2) * 2.1 * dx, Math.atan2(dx, dz) + Math.min(1, turnBack) * Math.PI, 2.2, A.mounted);
    });
    if (t > GAP[level]) {
      become(g, b, 'coming');
      // From here if there is a run, or from the next best place.
      wing(g, b, q, horses);
      b.next = s.time + PAUSE[level];
    }
  },
  worth: (_g, b, n) => (b.parts[n] === RIDER ? 1.5 : 0.8),
  after: [50, 28],
};
