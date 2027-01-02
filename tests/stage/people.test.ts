// Behaviour of the civilians with the real packs, without a graphics chip.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test, { afterEach } from 'node:test';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';
import { around, FRIGHT, POSES, type Pose } from '../../src/client/stage/folk/mind.ts';
import { Small, type Paint } from '../../src/client/stage/folk/small.ts';
import { Casting } from '../../src/client/stage/folk/roles.ts';
import { facing, gather, heard, onStage, performer, strike, wardrobe } from '../../src/client/stage/people.ts';
import type { Frame, Note } from '../../src/client/stage/score.ts';

const read = async (path: string) => Uint8Array.from(readFileSync(new URL('../../assets/built/' + path, import.meta.url))).buffer,
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(60, 1.7, 0.1, 500),
  ctx = { tier: 'high', scene, camera, local: null, assets: { ensure: async () => {}, buffer: read, json: async (p: string) => JSON.parse(new TextDecoder().decode(await read(p))) } } as unknown as ClientContext;
camera.position.set(0, 1.6, 8);
const here = existsSync(new URL('../../assets/built/characters/people/people.json', import.meta.url)), packed = { skip: !here && 'the finished people are not in the cloud pack (assets/built/characters/people)' };
if (here) await wardrobe(ctx);

/** Everybody leaves after each test, also after one that failed. */
afterEach(() => {
  for (const o of [...scene.children]) if (o.name.startsWith('stage/')) o.removeFromParent();
  gather({ notes: [], s: { players: [], soldiers: { count: 0 } } as unknown as Snapshot } as unknown as Frame, ctx, 1 / 60);
  scene.updateMatrixWorld();
});

type Extra = { talk?: (t: number) => boolean; player?: Vec3; fire?: Vec3; walk?: number };
/** Plays `seconds` of a scene at 60 frames a second and returns everybody. */
function play(cast: [key: string, role: string, pose: Pose, at: Vec3, yaw?: number][], seconds: number, extra: Extra = {}, each: (t: number) => void = () => {}) {
  strike();
  const actors = cast.map(([key, role]) => {
    const a = performer(role);
    a.mesh.name = 'stage/' + key;
    scene.add(a.mesh);
    return a;
  });
  let player = extra.player;
  for (let t = 0; t < seconds; t += 1 / 60) {
    const notes = cast.map(([key, role, pose, at, yaw]) => ({ key, model: 'actor', role, pose, position: [...at] as Vec3, yaw: yaw ?? 0 })) as Note[];
    if (extra.fire) notes.push({ key: 'fire', model: 'blaze', position: extra.fire, yaw: 0, size: 6 });
    gather({ notes, s: { players: player ? [{ id: 1, position: player }] : [], soldiers: { count: 0 } } as unknown as Snapshot } as unknown as Frame, ctx, 1 / 60);
    each(t);
    actors.forEach((a, i) => {
      const n = notes[i];
      a.mesh.position.set(n.position[0], n.position[1], n.position[2] - (extra.walk ?? 0) * t);
      a.mesh.rotation.set(0, n.yaw, 0);
      a.animate(n.pose!, t, !!extra.talk?.(t));
    });
    scene.updateMatrixWorld();
  }
  const out = onStage().slice(-cast.length);
  // Whoever has left the scene is forgotten with the next picture.
  const end = () => {
    actors.forEach((a) => a.mesh.removeFromParent());
    gather({ notes: [], s: { players: [], soldiers: { count: 0 } } as unknown as Snapshot } as unknown as Frame, ctx, 1 / 60);
    scene.updateMatrixWorld();
    assert.equal(onStage().length, 0, 'somebody stayed behind');
  };
  return { out, end };
}
/** Lowest and highest point of a person in the pose they are in. */
function reach(s: ReturnType<typeof onStage>[number]) {
  const { position, skinIndex, skinWeight } = s.folk.body[2].attributes, m = s.body.matrix;
  let low = 9, high = -9;
  for (const i of new Set(s.folk.body[2].index!.array)) {
    let y = 0;
    for (let c = 0; c < 4; c++) { const o = skinIndex.getComponent(i, c) * 12 + 4; y += skinWeight.getComponent(i, c) * (m[o] * position.getX(i) + m[o + 1] * position.getY(i) + m[o + 2] * position.getZ(i) + m[o + 3]); }
    low = Math.min(low, y); high = Math.max(high, y);
  }
  return { low, high };
}
const turnOf = (q: Float32Array, i: number) => { const [x, y, z, w] = q.subarray(i * 4, i * 4 + 4); return Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)); };

test('nobody is on stage twice while somebody else is free, and everybody stays who they are', packed, () => {
  const all = ['robe', 'nightcoat', 'hoodie', 'runner', 'denim', 'scarf', 'office', 'vest', 'shawl', 'parka'], there = new Map(all.map((id) => [id, 1])), c = new Casting(), keys = Array.from({ length: 10 }, (_, i) => 'person:runner' + i), out: string[] = [];
  keys.forEach((k, i) => out.push(c.pick(k, i % 2 ? 'student' : 'someone', there, keys.slice(0, i))!));
  assert.equal(new Set(out).size, all.length, out.join());
  assert.deepEqual(keys.map((k, i) => c.pick(k, i % 2 ? 'student' : 'someone', there, keys)), out);
});

test('who plays whom does not depend on who was loaded first', () => {
  const ids = ['robe', 'vest', 'hoodie', 'scarf', 'cook', 'denim', 'runner', 'office'], keys = Array.from({ length: 6 }, (_, i) => 'k' + i);
  const cast = (order: string[]) => { const c = new Casting(), there = new Map(order.map((id) => [id, 1])); return keys.map((k, i) => c.pick(k, ['someone', 'resident', 'student'][i % 3], there, keys.slice(0, i))); };
  assert.deepEqual(cast(ids), cast([...ids].reverse()));
});

test('whoever has to sprint is young enough for it, however many they are', () => {
  const ids = ['robe', 'nightcoat', 'barefoot', 'shawl', 'oneshoe', 'parka', 'hoodie', 'runner', 'cardigan', 'vest', 'rancher', 'coach'], there = new Map(ids.map((id) => [id, 1])), c = new Casting(), keys = Array.from({ length: 14 }, (_, i) => 'flee/' + i), out = keys.map((k, i) => c.pick(k, 'sprinter', there, keys.slice(0, i))!);
  assert.deepEqual([...new Set(out)].sort(), ['barefoot', 'hoodie', 'nightcoat', 'oneshoe', 'parka', 'runner']);
  assert.ok(Math.max(...[...new Set(out)].map((id) => out.filter((o) => o === id).length)) <= 3);
});

test('people who only wait do not move alike and do not stand still', packed, () => {
  const { out, end } = play(Array.from({ length: 6 }, (_, i) => ['w' + i, 'someone', 'wait', [i * 1.2, 0, 0]]), 3), first = out.map((s) => s.body.q.slice());
  for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) { let d = 0; for (let k = 0; k < 28 * 4; k++) d += Math.abs(first[i][k] - first[j][k]); assert.ok(d > 1.2, `${i} and ${j} stand alike (${d.toFixed(2)})`); }
  end();
});

test('a body keeps its place when the player walks round it, and only the head follows from near by', packed, () => {
  const far = play([['a', 'someone', 'stand', [0, 0, 0], 0.4]], 4, { player: [9, 0, -9] }), yaw = far.out[0].world.elements.slice(0, 12); far.end();
  const near = play([['a', 'someone', 'stand', [0, 0, 0], 0.4]], 9, { player: [1.6, 0, -1.6] });
  yaw.forEach((v, i) => assert.ok(Math.abs(v - near.out[0].world.elements[i]) < 0.02, 'the whole body turned'));
  near.end();
  assert.equal(facing('person:x', [0, 0, 0]), facing('person:x', [0, 0, 0]));
});

test('whoever says something to a player behind him turns round, and afterwards back again', packed, () => {
  // Forward is -z; the player stands right behind him.
  const ahead = (o: { world: { elements: number[] } }) => o.world.elements[10] / Math.hypot(o.world.elements[8], o.world.elements[10]);
  let most = 1, late = 0;
  const { end } = play([['w', 'someone', 'stand', [0, 0, 0], 0]], 12, { player: [0.3, 0, 4], talk: (t) => t > 3 && t < 5 }, (t) => { const o = onStage().at(-1); if (!o) return; const z = ahead(o as never); if (t > 1 && t < 3) assert.ok(z > 0.95, 'turned before he spoke'); if (t < 7) most = Math.min(most, z); if (t > 11) late = z; });
  end();
  assert.ok(most < -0.7, `he spoke to the wall: ${most.toFixed(2)}`);
  assert.ok(late > 0.95, `he did not turn back: ${late.toFixed(2)}`);
  // Hands on something: he stays at it.
  let least = 1;
  play([['w', 'someone', 'bang', [0, 0, 0], 0]], 6, { player: [0.3, 0, 4], talk: () => true }, () => { const o = onStage().at(-1); if (o) least = Math.min(least, ahead(o as never)); }).end();
  assert.ok(least > 0.95, 'left what he was doing');
  // Two in conversation: he is speaking to the other one, not to the player behind him.
  least = 1;
  play([['w', 'someone', 'talk', [0, 0, 0], 0], ['v', 'someone', 'talk', [0, 0, -1.3], Math.PI]], 6, { player: [0.3, 0, 4], talk: (t) => t > 1 }, () => { const o = onStage().find((q) => Math.abs(q.world.elements[14]) < 0.4); if (o) least = Math.min(least, ahead(o as never)); }).end();
  assert.ok(least > 0.9, `turned away from the one he talks with: ${least.toFixed(2)}`);
  // One who only happens to stand in front of him is not spoken to, not even when the player walks away in the middle of the sentence.
  const player: Vec3 = [0.3, 0, 1];
  let last = 1;
  play([['w', 'someone', 'stand', [0, 0, 0], 0], ['v', 'someone', 'stand', [0, 0, -1.8], 0]], 6, { player, talk: (t) => t > 1 }, (t) => { if (t > 1) player[2] = Math.min(7, player[2] + 3 / 60); const o = onStage().find((q) => Math.abs(q.world.elements[14]) < 0.8); if (o) last = ahead(o as never); }).end();
  assert.ok(last < -0.7, `turned back in the middle of it: ${last.toFixed(2)}`);
});

test('with a fire to one side most heads are turned to it most of the time', packed, () => {
  let toFire = 0, n = 0;
  const cast = Array.from({ length: 6 }, (_, i) => ['f' + i, 'someone', 'stand', [i * 3, 0, 0], 0] as [string, string, Pose, Vec3, number]);
  const { end } = play(cast, 24, { fire: [-30, 0, -14] }, (t) => { if (t > 2) for (const s of onStage()) { n++; if (turnOf(s.body.q, 5) > 0.35) toFire++; } });
  assert.ok(toFire / n > 0.45, `only ${Math.round((toFire / n) * 100)}% of the time`);
  end();
});

test('a bang near by makes everybody start, one far away does not', packed, () => {
  const hips = () => onStage().map((s) => s.body.p[1]);
  for (const [at, starts] of [[[4, 0, -6], true], [[400, 0, 0], false]] as const) {
    let before: number[] = [], least: number[] = [];
    const { end } = play([['b0', 'someone', 'stand', [0, 0, 0]], ['b1', 'someone', 'stand', [2, 0, 0]]], 3, {}, (t) => { if (t >= 2 && !before.length) { before = hips(); least = hips(); heard([...at] as Vec3, 1); } else if (before.length) hips().forEach((y, i) => (least[i] = Math.min(least[i], y))); });
    before.forEach((y, i) => assert.equal(y - least[i] > 0.035, starts, `${starts ? 'did not start' : 'started'}: ${(y - least[i]).toFixed(3)}`));
    end();
  }
});

test('somebody running past is let through', packed, () => {
  const player: Vec3 = [0.2, 0, 6];
  let most = 0;
  const { end } = play([['g', 'someone', 'stand', [0, 0, 0]]], 2.4, { player }, () => { player[2] -= 5 / 60; most = Math.max(most, Math.abs(onStage().at(-1)?.world.elements[12] ?? 0)); });
  assert.ok(most > 0.35 && most < 1.1, `stepped ${most.toFixed(2)} m aside`);
  end();
});

test('two who hug stand close and face each other, wherever the mission put them', packed, () => {
  const notes = [{ key: 'a', model: 'actor', role: 'someone', pose: 'hug', position: [0, 0, 0], yaw: 2 }, { key: 'b', model: 'actor', role: 'someone', pose: 'hug', position: [1.4, 0, 0.5], yaw: 2 }] as Note[];
  gather({ notes, s: { players: [], soldiers: { count: 0 } } as unknown as Snapshot } as unknown as Frame, ctx, 1 / 60);
  const [a, b] = notes;
  assert.ok(Math.abs(Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]) - 0.34) < 0.01);
  assert.ok(Math.abs(Math.abs(a.yaw - b.yaw) - Math.PI) < 0.01);
});

test('in every pose the feet or the seat are on the ground, in every size', packed, () => {
  const bad: string[] = [];
  for (const pose of POSES) {
    // On a chair, in the water or on somebody's back nobody's feet are on the ground.
    if (['sit', 'sitShake', 'sitHold', 'write', 'wrap', 'eat', 'hug', 'hugged', 'swim', 'afloat', 'borne'].includes(pose)) continue;
    const { out, end } = play([['p-' + pose, 'someone', pose, [0, 0, 0]], ['q-' + pose, 'someone', pose, [2, 0, 0]]], 1.6);
    for (const s of out) { const { low, high } = reach(s); if (low < -0.36 || low > 0.09 || high > 2.35) bad.push(`${pose} (${s.folk.who.id}): ${low.toFixed(2)} to ${high.toFixed(2)}`); }
    end();
  }
  assert.deepEqual(bad, []);
});

test('sixty people cost the processor little', packed, () => {
  // Poses and matrices, which is nearly all of it.
  const { out, end: stop } = play(Array.from({ length: 60 }, (_, i) => ['m' + i, 'someone', 'wait', [(i % 10) * 1.5 - 7, 0, -(i / 10 | 0) * 2]]), 0.2), wish = { clip: 'cold', arms: 'phoneFilm', look: [3, 1, -9], mood: [0, 0, 0, 0.4, 0, 0], talk: false, fade: 0.5, still: false };
  // The fastest of forty frames: a busy machine slows some of them, never all.
  let ms = Infinity;
  for (let k = 0; k < 40; k++) { const t = performance.now(); for (const s of out) { s.body.update(1 / 60, wish, 0, [0, 0, 0], 0); s.body.put(s.rows, 0, s.world, [0, 0, 0]); } ms = Math.min(ms, performance.now() - t); }
  console.log(`60 people: ${ms.toFixed(2)} ms a frame`); assert.ok(ms < 3, `${ms.toFixed(2)} ms`); stop();
});

test('for the XPS people become coarse beyond ten metres, and do not flicker at the border', () => {
  const { out, end } = play([['s', 'someone', 'wait', [0, 0, 0]]], 0.2), group = new T.Group(), paint: Paint = { skin: () => [0.8, 0.6, 0.5], hair: () => 1 }, small = new Small(group, paint, 2), [seen] = out;
  const at = (far: number) => { small.flush([{ seen, far }]); const m = group.children[0] as T.SkinnedMesh, n = m.geometry.index!.count / 3; assert.equal(m.geometry.attributes.color.count, m.geometry.attributes.position.count); return n; };
  const near = at(5), border = at(9.5), far = at(12), back = at(9.5), again = at(8);
  assert.ok(near > 1500 && far < 1200 && far > 200, `${near} and ${far} triangles`);
  assert.deepEqual([border, back, again], [near, far, near]);
  small.flush([]);
  assert.equal(group.children.length, 0);
  end();
});

/** Where the middle of a closed hand is in the world. */
function fist(s: ReturnType<typeof onStage>[number], left: boolean) {
  const { body, world } = s, h = left ? 9 : 16, [x, y, z] = body.motion.grips.hand.place;
  return new T.Vector3(left ? -x : x, y, z).multiplyScalar(body.size(h)).applyQuaternion(new T.Quaternion().fromArray(body.q, h * 4)).add(new T.Vector3().fromArray(body.p, h * 3)).multiplyScalar(body.tall).applyMatrix4(world);
}
test('one pulls the other along and the hands meet, standing and running, whoever they are', () => {
  for (const walk of [0, 1.2, 3])
    for (const [a, b] of [['robe', 'rancher'], ['heavy', 'cardigan'], ['nurse', 'denim']]) {
      let worst = 0;
      const { end } = play([['a', a, 'lead', [0, 0, 0], 0], ['b', b, 'led', [1.2, 0, 1.4], 0]], 2.5, { walk }, (t) => { const all = onStage(); if (t > 1.2 && all.length === 2) worst = Math.max(worst, fist(all.find((s) => s.folk.who.id === a)!, false).distanceTo(fist(all.find((s) => s.folk.who.id === b)!, true))); });
      end();
      assert.ok(worst < 0.09, `${a} and ${b} at ${walk} m/s: hands ${(worst * 100).toFixed(0)} cm apart`);
    }
});
test('whoever films sees the picture, and the fingers are round the phone', () => {
  const { out: [s], end } = play([['f', 'runner', 'film', [0, 0, 0]]], 2), { grips } = s.body.motion, hand = new T.Quaternion().fromArray(s.body.q, 64), out = new T.Vector3().fromArray(grips.axes.out).applyQuaternion(hand), to = new T.Vector3(s.body.p[15] - s.body.p[48], s.body.p[16] + 0.06 - s.body.p[49], s.body.p[17] - 0.05 - s.body.p[50]).normalize();
  assert.equal(s.body.holds, 'phone');
  assert.ok(out.dot(to) > 0.94, `the screen is turned ${((Math.acos(out.dot(to)) * 180) / Math.PI).toFixed(0)} degrees away`);
  end();
});
test('whoever has given up does not look up at a bang', () => {
  let least = 9;
  const { end } = play([['g', 'someone', 'floorHug', [0, 0, 0]]], 5, { player: [1, 0, -1] }, (t) => { if (Math.abs(t - 2) < 0.009) heard([3, 0, -4], 1); const s = onStage()[0]; if (t > 1 && s) { const q = s.body.q.subarray(20, 24); least = Math.min(least, -new T.Vector3(0, 0, -1).applyQuaternion(new T.Quaternion(q[0], q[1], q[2], q[3])).y); } });
  assert.ok(least > 0.2, 'the head came up');
  end();
});
test('whoever pushes has both hands on the car, and whoever learns lines holds the script', () => {
  let near = 9, far = 0, low = 9, high = 0;
  const { end } = play([['p', 'roommate', 'push', [0, 0, 0]]], 7, {}, (t) => { const s = onStage()[0]; if (t > 1 && s) for (const left of [true, false]) { const h = fist(s, left); near = Math.min(near, -h.z); far = Math.max(far, -h.z); low = Math.min(low, h.y); high = Math.max(high, h.y); } });
  end();
  assert.ok(near > 0.4 && far - near < 0.16 && low > 0.85 && high < 1.35, `hands ${near.toFixed(2)} to ${far.toFixed(2)} m ahead, ${low.toFixed(2)} to ${high.toFixed(2)} m high`);
  const { out: [s], end: stop } = play([['l', 'coach', 'lines', [0, 0, 0]]], 2);
  assert.equal(s.body.holds, 'script');
  assert.ok(fist(s, true).distanceTo(fist(s, false)) < 0.42);
  stop();
});
test('whoever shakes trembles, and does not stop', () => {
  const restless = (pose: Pose) => { let was: number[] | null = null, sum = 0; const { end } = play([['s', 'someone', pose, [0, 0, 0]]], 4, {}, (t) => { const s = onStage()[0]; if (t < 1.5 || !s) return; const now = [...s.body.q.subarray(60, 64)]; if (was) sum += now.reduce((a, v, i) => a + Math.abs(v - was![i]), 0); was = now; }); end(); return sum; };
  const calm = restless('cold'), shakes = restless('shake');
  assert.ok(shakes > calm * 1.8, `${shakes.toFixed(2)} against ${calm.toFixed(2)}`);
});
test('who sleeps has the head on the shoulder beside them, with the eyes shut', () => {
  for (const [a, b] of [['rancher', 'nurse'], ['nurse', 'heavy']]) {
    const { out, end } = play([['x', a, 'floorHug', [0, 0, 0]], ['y', b, 'asleep', [0.4, 0, 0]]], 2.5), find = (id: string) => out.find((s) => s.folk.who.id === id)!, at = (s: (typeof out)[number], bone: number) => new T.Vector3().fromArray(s.body.p, bone * 3).multiplyScalar(s.body.tall).applyMatrix4(s.world);
    const head = at(find(b), 5), shoulder = at(find(a), 14), far = head.distanceTo(shoulder);
    assert.ok(far > 0.08 && far < 0.3, `${b} on ${a}: head ${far.toFixed(2)} m from the shoulder, ${(head.x - shoulder.x).toFixed(2)} aside, ${(head.y - shoulder.y).toFixed(2)} above`);
    assert.ok(find(b).body.face[0] > 0.9, 'the eyes are open');
    end();
  }
});
test('whoever tears bread has it in the hands, and a roar above only lifts the head', () => {
  const { out: [s], end } = play([['b', 'someone', 'bread', [0, 0, 0]]], 1.5);
  assert.equal(s.body.holds, 'bread');
  end();
  const nod = (pose: Pose) => { const { out: [q], end: stop } = play([['h', 'someone', pose, [0, 0, 0], 0]], 2.5), up = new T.Vector3(0, 0, -1).applyQuaternion(new T.Quaternion().fromArray(q.body.q, 20)).y, turned = q.world.elements[8]; stop(); return [up, turned]; };
  const [rest, a] = nod('stand'), [hark, b] = nod('hark');
  assert.ok(hark > rest + 0.25, `${hark.toFixed(2)} against ${rest.toFixed(2)}`);
  assert.ok(Math.abs(a - b) < 0.01);
});

const fright = (cast: Parameters<typeof play>[0], seconds: number, extra: Extra, each: (t: number, find: (id: string) => ReturnType<typeof onStage>[number]) => void) => play(cast, seconds, extra, (t) => { const all = onStage(); if (all.length === cast.length) each(t, (id) => all.find((s) => s.folk.who.id === id)!); }).end();
test('a fright takes everybody down within half a second, but not all in the same moment', packed, () => {
  const ids = ['robe', 'denim', 'office', 'nurse', 'scarf', 'vest', 'hoodie', 'cook'], down = new Map<string, number>(), rest = new Map<string, number>();
  fright(ids.map((id, i) => ['s' + i, id, 'startle', [i * 1.5, 0, 0]]), 2.6, {}, (t, find) => { for (const id of ids) { const y = find(id).body.p[13] ; if (!rest.has(id)) rest.set(id, y); if (y < rest.get(id)! - 0.25 && !down.has(id)) down.set(id, t); } });
  assert.equal(down.size, ids.length, `only ${[...down.keys()].join()} ducked`);
  const all = [...down.values()];
  assert.ok(Math.max(...all) < 0.65, `the last one after ${Math.max(...all).toFixed(2)} s`);
  assert.ok(Math.max(...all) - Math.min(...all) > 0.12, 'all at once');
});
test('ten who flee run in at least four ways, and the foot on the ground stays there', packed, () => {
  const ids = ['robe', 'barefoot', 'oneshoe', 'parka', 'bun', 'runner', 'courier', 'denim', 'scarf', 'cook'];
  for (const [walk, ways] of [[3.4, 4], [6.4, 4]] as const) {
    const runs = new Set<string>(), was = new Map<string, number[]>(), slip: number[] = [];
    fright(ids.map((id, i) => ['r' + i, id, 'flee', [i * 1.5, 0, 0]]), 3, { walk }, (t, find) => {
      for (const id of ids) {
        const s = find(id), { body } = s, now = [22, 26].map((b) => (body.p[b * 3 + 2] * body.tall) + s.world.elements[14]), low = [22, 26].map((b) => body.p[b * 3 + 1]), old = was.get(id);
        if (t > 1.5) { runs.add((body as unknown as { clip: { name: string } }).clip.name); const k = low[0] < low[1] ? 0 : 1; if (old && low[k] < 0.085) slip.push(Math.abs(now[k] - old[k]) * 60); }
        was.set(id, now);
      }
    });
    slip.sort((a, b) => a - b);
    assert.ok(runs.size >= ways, `${walk} m/s: ${[...runs].join()}`);
    assert.ok(slip.length > 60 && slip[slip.length >> 1] < walk * 0.3, `${walk} m/s: the foot slides at ${slip[slip.length >> 1]?.toFixed(2)} m/s (${slip.length} pictures)`);
  }
});
test('one is pulled up by another: the hands meet, and the head of one is not in the legs of the other', packed, () => {
  for (const [a, b] of [['denim', 'robe'], ['nurse', 'parka'], ['heavy', 'bun']]) for (const from of [[0.4, 0, -1.4], [-0.6, 0, 1.6]] as Vec3[]) {
    let hands = 9, heads = 9, apart = 0, low = 9, high = 0;
    fright([['h', a, 'haul', from], ['f', b, 'hauled', [0, 0, 0]]], FRIGHT.haul, {}, (t, find) => {
      const up = find(a), down = find(b), far = fist(up, false).distanceTo(fist(down, false)), joint = (s: typeof up, i: number) => new T.Vector3().fromArray(s.body.p, i * 3).multiplyScalar(s.body.tall).applyMatrix4(s.world);
      if (t < 0.1) low = Math.min(low, joint(down, 5).y);
      if (t > 0.45 && t < 1.2) { hands = Math.min(hands, far); apart = Math.max(apart, far); heads = Math.min(heads, joint(down, 5).distanceTo(joint(up, 21)), joint(down, 5).distanceTo(joint(up, 25)), joint(down, 5).distanceTo(joint(up, 5))); }
      high = joint(down, 5).y;
    });
    assert.ok(apart < 0.2, `${a} and ${b}: hands up to ${apart.toFixed(2)} m apart`);
    assert.ok(heads > 0.16, `${a} and ${b}: ${heads.toFixed(2)} m from the head to a knee or the other head`);
    assert.ok(high - low > 0.6, `${b} did not get up`);
  }
});
test('who stumbles is on hands and knees after 0.7 seconds and stays there', packed, () => {
  let at = 9, end = 0;
  fright([['t', 'denim', 'trip', [0, 0, 0]]], 3, {}, (t, find) => { const y = find('denim').body.p[1]; if (y < 0.56 && at > 8) at = t; end = y; });
  assert.ok(at > 0.35 && at <= FRIGHT.down + 0.05, `after ${at.toFixed(2)} s`);
  assert.ok(end < 0.56, 'got up alone');
});

test('whoever carries something has both hands under it, on the way and standing still', packed, () => {
  for (const walk of [0, 1.2]) {
    const { out, end } = play([['b0', 'prisoner', 'carry', [0, 0, 0]], ['b1', 'janitor', 'carry', [2, 0, 0]]], 4, { walk });
    for (const s of out) for (const i of [9, 16]) assert.ok(s.body.p[i * 3 + 2] < -0.18, `at ${walk} m/s a hand is ${(-s.body.p[i * 3 + 2]).toFixed(2)} m in front`);
    end();
  }
});

test('whoever is carried on a back lies against it: a knee at each hip, the hands before the neck, and no seat in the air behind', packed, () => {
  for (const walk of [0, 1.2]) {
    const { out, end } = play([['b', 'hoodie', 'bears', [0, 0, 0]], ['s', 'coach', 'borne', [0, 0.1, 0.24]]], 4, { walk }), [b, s] = out;
    const at = (who: typeof b, i: number, up = 0, back = 0) => [who.body.p[i * 3] * who.body.tall, who.body.p[i * 3 + 1] * who.body.tall + up, who.body.p[i * 3 + 2] * who.body.tall + back], hips = at(b, 0), front = at(b, 3);
    const chest = at(s, 3, 0.1, 0.24), knees = [21, 25].map((i) => at(s, i, 0.1, 0.24)), hands = [9, 16].map((i) => at(s, i, 0.1, 0.24)), under = [9, 16].map((i) => at(b, i));
    assert.ok(chest[2] - at(b, 3)[2] < 0.3, `at ${walk} m/s the chest is ${(chest[2] - at(b, 3)[2]).toFixed(2)} m behind the back`);
    knees.forEach((k, i) => { assert.ok(Math.abs(k[0] - hips[0]) > 0.25 && Math.abs(k[0] - hips[0]) < 0.5 && k[2] < hips[2], 'a knee is not beside the hips'); assert.ok(under[i][1] < k[1] + 0.03 && under[i][1] > k[1] - 0.25, 'no hand under the thigh'); });
    for (const h of hands) assert.ok(h[2] < front[2] - 0.15 && h[1] > front[1] + 0.1, `an arm is not round the neck: ${h.map((v) => v.toFixed(2))}, chest ${front.map((v) => v.toFixed(2))}`);
    end();
  }
});

test('a guest in a seated clip folds over the table while the seat stays put', packed, async () => {
  const { Course } = await import('../../src/shared/course.ts');
  const { Surroundings } = await import('../../src/client/characters/motion/reaction.ts');
  const field = new Surroundings(), course = new Course({});
  course.state.calls = [{ id: 1, from: 30, hit: 90, at: [-3, 0, -2], out: [-3, 8, -2], radius: 1, force: 1, kind: 'above' }];
  const { out: [guest], end } = play([['table', 'someone', 'eat', [0, 0, 0]]], 1);
  const b = guest.body, wish = { clip: 'desk', arms: null, look: null, mood: [0, 0, 0, 0, 0, 0], talk: false, fade: 0.2, still: false };
  const frames = [];
  for (let i = 0; i <= 330; i++) {
    b.react(field.frame(course, i / 2), [0, 0, 0], 0, 1 / 60);
    b.update(1 / 60, wish, 0, [0, 0, 0], 0);
    frames.push(b.p.slice());
  }
  const stood = frames[60], bent = frames[225];
  assert.ok(Math.abs(stood[1] - bent[1]) < 0.04);
  assert.ok(stood[16] - bent[16] > 0.05);
  for (const hand of [9, 16]) assert.ok(Math.abs(bent[3 * hand + 1] - bent[16]) < 0.25);
  end();
});

test('the drawn crowd holds low, then straightens at different times without a second dip', packed, () => {
  const ids = ['robe', 'denim', 'office', 'nurse', 'scarf', 'vest', 'hoodie', 'cook'];
  const rest = new Map<string, number>(), rises = new Map<string, number>();
  fright(ids.map((id, i) => ['s' + i, id, 'startle', [i * 1.5, 0, 0]]), 4, {}, (t, find) => {
    for (const id of ids) {
      const y = find(id).body.p[13];
      if (!rest.has(id)) rest.set(id, y);
      if (t < 1) continue;
      const low = y < rest.get(id)! - 0.25;
      if (low) assert.ok(!rises.has(id), id + ' dipped again at ' + t);
      else if (!rises.has(id)) rises.set(id, t);
    }
  });
  assert.equal(rises.size, ids.length);
  const up = [...rises.values()];
  assert.ok(Math.min(...up) >= 1.65 && Math.max(...up) <= 3.25, up.join(','));
  assert.ok(Math.max(...up) - Math.min(...up) > 0.6, up.join(','));
});
