import type { Game } from '../index.ts';
import { anim as A, unit as U, counter } from '../state.ts';
import { hurt } from '../combat.ts';
import { hookOn, holds } from '../hook.ts';
import { guardOf } from '../pressure.ts';
import type { Group } from './types.ts';
import { controlOf, helpless, mayControl, reach, took } from '../control.ts';
import { age, bear, become, clear, fence, line, march, measure, news, part, rested, rush, say, sees, send, shake, shatter, spot, stab, stairs, turn, wrap, type Kind } from './core.ts';

// A wall that does not come. It stands and waits. Then it opens in the middle, a man steps out and swings a rope over his
// head: he throws it at whoever stands in the open and hauls him in. hook.ts does the hauling, and everything that gets a man off the rope works.

const WALL = 0,
  HOOK = 1,
  /** The wall stops this far from him. To throw, the hookman comes a few steps nearer. */
  STOP = 11.5,
  AHEAD = 2.6,
  REACH = [4.5, 11.5],
  TELL = { easy: 58, regular: 46, hard: 36 },
  GAP = { easy: 135, regular: 105, hard: 80 },
  PAUSE = { easy: 150, regular: 110, hard: 80 },
  /** They fight without the rope: how near they come first, how long they shout, how long they press. */
  NEAR = 6,
  BLADES = 2,
  SHOUT = { easy: 42, regular: 33, hard: 27 },
  PRESS = 130,
  /** So far off the place he aimed at, and it misses. */
  MISS = 1.15;

export const hookmen: Kind = {
  id: 'hookmen',
  front: true,
  start(g, b) {
    b.parts = b.men.map((i) => (g.s.army.view.unit[i] === U.hookman ? HOOK : WALL));
    bear(g, b);
  },
  tick(g, b, q) {
    const s = g.s,
      a = s.army,
      v = a.view,
      level = s.difficulty,
      t = age(g, b),
      hooks = part(b, HOOK),
      wall = line(g, b, WALL),
      rope = s.hook && hooks.some((i) => i === s.hook!.slot) ? s.hook : null;
    if (!hooks.length) return shatter(g, b, 'cut', 48, 30);
    for (const e of news(g))
      if (e.type === 'unhook' && hooks.some((i) => v.id[i] === e.soldier) && e.how !== 'over') {
        // Seeing their catch walk away takes the heart out of them.
        shake(g, b, e.how === 'torn' ? 40 : 55, 'cut');
        if (b.nerve <= 0) return;
      }
    guardOf(g, q.p).wall = s.time + 60;
    delete s.walls[q.p.id];
    if (s.time % 10 === 0) measure(g, b, Math.max(2, wall.length) * 0.8);
    const files = Math.max(1, Math.min(wall.length, Math.floor(b.room / 0.8) + 1)),
      rows = Math.ceil(wall.length / files),
      place = (gap: number) =>
        wall.forEach((i, n) => {
          const row = n % rows,
            wide = Math.ceil((wall.length - row) / rows),
            f = Math.floor(n / rows) - (wide - 1) / 2;
          // A gate in the middle, for what is coming in on the rope.
          send(i, ...spot(b, f * 0.8 + Math.sign(f || 1) * gap, -row), b.yaw, 3, v.shield[i] ? A.shieldWall : A.brace);
        }),
      ahead = (_i: number, n: number) => spot(b, (n - (hooks.length - 1) / 2) * 3, AHEAD),
      /** Until he throws, the shields are before him. */
      behind = (_i: number, n: number) => spot(b, (n - (hooks.length - 1) / 2) * 1.6, -rows - 0.1);

    if (b.state === 'forming') {
      turn(b, q, 0.05);
      place(0);
      hooks.forEach((i, n) => send(i, ...behind(i, n), b.yaw, 3.2, A.idle));
      if (t > 45) {
        become(g, b, 'coming');
        say(g, b, 'spears/set/group');
        b.next = s.time + PAUSE[level] / 2;
      }
      return;
    }
    if (rope) {
      // The gate stays open until he is through it.
      turn(b, q, 0.01);
      place(0.5);
      fence(g, b, wall);
      hooks.forEach((i, n) => i !== rope.slot && send(i, ...behind(i, n), b.yaw, 2.4, A.idle));
      b.since = s.time;
      b.mark = 1;
      return;
    }
    if (b.state === 'coming') {
      turn(b, q, 0.025);
      const seen = clear(g, b, q),
        may = rested(g, q.p) && holds(g, q.p);
      // One who has a friend beside him is no catch. While the rope may not fly they come on, slowly, with their blades. A man who hides behind something they wait for.
      const stop = may ? STOP : NEAR;
      if (s.time % 24 === 0) {
        if (q.d > stop || !seen) {
          if ((q.d < 14 && stairs(g, b)) || !march(g, b, q, may ? 0.95 : 0.6)) b.stuck += 24;
          else b.stuck = Math.max(0, b.stuck - 12);
        }
        // On top of him and still a wall between them: this is no place for them.
        if (!seen && q.d < 3) b.stuck += 36;
      }
      if (b.stuck > 240) return shatter(g, b, 'ground');
      if (b.strikes > 7) return shatter(g, b, 'spent');
      place(0);
      fence(g, b, wall);
      hooks.forEach((i, n) => send(i, ...behind(i, n), b.yaw, 3, A.idle));
      const i = hooks.find((i) => {
        const d = Math.hypot(v.x[i] - q.p.position[0], v.z[i] - q.p.position[2]);
        return !a.stun[i] && d > REACH[0] + 1 && d < REACH[1] + 3 && Math.abs(v.y[i] - q.p.position[1]) < 1.6 && sees(g, b.x, b.y, b.z, q.p);
      });
      // Nor is there any swinging a rope at arm's length.
      if ((!may || q.d < REACH[0]) && q.d < NEAR + 1 && seen && s.time >= b.next && q.p.vehicle === null) {
        // No rope for somebody whose friends would only cut it. They shout, open, and come at him themselves.
        become(g, b, 'striking');
        b.mark = BLADES;
        say(g, b, 'host/charge/group');
        g.events.push({ type: 'rangedWarning', soldier: b.ids[0], player: q.p.id, unit: 'manAtArms', position: [b.x, b.y + 1.4, b.z], ticks: SHOUT[level] });
        return;
      }
      if (may && i !== undefined && s.time >= b.next && q.p.vehicle === null && mayControl(g, q.p, i)) {
        // From now on nobody else tries, and nobody strikes, until it is decided.
        reach(g, q.p, i, TELL[level]);
        become(g, b, 'striking');
        b.mark = 0;
        b.n = i;
        g.events.push({ type: 'mission', id: g.mission.id, phase: 'rope/tight/group', at: [v.x[i], v.y[i] + 1.8, v.z[i]] });
        g.events.push({ type: 'rangedWarning', soldier: v.id[i], player: q.p.id, unit: 'hookman', position: [v.x[i], v.y[i] + 1.4, v.z[i]], ticks: TELL[level] });
      }
      return;
    }
    if (b.state === 'striking' && b.mark === BLADES) {
      hooks.forEach((i, n) => send(i, ...behind(i, n), b.yaw, 2.4, A.idle));
      if (t < SHOUT[level]) wall.forEach((i) => send(i, v.x[i], v.z[i], Math.atan2(-q.dx, -q.dz), 0, A.cheer));
      else rush(g, b, wall, q.p, 4.6);
      if (t > SHOUT[level] + PRESS) become(g, b, 'open');
      return;
    }
    if (b.state === 'striking') {
      const i = b.n,
        tell = TELL[level],
        p = q.p;
      place(0.45);
      hooks.forEach((j, n) => j !== i && send(j, ...behind(j, n), b.yaw, 2.4, A.idle));
      if (b.mark || !hooks.includes(i) || a.stun[i]) {
        // He is off the rope again, or whoever swung it was stopped.
        become(g, b, 'open');
        return;
      }
      if (t < tell - 8) {
        b.atX = p.position[0];
        b.atZ = p.position[2];
      }
      const yaw = Math.atan2(v.x[i] - b.atX, v.z[i] - b.atZ),
        [hx, hz] = ahead(i, hooks.indexOf(i));
      // It turns over his head. army.ts would shoot it by itself, so his arm is not `wind` but only a pose.
      send(i, hx, hz, yaw, 5, A.throw);
      if (t % 14 === 0 && t < tell) g.events.push({ type: 'mission', id: g.mission.id, phase: 'blade/turn/group', at: [v.x[i], v.y[i] + 1.8, v.z[i]] });
      if (t < tell) return;
      const o: [number, number, number] = [v.x[i], v.y[i] + 1.42, v.z[i]],
        away = Math.hypot(p.position[0] - b.atX, p.position[2] - b.atZ),
        dodged = p.stance === 'dive' || (p.motion?.ticks && (p.motion.action === 'dive' || p.motion.action === 'roll'));
      if (away < MISS && Math.hypot(v.x[i] - b.atX, v.z[i] - b.atZ) < REACH[1] && !dodged && sees(g, v.x[i], v.y[i], v.z[i], p) && !helpless(g, p) && controlOf(g, p).by === v.id[i]) {
        if (holds(g, p)) {
          hurt(g, p, 11, o, false, true);
          if (p.health > 0) {
            hookOn(g, i, p);
            took(g, p);
            return;
          }
        } else counter(s, 'band/hookmen/friend');
      } else counter(s, 'band/hookmen/missed');
      become(g, b, 'open');
      return;
    }
    // Open: the rope lies on the ground and has to come in.
    place(0);
    fence(g, b, wall);
    hooks.forEach((i, n) => send(i, v.x[i], v.z[i], Math.atan2(-q.dx, -q.dz), 0, A.reload));
    if (t > GAP[level]) {
      become(g, b, 'coming');
      b.next = s.time + PAUSE[level];
    }
  },
  worth: (_g, b, n) => (b.parts[n] === HOOK ? 1.4 : 1),
};
