import test from 'node:test';
import assert from 'node:assert/strict';
import mission from '../../content/missions/09-top-down/index.ts';
import { stages } from '../../content/missions/09-top-down/stages.ts';
import { AWAY, building, clearance, floorOf, inTower, levels, OPEN, spot, storey, WINDOWS, type Side } from '../../content/missions/09-top-down/places.ts';
import { Button } from '../../src/shared/types.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { built, fellUnder, flat, M, member, tower, toward, walk, type Tower } from './tower.ts';

test('text is rare: four words at most for a goal, no clocks, no old steps', () => {
  assert.deepEqual(M.objectives, []);
  assert.deepEqual(M.acts!.map((a) => a.id), ['roof', 'knocking', 'cloth', 'out', 'look']);
  for (const a of M.acts!) assert.ok(!a.goal || a.goal.split(' ').length <= 4, a.goal);
  assert.equal(M.clock, undefined);
});

test('what is open from the start is where the mission thinks it is', built, async () => {
  const { g } = await tower(), base = g.world.panelBase(building)!;
  const kinds = OPEN.map((id) => { const { panel } = g.world.boxes[base + id]; return panel.kind + storey(panel.center[1] - panel.half[1]); });
  assert.deepEqual(kinds, ['window1', 'wall4', 'window4', 'wall6', 'window6', 'wall8', 'window8', 'floor6', 'floor7', 'floor10', 'partition1', 'partition1', 'partition1']);
  assert.ok(OPEN.every((id) => g.world.hp[base + id] <= 0));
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
  // Nobody with a sword up there: a wound now would be the tower's.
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

test('nobody is shut in at the foot of the tower beside the entrance', built, async () => {
  const t = await tower(), p = t.g.s.players[0], [x, , z] = spot(1, 8.2, 21.6);
  t.put(p, [x, -33.9, z]);
  t.wait(0.3);
  assert.ok(walk(t, [spot(1, 12, 25), spot(1, 16, 34)], 8), 'he got to ' + inTower(p.position[0], p.position[2]).map((v) => v.toFixed(1)));
});

test('the nets carry somebody down from eight, and he counts as out', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0];
  t.put(p, spot(8, 8.6, 6.8));
  t.wait(0.3);
  const yaw = toward(p, spot(8, 20, 6.8));
  for (let k = 0; k < 30 * 20 && !(floorOf(p) === 3 && !p.stunt); k++) t.step(() => ({ yaw, walk: 1 }));
  assert.equal(floorOf(p), 3, 'he is at ' + inTower(p.position[0], p.position[2]) + ' ' + p.position[1]);
  assert.ok(p.health > 0);
  t.wait(1);
  assert.equal(t.act(), 'out');
});

/** Takes a roll on five and hangs it from this window, with nothing but the use button. */
function hang(t: Tower, side: Side, level: number) {
  const { g } = t, p = g.s.players[0], use = () => ({ buttons: Button.use });
  t.put(p, spot(5, 1.4, 2.2));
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
const groups: Record<Side, string> = { front: 'front', nets: 'climbers', bridge: 'bridge' };
for (const [side, level] of [['front', 6], ['nets', 5], ['bridge', 4]] as const)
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
