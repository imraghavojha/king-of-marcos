// A gun to take lies in an open chest. Taken, it comes out in the hand of whoever took it and the empty chest stays; nobody sees it vanish under his eyes, and nobody sees two.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chests } from '../../src/client/stage/chests.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { uses } from '../../src/client/core/uses.ts';
import type { Mission } from '../../src/sim/mission.ts';
import type { PlayerState, Snapshot, Vec3 } from '../../src/shared/types.ts';

type Lying = NonNullable<Snapshot['pickups']>[number];
const mission = { id: 'x', areas: {}, objectives: [] } as unknown as Mission, gun = (x: number, reward = 'huntingRifle', more = {}) => ({ position: [x, 0, 0] as Vec3, reward, ...more }) as Lying;
const man = (id: number, x: number, z: number, on?: PlayerState['on']) => ({ id, position: [x, 0, z], health: 100, stance: 'stand', vehicle: null, on }) as unknown as PlayerState;
/** One game: sixty pictures a second of whatever lies there. */
function game() {
  uses.reset(); const cues = new Map(); let tick = 0;
  return (pickups: Lying[], players: PlayerState[]) => {
    const s = { tick: tick++, pickups, players, props: [] } as unknown as Snapshot, f = new Frame(mission, s, cues, 'complete', 0);
    chests(f, pickups.map((q, index) => ({ q, index }))); uses.step(1 / 60, s);
    const of = (end: string) => f.notes.filter((n) => n.key.endsWith(end));
    return { guns: of('gun'), cases: f.notes.filter((n) => n.model === 'case'), lids: of('lid'), lights: of('work') };
  };
}
test('the chest stands open from wherever one looks, and a gun somebody dropped has none', () => {
  const draw = game(), far = draw([gun(0), gun(3, 'pistol', { owner: 1 })], [man(0, 40, 0)]);
  assert.equal(far.cases.length, 1); assert.ok(far.lids[0].pitch! < -1.8, 'open'); assert.deepEqual(far.guns.map((n) => n.model).sort(), ['pistol', 'rifle']);
});
test('taken from beside it: the gun waits for the hand, goes where the hand goes, is his, and the empty chest stays', () => {
  const draw = game(), me = man(0, 0, 0.62, ['pickup', 0]); let was = draw([gun(0)], [me]).guns[0].position; for (let i = 0; i < 5; i++) draw([gun(0)], [me]); delete me.on; let shown = 0, still = 0, last = 0;
  for (let i = 0; i < 120; i++) {
    // The body, in the middle: his palm reaches the gun after 0.4 s and then comes up.
    const t = i / 60, palm: Vec3 = [0.04, t < 0.4 ? 1.1 - 2 * t : 0.27 + Math.max(0, t - 0.46) * 1.6, 0]; uses.palms.set(0, palm);
    const { guns, cases, lights } = draw([], [me]); assert.equal(cases.length, 1, 'the chest stays'); assert.equal(lights.length, 0, 'nothing in it to light'); if (!guns.length) break; shown++;
    const at = guns[0].position, far = Math.hypot(...at.map((v, k) => v - was[k])); assert.ok(far < 0.09, `${far.toFixed(2)} m in one picture`); if (far < 1e-6) still++; was = at; last = at[1];
  }
  assert.ok(still > 24, `it waits ${still} pictures for him`); assert.ok(shown > 45 && shown < 75, `${shown} pictures`); assert.ok(last > 0.9, `he has it ${last.toFixed(2)} m up`);
});
test('from farther than an arm, aiming, or going on at once: it is his at once, and no gun flies through the air', () => {
  for (const [name, me] of [['far', man(0, 0, 2.4, ['pickup', 0])], ['aims', { ...man(0, 0, 0.62, ['pickup', 0]), aiming: true }]] as const) { const draw = game(); draw([gun(0)], [me]); const now = draw([], [me]), next = draw([], [me]); assert.ok(now.guns.length <= 1 && !next.guns.length, name); assert.equal(next.cases.length, 1, name); }
  const draw = game(), me = man(0, 0, 0.62, ['pickup', 0]); draw([gun(0)], [me]); for (let i = 0; i < 24; i++) draw([], [me]); me.position = [0, 0, 1.6]; draw([], [me]); assert.equal(draw([], [me]).guns.length, 0);
});
test('his own was empty, so the new one is in his hands at the press: there are not two of them', () => {
  const draw = game(), me = { ...man(0, 0, 0.62, ['pickup', 0]), weapon: 'carbine' } as PlayerState; draw([gun(0)], [me]); me.weapon = 'huntingRifle'; draw([], [me]); const now = draw([], [me]); assert.equal(now.guns.length, 0); assert.equal(now.cases.length, 1);
  // One like it in his hands all along: he takes the other with his free hand.
  const same = game(), he = { ...man(0, 0, 0.62, ['pickup', 0]), weapon: 'huntingRifle' } as PlayerState; same([gun(0)], [he]); same([], [he]); assert.equal(same([], [he]).guns.length, 1);
});
test('two at one place for two players: the one he took is empty, the other keeps its gun where it was', () => {
  const draw = game(), me = man(0, 0, 0.62, ['pickup', 0]), two = draw([gun(0), gun(0)], [me]); assert.equal(two.cases.length, 2); const second = two.guns[1].position;
  let now = two; for (let i = 0; i < 90; i++) now = draw([gun(0)], [me]); assert.equal(now.cases.length, 2); assert.equal(now.guns.length, 1); assert.deepEqual(now.guns[0].position, second);
});
test('what rolls on takes its chest along, what one of them carries off leaves nothing, and a game begun anew has all its guns', () => {
  const draw = game(), me = man(0, 0, 0.62, ['pickup', 0]); draw([gun(0)], [me]); const rolled = draw([gun(0.4)], [me]); assert.equal(rolled.cases.length, 1); assert.equal(rolled.guns.length, 1);
  delete me.on; draw([gun(0.4)], [me]); const gone = draw([], [me]); assert.equal(gone.cases.length + gone.guns.length, 0);
  const again = game()([gun(0)], [me]); assert.equal(again.guns.length, 1); assert.equal(again.cases.length, 1);
});
test('a chest and a thing from the list of the mission in one place have two names: in 13 the flare gun lies where somebody has put a gun down', () => {
  const s = { tick: 0, pickups: [gun(0)], players: [man(0, 5, 0)], props: [] } as unknown as Snapshot, f = new Frame(mission, s, new Map(), 'complete', 0);
  chests(f, [{ q: s.pickups![0], index: 0 }]); const key = [0, 0, 0].join(','); for (let n = 0; n < 4; n++) f.put('pickup' + key + ':' + n, 'light', [0, 0, 0]);
  const keys = f.notes.map((n) => n.key); assert.equal(new Set(keys).size, keys.length, keys.filter((k, i) => keys.indexOf(k) !== i).join());
});
