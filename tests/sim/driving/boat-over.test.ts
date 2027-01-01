// A boat over somebody in the water. He floated up into its hull with his head and his chest, stayed there, and was offered the bell on its deck through its bottom (mission 5).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B, type Vec3 } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';

const LEVEL = 5, /** How tall he is drawn while he treads water. */ DRAWN = 1.75, BOTTOM = -0.4;
/** Metres by which the middle line of him, as he is drawn, is inside the hull: its side, its bow or its stern. */
const inside = (at: Readonly<Vec3>, boat: Readonly<Vec3>, yaw: number) => {
  const s = Math.sin(yaw), c = Math.cos(yaw), dx = at[0] - boat[0], dz = at[2] - boat[2], right = Math.abs(dx * c - dz * s), ahead = -dx * s - dz * c;
  if (at[1] + DRAWN <= boat[1] + BOTTOM + 0.02 || at[1] >= boat[1] + 0.29) return 0;
  return Math.max(0, Math.min((ahead > 3.1 ? (1.5 * (4.7 - ahead)) / 1.6 : 1.5) - right, 4.7 - Math.abs(ahead)));
};
const lake = { pockets: [{ id: 'lake', at: [0, 2, 0], half: [60, 9, 60], level: LEVEL }], under: [{ center: [0, 2, 0], radius: 50 }] };
function scene(at: Vec3, dives: boolean, boats: { at: Vec3; yaw: number }[] = [{ at: [0, LEVEL, 0], yaw: 0.6 }], more = {}) {
  const g = new Game(config(3, 1), { mission: arena({ start: at, ...(dives ? lake : {}), props: [{ id: 'bell', at: [0, LEVEL + 0.9, 0], via: 'use', radius: 5, says: 'Stop bell', actions: [] }], ...more, setup: boats.map((b) => ({ vehicle: 'glassBoat', ...b })) } as never) });
  if (!dives) (g.world as { waterHeight: unknown }).waterHeight = () => LEVEL;
  const p = g.s.players[0];
  p.position = [...at]; p.velocity = [0, 0, 0]; p.swimming = true;
  if (dives && at[1] + DRAWN < LEVEL) p.under = true;
  let seq = 0;
  return { g, p, tick(more: { buttons?: number; moveY?: number; yaw?: number } = {}, drift = 0) {
    boats.forEach((b, i) => { const v = g.s.vehicles[i]; b.at[0] += drift / 30; v.position = [...b.at]; v.yaw = b.yaw; v.rotation = [0, Math.sin(b.yaw / 2), 0, Math.cos(b.yaw / 2)]; v.velocity = [drift, 0, 0]; });
    const was = [...p.position]; g.input(0, { seq: ++seq, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, ...more }); g.tick();
    return { step: Math.hypot(...p.position.map((q, k) => q - was[k])), deep: Math.max(...boats.map((b) => inside(p.position, b.at, b.yaw))) };
  } };
}
const at = (p: { position: Vec3 }) => p.position.map((q) => q.toFixed(2)).join(' ');

for (const [name, x, z] of [['its middle', 0.1, 0.2], ['its side', 1.1, -0.6], ['its bow', -2, -3], ['its stern', 2, 3.2]] as [string, number, number][])
  for (const buttons of [0, B.jump]) test(`a diver who ${buttons ? 'swims' : 'floats'} up under ${name} comes up beside the boat, never in it`, () => {
    const { p, tick } = scene([x, 1, z], true);
    let most = 0, leap = 0, bell = 0;
    for (let i = 0; i < 330; i++) { const { step, deep } = tick({ buttons }); most = Math.max(most, deep); leap = Math.max(leap, step); if (p.under && p.use === 'work' && p.position[1] < LEVEL - 2) bell++; }
    assert.ok(most < 0.02, `${most.toFixed(2)} m inside the hull, at the end at ${at(p)}`);
    assert.ok(!p.under && p.position[1] > LEVEL - 1.3, `he never came up: ${at(p)}`);
    assert.ok(leap < 0.25, `${leap.toFixed(2)} m in one tick`);
    assert.equal(bell, 0, `the bell was offered through the bottom for ${bell} ticks`);
  });
for (const dives of [true, false]) test(`a boat is suddenly over a swimmer${dives ? '' : ' where nobody can dive'}: he is out from under it within a second, and without a jump`, () => {
  for (const [x, z] of [[0.1, 0.2], [-0.9, 1], [-2, -3]]) {
    const { p, tick } = scene([x, LEVEL - 1.24, z], dives);
    let leap = 0, late = 0, bell = 0;
    for (let i = 0; i < 120; i++) { const { step, deep } = tick(); leap = Math.max(leap, step); if (i > 30) late = Math.max(late, deep); if (deep > 0.3 && p.use === 'work') bell++; }
    assert.ok(late < 0.02, `from ${x}, ${z}: ${late.toFixed(2)} m inside the hull, at ${at(p)}`);
    assert.ok(p.position[1] > LEVEL - 1.3 && leap < 0.3, `at ${at(p)}, ${leap.toFixed(2)} m in one tick`);
    assert.equal(bell, 0, `the bell was offered through the bottom for ${bell} ticks`);
  }
});
test('two boats side by side over him: he comes up beside both of them', () => {
  const { p, tick } = scene([0.4, 1, 0.3], true, [{ at: [0, LEVEL, 0], yaw: 0 }, { at: [3.1, LEVEL, 0], yaw: 0 }]);
  let most = 0; for (let i = 0; i < 400; i++) most = Math.max(most, tick().deep);
  assert.ok(most < 0.02 && !p.under && p.position[1] > LEVEL - 1.3, `${most.toFixed(2)} m inside, at ${at(p)}`);
});
test('he can still dive from one side of a boat to the other, and stay down there as long as he likes', () => {
  const { p, tick } = scene([-3, 1.8, 0], true, [{ at: [0, LEVEL, 0], yaw: 0 }]);
  let most = 0; for (let i = 0; i < 75; i++) most = Math.max(most, tick({ moveY: 1, yaw: -Math.PI / 2 }).deep);
  assert.ok(p.position[0] > 2 && most < 0.02, `${most.toFixed(2)} m inside, at ${at(p)}`);
  const low = scene([0.3, 0.6, 0.2], true); for (let i = 0; i < 60; i++) low.tick({ buttons: B.crouch });
  assert.ok(Math.hypot(low.p.position[0] - 0.3, low.p.position[2] - 0.2) < 0.05, `he was carried off: ${at(low.p)}`);
});
test('a buoy lies half a metre beside the boat: he comes up on the other side, and under the buoy he rests with his head below it', () => {
  const buoy = { pieces: [{ id: 'buoy', at: [2.85, LEVEL, 0], blocks: [{ at: [0, -0.03, 0], half: [0.81, 0.47, 0.81] }], keys: [] }] };
  for (const x of [1.1, 2.85]) {
    const { g, p, tick } = scene([x, 1, 0], true, [{ at: [0, LEVEL, 0], yaw: 0 }], { course: buoy });
    assert.ok(g.world.course, 'there is no buoy');
    let most = 0, high = 0; for (let i = 0; i < 400; i++) { most = Math.max(most, tick().deep); if (Math.hypot(p.position[0] - 2.85, p.position[2]) < 0.8) high = Math.max(high, p.position[1]); }
    assert.ok(most < 0.02, `${most.toFixed(2)} m inside the hull, at ${at(p)}`);
    assert.ok(high + 1.55 < LEVEL - 0.5, `his head was ${(high + 1.55 - LEVEL + 0.5).toFixed(2)} m inside the buoy`);
    if (x < 2) assert.ok(!p.under && p.position[1] > LEVEL - 1.3, `he never came up: ${at(p)}`);
  }
});
test('a boat that keeps over him holds nobody: he sinks clear of it and swims on where he wants to', () => {
  const boats = [{ at: [0, LEVEL, 0] as Vec3, yaw: 0.6 }], { p, tick } = scene([0, LEVEL - 1.9, 0], true, boats);
  p.under = true;
  let late = 0; for (let i = 0; i < 90; i++) { boats[0].at[0] = p.position[0]; boats[0].at[2] = p.position[2]; const { deep } = tick({ moveY: 1, yaw: 0, buttons: i < 30 ? B.crouch : 0 }); if (i > 10) late = Math.max(late, deep); }
  assert.ok(late < 0.02 && p.position[2] < -4 && Math.abs(p.position[0]) < 0.6, `${late.toFixed(2)} m inside, held at ${at(p)}`);
});
