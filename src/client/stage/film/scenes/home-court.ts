import * as T from 'three/webgpu';
import type { Vec3 } from '../../../../shared/types.ts';
import { court, HALL, seat, start } from '../../../../../content/missions/06-home-court/places.ts';
import { boardAt } from '../../../../../content/missions/06-home-court/board.ts';
import { city } from '../../../world/buildings/api.ts';
import { clamp, face, type Frame } from '../../score.ts';
import { ending, opening, take } from '../compose.ts';
import type { SetPiece } from '../film.ts';

/** The board as it hangs, before anybody touches it. */
const hung = ([x, y, z]: Vec3): Vec3 => court(x, 10.47 + y, z), YAW = Math.PI / 2;
/** When the clock in the first take reads zero. */
export const ZERO = 3;
/** Top, two right, bottom, two left, middle, and which of them burn for 0 to 3. */
const SEGMENTS: [x: number, y: number, tall: boolean][] = [[0, 0.24, false], [0.13, 0.12, true], [0.13, -0.12, true], [0, -0.24, false], [-0.13, -0.12, true], [-0.13, 0.12, true], [0, 0, false]], FIGURES = [0x3f, 0x06, 0x5b, 0x4f];
/** Three seconds of a game, on the face towards the camera. Then it stays at nothing. */
function counts(root: T.Group): SetPiece {
  // A small clock of its own over the painted 00:00, under the names and the score. On the west face and on the south one.
  const black = new T.MeshBasicMaterial({ color: 0x030202 }), glow = new T.MeshStandardNodeMaterial({ color: 0x1a0604, emissive: 0xff3414, emissiveIntensity: 420 });
  const last: T.Mesh[][] = [-1, 0].map((side) => {
    const face = new T.Group(), box = (w: number, h: number, x: number, y: number, m: T.Material, z = 0.035) => { const b = new T.Mesh(new T.BoxGeometry(w, h, 0.03), m); b.position.set(x, y, z); face.add(b); return b; };
    face.position.fromArray(hung(side ? [-2.64, -1.38, 0] : [0, -1.38, 2.64])); face.rotation.y = HALL + (side ? -Math.PI / 2 : 0);
    box(2, 0.7, 0, 0, black, 0);
    const figure = (at: number) => SEGMENTS.map(([x, y, tall]) => box(tall ? 0.05 : 0.2, tall ? 0.2 : 0.05, at + x, y, glow));
    for (const at of [-0.62, 0.12]) figure(at)[6].visible = false;
    for (const y of [-0.1, 0.1]) box(0.05, 0.05, -0.25, y, glow);
    const ones = figure(0.56); root.add(face); return ones;
  });
  return {
    staged(f, t) {
      const left = Math.max(0, Math.ceil(ZERO - t));
      for (const ones of last) ones.forEach((bar, k) => { bar.visible = !!(FIGURES[left] & (1 << k)); });
      f.light('clock', hung([-4, 0.4, 1.5]), left ? 260 : 150, 14, 0xff6a3c, 90);
    },
  };
}
/** The janitor walks out last. He stops at the end of the tunnel, looks back, and reaches for the wall. */
export const OFF = [11.3, 11.75] as const;
const CUT = 5.9, STOPS = 9, TURNS = 9.5, GOES = 12.5, SWITCH = court(25.55, 0, 1.4);
/** The switch for all the light in the hall, against the pier beside the front doors. */
const BOX = court(26.25, 0, 1.6), BOX_YAW = HALL - Math.PI / 2;
const leaves = (f: Frame, key: string, role: string, from: Vec3, to: Vec3, t: number, pace = 1.35) => f.route(key, role, from, to, clamp((t * pace) / Math.hypot(to[0] - from[0], to[2] - from[2])));
function lastOne(): SetPiece {
  let share = 1;
  const light = (to: number) => { if (to !== share) city.light('strahan', (share = to)); };
  return {
    staged(f, t) {
      // The game has them at the star already. Here they are still on their way.
      f.notes = f.notes.filter((n) => !n.key.startsWith('person:') && !(t > OFF[1] && n.key === 'hallLight'));
      if (t < CUT) ([['nurse', 'held5', -0.9, 2.9], ['walker', 'held2', -2.6, 4.2], ['coach', 'held0', -4.4, 3], ['student', 'student', 1, 2]] as const).forEach(([key, role, x, z]) => leaves(f, 'out:' + key, role, court(x, 0, z), court(12, 0, 0.2), t));
      if (t < STOPS) leaves(f, 'out:janitor', 'held4', court(13.8, 0, 0.3), SWITCH, t - 0.2, 1.36);
      else if (t < GOES) f.actor('out:janitor', 'held4', SWITCH, 'wait', t < TURNS || t > OFF[0] - 0.9 ? face(SWITCH, BOX) : face(SWITCH, boardAt), t > OFF[0] - 0.6 && t < OFF[1] + 0.3 ? { rightHand: f.at(BOX, 0.07, 1.34 - 0.16 * clamp((t - OFF[0] + 0.15) / 0.15), -0.3, BOX_YAW) } : {});
      else leaves(f, 'out:janitor', 'held4', SWITCH, court(29.6, 0, -1.4), t - GOES);
      f.put('film/switch', 'lightSwitch', BOX, { yaw: BOX_YAW });
      // The lamps of the hall ask the mission, and the mission is over.
      if (t >= OFF[0]) f.cues = new Map([...f.cues].filter(([cue]) => cue !== 'strahan/power')).set('strahan/dark', f.s.tick);
      light(t < OFF[0] ? 1 : t < OFF[1] ? 0.4 : 0);
    },
    end() { light(1); },
  };
}

/** Quarter past three on the second of January. The clock runs, there is no game, and the people under it are not the crowd. */
export const zero = opening('Home Court', [
  take(3.9, { from: court(-9.4, 3, -3), to: court(-8.7, 3.2, -2.7), look: hung([-2.6, -0.25, 0]), lens: 27, hand: 0.2 }),
  // From the floor between the pens, and slowly away from it. Short of the basket: its frame stands behind the line.
  take(4.5, { from: court(0.15, 0.7, 8.6), to: court(0.15, 0.72, 10.4), look: court(0, 4.75, 1), lens: 58, hand: 0.3 }),
  take(3.8, { from: [start[0] + 5.4, start[1] + 1.9, start[2] + 0.9], to: [start[0] + 3.5, start[1] + 1.8, start[2] + 0.5], look: [start[0] - 12, start[1] + 1.4, start[2]], lens: 42, hand: 0.7 }),
], {
  facing: YAW, grade: { stops: -0.2, saturation: 0.72, contrast: 1.12, vignette: 0.4 },
  noises: [{ at: ZERO, id: 'buzzer/zero', position: hung([0, 0, 0]) }],
  dress: counts,
});

/** Down over what is left of it, and then the one who has a key. */
export const lights = ending([
  take(CUT, { from: seat(-22.4, 8.4).map((v, i) => v + (i === 1 ? 1.35 : 0)) as Vec3, to: seat(-21.8, 8.1).map((v, i) => v + (i === 1 ? 1.35 : 0)) as Vec3, look: court(0.5, 0.6, 2.6), lookTo: court(4, 0.6, 1.9), lens: 'normal', hand: 0.3 }),
  take(8.5, { from: court(5.4, 1.35, -0.5), to: court(6.2, 1.35, -0.45), look: court(25.6, 1.15, 0.5), lens: 'portrait', hand: 0.25 }),
], {
  facing: -YAW, grade: { stops: -0.1, saturation: 0.75, contrast: 1.12, vignette: 0.4 },
  noises: OFF.map((at) => ({ at, id: 'breaker', position: SWITCH })), dress: lastOne,
});
