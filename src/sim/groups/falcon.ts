import { anim as A } from '../state.ts';
import type { Game } from '../index.ts';
import type { PlayerState } from '../../shared/types.ts';
import { dissolve, registerPlan, type Band, type Plan } from '../bands.ts';
import { carry, between, face, front, gathered, line, off, reached, roofed, sees, spot, step, victim, patient, type Front } from './ground.ts';

// The bird finds him, the dogs drive him, the archers shoot at whatever the bird hangs over. Each of the three is easy
// to deal with, and without the bird the other two are blind. The bird itself, how it flies and that it can be shot is
// in the base (specialists.ts). In smoke, under a roof or in the water it does not see him, and the dogs do not go into
// the water. Whoever stays lost for so long is given up.

interface State extends Front {
  /** Ticks for which the bird has had him, up to FOUND. */
  seen: number;
  /** Ticks for which nobody knows where he is. */
  lost: number;
  /** Where the dogs come from. */
  dx: number;
  dz: number;
  sent: boolean;
  side: number;
  loose: boolean;
}
const FAR = 28,
  STEP = 0.9,
  /** So long he has to be under the bird before anything comes. */
  FOUND = 45,
  LOST = 330,
  /** From the whistle until the dogs run at him. They take this long to get to his side. */
  WHISTLE = 55,
  LONG = 165,
  REST = { easy: 150, regular: 115, hard: 90 };

/** What keeps a bird from seeing him, or a dog from following. */
export function hides(g: Game, p: PlayerState): 'blind' | 'water' | null {
  const [x, y, z] = p.position;
  if (p.swimming || g.world.waterHeight(x, z) > y + 0.45) return 'water';
  if (roofed(g, p)) return 'blind';
  return g.s.smoke.some((c) => Math.hypot(c.position[0] - x, c.position[2] - z) < c.radius && Math.abs(c.position[1] - y) < 3) ? 'blind' : null;
}
/** The dogs come from the side, or from where his friend is, if that is what they are for. */
function from(c: Band, s: State) {
  const { g } = c,
    p = c.player.position,
    mid = c.goal === 'cut' ? between(g, victim(c)) : null,
    a = mid ? Math.atan2(mid[0] - p[0], mid[2] - p[2]) : Math.atan2(s.x - p[0], s.z - p[2]) + 1.25 * s.side;
  s.side = -s.side;
  for (const turn of [0, 2.5 * s.side, 0.5, -0.5]) {
    s.dx = p[0] + Math.sin(a + turn) * 10;
    s.dz = p[2] + Math.cos(a + turn) * 10;
    if (sees(g, s.dx, g.world.groundHeight(s.dx, s.dz, p[1] + 1), s.dz, c.player)) return;
  }
}

const falcon: Plan<State> = {
  id: 'falcon',
  roles: [
    { id: 'master', units: ['falconer'], least: 1, most: 1 },
    { id: 'dog', units: ['dog'] },
    { id: 'cover', units: ['pavise'], most: 2 },
    { id: 'bow', units: ['longbowman', 'crossbowman'], most: 4 },
  ],
  begin(c) {
    carry(c);
    return { ...front(c), seen: 0, lost: 0, dx: 0, dz: 0, sent: false, side: c.data.id & 1 ? 1 : -1, loose: false };
  },
  think(c, s) {
    const { g } = c,
      p = c.player.position,
      dogs = c.in('dog'),
      heel = () => {
        for (const i of dogs) c.call(i);
        s.sent = false;
      };
    const about = c.data.about ? c.about() : p;
    if (!about || (!dogs.length && !c.in('bow').length)) {
      c.enter('loose');
      heel();
      return dissolve(g, c.data, false);
    }
    const hidden = hides(g, c.player);
    if (c.player.markedTicks && !hidden) {
      s.seen = Math.min(FOUND, s.seen + 5);
      s.lost = 0;
    } else {
      s.seen = Math.max(0, s.seen - 10);
      if (c.phase !== 'form') s.lost += 5;
    }
    s.loose = !gathered(c, s);
    face(s, p[0], p[2], 0.15);
    if (s.hid && c.phase === 'search') {
      s.lost = 0;
      return heel();
    }
    if (c.phase === 'form') {
      // The first shot does not send them home before the bird is up.
      for (const i of c.men) if (!c.is(i, 'dog')) g.s.army.steady[i] = Math.max(g.s.army.steady[i], g.s.time + 8);
      if (c.age > 60) c.enter('search');
      return;
    }
    if (c.phase === 'search') {
      heel();
      reached(c, s, about);
      if (c.age % 20 < 5) {
        const left = off(s, p[0], p[2]) - FAR;
        if (left > 0.3) step(g, s, p[0], p[2], Math.min(STEP, left));
      }
      if (s.seen >= FOUND && c.age > 45 && !s.loose) {
        from(c, s);
        g.events.push({ type: 'mission', id: g.mission.id, phase: 'hunt/whistle/group', at: [s.x, s.y + 1.6, s.z] });
        c.enter('drive');
      }
      return;
    }
    if (c.phase === 'drive') {
      // At the water's edge they stop and bark.
      if (hidden === 'water') heel();
      else if (c.age > WHISTLE && !s.sent) {
        for (const i of dogs) c.send(i);
        s.sent = true;
      }
      // Between two flights of the bird they still remember him for a moment.
      if (c.age > LONG || (hidden === 'blind' && !s.seen) || s.lost > 130) {
        heel();
        c.enter('rest');
      }
    } else if (c.age > REST[g.s.difficulty]) c.enter('search');
  },
  place(c, i, s, out) {
    if (c.is(i, 'dog')) {
      if (c.phase === 'drive' && hides(c.g, c.player) !== 'water') {
        const n = c.in('dog').indexOf(i);
        out.x = s.dx + n * 0.8;
        out.z = s.dz;
        out.pace = 8;
        return;
      }
      if (s.loose) return false;
      const men = line(c, s, 'dog');
      [out.x, out.z] = spot(s, (men.indexOf(i) - (men.length - 1) / 2) * 1.1, 1.8);
      out.pace = 6;
      out.yaw = s.yaw;
      return;
    }
    if (s.loose) return false;
    out.pace = 3.2;
    out.yaw = s.yaw;
    const covers = line(c, s, 'cover');
    if (c.is(i, 'cover')) {
      [out.x, out.z] = spot(s, covers.indexOf(i) ? 0.68 : 0, 0.4);
      out.anim = A.shieldWall;
    } else if (c.is(i, 'master')) [out.x, out.z] = spot(s, 0, covers.length ? -0.35 : -3);
    else if (covers.length) {
      // Behind the second shield, or behind his master. He steps out of it to shoot.
      const n = line(c, s, 'bow').indexOf(i);
      [out.x, out.z] = c.phase === 'drive' ? spot(s, n & 1 ? -1.4 : 2.1 + n * 0.5, 0) : spot(s, covers.length > 1 ? 0.68 : 0, (covers.length > 1 ? -0.35 : -1.1) - n * 0.8);
      out.anim = c.phase === 'drive' ? A.shoot : A.idle;
    } else {
      const men = line(c, s, 'bow');
      [out.x, out.z] = spot(s, (men.indexOf(i) - (men.length - 1) / 2) * 2 + (men.length === 1 ? 1.3 : 0), 0.5);
      out.anim = c.phase === 'drive' ? A.shoot : A.idle;
    }
  },
  strikes(c, i, s) {
    if (c.is(i, 'bow')) return c.phase === 'drive' && c.age > 30 && c.age < LONG - 40 && !!c.player.markedTicks && !hides(c.g, c.player);
    return c.is(i, 'dog') ? c.phase === 'drive' && s.sent : c.is(i, 'master') && c.far(i) < 2.4;
  },
  // The bird is shot, or there is nobody under it for eleven seconds.
  broken: (c, s) => s.lost > LOST || c.in('master').some((i) => c.g.s.army.disabled[i] > 0),
};
registerPlan(patient(falcon));
