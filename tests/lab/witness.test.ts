import assert from 'node:assert/strict';
import test from 'node:test';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import type { Mission } from '../../src/sim/index.ts';
import type { Score } from '../../src/client/stage/score.ts';
import { POSES, type Pose } from '../../src/client/stage/folk/mind.ts';
import type { Frame, Note } from '../../src/client/stage/score.ts';
import { Shock } from '../../src/client/stage/shock.ts';
import { FRIGHT, HANDS, tally, UNABLE, Witness, witnessed, type Seen } from '../../tools/lab/witness.ts';

const mission = (): Mission => ({ id: 'lab-witness', start: [0, 0, 0], objectives: [], areas: { here: { center: [0, 0, 0], radius: 90 } }, acts: [{ id: 'one', region: ['here'], beacon: null, quiet: true, done: () => false }] });
const bang = (position: Vec3, kind = 'grenade') => ({ type: 'explosion', position, radius: 5, kind, seed: 1 }) as SimEvent;
interface Way { at: Vec3; pose?: string; yaw?: number; role?: string }
/** One person of the stage, by steps since the bang at step 30. */
const person = (how: (since: number) => Way): Score => (f) => { const w = how(f.s.tick - 30); f.notes.push({ key: 'ann', model: 'actor', role: w.role ?? 'resident', position: w.at, yaw: w.yaw ?? 0, pose: (w.pose ?? 'wait') as never }); };
function game(score: Score | null, events: Record<number, SimEvent[]> = { 30: [bang([0, 0, 10])] }, ticks = 150, shock: Shock | null = null): Seen {
  const s = new Session({ mission: 'lab-witness', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission() }), w = new Witness(s.game, score, shock);
  for (let t = 1; t <= ticks; t++) { const { snapshot, events: real } = s.step([{ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }]); w.after(s.tick, snapshot, [...real, ...(events[t] ?? [])]); }
  return w.end();
}
const did = (seen: Seen) => seen.bangs.flatMap((b) => b.people.map((p) => p.did));

// The bang is at z 10, behind somebody at z 0 who looks along -z.
test('who stays as he is does nothing, and whoever only walks on neither runs nor ducks', () => {
  assert.deepEqual(did(game(person(() => ({ at: [3, 0, 0] })))), ['nothing']);
  assert.deepEqual(did(game(person((n) => ({ at: [3, 0, -Math.max(0, n) * (1.3 / 30)], pose: 'walk' })))), ['nothing']);
});
test('running, ducking and turning round are told apart', () => {
  assert.deepEqual(did(game(person((n) => ({ at: [3, 0, -Math.max(0, n - 20) * (3.5 / 30)], pose: 'run' })))), ['runs']);
  assert.deepEqual(did(game(person((n) => ({ at: [3, 0, 0], pose: n > 10 ? 'startle' : 'wait' })))), ['ducks']);
  assert.deepEqual(did(game(person((n) => ({ at: [3, 0, 0], yaw: n > 15 ? Math.PI : 0 })))), ['looks']);
});
test('two seconds are enough and three are too late', () => assert.deepEqual(did(game(person((n) => ({ at: [3, 0, 0], pose: n > 75 ? 'startle' : 'wait' })))), ['nothing']));
test('nobody is asked who is far off, asleep, a soldier, gone, or put somewhere else', () => {
  assert.deepEqual(did(game(person(() => ({ at: [0, 0, -16] })))), []);
  assert.deepEqual(did(game(person(() => ({ at: [3, 0, 0], pose: 'asleep' })))), []);
  assert.deepEqual(did(game(person(() => ({ at: [3, 0, 0], role: 'guard-of-nobody' })))), []);
  assert.deepEqual(did(game((f) => { if (f.s.tick < 60) person(() => ({ at: [3, 0, 0] }))(f); })), []);
  assert.deepEqual(did(game(person((n) => ({ at: [n > 30 ? 20 : 3, 0, 0] })))), ['nothing'], 'a jump of 17 m is no run');
});
test('fireworks frighten nobody, a fight is one fright, and a new one later is another', () => {
  const calm = person(() => ({ at: [3, 0, 0] }));
  assert.deepEqual(did(game(calm, { 30: [bang([0, 0, 10], 'firework')] })), []);
  assert.deepEqual(did(game(calm, { 30: [bang([0, 0, 10])], 60: [bang([0, 0, 9])], 90: [bang([0, 0, 8])] }, 200)), ['nothing']);
  assert.deepEqual(did(game(calm, { 30: [bang([0, 0, 10])], 400: [bang([0, 0, 9])] }, 500)), ['nothing', 'nothing']);
});
test('a man who falls counts as much, and a bang shortly before the end says nothing', () => {
  const death = { type: 'soldierDeath', soldier: 1, unit: 'swordsman', look: 0, position: [0, 0, 10], yaw: 0, impulse: [0, 0, 0], cause: 'melee' } as unknown as SimEvent, calm = person(() => ({ at: [3, 0, 0] }));
  assert.equal(game(calm, { 30: [death] }).bangs[0].what, 'killing');
  assert.deepEqual(did(game(calm, { 120: [death] })), []);
});
test('the text names the share and the place, and says when nobody knows the stage', () => {
  const seen = game(person(() => ({ at: [3, 0, 0] }))), text = witnessed([{ seen, name: 'seed 1' }, { seen: game(null), name: 'seed 2' }]).join('\n');
  assert.deepEqual(tally(seen.bangs), { people: 1, runs: 0, ducks: 0, looks: 0, nothing: 1, eyes: 0 });
  assert.match(text, /1 times somebody.*100% do nothing/); assert.match(text, /1 of 1 do nothing at the explosion at 0 0 10 \(0:01, seed 1\), act one: resident \(ann\)/); assert.match(text, /not known in 1 of 2 games/);
});
test('the people of the simulation are on the stage as well, not only those of the script', () => {
  const look = (kind: 'prisoner' | 'wounded') => {
  const s = new Session({ mission: 'lab-witness', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission() }), w = new Witness(s.game, () => {});
  for (let t = 1; t <= 150; t++) { const { snapshot, events } = s.step([{ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }]); w.after(s.tick, { ...snapshot, people: [{ id: 'hostage', kind, position: [3, 0, 0], mode: 'wait' }] }, [...events, ...(t === 30 ? [bang([0, 0, 10])] : [])]); }
  return w.end().bangs; };
  const [b] = look('prisoner'); assert.ok(b, 'nobody seen'); assert.match(b.people[0].who, /hostage/);
  assert.equal(look('wounded').length, 0, 'whoever is wounded cannot run');
});
test('the shared step is part of the stage, and the list of those who move the eyes only is the same as there', () => {
  const calm = person(() => ({ at: [3, 0, 0] }));
  assert.notDeepEqual(did(game(calm, { 30: [bang([0, 0, 5])] }, 150, new Shock())), ['nothing']);
  const still = (pose: Pose) => {
    const shock = new Shock(); let moved = 0;
    for (let k = 0; k < 75; k++) {
      const notes = Array.from({ length: 12 }, (_, i): Note => ({ key: `p${i}`, model: 'actor', role: 'resident', position: [i - 6, 0, 4], yaw: 1, pose }));
      if (k === 10) shock.events([bang([0, 0, 0])]);
      shock.apply({ t: k / 30, notes, s: { players: [], people: [] } } as unknown as Frame);
      moved += notes.filter((n, i) => n.pose !== pose || Math.abs(n.yaw - 1) > 0.02 || Math.abs(n.position[0] - i + 6) > 0.02).length;
    }
    return !moved;
  };
  const idle = POSES.filter((p) => !FRIGHT.has(p) && still(p));
  for (const p of HANDS) assert.ok(idle.includes(p as Pose), `${p} does more than move the eyes`);
  // Down already, or in a pose that only the shared step itself gives. A new pose that shows nothing turns up here.
  assert.deepEqual(idle.filter((p) => !HANDS.has(p) && !UNABLE.has(p)), ['huddle', 'sitMouth', 'sitHead']);
});
