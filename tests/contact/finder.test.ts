// The finder itself (tools/lab/contact.ts), on a small ground where everybody knows the right answer. Real missions: missions.test.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { CompiledBuilding } from '../../src/shared/city.ts';
import type { InputFrame, SimEvent, Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import type { Mission } from '../../src/sim/index.ts';
import { cause, Contact, table, Tracer, type Case, type Played } from '../../tools/lab/contact.ts';

const still: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
const mission = (): Mission => ({ id: 'lab-contact', start: [0, 0, 0], objectives: [], areas: { here: { center: [0, 0, 0], radius: 90 } }, acts: [{ id: 'one', region: ['here'], beacon: null, quiet: true, done: () => false }] });
/** One wall, 6 m wide and 30 cm thick, ten metres in front of the player. `up`: half its height. */
const wall = (up = 1.5): CompiledBuilding => ({ id: 1, hero: false, name: null, enterable: true, min: [-4, 0, -11], max: [4, 3, -9], panels: [{ kind: 'wall', center: [0, up, -10], half: [3, up, 0.15], yaw: 0, pitch: 0, storey: 0, surface: 'concrete', build: 'studStone', health: 1e6, mass: 600, supports: [], need: 0, outline: null, opening: null }] }) as unknown as CompiledBuilding;
type At = { at: Vec3; yaw?: number };
/** Somebody is put where `where` says after every step, and the finder looks at it. */
function watch(unit: 'levy' | 'cavalry', where: (t: number) => At, steps = 60, { more, player, up }: { up?: number; more?: (t: number, s: Session) => SimEvent[] | void; player?: (t: number) => Vec3 | undefined } = {}): Case[] {
  const s = new Session({ mission: 'lab-contact', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission(), buildings: [wall(up)] }), { game } = s;
  game.runtime.act({ spawn: { unit, at: [0, 0, -6], fixed: true, count: 1, passive: true, group: 'one' } });
  const look = new Contact(game, null, {}, new Tracer(game)), v = game.s.army.view;
  for (let t = 1; t <= steps; t++) {
    const { snapshot, events } = s.step([still]), { at, yaw = 0 } = where(t), extra = more?.(t, s) ?? [], to = player?.(t);
    [v.x[0], v.y[0], v.z[0]] = at; v.yaw[0] = yaw; game.s.army.vy[0] = 0;
    if (to) snapshot.players[0].position = [...to];
    look.after(s.tick, snapshot, [...events, ...extra], [[0, 0]]);
  }
  look.end(s.tick);
  return look.cases;
}
const only = (list: Case[], kind: Case['kind']) => list.filter((c) => c.kind === kind);
const says = (list: Case[]) => JSON.stringify(list);

test('a man in a wall is severe and seen, a man with his back to it is nothing', () => {
  const [c, ...more] = only(watch('levy', () => ({ at: [1, 0, -10] })), 'wall');
  assert.ok(c?.severe, says([c])); assert.equal(more.length, 0); assert.match(c.what, /wall \(studStone\) of 1/); assert.ok(c.deep > 0.27 && c.seen > 30, says([c]));
  assert.deepEqual(only(watch('levy', () => ({ at: [1, 0, -9.5] })), 'wall'), []);
});
test('a wall at his hip is a wall, a kerb is a step', () => {
  assert.ok(only(watch('levy', () => ({ at: [1, 0, -10] }), 60, { up: 0.4 }), 'wall')[0]?.severe, 'a wall of 80 cm was not found');
  assert.deepEqual(only(watch('levy', () => ({ at: [1, 0, -10] }), 60, { up: 0.12 }), 'wall'), []);
});
test('a man who walks through the wall is found though no step ends in it', () => {
  const [c] = only(watch('levy', (t) => ({ at: [1, 0, -9.6 - (t > 30 ? 0.65 : 0)] })), 'wall');
  assert.ok(c?.severe); assert.match(c.what, /from one side to the other/);
});
test('a horse is measured from its nose to its croup, not at its middle', () => {
  const [nose] = only(watch('cavalry', () => ({ at: [0, 0, -9] })), 'wall');
  assert.ok(nose?.severe, 'the head in the wall was not found'); assert.ok(Math.abs(nose.deep - 0.6) < 0.1, says([nose]));
  const [croup] = only(watch('cavalry', () => ({ at: [0, 0, -9.2], yaw: Math.PI })), 'wall');
  assert.ok(croup?.severe, 'the croup in the wall was not found');
  assert.deepEqual(only(watch('cavalry', () => ({ at: [0, 0, -9.05], yaw: Math.PI / 2 })), 'wall'), [], 'along the wall with 40 cm between them');
});
test('a jump is a step unlike the one before it, not a fast gallop', () => {
  const [c] = only(watch('cavalry', (t) => ({ at: [-3 + (t > 30 ? 3 : 0), 0, -5] })), 'jump');
  assert.ok(c?.severe); assert.equal(c.deep, 3);
  // It gathers speed to 27 m/s, as beside a lorry.
  assert.deepEqual(only(watch('cavalry', (t) => ({ at: [-20 + 0.006 * Math.min(t, 100) ** 2, 0, -5], yaw: -Math.PI / 2 }), 80), 'jump'), []);
});
test('a jump of the player is a case unless the mission says that it puts him there', () => {
  const away = (t: number): Vec3 => [t > 30 ? 33 : 0, 0, 0], run = (type: 'moved' | 'brought') => only(watch('levy', () => ({ at: [5, 0, -5] }), 60, { player: away, more: (t) => (t === 31 ? [(type === 'moved' ? { type, player: 0 } : { type, player: 0, yaw: 0 }) as SimEvent] : undefined) }), 'jump').filter((c) => c.shape === 'player');
  // The simulation's own word for a jump that nobody announced is no excuse.
  const [said] = run('moved'); assert.ok(said?.severe, says([said])); assert.ok(Math.abs(said.deep - 33) < 0.5);
  const [put] = run('brought'); assert.equal(put?.severe, false); assert.match(put.what, /by the mission/);
});
test('soles off the ground', () => {
  const [c] = only(watch('levy', () => ({ at: [2, 0.3, -5] })), 'floats'); assert.ok(c?.severe); assert.ok(Math.abs(c.deep - 0.3) < 0.02);
  assert.deepEqual(only(watch('levy', () => ({ at: [2, 0.04, -5] })), 'floats'), []);
});
test('height 1000000 is counted for itself and is in no other number', () => {
  const list = watch('levy', () => ({ at: [2, 1e6, -5] })); assert.equal(only(list, 'lost').length, 1); assert.equal(list.filter((c) => c.kind !== 'lost' && c.kind !== 'jump').length, 0, says(list));
});
test('one body in another', () => {
  const inHim = (gap: number) => only(watch('levy', () => ({ at: [gap, 0, 0] })), 'bodies');
  assert.ok(inHim(0.1)[0]?.severe); assert.equal(inHim(0.3)[0]?.severe, false); assert.deepEqual(inHim(0.6), []);
});
test('the table counts by class and names the cause that was seen', () => {
  const cases = watch('levy', () => ({ at: [1, 0, -10] })), g: Played = { mission: '01-quiet-hours', seed: 1, crew: 1, ticks: 1800, finished: true, acts: [], cases: [...cases, { ...cases[0], kind: 'lost', key: 's9' }], ways: { men: '', horses: '', cars: '' }, stage: 'yes', seconds: 1 } as Played;
  const text = table([g]); assert.match(text, /\*\*01-quiet-hours\*\* \| \*\*all\*\* \| \*\*1\*\* \| 1 \| 0 \| 0 \| 1 \|/); assert.match(text, /soldiers in a wall/); assert.ok(cause(cases[0]).length > 5);
});
