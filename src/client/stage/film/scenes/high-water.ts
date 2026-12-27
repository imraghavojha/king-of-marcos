import type { Vec3 } from '../../../../shared/types.ts';
import { across } from '../../../../../content/missions/07-high-water/places.ts';
import { ending, opening, take } from '../compose.ts';
import { clamp, face } from '../../score.ts';
import * as T from 'three/webgpu';
import { meadows, RISE, spread } from '../../../../../content/missions/07-high-water/basin.ts';
import type { ClientContext } from '../../../core/context.ts';
import type { SetPiece } from '../film.ts';

// The men in both scenes are the real ones. They march in while the first one plays.
const TURTLE: Vec3 = [474.1, -43.92, 115];

/** The staging lays the turtle on the ground and its head at a surveyed height. Here they belong together. */
const neck = (ctx: ClientContext): SetPiece => ({
  staged(f) {
    const head = f.notes.find((n) => n.key === 'turtleHead'), [x, y, z] = TURTLE, floor = ctx.level?.world.groundHeight(x, z, y + 0.65);
    if (head && floor !== undefined && Math.abs(floor - y) < 2.5) head.position = [head.position[0], floor + 0.06, head.position[2]];
  },
});
/**
 * The water for the lawns, once, while the mission loads. It is the river's own surface with the river's own material, so that it
 * rises, falls, flows and gets rained on like the rest of it. Until then it lies under the grass and nobody sees it.
 */
export function lawns(_: T.Group, ctx: ClientContext): SetPiece {
  const ground = ctx.level?.world.ground, river = ctx.scene.getObjectByName('Springs') as T.Mesh | undefined;
  if (!ground) return neck(ctx);
  const { position, bed, index } = meadows(ground);
  spread(ground);
  if (!river || !index.length) return neck(ctx);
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
  return neck(ctx);
}

/** January 3. Rain on dry river. Somebody small has been left behind, and somebody steps over her. Then all of them do. */
export const turtle = opening('High Water', [
  take(5, { from: [475.05, -43.4, 115.95], to: [474.9, -43.44, 115.85], look: TURTLE, lookTo: [473.7, -43.8, 114.6], lens: 24, lensTo: 28, sharp: TURTLE, range: 0.5, hand: 0.5 }),
  take(3.8, { from: [477.4, -42.9, 113.5], to: [477.2, -42.2, 114], look: [471.6, -42.9, 98], lookTo: [471.4, -42.8, 97], lens: 34, lensTo: 38, hand: 1.3 }),
  // The four of them under the last trees. That is where the river should be.
  take(3.8, { from: [506, -36.1, 194.4], to: [505, -36.2, 192.4], look: [478, -40.6, 124], lens: 36, lensTo: 'wide', hand: 1 }),
], { facing: 0.38, pitch: -0.03, dress: lawns, grade: { stops: -0.1, saturation: 0.82, contrast: 1.26, vignette: 0.42 } });

/** On the wall of the west bank: `BOOTMAN` in missions/07.ts. */
const SITS: Vec3 = across(-10.5, -41.6, -2.2), TIPS = 1.3;
/** The mission lets him empty his boot long before the film begins. Here he has it in both hands and does it now: a gush, what is left, and the last of it when he shakes it. */
const boot = (from: number) => (): SetPiece => ({
  staged(f, t) {
    if (t < from) return;
    const s = t - from, yaw = face(SITS, across(13.6, -41, -2)), over = clamp((s - TIPS) / 0.7), shake = s > 4 ? 0.025 * Math.sin((s - 4) * 15) * clamp((5.2 - s) / 0.4) : 0, y = 0.5 + 0.12 * over + shake;
    f.notes = f.notes.filter((n) => !['bootman', 'hisBoot'].includes(n.key) && !n.key.startsWith('hisWater'));
    f.actor('bootman', 'mechanic', SITS, 'sit', yaw, { rightHand: f.at(SITS, 0.085, y + 0.07, -0.53, yaw), leftHand: f.at(SITS, -0.085, y + 0.07, -0.55, yaw) });
    f.put('hisBoot', 'boot', f.at(SITS, 0, y, -0.57, yaw), { yaw, pitch: 0.3 + 2.1 * over });
    const runs = s > TIPS + 0.45 && s < 3.1 ? 5 : s >= 3.1 && s < 4 ? 2 : s >= 4 && s < 5.4 ? 3 : 0;
    for (let i = 0; i < runs; i++) { const fell = (s * 1.9 + i / 5) % 1; f.put('hisWater' + i, 'stream', f.at(SITS, 0.008 * (i % 3) - 0.01, y - 0.2 - 0.72 * fell * fell, -0.49, yaw), { yaw, size: 1.1 }); }
  },
});

/** Brown water, slow. Half a bridge and the last fires. Then, on the other bank, a man empties a boot. It goes black while it still drips. */
export const brown = ending([
  take(3.4, { from: across(17, -39.6, 9), to: across(19.5, -37.6, 12), look: across(0, -42.2, -8), lookTo: across(-2, -42.2, -22), lens: 42, lensTo: 'wide', hand: 0.6 }),
  // From the water above the army's bridge: below it the planks would stand in front of him.
  take(6.8, { from: across(-6.5, -40.75, -5.6), to: across(-6.9, -40.75, -5.1), look: across(-10.4, -41.02, -2.2), lens: 24, lensTo: 20, sharp: across(-10.5, -40.95, -2.2), range: 1.4 }),
], { grade: { saturation: 0.72, contrast: 1.2, vignette: 0.36 }, dress: boot(3.4) });
