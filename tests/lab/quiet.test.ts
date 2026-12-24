import assert from 'node:assert/strict';
import test from 'node:test';
import type { CompiledBuilding, Panel } from '../../src/shared/city.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import type { Mission } from '../../src/sim/index.ts';
import { Ears, quiet } from '../../tools/lab/quiet.ts';

const wall = (x: number, z: number, w: number, d: number): Panel => ({ kind: 'wall', center: [x, 1.5, z], half: [w, 1.5, d], yaw: 0, pitch: 0, storey: 0, surface: 'brick', build: 'brick', health: 900, mass: 100, supports: [], need: 0, outline: null, opening: null }) as unknown as Panel;
/** From x = 0 to x = 40. The man in the way looks at whoever comes. */
const mission = (guards: { at: Vec3; yaw: number }[], more: Partial<Mission> = {}): Mission => ({
  id: 'lab-quiet', start: [0, 0, 0], objectives: [], setup: [{ weather: 'fog', hour: 23 }], areas: { here: { center: [20, 0, 0], radius: 60 }, goal: { center: [40, 0, 0], radius: 2 } },
  acts: [{ id: 'one', region: ['here'], beacon: 'goal', quiet: true, population: guards.map((g, i) => ({ id: `g${i}`, kind: 'guard' as const, at: g.at, yaw: g.yaw, count: 1, units: ['levy' as const] })), done: () => false }], ...more,
});
function play(m: Mission, seconds: number, panels: Panel[] = [], seed = 1) {
  const s = new Session({ mission: m.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: m, ...(panels.length && { buildings: [{ id: 1, panels } as unknown as CompiledBuilding] }) }), who = quiet(s.game, seed), ears = new Ears();
  const g = s.game.s;
  let q = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups } as ReturnType<Session['step']>['snapshot'], fast = 0, shots = 0, ran = 0, ducked = 0, struck = false;
  while (s.tick < seconds * 30 && Math.hypot(q.players[0].position[0] - 40, q.players[0].position[2]) > 1.5) {
    const f = who.play(q, 0), r = s.step([f]); q = r.snapshot; who.hear(r.events); ears.after(q, r.events, 'one', false);
    const p = q.players[0]; fast = Math.max(fast, Math.hypot(p.velocity[0], p.velocity[2])); if (f.buttons & B.sprint) ran++; if (p.stance === 'crouch') ducked++; shots += r.events.filter((e) => e.type === 'shot').length; struck ||= r.events.some((e) => e.type === 'clatter' && e.soldier !== undefined);
  }
  return { at: q.players[0].position, seconds: s.tick / 30, fast, ran, shots, struck, ducked, loud: ears.out, did: who.did };
}
// Yaw 0 looks towards -z. The player comes from -x, so he is looked at with +90 degrees.
const TO_HIM = Math.PI / 2;

test('nobody there: he walks, never runs, and gets there', () => { const r = play(mission([]), 40); assert.ok(r.at[0] > 38, r.at.join()); assert.ok(r.fast < 5.2); assert.equal(r.ran, 0); assert.equal(r.shots, 0); });
test('round a man who looks at the way, unheard and ducked', () => {
  const r = play(mission([{ at: [20, 0, 0], yaw: TO_HIM }]), 90);
  assert.ok(r.at[0] > 38, `${r.at.join()} ${JSON.stringify(r.did)}`); assert.deepEqual(r.loud, []); assert.equal(r.ran, 0); assert.equal(r.shots, 0); assert.ok(r.ducked > 100);
});
test('no way round: something flies to his other side, and then he goes', () => {
  const r = play(mission([{ at: [22, 0, 0], yaw: TO_HIM }], { pickups: undefined, setup: [{ weather: 'fog', hour: 23 }, { reward: 'bottle', at: [3, 0, 0] }] } as Partial<Mission>), 120, [wall(20, -3.2, 27, 0.2), wall(20, 3.2, 27, 0.2), wall(-6.8, 0, 0.2, 3.4)]);
  assert.ok(r.did.throws + r.did.knives > 0, JSON.stringify(r.did)); assert.ok(r.at[0] > 38, `${r.at.join()} ${JSON.stringify(r.did)}`); assert.equal(r.ran, 0);
});
test('wherever the man stands and whoever throws: past him and never at him, and that gives enough time to get by', () => {
  let games = 0, past = 0;
  const not: string[] = [];
  for (const x of [14, 16, 18, 19, 20, 22]) for (const seed of [1, 2, 3]) {
    const r = play(mission([{ at: [x, 0, 0], yaw: TO_HIM }], { pickups: undefined, setup: [{ weather: 'fog', hour: 23 }, { reward: 'bottle', at: [3, 0, 0] }] } as Partial<Mission>), 120, [wall(20, -3.2, 27, 0.2), wall(20, 3.2, 27, 0.2), wall(-6.8, 0, 0.2, 3.4)], seed);
    assert.ok(!r.struck && r.did.throws === 1, `${x}, ${seed}: ${JSON.stringify(r.did)}`);
    games++;
    if (r.at[0] > 38 && !r.ran && !r.did.dares && !r.did.knives) past++; else not.push(`${x}, ${seed}`);
  }
  // Both ways of moving get all 18 past. One or two may have bad luck when something else changes.
  assert.ok(past >= games - 2, `${past} of ${games}, not ${not.join(' | ')}`);
});
test('the ears tell where it became loud', () => {
  const m = mission([]), s = new Session({ mission: m.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: m }), ears = new Ears(), still = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
  for (let t = 0; t < 120; t++) { if (t === 60) s.game.runtime.act({ spawn: { unit: 'levy', at: [12, 0, 0], fixed: true, count: 1 } }); const { snapshot, events } = s.step([still]); ears.after(snapshot, events, 'one', false); }
  assert.equal(ears.out.length, 1); assert.match(ears.out[0].why, /levy/); assert.ok(Math.abs(ears.out[0].at - 2) < 0.4);
});
