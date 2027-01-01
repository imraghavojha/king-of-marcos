import { toWorld } from '../../src/shared/course.ts';
import { gait } from '../../src/shared/gait.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { hang as hangs } from '../../content/missions/09-top-down/cloth.ts';
import { LIPS } from '../../content/missions/09-top-down/lean.ts';
import { stages } from '../../content/missions/09-top-down/stages.ts';
import { AWAY, building, clearance, course, floorOf, HALF, HANGS, holes, inTower, levels, lookouts, OPEN, SEWN, spot, storey, WINDOWS, type Side } from '../../content/missions/09-top-down/places.ts';
import { Button } from '../../src/shared/types.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { built, crownless, fellUnder, flat, M, member, riding, tornEdge, tower, toward, walk, type Tower } from './tower.ts';

test('text is rare: four words at most for a goal, no clocks, no old steps', () => {
  assert.deepEqual(M.objectives, []);
  assert.deepEqual(M.acts!.map((a) => a.id), ['roof', 'knocking', 'door', 'down', 'lean', 'cloth', 'lift', 'ward', 'saws', 'last', 'drive', 'out', 'look']);
  for (const a of M.acts!) assert.ok(!a.goal || a.goal.split(' ').length <= 4, a.goal);
  assert.equal(M.clock, undefined);
});

test('what is open from the start is where the mission thinks it is', built, async () => {
  const { g } = await tower(), base = g.world.panelBase(building)!;
  const kinds = OPEN.map((id) => { const { panel } = g.world.boxes[base + id]; return panel.kind + storey(panel.center[1] - panel.half[1]); });
  assert.deepEqual(kinds, ['window1', 'wall4', 'window4', 'wall6', 'window6', 'floor6', 'floor7', 'floor10', 'floor11', 'roof12', 'floor10', 'floor11', 'roof12', 'partition1', 'partition1', 'partition1', 'floor5', 'floor4', 'floor3']);
  assert.ok(OPEN.every((id) => g.world.hp[base + id] <= 0));
});

test('no weapon takes a floor from under anybody, however often it hits what carries it', built, async () => {
  const t = await tower(1), { g } = t, p = g.s.players[0], base = g.world.panelBase(building)!, { explode } = await import('../../src/sim/combat.ts');
  t.wait(1);
  // The four walls that carry the floor by the nets on four. Three stones for every cloth land right beside them.
  for (const [id, level] of [[748, 4], [861, 5], [591, 3]] as const) {
    const { panel } = g.world.boxes[base + id];
    assert.ok(panel.kind === 'floor' && storey(panel.center[1] + 0.3) === level && panel.supports.length > 1, id + ' is a floor of ' + storey(panel.center[1] + 0.3));
    const at: Vec3 = [panel.center[0], panel.center[1] + panel.half[1] + 0.02, panel.center[2]];
    for (let round = 0; round < 12; round++) {
      for (const on of [id, ...panel.supports]) {
        const q = g.world.boxes[base + on].panel, inside = spot(level, -3, 0);
        const [dx, dz] = [inside[0] - q.center[0], inside[2] - q.center[2]], d = Math.hypot(dx, dz) || 1;
        for (const side of [1, -1]) explode(g, [q.center[0] + (side * dx) / d, q.center[1] + (on === id ? 0.6 : 0), q.center[2] + (side * dz) / d], 8.5, 'boulder', 420);
      }
      t.put(p, at);
      const before = [[...p.position] as Vec3], events = [...t.step()];
      for (let k = 0; k < 35; k++) events.push(...t.step());
      assert.deepEqual(fellUnder(g, events, before), []);
      assert.ok(g.world.hp[base + id] > 0, `floor ${id} is gone after round ${round + 1}`);
    }
  }
});

test('every stage waits for the last of four, whichever stairs the others took', built, async () => {
  const t = await tower(4), { g } = t, [a, b, c, d] = g.s.players;
  t.put(a, spot(6, -8, 2));
  t.put(b, spot(6, -8, 3));
  t.put(c, spot(6, 3, 2));
  t.put(d, spot(10, 8, -10));
  const fallen = () => stages.map((_, n) => (g.s.counters['fell/' + n] !== undefined ? n : -1)).filter((n) => n >= 0);
  t.calm(60);
  assert.deepEqual(fallen(), [0], 'the last one stands under the hill corner');
  t.put(d, spot(9, -4, 2));
  t.calm(30);
  assert.deepEqual(fallen(), [0, 1, 2], 'he stands on nine');
  // A floor lands on the one below it, so that one has to be empty as well.
  t.put(d, spot(8, 9, -4));
  t.calm(30);
  assert.deepEqual(fallen(), [0, 1, 2], 'nine would come down on his head');
  t.put(d, spot(7, 3, -4.5));
  t.calm(30);
  assert.deepEqual(fallen(), [0, 1, 2, 3], 'he stands on seven');
  t.put(d, spot(4, 3, 3));
  t.calm(30);
  assert.deepEqual(fallen(), [0, 1, 2, 3], 'the other three are on six, right under it');
  for (const p of [a, b, c]) t.put(p, spot(5, -8 + p.id, 2));
  t.calm(30);
  assert.deepEqual(fallen(), [0, 1, 2, 3, 4]);
  assert.ok(g.s.players.every((p) => p.health > 0));
});

test('nobody is left behind: somebody downed on eight holds the floors and the end until he is up or gone', built, async () => {
  const t = await tower(2), { g } = t, [a, b] = g.s.players, { hurt } = await import('../../src/sim/combat.ts');
  t.calm(1);
  for (const id of ['throw/0', 'fell/0', 'fell/1', 'guard/found', 'cloth/done']) g.s.counters[id] = g.s.time;
  // Behind the part of the floor that tips.
  t.put(b, spot(8, -3, -0.6));
  t.put(a, spot(8, -3.9, -0.6));
  t.calm(1);
  hurt(g, b, 1000, [b.position[0], b.position[1], b.position[2] + 1]);
  assert.equal(b.stance, 'downed');
  t.put(a, spot(1, 60, 0, 6));
  for (let k = 0; k < 30 * 60 && b.stance === 'downed'; k++) {
    if (k % 15 === 0) g.s.army.hp.fill(0);
    const before = g.s.players.map((p) => [...p.position] as Vec3), events = t.step();
    assert.deepEqual(fellUnder(g, events, before), []);
    if (b.stance !== 'downed') break;
    assert.notEqual(t.act(), 'look');
    assert.ok(!t.heard.some((h) => h === 'kellam/fall/4'), 'eight stands while he lies on it');
  }
});

test('the one who joins late starts beside a friend, and the tower waits for him as well', built, async () => {
  const t = await tower(1), { g } = t, p = g.s.players[0];
  t.put(p, spot(5, -8, 2));
  t.wait(50);
  assert.ok(g.join(member(1) as never));
  t.wait(1);
  const late = g.s.players[1];
  assert.ok(flat(late.position, p.position) < 12 && Math.abs(late.position[1] - p.position[1]) < 2, 'he is at ' + late.position);
  t.put(p, spot(1, -12, 6));
  // Whatever hurts him now is the building.
  t.calm(50);
  assert.ok(g.s.counters['fell/4'] !== undefined, 'seven and eight are gone');
  assert.equal(g.s.counters['fell/5'], undefined, 'six is the ceiling over the late one');
  assert.equal(late.health, 100);
});

const ways: Record<string, { from: Vec3; points: Vec3[] }> = {
  // Door on three, bridge, down to the hill.
  hill: { from: spot(3, 4, 4.6), points: [spot(3, 8, 4.6), spot(3, 8, -0.6), spot(3, 13, -0.6), spot(3, 20, -4), spot(3, 34, -4), spot(3, 40.6, -4), spot(3, 40.4, 4.8), spot(3, 52, 6), spot(3, 66, 2)] },
  front: { from: spot(1, -3.3, 6), points: [spot(1, -3.3, 20), spot(1, -3.3, 31), spot(1, -3.3, 60)] },
  // Any pane of the ground floor.
  pond: { from: spot(1, -20, 5), points: [spot(1, -32, 5), spot(1, -54, 5)] },
};
for (const [name, { from, points }] of Object.entries(ways))
  test('way out: ' + name, built, async () => {
    const t = await tower(), { g } = t, p = g.s.players[0];
    // The act in which people come out of here. Before it the besiegers stand in ranks in front of the door.
    t.step();
    g.runtime.act({ goto: 'out' } as never);
    // In the act that sends people out. Before it a whole army stands in front of the door, and holds.
    t.wait(1);
    g.runtime.act({ goto: 'out' } as never);
    t.step();
    t.put(p, from);
    t.wait(0.5);
    if (name === 'pond')
      g.runtime.run([{ collapse: building, panels: g.world.boxes.filter((q) => q.b === building && q.panel.kind === 'window' && Math.abs(q.panel.center[1] - levels[0] - 1.6) < 1.7 && flat(q.panel.center, spot(1, -25, 5)) < 3).map((q) => q.id) }]);
    const there = walk(t, points);
    assert.ok(there || clearance(p.position[0], p.position[2]) > AWAY, 'he got to ' + inTower(p.position[0], p.position[2]).map(Math.round) + ' at ' + p.position[1].toFixed(1));
    // He turns round to it.
    t.wait(20, () => ({ yaw: toward(p, spot(9, 0, 0)) }));
    assert.ok(t.heard.includes('look/back'), 'act ' + t.act());
    assert.ok(t.heard.includes('kellam/fall/6'), 'the tower is down');
    assert.ok(p.health > 0);
  });

// `cloth/1` was both "player 1 carries it" and "stone 1 is on its way": with player 1 on the ground a stone came in every step.
test('red cloth brings three stones, also when somebody is on the ground', built, async () => {
  const t = await tower(4), { g } = t, seen = new Set<object>();
  hangs(g.runtime as never, 0);
  for (let k = 0; k < 30 * 12; k++) {
    g.s.players[0].health = 0;
    t.step(undefined, false);
    for (const m of g.s.missiles) seen.add(m);
  }
  assert.ok(seen.size >= 3 && seen.size < 9, seen.size + ' stones');
});

test('running away is not the end: it falls when somebody turns round, or stands about for ten seconds', built, async () => {
  for (const [turns, stays] of [[true, true], [false, true], [false, false]]) {
    const t = await tower(), p = t.g.s.players[0], away = () => ({ yaw: toward(p, spot(9, 0, 0)) + Math.PI });
    t.put(p, spot(1, -3.3, turns || stays ? 60 : 78));
    p.position[1] = t.g.world.groundHeight(p.position[0], p.position[2], levels[0]);
    t.wait(5, away);
    assert.notEqual(t.act(), 'look');
    t.wait(turns ? 0.5 : 7, turns ? () => ({ yaw: away().yaw + Math.PI }) : away);
    assert.equal(t.act() === 'look', turns || stays, t.act());
  }
});

test('whoever is sent running keeps running, however loud it gets', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0], a = g.s.army;
  t.wait(1);
  // By their numbers: on their way they belong to a crowd of its own, round one side of the house or the other.
  const rows = ['front', 'ranks'].map((group) => { const code = a.groups.indexOf(group); return { group, ids: [...a.view.id.slice(0, a.view.count)].filter((_, i) => a.group[i] === code && a.hp[i] > 0) }; });
  for (const { group, ids } of rows) assert.ok(ids.length > 40, `${ids.length} of ${group}`);
  g.runtime.act({ goto: 'out' } as never);
  t.wait(0.2);
  const [x, , z] = spot(1, -3, 34);
  t.put(p, [x, g.world.groundHeight(x, z, -32), z]);
  for (let k = 0; k < 30 * 12; k++) {
    t.step();
    if (k % 45 === 0) g.runtime.run([{ blast: spot(1, 10, 60), radius: 1, damage: 0 }]);
  }
  for (const { group, ids } of rows) {
    const poses: Record<number, number> = {};
    for (let i = 0; i < a.view.count; i++) if (ids.includes(a.view.id[i]) && a.hp[i] > 0) poses[a.view.pose[i]] = (poses[a.view.pose[i]] ?? 0) + 1;
    assert.deepEqual(Object.keys(poses), ['7'], group + ' ' + JSON.stringify(poses));
    assert.ok(poses[7] > ids.length * 0.9, `${poses[7]} of ${ids.length} of ${group} are still there, and not out of sight behind the house`);
  }
});

test('nobody of theirs is left standing on a table', built, async () => {
  for (const seed of [1, 2, 3, 13]) {
    const { g, wait } = await tower(2, seed), a = g.s.army, v = a.view, code = a.groups.indexOf('feast');
    wait(1);
    let feast = 0;
    for (let i = 0; i < v.count; i++) if (a.group[i] === code && a.hp[i] > 0) {
      feast++;
      assert.ok(v.y[i] - levels[storey(v.y[i]) - 1] < 0.4, `seed ${seed}: ${(v.y[i] - levels[storey(v.y[i]) - 1]).toFixed(2)} m up`);
    }
    assert.ok(feast > 3);
  }
});

test('nobody is shut in at the foot of the tower beside the entrance', built, async () => {
  const t = await tower(), p = t.g.s.players[0], [x, , z] = spot(1, 8.2, 21.6);
  t.put(p, [x, -33.9, z]);
  t.wait(0.3);
  assert.ok(walk(t, [spot(1, 12, 25), spot(1, 16, 34)], 8), 'he got to ' + inTower(p.position[0], p.position[2]).map((v) => v.toFixed(1)));
});

/** Until the half has come down. */
async function leaned(t: Tower) {
  crownless(t);
  t.g.s.players.forEach((p, i) => t.put(p, spot(8, 3 + i, 3)));
  for (let k = 0; k < 30 * 70 && t.g.s.counters['lean/rest'] === undefined; k++) t.step();
  assert.ok(t.g.s.counters['lean/rest'] !== undefined, 'it is over');
}

test('the tilt lets the player run and leap without a scripted tow or a cut', built, async () => {
  const t = await tower(4), { g } = t, [runs, stands, late, short] = g.s.players;
  crownless(t);
  // One will run for it, one does nothing at all, one has put the thing down on nine, and one jumps too short.
  t.put(runs, spot(8, -8, 3));
  t.put(stands, spot(8, -9, 5));
  t.put(late, spot(9, 5, -11));
  t.put(short, spot(8, -5, 9));
  t.step();
  const piece = () => g.runtime.piece('half'), hauled = new Set<number>(), fetched = new Set<number>(), slid = new Set<number>(), drawn = new Set<number>();
  // The last moment in which somebody who runs for it still gets across.
  const last = gait.on ? 7 : 11.3;
  let over = 0, hung = false, stairs = false, cuts = 0;
  for (let k = 0; k < 30 * 80 && g.s.counters['lean/rest'] === undefined; k++) {
    if (k % 15 === 0) g.s.army.hp.fill(0);
    const from = g.s.players.map((p) => [...p.position] as Vec3), age = piece();
    const events = t.step((p) => {
      // One of them goes up to the boards, and that begins it.
      if (p === runs && !age && inTower(p.position[0], p.position[2])[0] < -5.5) return { yaw: toward(p, spot(8, -4, 3)), walk: 1 };
      const goal = spot(8, 5, p === short ? 9 : 3), dash = { yaw: toward(p, goal), walk: 1, buttons: Button.sprint };
      if (p === runs && age > last && !over) return { ...dash, buttons: Button.sprint | (age > last + 1.7 && inTower(p.position[0], p.position[2])[0] > -4 && k % 8 < 2 ? Button.jump : 0) };
      // Walks off the edge without a jump.
      if (p === short && age > 9 && age < 18 && !hung) return dash;
      if (p === stands && age > 12 && inTower(p.position[0], p.position[2])[0] < 1)
        return { ...dash, buttons: Button.sprint | (k % 8 === 0 ? Button.jump : 0) };
      return {};
    });
    const course = g.world.course!, { gaze } = course.state;
    if (piece() < HANGS - 0.4) assert.ok(!gaze?.stands, 'stay with them while they cross');
    if (piece() >= HANGS + 1.7 && piece() <= HANGS + 3.6) {
      assert.ok(gaze?.on === 'half' && gaze.stands, 'follow it until it strikes');
      assert.equal(g.s.objective?.target, null, 'no more steps towards the edge');
      const eye = gaze.stands, hit = toWorld(course.pose(course.piece('half')), gaze.at);
      // Check the line past the standing floors. The middle itself sinks into the street.
      const d = hit.map((v, i) => v - eye[i]), length = Math.hypot(...d);
      g.world.ray(...eye, d[0] / length, d[1] / length, d[2] / length, length);
      assert.ok(g.world.distance >= length * 0.8, 'the standing tower hides the fall at ' + piece());
    }
    if (age > 0) cuts += events.filter((e) => e.type === 'moved' || e.type === 'brought').length;
    if (g.s.players.some((p) => p.stunt?.kind === 'swept')) g.s.players.forEach((p) => p.stunt?.kind === 'swept' && drawn.add(p.id));
    if (g.s.players.some((p) => p.stunt?.kind === 'skid')) g.s.players.forEach((p) => p.stunt?.kind === 'skid' && slid.add(p.id));
    hung ||= short.stunt?.kind === 'hang' || short.stunt?.kind === 'held';
    g.s.players.forEach((p, i) => { if (Math.hypot(...p.position.map((v, n) => v - from[i][n])) > (age > 0 ? 1.3 : 2.5)) (age > 0 ? hauled : fetched).add(p.id); });
    if (!over && age > last - 0.3 && !riding(g, runs) && floorOf(runs) === 8 && !runs.stunt && inTower(runs.position[0], runs.position[2])[0] > -1) over = age;
    if (age > 26) for (const p of g.s.players) assert.ok(!riding(g, p), `player ${p.id} goes down with it`);
    if (age === 0) stairs ||= g.s.players.some((p) => floorOf(p) < 8);
    assert.ok(!events.some((e) => e.type === 'mission' && e.phase === 'restore'));
  }
  assert.ok(!g.world.course!.state.gaze?.stands, 'the view comes back when the act ends');
  assert.ok(!stairs, 'no way past it before');
  assert.ok(over > last - 0.3 && over < 19.2, 'he got across on his own legs, at ' + over.toFixed(1));
  assert.ok(fetched.has(late.id), 'who was not there is fetched before it begins');
  assert.deepEqual([...hauled], [], 'and from then on nobody is where he was not a tick before');
  assert.deepEqual([...drawn], [], 'no player is dragged across the slope');
  assert.equal(cuts, 0, 'and not one black picture');
  assert.ok(slid.has(stands.id), 'who does nothing slides');
  assert.ok(hung || floorOf(short) >= 7, 'whoever walks off without a jump hangs from the lip or lands one floor down, he is on ' + floorOf(short));
  for (const p of g.s.players) assert.ok(p.health > 0 && p.stance !== 'downed' && floorOf(p) >= 6, `player ${p.id}: ${p.health} on ${floorOf(p)}`);
  assert.ok(g.world.course!.state.gone.includes(g.world.course!.piece('half')));
});

test("1 on the torn edge when the half is down: nobody's hold is taken from him, and nobody falls to the street", built, async () => { await tornEdge(1, 5, 0); });
// Four of them, over 24 games: top-down-edge.test.ts.

test('three come through the boards and one goes down with his desk; the man behind them hangs from the edge, and whoever walks back is stopped by it', built, async () => {
  const t = await tower(1), { g } = t, p = g.s.players[0], n = g.s.counters, a = g.s.army, mason = () => g.s.people.find((q) => q.id === 'mason');
  crownless(t);
  t.put(p, spot(8, -5.6, 3.8));
  let back = 0, hangs = 0, seen = 0, desk = 0, cuts = 0, furthest = 9;
  for (let k = 0; k < 30 * 80 && n['lean/rest'] === undefined; k++) {
    p.health = 100;
    const x = inTower(p.position[0], p.position[2])[0], age = g.runtime.piece('half'), across = n['lean/back'] !== undefined;
    const events = t.step(() => {
      if (age > 11.4 && !across) return { yaw: toward(p, spot(8, 5, 3)), walk: 1, buttons: Button.sprint | (x > -4.4 && k % 8 < 2 ? Button.jump : 0) };
      // Two seconds to look round, then straight back to where he came from.
      if (across && k > back + 75) return { yaw: toward(p, spot(8, -6, 2.4)), walk: 1 };
      return { yaw: toward(p, spot(8, 2, 4)) };
    });
    if (across) back ||= k;
    if (age > 0) cuts += events.filter((e) => e.type === 'moved' || e.type === 'brought').length;
    if (age > 4.2 && age < 5) seen = Math.max(seen, [0, 1, 2].filter((m) => Array.from({ length: a.view.count }, (_, i) => i).some((i) => a.groups[a.group[i]] === 'breach' + m && a.hp[i] > 0)).length);
    if (n['breach/down'] !== undefined) desk ||= age;
    if (mason()?.hang) hangs ||= age;
    if (back && k > back + 90) furthest = Math.min(furthest, inTower(p.position[0], p.position[2])[0]);
  }
  assert.equal(seen, 3);
  assert.ok(desk > 7.9 && desk < 14, 'he and the desk are in the windows after ' + desk.toFixed(1));
  assert.ok(hangs > 7.9 && hangs < 9);
  assert.ok(n['mason/up'] !== undefined && !mason()?.hang, 'nobody helps him, and he gets up all the same');
  assert.ok(back && furthest > HALF.crack, 'he comes as far as ' + furthest.toFixed(2));
  assert.equal(cuts, 0);
});

test('a stage takes nothing from the house next door, however old the tower in the city is', built, async () => {
  const { drop } = await import('../../content/missions/09-top-down/tower.ts');
  const t = await tower(), { g } = t, w = g.world, base = w.panelBase(building)!, count = w.boxes.filter((q) => q.b === building).length, next = Array.from({ length: 80 }, (_, k) => count + k), up = () => next.filter((id) => w.hp[base + id] > 0).length;
  t.step();
  const was = up();
  assert.ok(was > 20, 'there is a house behind the last number');
  drop(g.runtime as never, next);
  assert.equal(up(), was);
});

test('whoever begins the game in this act and is quick does not see the half jump back up', built, async () => {
  const { lean } = await import('../../content/missions/09-top-down/lean.ts'), t = await tower(1), { g } = t, n = g.s.counters, { starts } = g.world.course!.state, half = g.world.course!.piece('half');
  crownless(t);
  t.step();
  // Everything is done after 40 seconds of the game, and it has hung so long that it goes whether anybody looks or not.
  g.s.time = 1200;
  for (const id of ['go', 'start', 'swap', 'split', 'second', 'desks', 'last', 'back', 'groans', 'ready']) n['lean/' + id] = 100;
  for (const id of ['mason/there', 'mason/looks', 'mason/hangs', 'mason/up', 'breach/there', 'breach/down']) n[id] = 200;
  n['lean/turned'] = 300;
  starts[half] = 60;
  g.world.course!.now = g.s.time;
  t.put(g.s.players[0], spot(8, 3, 4));
  g.s.players[0].stance = 'stand';
  g.s.players[0].velocity = [0, 0, 0];
  lean(g.runtime as never);
  assert.ok(n['lean/seen'] !== undefined, 'it is ready to go');
  assert.ok(starts[half] >= 1 && g.runtime.piece('half') > 25, 'and it still hangs: ' + g.runtime.piece('half'));
});

test('wherever somebody hangs from the torn edge, there is room to be pulled up', built, async () => {
  const t = await tower(1), { g } = t, tight: string[] = [];
  await leaned(t);
  // What was bent up along it breaks off with the half.
  for (let k = 0; k < 40; k++) t.step();
  for (const e of course.edges!.filter((e) => LIPS.includes(e.id))) {
    const length = Math.hypot(e.b[0] - e.a[0], e.b[2] - e.a[2]), [ox, oz] = e.out;
    const at = (u: number, d: number): Vec3 => { const k = u / length; return [e.a[0] + (e.b[0] - e.a[0]) * k - d * ox, e.a[1] + 0.02, e.a[2] + (e.b[2] - e.a[2]) * k - d * oz]; };
    const free: number[] = [];
    for (let u = 0.25; u <= length - 0.25; u += 0.05) if (!g.world.blocked(...at(u, 0.5), 0.31, 1.29)) free.push(u);
    // The engine leads him along to the nearest free place. That has to be near, and has to have a floor.
    for (let u = 0; u <= length; u += 0.1) {
      const to = free.reduce((a, b) => (Math.abs(b - u) < Math.abs(a - u) ? b : a), Infinity), [x, y, z] = at(to, 0.5);
      if (Math.abs(to - u) > 1.6 || [0, 0.1].every((d) => Math.abs(g.world.groundHeight(x + d, z + d, y + 0.4) - y) > 0.3)) tight.push(`${e.id} ${u.toFixed(1)} to ${to.toFixed(1)}`);
    }
  }
  assert.deepEqual(tight, []);
});

test('from the roof to nine and back without either of the stairs', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0];
  g.s.army.hp.fill(0);
  for (const { level, foot, height, to: [dx, dy] } of holes) {
    const [x, y] = inTower(foot[0], foot[2]), on = spot(level, x + 6 * dx, y + 6 * dy);
    t.put(p, spot(level, x - 1.8 * dx, y - 1.8 * dy));
    // He climbs the way he came, and steps off ahead.
    for (let k = 0; k < 30 * 9 && p.position[1] < foot[1] + height - 0.3; k++) t.step(() => ({ yaw: toward(p, p.motion?.action === 'ladder' ? on : foot), walk: 1 }));
    t.wait(1, () => ({ yaw: toward(p, on), walk: 0.6 }));
    assert.equal(floorOf(p), level + 1, `up from ${level}: ${p.position[1].toFixed(1)} at ${inTower(p.position[0], p.position[2]).map((v) => v.toFixed(1))}`);
    // And down through the hole, which nobody is hurt by.
    t.put(p, spot(level + 1, x - 1.4 * dx, y - 1.4 * dy, 0.1));
    t.wait(2);
    assert.equal(floorOf(p), level);
    assert.equal(p.health, 100);
  }
});

test('the beam along the edge of the roof stops feet and bullets', built, async (t) => {
  const { g } = await tower(), w = g.world;
  // A city that was compiled before the beam had a body has 1842 panels in the tower.
  if (w.boxes.filter((b, i) => b.b === building && b.owner === i).length < 1906) return t.skip('the tower has to be compiled again: hero.ts build jc-kellam');
  for (const [x, y, dx, dy] of [[-6.3, 14.9, 0, 1], [-10, -18.5, 0, -1], [13.7, 3, 1, 0], [-19.7, -5, -1, 0]]) {
    const from = spot(12, x, y, 0.6), to = spot(12, x + dx, y + dy, 0.6);
    assert.ok(w.ray(...from, to[0] - from[0], 0, to[2] - from[2], 2) >= 0, `a shot through the edge at ${x}, ${y}`);
    const on = spot(12, x + 0.83 * dx, y + 0.83 * dy);
    assert.ok(Math.abs(w.groundHeight(on[0], on[2], on[1] + 1.1) - on[1] - 0.92) < 0.03, `a cup stands on it at ${x}, ${y}`);
  }
});

test('there is a way up onto everything that stands on the roof', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0];
  g.s.army.hp.fill(0);
  for (const { id, foot, height, to: [dx, dy] } of lookouts) {
    const [x, y] = inTower(foot[0], foot[2]), on = spot(12, x + 6 * dx, y + 6 * dy);
    t.put(p, spot(12, x - 1.2 * dx, y - 1.2 * dy));
    for (let k = 0; k < 30 * 6 && p.position[1] < foot[1] + height - 0.3; k++) t.step(() => ({ yaw: toward(p, on), walk: 1 }));
    t.wait(0.7, () => ({ yaw: toward(p, on), walk: 0.6 }));
    assert.ok(p.position[1] > foot[1] + height - 0.35, `${id}: ${(p.position[1] - foot[1]).toFixed(2)} of ${height}`);
  }
});

test('the nets carry somebody down from eight, and into the hospital', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0];
  await leaned(t);
  t.put(p, spot(8, 8.6, 6.8));
  t.wait(0.3);
  const yaw = toward(p, spot(8, 20, 6.8));
  for (let k = 0; k < 30 * 20 && !(floorOf(p) === 3 && !p.stunt); k++) t.step(() => ({ yaw, walk: 1 }));
  assert.equal(floorOf(p), 3, 'he is at ' + inTower(p.position[0], p.position[2]) + ' ' + p.position[1]);
  assert.ok(p.health > 0);
  t.wait(20);
  assert.equal(t.act(), 'ward');
});

/** Takes a roll on five and hangs it from this window, with nothing but the use button. */
function hang(t: Tower, side: Side, level: number) {
  const { g } = t, p = g.s.players[0], use = () => ({ buttons: Button.use });
  // A step before the middle table, wherever that stands: it has moved off the way of the bales.
  t.put(p, spot(5, SEWN[1][0], SEWN[1][1] - 1.2));
  t.wait(0.4);
  t.wait(1, use);
  assert.ok(t.heard.includes('cloth/taken'), 'he has a roll');
  const options = WINDOWS.filter((w) => w.side === side && w.level === level), w = options[Math.floor(options.length / 2)];
  const inside: Vec3 = side === 'front' ? spot(level, w.x, 10.6) : spot(level, 9.4, w.y);
  t.put(p, inside);
  t.wait(0.4);
  t.wait(1.6, use);
  assert.ok(t.heard.includes('cloth/' + side), 'it hangs over ' + side);
  t.put(p, spot(level, -8, 2));
}
test('nobody hangs red over the bridge: those who stand on it lower their crossbows later', built, async () => {
  const t = await tower(), { g } = t, w = WINDOWS.find((q) => q.side === 'bridge' && q.level === 5)!, p = g.s.players[0];
  g.s.counters['cloth/' + p.id] = g.s.time;
  t.put(p, spot(5, 9.4, w.y));
  t.wait(0.5);
  assert.ok(!g.s.props.find((q) => q.id === 'hang')!.active);
  t.put(p, spot(5, 9.4, WINDOWS.find((q) => q.side === 'nets' && q.level === 5)!.y + 2.45));
  t.wait(0.5);
  assert.ok(g.s.props.find((q) => q.id === 'hang')!.active);
});
const groups: Record<'front' | 'nets', string> = { front: 'front', nets: 'climbers' };
for (const [side, level] of [['front', 6], ['nets', 5]] as const)
  test('red over the ' + side, built, async () => {
    const t = await tower(), { g } = t;
    t.put(g.s.players[0], spot(5, -8, 2));
    // Long enough for somebody to be on the nets.
    t.wait(side === 'nets' ? 9 : 1);
    const before = t.men(groups[side]);
    assert.ok(before > 0, 'somebody is there');
    hang(t, side, level);
    const hung = g.s.counters['cloth/hung'];
    t.wait(10);
    assert.ok(t.heard.includes('cloth/took/' + side));
    const at = ['horn', 'l0', 'l1', 'l2'].map((k) => (g.s.counters['cloth/' + k] - hung) / 30);
    [1.5, 5, 6, 7].forEach((s, i) => assert.ok(Math.abs(at[i] - s) < 0.1, 'stone at ' + at));
    assert.equal(t.men(groups[side]), 0, 'nobody of them stays');
    assert.ok(g.s.players[0].health > 0);
    if (side === 'nets') {
      t.wait(30);
      assert.equal(t.men('climbers'), 0, 'nobody climbs any more');
    }
    if (side === 'front') assert.ok(g.runtime.piece('heap') > 0, 'rubble where the canopy was');
  });

test('whoever runs straight on after the opening is stopped by the railing', built, async () => {
  const t = await tower(), p = t.g.s.players[0];
  t.wait(8, () => ({ yaw: M.yaw, walk: 1, buttons: Button.sprint }));
  assert.ok(p.health > 0 && floorOf(p) === 12, p.stance + ' on ' + floorOf(p));
});

test('a fall from the roof kills, but not somebody nothing can hurt, and no act begins with a dead man', built, async () => {
  for (const health of [100, 1e9]) {
    const t = await tower(), { g } = t, p = g.s.players[0];
    t.wait(0.5);
    p.health = health;
    t.put(p, spot(12, -3, 20));
    let restarts = 0, last = g.s.time, dead = false;
    for (let k = 0; k < 30 * 12; k++) {
      t.step(undefined, false);
      if (g.s.time < last) restarts++;
      last = g.s.time;
      dead ||= p.stance === 'dead' || p.stance === 'downed';
      assert.ok(!(g.s.players[0].stance === 'dead' && g.s.players[0].health > 0), 'dead with health left');
    }
    assert.equal(dead, health === 100);
    assert.ok(restarts <= 1, restarts + ' restarts');
  }
});

test('whoever stands still gets a stone beside him, and nothing worse', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0];
  g.s.army.hp.fill(0);
  t.put(p, spot(9, 6, 3));
  for (let k = 0; k < 30 * 43; k++) {
    t.step(undefined, false);
    if (k % 30 === 0) g.s.army.hp.fill(0);
  }
  assert.ok(t.heard.includes('stone/beside'));
  assert.equal(p.health, 100);
});

test('nobody fights in the hospital until a player does', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0], a = g.s.army;
  // Everybody else is out of it.
  g.runtime.act({ goto: 'ward' } as never);
  t.put(p, spot(3, -9, 2));
  const beds = () => { let up = 0; for (let i = 0; i < a.view.count; i++) if (a.groups[a.group[i]] === 'wounded' && a.hp[i] > 0 && !a.view.pose[i]) up++; return up; };
  t.wait(15);
  assert.equal(beds(), 0);
  t.wait(0.5, () => ({ buttons: Button.fire }));
  t.wait(1);
  assert.ok(t.heard.includes('ward/shot'));
  assert.ok(beds() > 0 && beds() <= 2, beds() + ' got up');
});

test('no camera of the two scenes stands in a wall or looks at one right in front of it', built, async () => {
  const { above, down } = await import('../../src/client/stage/film/scenes/top-down.ts'), { g } = await tower(), w = g.world;
  for (const scene of [above, down]) {
    const { origin, yaw } = scene.place as { origin: Vec3; yaw: number }, c = Math.cos(yaw), s = Math.sin(yaw);
    const out = ([x, y, z]: Vec3): Vec3 => [origin[0] + x * c + z * s, origin[1] + y, origin[2] - x * s + z * c];
    assert.ok(scene.shots.length > 0);
    scene.shots.forEach((shot, i) => {
      for (const k of [0, shot.eye.length - 1]) {
        const eye = out(shot.eye[k][1] as Vec3), look = out(shot.look[Math.min(k, shot.look.length - 1)][1] as Vec3), d = look.map((v, j) => v - eye[j]), far = Math.hypot(...d), [x, y, z] = d.map((v) => v / far);
        assert.ok(eye[1] > w.groundHeight(eye[0], eye[2], eye[1] + 0.2) + 0.15, `shot ${i} above the floor`);
        const free = w.ray(...eye, x, y, z, far) < 0 ? far : w.distance;
        assert.ok(free > Math.min(far, 1.5) - 0.05, `shot ${i} sees ${free.toFixed(1)} m`);
      }
    });
  }
});
