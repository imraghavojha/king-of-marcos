// The man with the tray at the end of mission 2: the tray lies on his hand, on the way and when he holds it out. Without a graphics chip.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import type { Mission } from '../../src/sim/mission.ts';
import type { Snapshot } from '../../src/shared/types.ts';
import { steward } from '../../src/client/stage/film/scenes/toll-road.ts';
import { gather, onStage, performer, wardrobe } from '../../src/client/stage/people.ts';
import { reach } from '../../src/client/stage/reach.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { areas } from '../../content/missions/02-toll-road/places.ts';

test('when he stands and holds it out the tray lies on his hand, his forearm under it, and the lamp hangs in the other', { skip: existsSync(new URL('../../assets/built/characters/people/people.json', import.meta.url)) ? false : 'the finished people are not here' }, async () => {
  const read = async (path: string) => Uint8Array.from(readFileSync(new URL('../../assets/built/' + path, import.meta.url))).buffer, scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.7, 0.1, 500);
  const ctx = { tier: 'high', scene, camera, local: null, assets: { ensure: async () => {}, buffer: read, json: async (p: string) => JSON.parse(new TextDecoder().decode(await read(p))) } } as unknown as ClientContext;
  await wardrobe(ctx);
  const a = performer('cook'), piece = steward(), mission = { id: '02-toll-road', areas, objectives: [{ id: 'motel' }] } as unknown as Mission;
  a.mesh.name = 'stage/steward'; scene.add(a.mesh);
  let most = 0, lamp = 0, across = 0;
  for (let k = 8 * 30; k < 15 * 30; k++) {
    const t = k / 30, f = new Frame(mission, { tick: k, players: [], soldiers: { count: 0 }, props: [] } as unknown as Snapshot, new Map(), 'motel', t);
    piece.staged!(f, t);
    const him = f.notes.find((n) => n.key === 'steward')!, tray = f.notes.find((n) => n.key === 'stewardTray')!, light = f.notes.find((n) => n.key === 'stewardLamp')!;
    camera.position.set(him.position[0] + 1, him.position[1] + 1.6, him.position[2] - 3);
    gather(f, ctx, 1 / 30); a.mesh.position.set(...him.position); a.mesh.rotation.set(0, him.yaw, 0); a.animate(him.pose!, t, false); reach(a.mesh, -1, him.leftHand!); reach(a.mesh, 1, him.rightHand!); scene.updateMatrixWorld();
    const s = onStage()[0];
    if (!s || k < 12 * 30) continue;
    const p = s.body.p, joint = (i: number) => new T.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).multiplyScalar(s.body.tall).applyMatrix4(s.world), out = new T.Vector3(...tray.position);
    if (process.env.SHOW && k % 30 === 0 && k === 390) console.log('J', t, [8, 9, 10, 12, 16].map((i) => i + ': ' + a.mesh.worldToLocal(joint(i)).toArray().map((v) => v.toFixed(2)).join()).join('  '), 'tray', a.mesh.worldToLocal(out.clone()).toArray().map((v) => v.toFixed(2)).join(), 'lamp', a.mesh.worldToLocal(new T.Vector3(...light.position)).toArray().map((v) => v.toFixed(2)).join());
    // Joints: 8 elbow, 9 wrist, 10 fingers. How far his forearm lies across him instead of pointing ahead under the tray.
    const elbow = a.mesh.worldToLocal(joint(8)), tip = a.mesh.worldToLocal(joint(9)); across = Math.max(across, Math.abs(tip.x - elbow.x) / Math.max(0.001, Math.abs(tip.z - elbow.z)));
    most = Math.max(most, joint(10).distanceTo(out)); lamp = Math.max(lamp, joint(16).distanceTo(new T.Vector3(light.position[0], light.position[1] + 0.48, light.position[2])));
  }
  assert.ok(most < 0.12, `his fingers are up to ${most.toFixed(2)} m from the middle of the tray`);
  assert.ok(across < 0.3, `his forearm points ${across.toFixed(2)} aside for each metre ahead`);
  assert.ok(lamp < 0.14, `the other is ${lamp.toFixed(2)} m from the ring of the lamp`);
});
