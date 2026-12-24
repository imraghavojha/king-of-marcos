import type * as T from 'three/webgpu';
import type { Vec3 } from '../../../../shared/types.ts';
import { court, seat, start } from '../../../../../content/missions/06-home-court/places.ts';
import { boardAt } from '../../../../../content/missions/06-home-court/board.ts';
import { city } from '../../../world/buildings/api.ts';
import { reads } from '../../missions/06.ts';
import { clamp, face, type Frame } from '../../score.ts';
import { ending, opening, take } from '../compose.ts';
import type { SetPiece } from '../film.ts';

/** The board as it hangs, before anybody touches it. */
const hung = ([x, y, z]: Vec3): Vec3 => court(x, 10.47 + y, z), YAW = Math.PI / 2;
/** When the clock in the first take reads zero. */
export const ZERO = 3;
/** Three seconds of a game, on the face towards the camera. Then it stays at nothing. */
function counts(): SetPiece {
  return {
    staged(f, t) {
      const left = Math.max(0, Math.ceil(ZERO - t));
      for (const side of [-1, 0] as const) reads(f, hung, left, side);
      f.light('clock', hung([-4, 0.4, 1.5]), left ? 1500 : 900, 14, 0xff6a3c, 90);
    },
  };
}
/** The janitor walks out last. He stops at the end of the tunnel, looks back, and reaches for the wall. */
export const OFF = [11.3, 11.75] as const;
const CUT = 5.9, STOPS = 9, TURNS = 9.5, GOES = 12.5, SWITCH = court(25.7, 0, -0.55);
const leaves = (f: Frame, key: string, role: string, from: Vec3, to: Vec3, t: number, pace = 1.35) => f.route(key, role, from, to, clamp((t * pace) / Math.hypot(to[0] - from[0], to[2] - from[2])));
function lastOne(): SetPiece {
  let share = 1;
  const light = (to: number) => { if (to !== share) city.light('strahan', (share = to)); };
  return {
    staged(f, t) {
      // The game has them at the star already. Here they are still on their way.
      f.notes = f.notes.filter((n) => !n.key.startsWith('person:') && !(t > OFF[1] && n.key === 'hallLight'));
      if (t < CUT) ([['nurse', 'held5', -0.9, 3.4], ['walker', 'held2', -2.6, 4.2], ['coach', 'held0', -4.4, 3], ['student', 'student', 1, 2]] as const).forEach(([key, role, x, z]) => leaves(f, 'out:' + key, role, court(x, 0, z), court(12, 0, 0.2), t));
      if (t < STOPS) leaves(f, 'out:janitor', 'held4', court(13.8, 0, 0.3), SWITCH, t - 0.2, 1.36);
      else if (t < GOES) f.actor('out:janitor', 'held4', SWITCH, t > OFF[0] - 0.7 && t < OFF[1] + 0.3 ? 'pull' : 'wait', t < TURNS || t > OFF[0] - 0.8 ? face(court(24, 0, -0.55), court(27, 0, -1.2)) : face(SWITCH, boardAt));
      else leaves(f, 'out:janitor', 'held4', SWITCH, court(29.6, 0, -1.4), t - GOES);
      light(t < OFF[0] ? 1 : t < OFF[1] ? 0.4 : 0);
    },
    end() { light(1); },
  };
}

/** Quarter past three on the second of January. The clock runs, there is no game, and the people under it are not the crowd. */
export const zero = opening('Home Court', [
  take(3.9, { from: court(-9.4, 3, -3), to: court(-8.7, 3.2, -2.7), look: hung([-2.6, 0.2, 0]), lens: 27, hand: 0.2 }),
  // From the floor between the pens, and slowly away from it.
  take(4.5, { from: court(0.15, 0.6, 11.4), to: court(0.15, 0.62, 13.2), look: court(0, 4.1, 2), lens: 50, hand: 0.3 }),
  take(3.8, { from: [start[0] + 5.4, start[1] + 1.9, start[2] + 0.9], to: [start[0] + 3.5, start[1] + 1.8, start[2] + 0.5], look: [start[0] - 12, start[1] + 1.4, start[2]], lens: 42, hand: 0.7 }),
], {
  facing: YAW, grade: { stops: -0.2, saturation: 0.72, contrast: 1.12, vignette: 0.4 },
  noises: [{ at: ZERO, id: 'buzzer/zero', position: hung([0, 0, 0]) }],
  dress: counts,
});

/** Down over what is left of it, and then the one who has a key. */
export const lights = ending([
  take(CUT, { from: seat(-22.4, 8.4).map((v, i) => v + (i === 1 ? 1.35 : 0)) as Vec3, to: seat(-21.8, 8.1).map((v, i) => v + (i === 1 ? 1.35 : 0)) as Vec3, look: court(0.5, 0.6, 2.6), lookTo: court(4, 0.6, 1.9), lens: 'normal', hand: 0.3 }),
  take(8.5, { from: court(5.4, 1.35, 1.1), to: court(6.2, 1.35, 1), look: [SWITCH[0], SWITCH[1] + 1.15, SWITCH[2]], lens: 'portrait', hand: 0.25 }),
], {
  facing: -YAW, grade: { stops: -0.1, saturation: 0.75, contrast: 1.12, vignette: 0.4 },
  noises: OFF.map((at) => ({ at, id: 'breaker', position: SWITCH })), dress: lastOne,
});
