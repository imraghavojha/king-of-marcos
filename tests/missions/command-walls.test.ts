import assert from 'node:assert/strict';
import test from 'node:test';
import { BOX, current, hiding, rigs, struck, target } from '../../content/missions/08-command-performance/fight.ts';
import { stagePoint } from '../../content/missions/08-command-performance/machines.ts';
import { areas } from '../../content/missions/08-command-performance/places.ts';
import { led } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { bossIndex } from '../../src/sim/roles.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { person } from '../../tools/lab/person.ts';

const mission = '08-command-performance', level = await levelFor(mission);
const open = (act: string, crew: number, seed = 1) => new Session({ mission, act, seed, players: CHARACTERS.slice(0, crew).map((character, id) => ({ character, id, name: '' })) }, level());
const still = (s: Session) => s.step(s.game.s.players.map(() => ({ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 })));

test('the inspector goes round walls and the flap of the ramp, and still sees all four', () => {
  const s = open('call', 4), g = s.game, a = g.s.army, v = a.view, people = g.s.players.map((_, i) => person(g, 1 + i * 31, i));
  const LINE = areas.dockWest.center, off = new Set<number>();
  let inside = 0, snapshot = still(s).snapshot;
  while (s.tick < 1260 && g.runtime.counters['call/done'] === undefined) {
    const to = led(g, snapshot);
    snapshot = s.step(people.map((p) => p.play(to)), ...people.map((p) => [...p.look] as [number, number])).snapshot;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]] === 'inspector' && g.world.blocked(v.x[i], v.y[i] + 0.15, v.z[i], 0.02, 1.25)) inside++;
    g.s.players.forEach((p, k) => { if (g.runtime.counters['call/at' + k] === undefined && Math.hypot(p.position[0] - LINE[0], p.position[2] - LINE[2]) > 4.5) off.add(k); });
  }
  assert.equal(inside, 0, 'ticks in a wall');
  // call/n counts finished bows. The last player can leave after being inspected.
  // So can one who is tired of waiting: these four wander about, and since the posts on the dock are solid number 3 walks off before its turn. Of eight other fours he
  // missed one without the posts and none with them. He may miss whoever has left the queue (4.5 m, `queues` in call.ts), and nobody else. Whoever stays is the next test.
  const missed = [0, 1, 2, 3].filter((k) => g.runtime.counters['call/at' + k] === undefined);
  assert.ok(missed.length < 2 && missed.every((k) => off.has(k)), 'missed player ' + missed);
  assert.equal(g.runtime.id, 'play', 'the horn must release a party that splits up');
});

test('the inspector completes every turn when all four stay in line', () => {
  const s = open('call', 4);
  while (s.tick < 1260 && s.game.runtime.counters['call/done'] === undefined) still(s);
  assert.equal(s.game.runtime.counters['call/n'], 4, 'he has finished all four inspections');
  assert.equal(s.game.runtime.id, 'play');
});

test('an act begun by itself has all four in the line on the dock, and after that on the boards', () => {
  for (const act of ['call', 'storm', 'wood', 'battle', 'swords', 'death', 'bridge']) {
    const line = act === 'call', at = (line ? areas.dockWest : areas.lectern).center;
    for (const p of open(act, 4).game.s.players) {
      const [x, y, z] = p.position;
      assert.ok(Math.hypot(x - at[0], z - at[2]) < (line ? 4.5 : 3) && Math.abs(y - at[1]) < 0.6, `${act}: number ${p.id} begins at ${p.position.map((n) => n.toFixed(1))}`);
    }
  }
});

test('the Herald returns from the orchestra pit via a wing without crossing the solid stage', () => {
  const s = open('herald', 1), g = s.game, v = g.s.army.view;
  for (let k = 0; k < 10; k++) still(s);
  const i = bossIndex(g, 'herald');
  [v.x[i], v.y[i], v.z[i]] = stagePoint(0, 6.35, -1.62);
  let up = false, wing = false, most = 0;
  for (let k = 0; k < 300 && !up; k++) {
    const x = v.x[i], y = v.y[i], z = v.z[i];
    still(s);
    wing ||= Math.hypot(v.x[i] - BOX[0], v.z[i] - BOX[2]) > 9;
    up = v.y[i] > BOX[1] - 0.1;
    most = Math.max(most, Math.hypot(v.x[i] - x, v.y[i] - y, v.z[i] - z));
  }
  assert.ok(wing, 'he reached the wing at ' + [v.x[i], v.y[i], v.z[i]]);
  assert.ok(up, 'he is up again at ' + [v.x[i], v.y[i], v.z[i], g.s.counters['pit/leg']]);
  assert.ok(most > 0 && most < 0.45, `${most} m in one tick`);
});

test('whoever stands where the ship comes down steps out from under it', () => {
  const s = open('storm', 1), g = s.game, a = g.s.army, v = a.view, at = stagePoint(-3.3, -2.95);
  still(s);
  const i = [...Array(v.count).keys()].find((k) => a.hp[k] > 0 && !a.boss[k] && a.groups[a.group[k]] !== 'herald')!;
  let inside = 0;
  for (let k = 0; k < 240; k++) {
    if (k < 100) { [v.x[i], v.y[i], v.z[i]] = at; }
    a.hp[i] = a.max[i];
    still(s);
    if (k > 170 && g.world.course!.overlap(v.x[i], v.y[i], v.z[i], 0.1, 1.6) > 0.03) inside++;
  }
  assert.equal(inside, 0, `still in it at ${v.x[i]}, ${v.z[i]}`);
});

test('while he hides behind the castle the marker is where the fight is, and when he comes out somebody says which rope is next', () => {
  const s = open('herald', 1), g = s.game, c = g.runtime, said: string[] = [];
  // Down front, away from every rope: whoever stands at one has chosen that one.
  const step = () => { for (const e of still(s).events) if (e.type === 'line') said.push(e.id); for (const p of g.s.players) { p.health = 100; p.position = [...areas.apron.center]; } };
  for (let k = 0; k < 330; k++) step();
  const hand = target(c)!;
  assert.deepEqual(hand, rigs[0].hand);
  struck(c, 'swing');
  for (let k = 0; k < 90; k++) step();
  assert.ok(hiding(c), 'he hides');
  const at = target(c)!;
  assert.ok(Math.hypot(at[0] - stagePoint(0, -1.6)[0], at[2] - stagePoint(0, -1.6)[2]) < 0.1, `it points to ${at}`);
  said.length = 0;
  for (let k = 0; k < 1500 && hiding(c); k++) { step(); const a = g.s.army; for (let i = 0; i < a.view.count; i++) if (a.groups[a.group[i]] === 'company') a.hp[i] = 0; }
  assert.ok(!hiding(c), 'he comes out again');
  for (let k = 0; k < 240; k++) step();
  assert.equal(current(c)!.by, 'trap');
  assert.deepEqual(target(c), current(c)!.hand);
  assert.ok(said.includes('There’s a lever for that floor.'), `nobody says what is next: ${said.join(' / ')}`);
});

test('on the way out nothing on the stage asks to be pulled any more', () => {
  const s = open('bridge', 4), props = () => s.game.s.props.filter((p) => p.active).map((p) => p.id);
  for (let k = 0; k < 60; k++) still(s);
  assert.deepEqual(props().filter((id) => id.startsWith('rig/') || id === 'lever'), []);
});

test('whoever falls on the causeway begins again at the south door, with the four on their way, and not on the stage', () => {
  const s = open('bridge', 1), g = s.game, p = g.s.players[0], c = g.runtime.counters, door = areas.southDoor.center;
  const put = (at: ArrayLike<number>) => { p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.8), at[2]]; p.velocity = [0, 0, 0]; p.health = 100; };
  for (const id of [0, 1, 2, 3]) for (let k = 0; k < 300 && c['out/' + id] === undefined; k++) { put(g.s.people.find((h) => h.id === 'cast' + id)!.position); still(s); }
  for (let k = 0; k < 40; k++) { put(door); still(s); }
  p.health = 0; p.stance = 'dead';
  let back = false;
  for (let k = 0; k < 300 && !back; k++) { still(s); const q = g.s.players[0]; back = q.health > 0 && q.stance !== 'dead'; }
  const q = g.s.players[0];
  assert.ok(back, 'he comes back');
  assert.ok(Math.hypot(q.position[0] - door[0], q.position[2] - door[2]) < 8, `at ${q.position.map(Math.round)}`);
  assert.ok([0, 1, 2, 3].every((i) => g.runtime.counters['out/' + i] !== undefined));
});
