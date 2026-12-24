import { anim as A, unit as U } from '../state.ts';
import { warned } from '../pressure.ts';
import { dissolve, registerPlan, type Plan } from '../bands.ts';
import { carry, down, face, flanked, front, gathered, kicked, line, off, rammed, reached, room, spot, step, target, patient, type Front } from './ground.ts';

// A front of shields with two or three crossbows behind it. It walks at you a step at a time. Then the shields swing
// aside like shutters, the crossbows shoot between them, one after the other, and stand there reloading. That is the
// moment. Round its end, with a boot, a car or something that explodes it breaks at any time.

interface State extends Front {
  volleys: number;
  /** Thinks for which somebody has been at its side. */
  beside: number;
  width: number;
  loose: boolean;
}
const SHUT = 0.78,
  WIDE = 1.25,
  /** Closer before every volley, to arm's length in the end. */
  STOPS = [14, 11.5, 9, 7, 4.5, 2],
  STEP = 0.95,
  /** A step every so many ticks, all together. */
  BEAT = 25,
  WALK = 125,
  /** From the shutters to the end of the shooting, and until they shut again. */
  VOLLEY = 90,
  OPEN = 50,
  /** A whole second between the shutters and the first bolt, however short the warning is on this level. */
  FIRST = 30;

const wall: Plan<State> = {
  id: 'shields',
  roles: [
    { id: 'bow', units: ['crossbowman'], least: 1, most: 4 },
    { id: 'shield', units: ['pavise', 'manAtArms', 'knight'], least: 2 },
    { id: 'spear', units: ['spearman', 'levy'] },
  ],
  after: 'run',
  begin(c) {
    carry(c);
    return { ...front(c, c.in('shield')), volleys: 0, beside: 0, width: 9, loose: false };
  },
  think(c, s) {
    const { g } = c,
      p = c.player.position,
      to = target(c, s);
    // Before steps or in a doorway too narrow for two. They lower the shields and come like everybody else.
    if (!to || s.stuck > 48) {
      c.enter('apart');
      return dissolve(g, c.data, false);
    }
    s.loose = !gathered(c, s);
    if (s.loose || (s.hid && c.phase !== 'form')) return;
    s.beside = flanked(g, s, 8) ? s.beside + 1 : Math.max(0, s.beside - 1);
    s.width = room(g, s, c.in('shield').length * WIDE);
    const d = off(s, p[0], p[2]);
    if (c.phase === 'form') {
      face(s, p[0], p[2], 0.3);
      if (c.age > 60) c.enter('walk');
      return;
    }
    if (c.phase === 'walk') {
      // It turns, but slower than he can walk round it.
      face(s, p[0], p[2], 0.04);
      reached(c, s, to);
      const post = to !== p,
        stop = post ? 0.5 : STOPS[Math.min(STOPS.length - 1, s.volleys)],
        left = off(s, to[0], to[2]) - stop;
      if (c.age % BEAT < 5 && left > 0.2) {
        const went = step(g, s, to[0], to[2], Math.min(STEP, left));
        s.stuck = went ? 0 : s.stuck + 5;
        if (went) g.events.push({ type: 'mission', id: g.mission.id, phase: 'band/shields/step', at: [s.x, s.y + 1, s.z] });
      }
      if (c.age > WALK && d > 3 && d < 27 && Math.abs(p[1] - s.y) < 5) {
        s.volleys++;
        c.enter('volley');
      }
      return;
    }
    if (c.phase === 'volley' && c.age > VOLLEY) c.enter('open');
    else if (c.phase === 'open' && c.age > OPEN) c.enter('walk');
  },
  place(c, i, s, out) {
    if (s.loose) return false;
    const open = c.phase === 'volley' || c.phase === 'open',
      gap = open ? WIDE : SHUT,
      shields = line(c, s, 'shield'),
      files = Math.max(1, Math.min(shields.length, Math.floor(s.width / gap + 1.01))),
      rows = Math.ceil(shields.length / files);
    out.yaw = s.yaw;
    out.pace = 3.4;
    if (c.is(i, 'shield')) {
      const n = shields.indexOf(i),
        row = n % rows,
        wide = Math.ceil((shields.length - row) / rows),
        file = Math.floor(n / rows) - (wide - 1) / 2;
      [out.x, out.z] = spot(s, file * gap, -row * 0.95);
      // Edge on, a shield covers nobody. Half of them turn left and half right.
      if (open) out.yaw += file < 0 || (!file && i & 1) ? 1.5 : -1.5;
      out.anim = open ? A.brace : A.shieldWall;
      return;
    }
    if (c.is(i, 'spear')) {
      // Behind the bows. They are for whoever climbs over the shields.
      const men = line(c, s, 'spear');
      [out.x, out.z] = spot(s, (men.indexOf(i) - (men.length - 1) / 2) * 0.95, -rows * 0.95 - 1.2);
      out.anim = A.brace;
      return;
    }
    // Shut, each stands behind a shield. Open, between two.
    const bows = line(c, s, 'bow'),
      file = bows.indexOf(i) - (bows.length - 1) / 2,
      between = files % 2 === bows.length % 2 ? file + 0.5 : file;
    [out.x, out.z] = spot(s, (open ? between : between - 0.5) * gap, open ? -rows * 0.95 + 0.4 : -rows * 0.95 - 0.1);
    out.anim = c.g.s.army.delay[i] ? A.reload : A.kneel;
  },
  // Whoever walks into the shields meets the blades behind them. A bolt only comes when it is open.
  strikes: (c, i) =>
    !c.is(i, 'bow')
      ? c.far(i) < 3.6 && c.g.s.army.view.unit[i] !== U.pavise
      : c.phase === 'volley' && c.age >= Math.max(0, FIRST - warned(c.g, 29)) && !(c.in('bow').length > 1 && c.spoils(i, (c.data.state as State).volleys)),
  broken(c, s) {
    const shields = c.in('shield');
    return (
      s.beside > 9 ||
      c.men.length < s.of / 2 ||
      // A man kicked out of it leaves a hole. So does a blast, or fire at their feet.
      kicked(c, shields) ||
      down(c, shields) > 1 ||
      rammed(c.g, s, 3)
    );
  },
};
registerPlan(patient(wall));
