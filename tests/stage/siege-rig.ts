import * as T from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import { combatFor } from '../../src/client/combat/index.ts';
import { drawPiece } from '../../src/client/stage/heave-look.ts';
import { Build, material } from '../../src/client/stage/siege/build.ts';
import { boards } from '../../src/client/stage/siege/recipe.ts';
import type { Piece } from '../../src/shared/course.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// What fire does to a post, a beam, planks and a hide, six times beside each other: untouched, just caught, half eaten, black, black and
// burning on for a minute, nearly out. Beside them a painted rail and a walkway. For siege-look.mjs with RIG=1, never in the game.
const STATES: [burn: number, cool: number][] = [[0, 0], [0.24, 0], [0.31, 0], [0.5, 0], [1, 0.1], [1, 0.75]];
const Y = 8, WIDE = 1.75;

export function rig(ctx: ClientContext, at: Vec3, yaw: number) {
  const all = new T.Group(); all.position.set(...at); all.rotation.y = yaw; all.name = 'siege/rig'; ctx.scene.add(all);
  const skin = material();
  for (const [i, [burn, cool]] of STATES.entries()) {
    const b = new Build(0), x = 0;
    b.beam('wood', 0x5a4029, [x - 0.7, Y, 0], [x - 0.7, Y + 2.5, 0.05], 0.26, 0.24, 0, 0.04);
    b.rod('wood', 0x5f4a33, [[x - 0.9, Y + 2.3, 0.2], [x, Y + 2.33, 0.22], [x + 0.75, Y + 2.28, 0.2]], 0.24);
    b.beam('wood', 0x4d3826, [x - 0.8, Y + 0.32, 0.45], [x + 0.7, Y + 0.2, 0.5], 0.2, 0.2, 0.1, 0.04);
    boards(b, 40 + i, 5, (k, t) => [x - 0.55 + 1.2 * t, Y + 0.6 + k * 0.29, -0.12], { w: 0.27, miss: 0 });
    b.sheet('hide', 0x6b4a30, [x + 0.12, Y + 2.25, 0.34], [1, 0, 0], [0, -1, 0.03], 0.95, 1.5, 70 + i);
    const m = new T.Mesh(b.bake(), skin); m.castShadow = m.receiveShadow = true; m.userData.burn = burn; m.userData.cool = cool; m.position.set(i * WIDE, -Y, 0); all.add(m);
  }
  // A corner of the scoreboard's walkway, in the material of the town's buildings.
  let used: T.Material | undefined; ctx.scene.traverse((o) => { const m = o as T.Mesh; if (!used && m.isMesh && m.geometry.getAttribute('slot')) used = m.material as T.Material; });
  if (used) {
    const pipe = (p: Vec3, half: Vec3) => ({ at: p, half, surface: 'metal', look: 'pipe' }), piece = { id: 'rig', blocks: [{ at: [0, 0.3, 0], half: [2.2, 0.015, 1.4], surface: 'metal', look: 'plate' }, pipe([0, 1.3, 1.35], [2.2, 0.03, 0.03]), pipe([0, 0.85, 1.35], [2.2, 0.03, 0.03]), pipe([-2.15, 0.85, 1.35], [0.035, 0.6, 0.035]), pipe([2.15, 0.85, 1.35], [0.035, 0.6, 0.035]), { at: [0, 0.6, -1.38], half: [2.2, 0.28, 0.03], surface: 'metal', look: 'guard' }] } as unknown as Piece;
    const data = drawPiece(piece), g = new T.BufferGeometry(), slot = new Uint16Array((data.position.length / 3) * 2).map((_, i) => (i % 2 ? 3 : 0));
    g.setAttribute('position', new T.BufferAttribute(data.position, 3));
    for (const [name, own, size] of [['normal', data.normal, 4], ['uv', data.uv, 2], ['tint', data.tint, 4], ['info', data.info, 4], ['slot', slot, 2]] as const) g.setAttribute(name, new T.BufferAttribute(own, size, true));
    g.setIndex(new T.BufferAttribute(data.index, 1)); const m = new T.Mesh(g, used); m.castShadow = m.receiveShadow = true; m.position.set(STATES.length * WIDE + 2.2, 0, 0); all.add(m);
  }
  all.updateMatrixWorld(true);
  const world = (p: Vec3): Vec3 => new T.Vector3(...p).applyMatrix4(all.matrixWorld).toArray() as Vec3;
  /** Real flames where the line runs on the second and third. Call it with every frame. */
  const flames = () => { const fx = combatFor(ctx)?.fx; fx?.ignite(world([WIDE + 0.1, 0.9, 0.42]), 1.3, 0.3, 901); fx?.ignite(world([2 * WIDE + 0.1, 1.5, 0.42]), 1.3, 0.3, 902); };
  return { world, flames, rail: !!used };
}
