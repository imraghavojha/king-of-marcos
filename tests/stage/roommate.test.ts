// The roommate at the fridge in mission 1: never a post, and the mug gets to his mouth in his hand. Without a graphics chip.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import type { Mission } from '../../src/sim/mission.ts';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';
import { gather, onStage, performer, wardrobe } from '../../src/client/stage/people.ts';
import { reach } from '../../src/client/stage/reach.ts';
import { morning, roommate } from '../../src/client/stage/roommate.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { areas } from '../../content/missions/01-quiet-hours/places.ts';

const mission = { id: '01-quiet-hours', areas, objectives: [{ id: 'home' }, { id: 'run' }] } as unknown as Mission, at = areas.mate.center;
const frame = (tick: number, cues: Record<string, number>, id = 'home') => {
  const s = { tick, players: [], soldiers: { count: 0 }, props: [] } as unknown as Snapshot, f = new Frame(mission, s, new Map(Object.entries(cues)), id, tick / 30);
  f.actor('person:mate', 'student', [...at] as Vec3, id === 'home' ? 'wait' : 'run', 1.3); roommate(f);
  return { f, him: f.notes.find((n) => n.key === 'person:mate')!, mug: f.notes.find((n) => n.key === 'mate/mug') };
};

test('from the bark of the dogs on he does something new every few seconds, and nothing jumps', () => {
  let was = morning(0), still = 0, longest = 0, sips = 0;
  for (let k = 1; k < 90 * 30; k++) {
    const now = morning(k / 30), step = Math.max(Math.abs(now.window - was.window), Math.abs(now.mug - was.mug));
    assert.ok(step < 0.08, `a jump of ${step.toFixed(2)} after ${(k / 30).toFixed(1)} s`);
    if (now.mug > 0.9 && was.mug <= 0.9) sips++;
    still = step > 1e-4 ? 0 : still + 1 / 30; longest = Math.max(longest, still); was = now;
  }
  assert.ok(longest < 2.6, `he stands still for ${longest.toFixed(1)} s`);
  assert.ok(sips >= 5, `${sips} sips`);
  assert.ok(Array.from({ length: 90 }, (_, k) => morning(4 + k / 30).mug).some((m) => m > 0.9), 'he drinks within three seconds of the line at the earliest moment it can come');
});
test('at the horn the mug falls from where he held it and stays on the floor', () => {
  const before = frame(900, { 'moment/dogs': 270 }).mug!, first = frame(901, { 'moment/dogs': 270, horn: 901 }, 'run').mug!, last = frame(1000, { 'moment/dogs': 270, horn: 901 }, 'run').mug!;
  assert.ok(Math.hypot(...before.position.map((v, i) => v - first.position[i])) < 0.12, 'no jump');
  assert.ok(Math.abs(last.position[1] - at[1] - 0.04) < 1e-6 && last.roll! > 1.5, 'it lies there');
});
test('the mug stays in his hand, on the way round and up to the mouth', { skip: existsSync(new URL('../../assets/built/characters/people/people.json', import.meta.url)) ? false : 'the finished people are not here' }, async () => {
  const read = async (path: string) => Uint8Array.from(readFileSync(new URL('../../assets/built/' + path, import.meta.url))).buffer, scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.7, 0.1, 500);
  const ctx = { tier: 'high', scene, camera, local: null, assets: { ensure: async () => {}, buffer: read, json: async (p: string) => JSON.parse(new TextDecoder().decode(await read(p))) } } as unknown as ClientContext;
  camera.position.set(at[0] + 1, at[1] + 1.6, at[2] - 3);
  await wardrobe(ctx);
  const a = performer('student'); a.mesh.name = 'stage/person:mate'; scene.add(a.mesh);
  let near = 9, least = 9, most = 0;
  for (let k = 0; k < 60 * 30; k++) {
    const { f, him, mug } = frame(k >> 1, { 'moment/dogs': 90 });
    gather(f, ctx, 1 / 60); a.mesh.position.set(...him.position); a.mesh.rotation.set(0, him.yaw, 0); a.animate(him.pose!, k / 60, false); reach(a.mesh, 1, him.rightHand!); scene.updateMatrixWorld();
    const s = onStage()[0];
    if (!s || k < 60) continue;
    const p = s.body.p, joint = (i: number) => new T.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).multiplyScalar(s.body.tall), out = new T.Matrix4().makeRotationFromEuler(new T.Euler(mug!.pitch ?? 0, mug!.yaw, 0, 'YXZ')).setPosition(...mug!.position);
    const wrist = joint(16).applyMatrix4(s.world).distanceTo(new T.Vector3(...mug!.position)), mouth = new T.Vector3(0, 0.035, -0.095).applyQuaternion(new T.Quaternion(...s.body.q.slice(20, 24))).add(joint(5)).applyMatrix4(s.world);
    least = Math.min(least, wrist); most = Math.max(most, wrist); near = Math.min(near, mouth.distanceTo(new T.Vector3(0, 0.08, 0.04).applyMatrix4(out)));
  }
  assert.ok(near < 0.03, `the rim comes within ${near.toFixed(3)} m of the mouth`);
  assert.ok(least > 0.09 && most < 0.18, `the wrist is ${least.toFixed(2)} to ${most.toFixed(2)} m from the mug`);
});
