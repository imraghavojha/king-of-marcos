import { mouths } from '../../src/sim/voices.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { newYear } from '../../src/client/stage/missions/04.ts';
import { face } from '../../src/client/stage/score.ts';
import { locate } from '../../src/client/stage/lines.ts';
import { bowl, local } from '../../content/missions/04-new-year/places.ts';
import { lines } from '../../content/missions/04-new-year/lines.ts';

test('a cellmate points at the bars, then the escort calls down the passage once', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '04-new-year', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const stage = new Stage(newYear);
  const { game } = s, c = game.runtime;
  const { snapshot, events } = s.step([]), f = stage.read(game, snapshot, events);
  const man = f.notes.find(n => n.key === 'person:ours/6')!;
  assert.equal(man.pose, 'point');
  assert.equal(man.yaw, face(man.position, f.at('bars')));
  const [x, y, z] = snapshot.players[0].position, [a, h, b] = man.position;
  assert.ok(!game.world.covered(x, y + 1.55, z, a, h + 1.35, b));
  c.counters.rattles = 3;
  s.step([]);
  assert.equal(game.s.props.find(p => p.id === 'bars')!.active, false);
  c.counters.gate = c.tick - 151;
  const calls = [...s.step([]).events, ...s.step([]).events].filter(e => e.type === 'line' && e.id === lines.walk.line);
  assert.equal(calls.length, 1);
  assert.deepEqual(s.mission.acts![0].nudge!(c), []);
});

test('the guard calls through the open door, points south and walks back to the post', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '04-new-year', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  s.game.s.counters.rattles = 3;
  s.step([]); // The prop changes first. Collision follows on the next tick.
  const { snapshot } = s.step([]);
  assert.equal(snapshot.props!.find(p => p.id === 'bars')!.active, false);
  const stage = new Stage(newYear);
  const at = (t: number) => {
    const f = stage.read(s.game, { ...snapshot, tick: 1 + Math.round(t * 30), told: [{ id: 'gate/opens', at: 1 }] }, []);
    return { f, guard: f.notes.find(n => n.key === 'way/guard0')! };
  };
  const post = at(0).guard;
  for (let i = 1; i <= 8; i++) {
    const p = at(0.65 + i / 2).guard.position;
    assert.ok(local(p)[0] < 56.5);
    assert.ok(!s.game.world.blocked(p[0], p[1] + 0.1, p[2], 0.31, 1.65), 'blocked at ' + local(p));
  }
  const { f, guard } = at(5.1);
  assert.equal(guard.pose, 'beckon');
  const [x, y, z] = snapshot.players[0].position, [a, b, c] = guard.position;
  assert.ok(!s.game.world.covered(x, y + 1.55, z, a, b + 1.5, c));
  // The line belongs to the escort that walks with him, not to the one who only points the way. The simulation names them, as in a game.
  const army = s.game.s.army, by = mouths(s.game, 'guard', lines.walk.line), who = locate({ type: 'line', speaker: 'guard', id: lines.walk.line, by }, f).entity as number;
  assert.ok(by.includes(who) && /^escort/.test(army.groups[army.group[[...army.view.id].indexOf(who)]]), 'nobody of the escort says it: ' + who);
  assert.equal(at(8).guard.pose, 'point');
  assert.deepEqual(at(14).guard.position, post.position);
});

test('from the escort’s post the brighter end of the passage is an open turn towards the boards', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '04-new-year', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  s.game.s.counters.rattles = 3;
  s.step([]);
  const { snapshot } = s.step([]), stage = new Stage(newYear);
  const at = (age: number) => stage.read(s.game, { ...snapshot, tick: 1 + age * 30, told: [{ id: 'gate/opens', at: 1 }] }, []);
  assert.ok(!at(5).notes.some(n => n.key === 'way/turn'));
  const f = at(16), turn = f.notes.find(n => n.key === 'way/turn')!;
  assert.ok(turn.cd! > 4 * f.notes.find(n => n.key === 'way/glow')!.cd!);
  const escort = f.notes.find(n => n.key === 'way/guard0')!, sentry = f.notes.find(n => n.key === 'way/guard1')!;
  for (const [actor, to] of [[escort, turn.position], [sentry, f.at('mouth')]] as const) {
    assert.equal(actor.pose, 'point');
    assert.ok(Math.cos(actor.yaw! - face(actor.position, to)) > 0.96);
    const [x, y, z] = actor.position;
    assert.ok(!s.game.world.blocked(x, y + 0.1, z, 0.31, 1.65));
  }
  const beacon = s.mission.acts![0].beacon;
  assert.ok(typeof beacon === 'function');
  const p = s.game.s.players[0];
  p.position = bowl(55.4, 18.35);
  // From behind the guard post one bend more than before: its cart and its crates have bodies now.
  for (let i = 0; i < 6 && local(p.position)[0] >= 51; i++) {
    const to = beacon(s.game.runtime);
    assert.ok(Array.isArray(to));
    const [a, b, c] = p.position;
    for (let step = 1; step <= 100; step++) {
      const t = step / 100;
      // The way goes round the end of the tunnel's wall, where its floor is 0.9 m up.
      const X = a + (to[0] - a) * t, Z = c + (to[2] - c) * t, floor = s.game.world.groundHeight(X, Z, b + 1);
      assert.ok(!s.game.world.blocked(X, floor + 0.1, Z, 0.31, 1.65), `${local([X, floor, Z])}`);
    }
    p.position = [...to];
  }
  assert.ok(local(p.position)[0] < 51);
  for (const { position: [x, y, z] } of [turn, sentry]) {
    assert.ok(!s.game.world.covered(1343, -36.01 + 1.55, -211, x, y + (y < -35 ? 1.35 : 0), z));
  }
});

test('whoever reaches the turn is led through the tunnel by the sentry with the lantern, on clear floor', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '04-new-year', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  s.game.s.counters.rattles = 3;
  s.step([]);
  const { snapshot } = s.step([]), stage = new Stage(newYear), told = [{ id: 'gate/opens', at: 1 }, { id: 'way/leads', at: 601 }];
  assert.ok(!snapshot.told?.some(c => c.id === 'way/leads'), 'nobody goes ahead of a queue that is still in the cell');
  const at = (age: number) => stage.read(s.game, { ...snapshot, tick: 601 + Math.round(age * 30), told }, []);
  let last = at(0.1).notes.find(n => n.key === 'way/guard1')!.position;
  for (let age = 0.2; age < 16; age += 0.1) {
    const f = at(age), man = f.notes.find(n => n.key === 'way/guard1')!, [x, y, z] = man.position;
    assert.ok(!s.game.world.blocked(x, s.game.world.groundHeight(x, z, y + 1) + 0.1, z, 0.31, 1.65), `${local(man.position)}`);
    assert.ok(Math.hypot(x - last[0], z - last[2]) < 0.2, 'he walks, he does not jump');
    assert.ok(f.notes.some(n => n.key === 'way/lanternfire' && n.model === 'light'));
    last = man.position;
  }
  assert.ok(local(last)[0] < 44 && local(last)[0] > 42);
  assert.equal(at(16).notes.find(n => n.key === 'way/guard1')!.pose, 'beckon');
  // The engine sends for him when the player gets there.
  s.game.s.players[0].position = bowl(57, 41);
  for (let i = 0; i < 3; i++) s.step([]);
  assert.ok(s.step([]).snapshot.told?.some(c => c.id === 'way/leads'));
});

test('whoever is still in the tunnel when the tower comes sees the way out of it', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '04-new-year', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1, act: 'The tower' }, (await levelFor(mission))());
  s.step([]);
  const { snapshot } = s.step([]), stage = new Stage(newYear), { world } = s.game, p = snapshot.players[0];
  const call = (x: number, z: number) => { p.position = bowl(x, z, 0.18); return stage.read(s.game, snapshot, []).notes.find(n => n.key === 'mouthCall'); };
  for (const [x, z] of [[43.6, 45.4], [47, 46], [50.5, 46]]) {
    const light = call(x, z)!, [a, , c] = bowl(x, z);
    assert.ok(!world.covered(a, -36.01 + 1.55, c, ...light.position), `${x},${z}`);
  }
  assert.equal(call(30, 46), undefined);
});

test('the cell marker leads through the doorway before it asks for the turn down the passage', async () => {
  const mission = '04-new-year', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  s.game.s.counters.rattles = 3; // After one they still rattle; whoever goes on has them open at once.
  s.step([]);
  const p = s.game.s.players[0];
  for (const x of [61.4, 60.5, 60.2]) {
    p.position = bowl(x, 13.1, 0.26);
    p.velocity = [0, 0, 0];
    const to = s.step([]).snapshot.objective!.target!;
    assert.ok(local(to)[0] < 60 && local(to)[2] < 15, 'turns before the door clears at ' + x);
  }
  p.position = bowl(59.2, 13.1, 0.26);
  const turn = s.step([]).snapshot.objective!.target!;
  assert.ok(local(turn)[2] > 38);
  // Straight on from the door is past the guard post, and not into its cart.
  const [a, b, c] = bowl(59.2, 13.1, 0.26);
  for (let t = 0; t <= 1; t += 0.01) {
    const x = a + (turn[0] - a) * t, z = c + (turn[2] - c) * t, floor = s.game.world.groundHeight(x, z, b + 1);
    assert.ok(!s.game.world.blocked(x, floor + 0.1, z, 0.31, 1.65), `${local([x, floor, z])}`);
  }
});
