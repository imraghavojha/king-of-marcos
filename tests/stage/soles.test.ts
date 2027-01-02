// The shoes of the people against what is under them, with the real bodies, without a graphics chip.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three/webgpu';
import { World } from '../../src/sim/world.ts';
import { building, wall } from '../sim/arenas.ts';
import type { ClientContext } from '../../src/client/core/context.ts';
import type { Frame, Note } from '../../src/client/stage/score.ts';
import { gather, onStage, performer, strike, wardrobe } from '../../src/client/stage/people.ts';

const at = (path: string) => new URL('../../assets/built/' + path, import.meta.url), read = async (path: string) => Uint8Array.from(readFileSync(at(path))).buffer;
const packed = { skip: !existsSync(at('characters/people/people.json')) && 'the finished people are not in the cloud pack' };
/** A floor at nought, and a slab `high` metres high to the right of x = 0.02. */
const stand = (high: number) => ({ world: new World(high ? [building(wall([1.02, high / 2, 0], [1, high / 2, 1], { build: 'concrete', surface: 'concrete' }))] : []) });
async function soles(high: number, poses: [pose: string, until: number][]) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.7, 0.1, 500), ctx = { tier: 'high', scene, camera, local: null, level: stand(high), assets: { ensure: async () => {}, buffer: read, json: async (p: string) => JSON.parse(new TextDecoder().decode(await read(p))) } } as unknown as ClientContext;
  camera.position.set(0, 1.6, 5);
  await wardrobe(ctx); strike();
  const one = performer('someone'), seen: { left: number; right: number; t: number }[] = []; one.mesh.name = 'stage/one'; scene.add(one.mesh);
  for (let t = 0; t < poses.at(-1)![1]; t += 1 / 60) {
    const pose = poses.find(([, until]) => t < until)![0];
    gather({ t, notes: [{ key: 'one', model: 'actor', role: 'someone', pose, position: [0, 0, 0], yaw: 0 }] as unknown as Note[], s: { tick: t * 60, players: [], props: [], people: [], vehicles: [], soldiers: { count: 0 } } } as unknown as Frame, ctx, 1 / 60);
    one.animate(pose as never, t, false); scene.updateMatrixWorld();
    const b = [...onStage()].find((o) => o.body)!.body, y = (i: number) => b.p[i * 3 + 1] * b.tall, rest = (i: number) => b.motion.rest[i * 3 + 1] * b.tall, x = (i: number) => b.p[i * 3] * b.tall;
    // Ankle and ball against where they are when the shoe stands flat on nought.
    const foot = (i: number) => Math.min(y(i) - rest(i), y(i + 1) - rest(i + 1));
    const [l, r] = [22, 26]; seen.push({ t, left: foot(x(l) < x(r) ? l : r), right: foot(x(l) < x(r) ? r : l) });
  }
  one.mesh.removeFromParent();
  return seen;
}
test('from standing into crouching and back no shoe goes through the floor', packed, async () => {
  const worst = (await soles(0, [['stand', 1], ['hide', 2.4], ['stand', 3.4]])).reduce((a, s) => Math.min(a, s.left, s.right), 9);
  assert.ok(worst > -0.03, `${(worst * 100).toFixed(1)} cm in the floor`);
});
test('with one foot on a step that foot is on the step and the other on the floor', packed, async () => {
  const last = (await soles(0.15, [['stand', 1.5]])).at(-1)!;
  assert.ok(Math.abs(last.right - 0.15) < 0.03, `${last.right.toFixed(3)} m, the step is at 0.15`);
  assert.ok(Math.abs(last.left) < 0.03, `${last.left.toFixed(3)} m, the floor is at 0`);
});
