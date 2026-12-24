import { anim as A, unit as U } from '../state.ts';
import { controlOf, mayControl } from '../control.ts';
import { dissolve, registerPlan, type Plan } from '../bands.ts';
import { SHUT, abreast, carry, face, front, gathered, line, off, reached, spot, step, target, patient, type Front } from './ground.ts';

// A man with a rope behind two big shields, and blades behind him. The shields part, he steps out before them and
// swings the hook where everybody can see it, and then he throws. Whom it catches comes flying towards the blades.
// Whether he may throw at all, how it pulls and how one gets off the rope belongs to the base (control.ts, hook.ts).
// While the rope may not fly they come on with their blades, one or two at a time.

interface State extends Front {
  /** He has thrown. What became of it shows when his arm comes down. */
  thrown: boolean;
  /** Somebody was on the rope at the last think, and so many ropes had ended by themselves before that. */
  hauling: boolean;
  ended: number;
  cut: boolean;
  swings: number;
  loose: boolean;
}
const STOP = 9.5,
  /** Metres in 5 ticks: slowly before him, faster while they are far. */
  STEP = 0.16,
  FAST = 0.42,
  /** Ticks for which he swings before he may throw. The base adds the warning of the throw. */
  SWING = 30,
  /** After so long the shields close again. */
  LONG = 110,
  REST = 80,
  BLADES = 120,
  RUN = { easy: 1, regular: 2, hard: 2 };

const hookmen: Plan<State> = {
  id: 'hooks',
  roles: [
    { id: 'hook', units: ['hookman'], least: 1, most: 2 },
    { id: 'shield', units: ['pavise', 'manAtArms'], most: 2 },
    { id: 'blade', units: ['manAtArms', 'spearman', 'levy', 'knight'] },
  ],
  // It was all about the rope.
  after: 'run',
  begin(c) {
    carry(c);
    return { ...front(c), thrown: false, hauling: false, ended: 0, cut: false, swings: 0, loose: false };
  },
  think(c, s) {
    const { g } = c,
      a = g.s.army,
      p = c.player.position,
      hooks = c.in('hook'),
      blades = c.in('blade'),
      to = target(c, s);
    if (!to || s.stuck > 48) {
      c.enter('loose');
      for (const i of blades) c.call(i);
      return dissolve(g, c.data, false);
    }
    const rope = g.s.hook,
      ended = g.s.counters['hook/over'] ?? 0;
    if (rope && hooks.includes(rope.slot)) {
      s.hauling = true;
      s.ended = ended;
      s.thrown = false;
      for (const i of blades) c.call(i);
      c.enter('haul');
      return;
    }
    if (s.hauling) {
      // Cut, torn, or a friend's hand. Not if it only ran out.
      s.hauling = false;
      s.cut = ended === s.ended;
      c.enter('rest');
      return;
    }
    s.loose = !gathered(c, s);
    if ((s.loose || (s.hid && c.phase !== 'form')) && c.phase !== 'blades') return;
    if (c.phase === 'form') {
      face(s, p[0], p[2], 0.3);
      if (c.age > 60) c.enter('near');
      return;
    }
    if (c.phase === 'swing') {
      face(s, p[0], p[2], 0.08);
      if (hooks.some((i) => a.wind[i] > 0)) s.thrown = true;
      else if (s.thrown) {
        s.thrown = false;
        // It caught him, and he lies before them. Or it did not.
        if (controlOf(g, c.player).next > g.s.time + 400) {
          c.enter('blades');
          let left = RUN[g.s.difficulty];
          for (const i of blades) if (left && !a.stun[i] && c.send(i)) left--;
        } else c.enter('rest');
      } else if (c.age > LONG) c.enter('rest');
      return;
    }
    if (c.phase === 'blades') {
      if (c.age < BLADES) return;
      for (const i of blades) c.call(i);
      c.enter('rest');
      return;
    }
    face(s, p[0], p[2], 0.12);
    reached(c, s, to);
    if (abreast(c, s, 'shield', 0.8)) {
      const left = off(s, to[0], to[2]) - (to === p ? STOP : 0.5);
      if (left > 0.2) s.stuck = step(g, s, to[0], to[2], Math.min(left > 6 ? FAST : STEP, left)) ? 0 : s.stuck + 1;
      else s.stuck = 0;
    }
    if (c.phase === 'rest') {
      if (c.age > REST) c.enter('near');
      return;
    }
    if (c.age < 30 || off(s, p[0], p[2]) > 11 || Math.abs(p[1] - s.y) > 1.6 || c.player.vehicle !== null) return;
    if (mayControl(g, c.player, hooks[0])) {
      s.swings++;
      c.enter('swing');
    } else if (controlOf(g, c.player).next > g.s.time + 90) {
      // The rope may not fly for a while.
      c.enter('blades');
      let left = RUN[g.s.difficulty];
      for (const i of blades) if (left && !a.stun[i] && c.send(i)) left--;
    }
  },
  place(c, i, s, out) {
    if (s.loose) return false;
    const open = c.phase === 'swing' || c.phase === 'haul';
    out.yaw = s.yaw;
    out.pace = c.is(i, 'hook') ? 4.6 : 3.2;
    if (c.is(i, 'hook')) {
      const men = line(c, s, 'hook'),
        n = men.indexOf(i);
      // Only one steps out. The other has the next throw.
      const turn = c.phase === 'swing' && n === s.swings % men.length;
      // Until then he walks straight behind one of the shields. Between two of them there is a gap.
      [out.x, out.z] = turn ? spot(s, 0, 1.7) : spot(s, SHUT * (c.in('shield').length > 1 ? 0.5 - n : n), -0.05);
      if (turn) out.anim = A.operate;
    } else if (c.is(i, 'shield')) {
      const men = line(c, s, 'shield'),
        side = men.indexOf(i) - (men.length - 1) / 2;
      [out.x, out.z] = spot(s, side * (open ? 3 : SHUT), open ? 0.4 : 0.8);
      out.anim = A.shieldWall;
    } else {
      const men = line(c, s, 'blade'),
        n = men.indexOf(i) - (men.length - 1) / 2;
      // A lane for whoever comes along the rope, with blades on both sides.
      [out.x, out.z] = open ? spot(s, n < 0 || (n === 0 && men[0] < men[men.length - 1]) ? n * 0.8 - 1.1 : n * 0.8 + 1.1, -0.8) : spot(s, (n < 0 ? -0.5 : 0.5) * SHUT, -0.9 - 0.8 * Math.floor(Math.abs(n)));
      out.anim = A.brace;
    }
  },
  strikes(c, i, s) {
    if (c.is(i, 'hook')) return c.phase === 'swing' && c.age >= SWING && line(c, s, 'hook').indexOf(i) === s.swings % c.in('hook').length;
    return c.is(i, 'blade') && c.g.s.army.view.unit[i] !== U.pavise && c.far(i) < 3.6;
  },
  broken: (c, s) => s.cut || c.men.length < s.of * 0.45,
};
registerPlan(patient(hookmen));
