import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { DECAL_KINDS, DECAL_PARTS, Decals } from '../../render/decals.ts';
import { registerHooks } from 'node:module';
import type { Hit, SimEvent, Vec3 } from '../../../shared/types.ts';

// Pictures are only addresses here, and nobody has a body.
registerHooks({ load(url, context, next) { return url.endsWith('/client/characters/index.ts') ? { format: 'module', source: 'export const soldierPose = () => undefined;', shortCircuit: true } : /\.(png|webp|jpg|bin|gz)(\?.*)?$/.test(url) ? { format: 'module', source: `export default ${JSON.stringify(url)}`, shortCircuit: true } : next(url, context); } });
const { initLighting, lighting } = await import('../lighting.ts'), { Random } = await import('../particles.ts'), { Wounds } = await import('../wounds.ts');

const rows = (d: Decals) => Array.from({ length: d.count }, (_, i) => { const o = i * DECAL_PARTS; return { kind: DECAL_KINDS[d.data[o + 8]], size: d.data[o + 3] * 2, amount: d.data[o + 10], at: [...d.data.subarray(o, o + 3)], turn: new T.Quaternion(...d.data.subarray(o + 4, o + 8)) }; });

test('a mark that was thrown somewhere points there, on the floor and on a wall', () => {
  const d = new Decals();
  d.add({ kind: 'bloodSpray', position: [0, 0, 0], normal: [0, 1, 0], size: 1, along: [3, -1, 4] });
  d.add({ kind: 'bloodRun', position: [0, 0, 0], normal: [1, 0, 0], size: 1, along: [0, 1, 0] });
  d.add({ kind: 'bloodSpray', position: [0, 0, 0], normal: [0, 0, 1], size: 1, seed: 5, along: [0, 0, -1] });
  const [a, b, c] = rows(d), up = (q: T.Quaternion) => new T.Vector3(0, 1, 0).applyQuaternion(q), out = (q: T.Quaternion) => new T.Vector3(0, 0, 1).applyQuaternion(q);
  assert.ok(up(a.turn).distanceTo(new T.Vector3(0.6, 0, 0.8)) < 1e-5); assert.ok(out(a.turn).distanceTo(new T.Vector3(0, 1, 0)) < 1e-5);
  assert.ok(up(b.turn).distanceTo(new T.Vector3(0, 1, 0)) < 1e-5); assert.ok(out(b.turn).distanceTo(new T.Vector3(1, 0, 0)) < 1e-5);
  // Straight into the wall there is no such way: any turn, but still flat on it.
  assert.ok(out(c.turn).distanceTo(new T.Vector3(0, 0, 1)) < 1e-5);
});

/** A floor at 0 and a wall 1.2 m behind him. */
function room() {
  const puff = () => ({ pos: new T.Vector3(), vel: new T.Vector3(), along: new T.Vector3() });
  const raycast = (o: Vec3, d: Vec3, most: number): Hit | null => {
    const floor = d[1] < 0 ? -o[1] / d[1] : Infinity, wall = d[2] < 0 ? (-1.2 - o[2]) / d[2] : Infinity, t = Math.min(floor > 0 ? floor : Infinity, wall > 0 ? wall : Infinity);
    return t > most ? null : { point: [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], normal: t === floor ? [0, 1, 0] : [0, 0, 1], distance: t, surface: 'concrete', building: -1, panel: -1 };
  };
  return { ctx: { tier: 'high', params: new URLSearchParams(), world: { raycast }, camera: { position: new T.Vector3(0, 1.6, 6) }, environment: { wetness: 0 }, snapshot: null } as never, fx: { random: new Random(), emit: (_t: number, p: Vec3) => { const q = puff(); q.pos.fromArray(p); return q; } } as never };
}
test('a man thrown by a blast leaves his smear where he slid, wherever on the map that is, and one shot in the open leaves none on a far wall', async () => {
  const { ctx, fx } = room(); await initLighting(ctx);
  const decals = lighting(ctx)!.render.decals, w = new Wounds(ctx, fx); decals.clear();
  const die = (soldier: number, cause: string, z: number) => w.death({ type: 'soldierDeath', soldier, unit: 'levy', look: 7, position: [20, 0.3, z], yaw: 0, impulse: [6, 0, -0.1], cause } as SimEvent & { type: 'soldierDeath' });
  // 20 m east; thrown east. A wall 1.2 m to the north is not where he was going.
  die(1, 'blast', 0); die(2, 'bullet', 0);
  for (let t = 0; t < 120; t++) w.update(1 / 60);
  const smears = rows(decals).filter((r) => r.kind === 'bloodSmear');
  assert.equal(smears.length, 1); assert.ok(Math.hypot(smears[0].at[0] - 20.7, smears[0].at[1], smears[0].at[2]) < 0.1, String(smears[0].at));
  assert.ok(new T.Vector3(0, 1, 0).applyQuaternion(smears[0].turn).x > 0.99);
});
test('no stain on a wall is wider than two hands and its drops, no pool larger than a man, and no two pools are alike', async () => {
  const { ctx, fx } = room(); await initLighting(ctx);
  const decals = lighting(ctx)!.render.decals, w = new Wounds(ctx, fx); decals.clear();
  for (let i = 0; i < 40; i++) {
    w.hit({ type: 'soldierHit', soldier: i, position: [i * 3, 1.4, 0], impulse: [0.4, 0, -9], part: 'torso', armor: 'pierce' }, i * 77, 0.8 + (i % 5) * 0.2);
    w.death({ type: 'soldierDeath', soldier: i, unit: 'levy', look: i * 991, position: [i * 3 % 30, 0.3, 0], yaw: 0, impulse: [0, 0, -6], cause: i % 8 ? 'bullet' : 'blast' } as SimEvent & { type: 'soldierDeath' });
  }
  const pools = () => rows(decals).filter((r) => r.kind === 'bloodPool' && r.size > 0.1), grown: number[] = [];
  for (let t = 0; t < 30 * 60; t++) { w.update(1 / 60); if (t % 300 === 299) grown.push(pools().reduce((n, r) => n + r.amount, 0)); }
  const all = rows(decals), wall = all.filter((r) => Math.abs(r.at[2] + 1.2) < 0.01 && r.kind !== 'bloodSmear'), sizes = pools().map((r) => r.size);
  console.log(`# ${all.length} marks, on the wall up to ${Math.max(...wall.map((r) => r.size)).toFixed(2)} m, ${sizes.length} pools of ${Math.min(...sizes).toFixed(2)} to ${Math.max(...sizes).toFixed(2)} m, grown after 5, 10, … s: ${grown.map((x) => x.toFixed(1))}`);
  assert.ok(wall.length > 30); assert.ok(wall.every((r) => r.size <= 0.78)); assert.equal(sizes.length, 40); assert.ok(sizes.every((x) => x <= 1)); assert.ok(new Set(sizes.map((x) => x.toFixed(2))).size > 15);
  assert.ok(grown[0] < 0.7 * grown[5], 'they take their time'); assert.ok(grown.every((x, i) => !i || x >= grown[i - 1] - 1e-3));
});
