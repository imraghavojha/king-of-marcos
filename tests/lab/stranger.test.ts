import assert from 'node:assert/strict';
import test from 'node:test';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Session } from '../../src/lab/session.ts';
import type { Mission } from '../../src/sim/index.ts';
import { place } from '../../src/lab/adapter.ts';
import { Senses, stranger, stray, type Draw } from '../../tools/lab/stranger.ts';

const MISSION = '01-quiet-hours', level = await levelFor(MISSION), recipe = { mission: MISSION, seed: 1, players: [{ id: 0, character: 'raghav' as const, name: '' }] };
const still = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
/** Open ground with room in two directions, and how close he comes to a point. */
const walk = (draws: (p: Vec3) => Draw[], to: number) => {
  const s = new Session(recipe, level()), { game } = s; s.do({ do: 'god', on: true });
  let { snapshot } = s.step([still]) as { snapshot: Snapshot };
  // Out onto the lane, where nothing is in the way.
  const a = game.mission.areas, open = Object.values(a).map((z) => z.center).find((c) => [0, 1.57, 3.14, 4.71].every((yaw) => { game.world.ray(c[0], c[1] + 1.4, c[2], -Math.sin(yaw), 0, -Math.cos(yaw), 20); return game.world.distance > 14; }) && [-9, 9].every((x) => !game.world.covered(c[0], c[1] + 1.5, c[2], c[0] + x, c[1] + 1.2, c[2])));
  assert.ok(open, 'no open ground in this mission, with a clear view to both sides');
  place(game, 0, open); ({ snapshot } = s.step([still]));
  const list = draws([...snapshot.players[0].position]), me = stranger(game, 1, new Senses(game, null)), at = list[to].at;
  let best = Infinity;
  for (let t = 0; t < 240; t++) { ({ snapshot } = s.step([me.play(snapshot, list)])); const q = snapshot.players[0].position; best = Math.min(best, Math.hypot(q[0] - at[0], q[2] - at[2])); }
  return best;
};
const light = (name: string, at: Vec3, pull: number): Draw => ({ kind: 'light', name, at, pull });

test('he goes where it is brightest', () => assert.ok(walk((p) => [light('dim', [p[0] - 9, p[1] + 1, p[2]], 1), light('bright', [p[0] + 9, p[1] + 1, p[2]], 3.5)], 1) < 3));
test('a voice turns him away from a lamp', () => assert.ok(walk((p) => [light('bright', [p[0] - 9, p[1] + 1, p[2]], 3.5), { kind: 'voice', name: 'her: here!', at: [p[0] + 9, p[1] + 1, p[2]], pull: 5 }], 1) < 3));
test('the lamps and people of the real stage reach him, and a game says how far he got', async () => {
  const seen = await stray(recipe, level(), 1, 900, () => false);
  assert.equal(seen.broken, ''); assert.ok(seen.stray.sees); assert.ok(seen.stray.acts.length); assert.equal(seen.session.tick >= 900 || seen.finished, true);
});
test('where he gives up there is a drawing of what he saw', async () => {
  // Nothing to see or hear on an open plain, and the goal is two hundred metres off.
  const mission = { id: 'plain', start: [0, 0, 0], objectives: [], areas: { all: { center: [0, 0, 0], radius: 900 }, far: { center: [0, 0, -200], radius: 3 } }, acts: [{ id: 'go', region: ['all'], beacon: 'far', quiet: true, done: () => false }] } as unknown as Mission;
  const seen = await stray({ ...recipe, mission: 'plain', act: undefined }, { mission }, 1, 9000, () => false, null), lost = seen.failures.filter((f) => f.rule === 'stranger lost');
  for (const f of lost) assert.match(f.picture, /^<svg[\s\S]*<\/svg>$/);
  assert.ok(lost.length, `never lost: ${seen.reached}`);
});
