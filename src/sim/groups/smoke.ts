import { anim as A } from '../state.ts';
import { warned } from '../pressure.ts';
import { dissolve, registerPlan, type Band, type Plan } from '../bands.ts';
import { face, front, gathered, line, off, reached, room, spot, step, target, patient, type Front } from './ground.ts';

// Smoke, and behind it more and more feet. Then for a second nothing. Then a cry, and all of them at once, at a run, to
// the place where he stood when they cried. Whoever is somewhere else by then sees a handful of men without breath.
// Sent to a car or to a door they do the same with that.

interface State extends Front {
  clouds: number;
  /** The place they run to, fixed at the cry. */
  tx: number;
  tz: number;
  /** One spoils it and runs too early. */
  early: number;
  rushes: number;
  /** Wind, a blast or fire took the smoke while they needed it. */
  bare: boolean;
  loose: boolean;
}
const EDGE = 14,
  STEP = 1.1,
  CLOUDS = 5,
  RADIUS = 3.5,
  GATHER = { easy: 270, regular: 225, hard: 180 },
  /** It goes quiet. Then the cry, and after it the first of them comes out. */
  QUIET = 33,
  CRY = 30,
  RUSH = 170,
  /** Without breath. */
  OPEN = { easy: 150, regular: 120, hard: 95 },
  RUSHES = 3,
  PACE = 5.6,
  FIRE = 4,
  /** In a storm a cloud lasts two seconds. */
  BLOWN = 60;
const thick = (c: Band, s: Front) => c.g.s.smoke.filter((o) => Math.hypot(o.position[0] - s.x, o.position[2] - s.z) < 7).length;

const smoke: Plan<State> = {
  id: 'smoke',
  roles: [
    { id: 'censer', units: ['censer'], least: 1, most: 1 },
    { id: 'foot', units: ['levy', 'penitent', 'manAtArms', 'spearman', 'knight'], least: 2 },
  ],
  begin: (c) => ({ ...front(c), clouds: 0, tx: 0, tz: 0, early: -1, rushes: 0, bare: false, loose: false }),
  think(c, s) {
    const { g } = c,
      p = c.player.position,
      to = target(c, s),
      foot = c.in('foot');
    if (!to || s.stuck > 60 || (s.rushes >= RUSHES && c.phase === 'near')) {
      c.enter('apart');
      for (const i of foot) c.call(i);
      return dissolve(g, c.data, false);
    }
    const running = c.phase === 'cry' || c.phase === 'rush';
    // Smoke hides them from him, and that is no reason to lose the order. The puffs the censer lets go on their way there are not that smoke:
    // round a corner they would stand in them for ever.
    s.loose = c.phase !== 'open' && !running && !gathered(c, s) && (c.phase === 'near' || !thick(c, s));
    if (s.loose || (s.hid && c.phase === 'near')) return;
    if (c.phase === 'form') {
      face(s, p[0], p[2], 0.3);
      if (c.age > 60) c.enter('near');
      return;
    }
    if (c.phase === 'near') {
      face(s, to[0], to[2], 0.15);
      reached(c, s, to);
      const left = off(s, to[0], to[2]) - EDGE;
      if (c.age % 20 < 5 && left > 0.3) s.stuck = step(g, s, to[0], to[2], Math.min(STEP, left)) ? 0 : s.stuck + 4;
      // After a rush they are too close, and back off first, with their faces to him.
      else if (c.age % 10 < 5 && left < -3 && c.age < 240) step(g, s, s.x + Math.sin(s.yaw), s.z + Math.cos(s.yaw), STEP);
      if (left < 3 && c.age > 20 && (left > -4 || c.age > 240)) {
        s.clouds = 0;
        c.enter('gather');
      }
      return;
    }
    if (c.phase === 'gather') {
      const every = Math.floor((GATHER[g.s.difficulty] - 60) / CLOUDS);
      if (s.clouds < CLOUDS && c.age >= s.clouds * every && c.in('censer').length && g.s.smoke.length < 28) {
        const n = s.clouds++,
          [x, z] = spot(s, ((n + 1) >> 1) * (n & 1 ? 1 : -1) * 2, 1.4);
        // Nobody's cloud: it hangs where it was let go.
        g.s.smoke.push({ soldier: 60000 + (g.s.serial++ % 5000), position: [x, s.y + 1.1, z], radius: RADIUS, ticks: g.s.weather === 'storm' ? BLOWN : GATHER[g.s.difficulty] - c.age + QUIET + CRY * 2 });
      }
      if (c.age < GATHER[g.s.difficulty]) return;
      if (thick(c, s) < 2) s.bare = true;
      else c.enter('quiet');
      return;
    }
    if (c.phase === 'quiet') {
      if (c.age < QUIET) return;
      [s.tx, , s.tz] = to;
      const [first] = foot;
      g.events.push({ type: 'rangedWarning', soldier: g.s.army.view.id[first], player: c.player.id, unit: 'levy', position: [s.x, s.y + 1.4, s.z], ticks: warned(g, CRY) });
      s.early = foot.find((i) => c.spoils(i, s.rushes)) ?? -1;
      c.enter('cry');
      return;
    }
    if (c.phase === 'cry') {
      if (c.age >= warned(g, CRY)) {
        s.rushes++;
        c.enter('rush');
      }
      return;
    }
    if (c.phase === 'rush') {
      // Whoever is still about when they get there has them round him.
      const near = foot.filter((i) => c.far(i) < 7);
      for (const i of near) c.send(i);
      const v = g.s.army.view,
        there = foot.filter((i) => Math.hypot(v.x[i] - s.tx, v.z[i] - s.tz) < 3).length;
      if (c.age > RUSH || (!near.length && there * 2 >= foot.length && c.age > 60)) {
        for (const i of foot) c.call(i);
        const y = g.world.groundHeight(s.tx, s.tz, s.y + 1);
        if (Math.abs(y - s.y) < 2) [s.x, s.y, s.z] = [s.tx, y, s.tz];
        c.enter('open');
      }
      return;
    }
    if (c.phase === 'open' && c.age > OPEN[g.s.difficulty]) {
      s.home = [s.x, s.y, s.z];
      c.enter('near');
    }
  },
  place(c, i, s, out) {
    const v = c.g.s.army.view;
    if (s.loose) return false;
    out.yaw = s.yaw;
    if (c.phase === 'open') {
      // Bent over, hands on their knees.
      out.x = v.x[i];
      out.z = v.z[i];
      out.pace = 0;
      out.anim = A.kneel;
      return;
    }
    if (c.is(i, 'censer')) {
      const n = c.phase === 'gather' ? s.clouds : 0;
      [out.x, out.z] = c.phase === 'quiet' || c.phase === 'cry' || c.phase === 'rush' ? spot(s, 2.6, -1) : spot(s, (n & 1 ? 1 : -1) * Math.min(2, n) * 0.9, 1.1);
      out.pace = 2.6;
      out.anim = A.operate;
      return;
    }
    const men = line(c, s, 'foot'),
      n = men.indexOf(i);
    if (c.phase === 'rush' || (c.phase === 'cry' && i === s.early)) {
      const dx = s.tx - s.x,
        dz = s.tz - s.z,
        d = Math.max(1, Math.hypot(dx, dz)),
        aside = (n - (men.length - 1) / 2) * 0.9;
      out.x = s.tx - (dz / d) * aside;
      out.z = s.tz + (dx / d) * aside;
      out.pace = PACE;
      delete out.yaw;
      return;
    }
    const files = Math.max(2, Math.min(5, Math.floor(room(c.g, s, 4) / 0.9) + 1)),
      row = Math.floor(n / files),
      wide = Math.min(files, men.length - row * files);
    [out.x, out.z] = spot(s, ((n % files) - (wide - 1) / 2) * 0.95, -1 - row);
    out.pace = 3.6;
    out.anim = A.brace;
  },
  strikes: (c, i) => c.is(i, 'foot') && c.phase !== 'open' && c.phase !== 'quiet' && c.phase !== 'cry' && c.far(i) < 3.6,
  broken(c, s) {
    const inThere = c.phase === 'gather' || c.phase === 'quiet' || c.phase === 'cry';
    // Dry wool and hot smoke: fire at the edge and they are out of it, each on his own. A blast blows the smoke away.
    return (
      s.bare || c.men.length < s.of * 0.45 ||
      (inThere && c.g.s.fires.some((f) => off(s, f.position[0], f.position[2]) < f.radius + FIRE)) ||
      (inThere && s.clouds > 2 && !thick(c, s))
    );
  },
};
registerPlan(patient(smoke));
