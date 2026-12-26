// What a mission places stands, lies or sticks in what is drawn there, and does not hang beside it (docs/CONTACT.md).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { MeshoptDecoder } from 'meshoptimizer';
import * as T from 'three/webgpu';
import { CARS, onCar } from '../../content/missions/01-quiet-hours/dropped.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Timeline, type Frame, type Note } from '../../src/client/stage/score.ts';

const city = existsSync('assets/built/' + INDEX_PATH) ? false : 'the city is not built here: tools/cloud/setup.sh', cars = city || (existsSync('assets/built/vehicles/models.json') ? false : 'the cars are not built here');
/** A drawn car as it stands, in the metres of the world. */
function drawn(id: keyof typeof CARS): T.Mesh {
  const index = JSON.parse(readFileSync('assets/built/vehicles/models.json', 'utf8')), { kind, yaw } = CARS[id], e = index.models[kind], file = new Uint8Array(readFileSync(`assets/built/vehicles/${kind}.bin`)), v = new Uint8Array(e.vertices * 20), i = new Uint32Array(e.indices);
  MeshoptDecoder.decodeVertexBuffer(v, e.vertices, 20, file.subarray(0, e.split)); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(i.buffer), e.indices, 4, file.subarray(e.split));
  const d = new DataView(v.buffer), p = new Float32Array(e.vertices * 3); for (let k = 0; k < p.length; k++) p[k] = (d.getInt16(Math.floor(k / 3) * 20 + (k % 3) * 2, true) / 32767) * index.scale;
  const g = new T.BufferGeometry(), [s, n] = e.lods[1][0]; g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(i.subarray(s, s + n), 1));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })); m.position.fromArray(onCar(id, 0, 0, 0)); m.rotation.y = yaw; m.updateMatrixWorld(true); return m;
}
/** Where the head of an arrow points. */
const way = (n: Note): T.Vector3 => new T.Vector3(0, 1, 0).applyEuler(new T.Euler(n.pitch ?? 0, n.yaw, n.roll ?? 0, 'YXZ'));

test('in mission 1 everything on the cars people left behind is placed from the ground that car stands on', { skip: city }, async () => {
  const { levelFor } = await import('../../tools/lab/level.ts'), { Session } = await import('../../src/lab/session.ts'), { dress } = await import('../../content/missions/01-quiet-hours/dropped.ts');
  const { game } = new Session({ mission: '01-quiet-hours', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: 'run' }, (await levelFor('01-quiet-hours'))());
  dress(game.runtime as unknown as Parameters<typeof dress>[0]);
  for (const [id, { at, y }] of Object.entries(CARS)) assert.ok(Math.abs(game.world.groundHeight(at[0], at[1], y + 0.7) - y) < 0.02, `${id} stands on ${game.world.groundHeight(at[0], at[1], y + 0.7).toFixed(3)}, not on ${y}`);
});
test('the arrows of mission 1 stick in the sheet metal, head first', { skip: cars }, async () => {
  await MeshoptDecoder.ready;
  const { loadScore } = await import('../../src/client/stage/missions.ts'), { loadMission } = await import('../../content/missions/index.ts');
  const m = await loadMission('01-quiet-hours'), score = await loadScore(m.id), t = new Timeline();
  const s = { tick: 6000, players: [], vehicles: [], soldiers: { count: 0 }, objective: { id: 'run', target: null, progress: 0, startTick: 5400 }, props: [], bossPhase: '', ladders: [] } as never;
  const f: Frame = t.read(m, s, [{ type: 'mission', id: m.id, phase: 'run/dressed' } as never]); score!(f);
  const arrows = f.notes.filter((n) => n.key.startsWith('left/arrow')); assert.equal(arrows.length, 10);
  const all = (Object.keys(CARS) as (keyof typeof CARS)[]).map(drawn), ray = new T.Raycaster();
  for (const n of arrows) {
    const d = way(n), head = new T.Vector3(...(n.position as Vec3)); assert.ok(d.y < -0.05, `${n.key} flies upwards`);
    ray.set(head.clone().addScaledVector(d, -0.8), d); const hit = ray.intersectObjects(all)[0], deep = 0.8 - (hit?.distance ?? 99);
    assert.ok(deep > 0.01 && deep < 0.06, `${n.key}: its head is ${deep.toFixed(3)} m deep in the first thing it meets`);
  }
});
