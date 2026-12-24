import type * as T from 'three/webgpu';
import type { ClientContext } from '../../../core/context.ts';
import type { Vec3 } from '../../../../shared/types.ts';
import { render } from '../../../render/api.ts';
import { Banners, type Banner } from '../banners.ts';
import type { Scene, SetPiece } from '../film.ts';

// The picture behind the menu: the title's last shot, standing still. The left third stays empty for the words.
// It is not in SCENES. `node tests/stage/film.mjs --file menu --scene menu --stage title` shows it, and tests/stage/film-menu.sh makes the loop.
// In front of the traffic light, which would stand in the words.
const EYE: Vec3 = [2367.5, -25.2, -412.4], LOOK: Vec3 = [2597, -14.8, -371.5];
/** How far right of the middle of the picture a point is, as a share of its half width. */
const across = (x: number, z: number) => { const dx = LOOK[0] - EYE[0], dz = LOOK[2] - EYE[2], n = Math.hypot(dx, dz), ax = x - EYE[0], az = z - EYE[2]; return ((-dz * ax + dx * az) / n / ((dx * ax + dz * az) / n)) / 0.56; };
/** The big ones stand by hand, right of the words, from near to far and from high to low. */
const NEAR: [x: number, z: number, size: number, design: number][] = [[2384, -407.7, 2.3, 0], [2391.5, -401.8, 1.9, 2], [2398.5, -406.8, 1.8, 0], [2409.5, -399, 1.8, 1], [2418.5, -405.6, 1.7, 0]];

function dress(root: T.Group, ctx: ClientContext): SetPiece {
  const world = ctx.level!.world, list: Banner[] = [], add = (x: number, z: number, size: number, design: number, i: number) => {
    const y = world.groundHeight(x, z, -25.8), a = across(x, z); if (y < -26.2 && a > -0.22) list.push({ at: [x, y, z], wind: 1.02 + Math.sin(i * 2.3) * 0.2, size, pole: 3.7 + size * 0.75 + (i % 4) * 0.2, design });
  };
  NEAR.forEach(([x, z, size, design], i) => add(x, z, size, design, i)); for (let i = 0; i < 46; i++) add(2508 - ((i * 61) % 100), -417 + ((i * 37) % 21) - 10, 1.4, [0, 1, 0, 2, 0, 0, 3][i % 7], i + 9);
  root.add(new Banners(list).group); let usual: typeof render.smoke | null = null;
  return {
    begin() { usual = render.smoke; render.setSmoke([{ position: [3420, -30, -250], width: 130, height: 440, soot: 1 }, { position: [3060, -30, -30], width: 84, height: 300, soot: 0.98 }]); },
    end() { if (usual) render.setSmoke(usual); usual = null; },
  };
}
export const menu: Scene = {
  place: { origin: [0, 0, 0], yaw: 0 }, control: 600, home: [600, 601], facing: [-Math.PI / 2, 0], dress,
  shots: [{ at: 0, eye: [[0, EYE]], look: [[0, LOOK]], lens: [[0, 35]], hand: 0 }],
  grade: { stops: -0.1, contrast: 1.26, saturation: 1, warmth: 0.16, haze: 0.6, vignette: 0.4, grain: 0 },
};
