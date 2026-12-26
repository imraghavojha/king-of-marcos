import * as T from 'three/webgpu';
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

/** Where somebody has left a car, and further on what they could not carry. Between the bridge and the first rank. */
const CAR: [number, number] = [2512.9, -416.3], CAR_YAW = 1.95, BAG: [number, number] = [2514.4, -418.9];
function dress(root: T.Group, ctx: ClientContext): SetPiece {
  const world = ctx.level!.world, list: Banner[] = [], add = (x: number, z: number, size: number, design: number, i: number) => {
    const y = world.groundHeight(x, z, -25.8); if (y < -26.2) list.push({ at: [x, y, z], wind: 1.02 + Math.sin(i * 2.3) * 0.24, size, pole: 3.7 + size * 0.75 + (i % 4) * 0.2, design });
  };
  NEAR.forEach(([x, z, size, design], i) => add(x, z, size, design, i));
  for (let i = 0; i < 70; i++) add(2508 - ((i * 61) % 262), -417 + ((i * 37) % 21) - 10, 1.35 + (i % 5) * 0.12, [0, 1, 0, 2, 0, 0, 3][i % 7], i + 9);
  root.add(new Banners(list).group);
  // Something of ours in the empty street in front of them, so that they have a size: a car left with its door open and its lights
  // still flashing, a bag that was too heavy, and what was in the folder.
  const paint = new T.MeshStandardNodeMaterial({ color: 0x5b6063, roughness: 0.4 }), white = new T.MeshStandardNodeMaterial({ color: 0xd9d6cc, roughness: 0.9, side: T.DoubleSide }), y = (x: number, z: number) => world.groundHeight(x, z, -25.8);
  const door = new T.Mesh(new T.BoxGeometry(0.06, 0.62, 1.02), paint), pillar = new T.Mesh(new T.BoxGeometry(0.05, 0.42, 0.06), paint), side = new T.Group(); door.position.set(0, 0, 0.51); pillar.position.set(0, 0.5, 0.98); side.add(door, pillar);
  // The hinge of the driver's door, in the car's own metres, and the door swung out from it.
  const hinge = [-0.86, -0.5], cos = Math.cos(CAR_YAW), sin = Math.sin(CAR_YAW);
  side.position.set(CAR[0] + hinge[0] * cos + hinge[1] * sin, y(...CAR) + 0.62, CAR[1] - hinge[0] * sin + hinge[1] * cos); side.rotation.y = CAR_YAW - 1.1; root.add(side);
  for (let i = 0; i < 16; i++) { const k = (i * 0.618) % 1, x = BAG[0] - 1.6 + 4 * ((i * 0.37) % 1), z = BAG[1] + 4.4 * (k - 0.5), leaf = new T.Mesh(new T.PlaneGeometry(0.21, 0.297).rotateX(-Math.PI / 2), white); leaf.position.set(x, y(x, z) + 0.02, z); leaf.rotation.set(0.04 * Math.sin(i * 5), i * 2.1, 0.05 * Math.cos(i * 3)); leaf.receiveShadow = true; root.add(leaf); }
  for (const m of [door, pillar]) m.castShadow = m.receiveShadow = true;
  // Home is burning, and so is the town around it.
  let usual: typeof render.smoke | null = null;
  return {
    staged(f, t) {
      const at: Vec3 = [CAR[0], y(...CAR), CAR[1]], on = t % 0.9 < 0.45;
      f.put('left/car', 'sedan', at, { yaw: CAR_YAW }); f.put('left/bag', 'bag', [BAG[0], y(...BAG), BAG[1]], { yaw: 0.8, pitch: 1.35 });
      for (const s of [-1, 1]) f.light('left/hazard' + s, f.at(at, s * 0.7, 0.75, -2.3, CAR_YAW), on ? 420 : 0, 5, 0xff8a1e, 160);
    },
    begin() { usual = render.smoke; render.setSmoke([{ position: [3420, -30, -250], width: 130, height: 440, soot: 1 }, { position: [3060, -30, -30], width: 84, height: 300, soot: 0.98 }, { position: [3130, -30, -620], width: 74, height: 270, soot: 0.95 }, { position: [3700, -30, 420], width: 150, height: 390, soot: 0.95 }]); },
    end() { if (usual) render.setSmoke(usual); usual = null; },
  };
}

/**
 * The end of Quiet Hours, and the name of the game. The engine dies on the overpass. He looks up. Then it is their turn: from
 * among them the bridge is a line against the sun, and he is not even a dot.
 */
export const title = ending([
  // From the dashboard. Outside, the roof is in the way of his face, and further to the middle what hangs from the mirror.
  take(3.8, { place: cab(HOST), from: [0.425, -0.112, -0.675], to: [0.385, -0.09, -0.61], look: [0.03, -0.035, 0], lens: 25, lensTo: 23.5, sharp: [0.02, 0.02, -0.1], range: 0.07, hand: 1.6, grade: { stops: 0.8, contrast: 1.14, haze: 0.5, fill: 0.32 } }),
  // Through a long lens, as frightened people look: rank behind rank with no ground between them, and in front of them all somebody's car with its lights still flashing.
  take(4.0, { from: [2549, -22.4, -419.5], to: [2547.6, -22.2, -419.2], look: [2449, -31.8, -416.5], lens: 14, lensTo: 13, hand: 1, grade: { haze: 0.3, warmth: 0.22, stops: 0.15 } }),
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
