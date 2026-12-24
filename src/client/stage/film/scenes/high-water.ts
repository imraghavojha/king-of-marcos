import type { Vec3 } from '../../../../shared/types.ts';
import { across } from '../../../../../content/missions/07-high-water/places.ts';
import { ending, opening, take } from '../compose.ts';
import * as T from 'three/webgpu';
import { meadows, RISE, spread } from '../../../../../content/missions/07-high-water/basin.ts';
import type { ClientContext } from '../../../core/context.ts';
import type { SetPiece } from '../film.ts';

// The men in both scenes are the real ones. They march in while the first one plays.
const TURTLE: Vec3 = [474.1, -43.92, 115];

/**
 * The water for the lawns, once, while the mission loads. It is the river's own surface with the river's own material, so that it
 * rises, falls, flows and gets rained on like the rest of it. Until then it lies under the grass and nobody sees it.
 */
export function lawns(_: T.Group, ctx: ClientContext): SetPiece {
  const ground = ctx.level?.world.ground, river = ctx.scene.getObjectByName('Springs') as T.Mesh | undefined;
  if (!ground) return {};
  const { position, bed, index } = meadows(ground);
  spread(ground);
  if (!river || !index.length) return {};
  const g = new T.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('bed', new T.Float32BufferAttribute(bed, 1));
  g.setAttribute('falls', new T.Float32BufferAttribute(new Float32Array(bed.length), 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  // The material lifts it. The picture must not lose it when that happens.
  g.boundingSphere!.radius += RISE + 1;
  const lake = new T.Mesh(g, river.material);
  lake.name = 'Lake';
  lake.receiveShadow = true;
  ctx.scene.add(lake);
  return {};
}

/** January 3. Rain on dry river. Somebody small has been left behind, and somebody steps over her. Then all of them do. */
export const turtle = opening('High Water', [
  take(5, { from: [475.05, -43.4, 115.95], to: [474.9, -43.44, 115.85], look: TURTLE, lookTo: [473.7, -43.8, 114.6], lens: 24, lensTo: 28, sharp: TURTLE, range: 0.5, hand: 0.5 }),
  take(3.8, { from: [477.4, -42.9, 113.5], to: [477.2, -42.2, 114], look: [471.6, -42.9, 98], lookTo: [471.4, -42.8, 97], lens: 34, lensTo: 38, hand: 1.3 }),
  // The four of them under the last trees. That is where the river should be.
  take(3.8, { from: [506, -36.1, 194.4], to: [505, -36.2, 192.4], look: [478, -40.6, 124], lens: 36, lensTo: 'wide', hand: 1 }),
], { facing: 0.38, pitch: -0.03, dress: lawns, grade: { stops: -0.1, saturation: 0.82, contrast: 1.26, vignette: 0.42 } });

/** Brown water, slow. Half a bridge, and everything they had goes by under it. On the other bank a man empties a boot. */
export const brown = ending([
  take(6.8, { from: across(13.6, -41, 4.6), to: across(13.2, -41.1, 2.6), look: across(1, -42.5, -9), lookTo: across(-1, -42.5, -3), lens: 40, lensTo: 'normal', hand: 0.8 }),
  // From the water above the army's bridge: below it the planks would stand in front of him.
  take(6, { from: across(-6.5, -40.75, -5.6), to: across(-6.9, -40.75, -5.1), look: across(-10.4, -41.02, -2.2), lens: 24, lensTo: 20, sharp: across(-10.5, -40.95, -2.2), range: 1.4 }),
  take(5.6, { from: across(17, -39.6, 9), to: across(19.5, -37.6, 12), look: across(0, -42.2, -8), lookTo: across(-2, -42.2, -22), lens: 42, lensTo: 'wide', hand: 0.6 }),
], { grade: { saturation: 0.72, contrast: 1.2, vignette: 0.36 } });
