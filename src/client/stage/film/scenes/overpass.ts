import type * as T from 'three/webgpu';
import type { ClientContext } from '../../../core/context.ts';
import type { Vec3 } from '../../../../shared/types.ts';
import { render } from '../../../render/api.ts';
import { Banners, type Banner } from '../banners.ts';
import { cab, ending, take } from '../compose.ts';
import type { SetPiece } from '../film.ts';

/** Where Aquarena comes out under the interstate. The host stands on it, a kilometre deep. */
const HOST: Vec3 = [2440, -29, -417];
/** Standards where the cameras look into the sun, and the rest wherever the ranks are. */
const NEAR: [x: number, z: number, size: number, design: number][] = [[2453, -419.5, 1.9, 0], [2461, -411, 1.8, 2], [2466, -420, 1.6, 0], [2477, -407, 1.8, 1], [2362, -407.5, 2, 0], [2371, -400.5, 1.8, 2], [2378, -411, 1.7, 1], [2392, -402, 1.9, 0]];

function dress(root: T.Group, ctx: ClientContext): SetPiece {
  const world = ctx.level!.world, list: Banner[] = [], add = (x: number, z: number, size: number, design: number, i: number) => {
    const y = world.groundHeight(x, z, -25.8); if (y < -26.2) list.push({ at: [x, y, z], wind: 1.02 + Math.sin(i * 2.3) * 0.24, size, pole: 3.7 + size * 0.75 + (i % 4) * 0.2, design });
  };
  NEAR.forEach(([x, z, size, design], i) => add(x, z, size, design, i));
  for (let i = 0; i < 70; i++) add(2508 - ((i * 61) % 262), -417 + ((i * 37) % 21) - 10, 1.35 + (i % 5) * 0.12, [0, 1, 0, 2, 0, 0, 3][i % 7], i + 9);
  root.add(new Banners(list).group);
  // Home is burning, and so is the town around it.
  let usual: typeof render.smoke | null = null;
  return {
    begin() { usual = render.smoke; render.setSmoke([{ position: [3420, -30, -250], width: 130, height: 440, soot: 1 }, { position: [3060, -30, -30], width: 84, height: 300, soot: 0.98 }, { position: [3130, -30, -620], width: 74, height: 270, soot: 0.95 }, { position: [3700, -30, 420], width: 150, height: 390, soot: 0.95 }]); },
    end() { if (usual) render.setSmoke(usual); usual = null; },
  };
}

/**
 * The end of Quiet Hours, and the name of the game. The engine dies on the overpass. He looks up. Then it is their turn: from
 * among them the bridge is a line against the sun, and he is not even a dot.
 */
export const title = ending([
  // From the dashboard. Outside, the roof is in the way of his face.
  take(3.8, { place: cab(HOST), from: [0.46, -0.13, -0.72], to: [0.4, -0.1, -0.64], look: [0.03, -0.035, 0], lens: 25, lensTo: 23.5, sharp: [0.02, 0.02, -0.1], range: 0.07, hand: 1.6, grade: { stops: 0.8, contrast: 1.14, haze: 0.5, fill: 0.32 } }),
  take(4.0, { from: [2549, -22.4, -419.5], to: [2546.6, -21.5, -419], look: [2450, -28.8, -416.5], lens: 34, lensTo: 30, hand: 1, grade: { haze: 0.3, warmth: 0.22, stops: 0.15 } }),
  take(3.0, { from: [2518.6, -29.7, -421.5], to: [2517.9, -29.65, -420.2], look: [2504, -29.4, -416], lens: 27, lensTo: 25, hand: 1.2, grade: { haze: 0.8, warmth: 0.24, stops: 0.3 } }),
  take(3.8, { from: [2445.2, -28.2, -424.6], to: [2446.8, -27.95, -423.8], look: [2600, -19, -338], lens: 36, lensTo: 33, hand: 1.1 }),
  take(8.2, { from: [2352, -26.3, -411], to: [2338, -19.4, -413.5], look: [2577, -20, -368], lookTo: [2577, -34, -366], lens: 35, lensTo: 42, hand: 0.5, grade: { haze: 0.55 } }),
], {
  leave: 0, facing: Math.PI / 2, dress,
  title: { at: 16.6, until: 24.4, text: 'KING OF MARCOS' },
  grade: { stops: 0, contrast: 1.24, saturation: 1, warmth: 0.16, haze: 1.2, vignette: 0.34 },
  lines: [{ at: 0.7, seconds: 1.5, speaker: 'player', text: 'No. No no no. Come on.' }],
  noises: [{ at: 0, id: 'engine/dies', position: [2577, -25, -426] }, { at: 3.8, id: 'host/still', position: HOST }, { at: 10.8, id: 'host/among', position: [2450, -28.5, -423] }, { at: 14.6, id: 'title/drum', position: HOST }, { at: 16.6, id: 'title/horn', position: HOST }],
});
