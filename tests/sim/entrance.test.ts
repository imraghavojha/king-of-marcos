// docs/CONTACT.md, rule 6: nobody comes out of nothing or goes into nothing before a player's eyes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Mission } from '../../src/sim/index.ts';
import { hidden, pictured } from '../../src/sim/director.ts';
import { unseenNear, watched } from '../../src/sim/entrance.ts';
import { muster } from '../../src/sim/population.ts';
import { polygon } from '../../src/sim/region.ts';
import type { Panel } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

/** A street from south to north, houses on both sides with alleys between them. He stands at its south end and looks north (yaw 0). */
const panels: Panel[] = [];
for (const x of [-13, 13]) for (const z of [-60, -30, 0, 30, 60])
  for (const [dx, dz, hx, hz] of [[0, -7, 7, 0.1], [0, 7, 7, 0.1], [-7, 0, 0.1, 7], [7, 0, 0.1, 7]]) panels.push(wall([x + dx, 1.5, z + dz], [hx, 1.5, hz], { health: 1e9 }));
const areas: Mission['areas'] = { town: polygon([[-60, -85], [60, -85], [60, 85], [-60, 85]], 1.5, 3), gate: { center: [0, 0, -80], radius: 4 } };
function street(players = 1) {
  const g = new Game(config(3, players), { mission: arena({ start: [0, 0, 60], areas, acts: [{ id: 'street', region: ['town'], beacon: 'gate', population: [], pressure: { limit: 0 }, done: () => false }] }), buildings: [building(...panels)], capacity: 200 });
  g.runtime.act({ director: false });
  for (let t = 0; t < 40; t++) tick(g);
  return g;
}
const tick = (g: Game) => { g.s.players.forEach((p, i) => { p.health = 100; p.position = [i * 1.5, 0, 60]; p.yaw = 0; g.s.kit[i].frame.yaw = 0; }); g.tick(); };
const at = (g: Game, i: number): Vec3 => { const v = g.s.army.view; return [v.x[i], v.y[i], v.z[i]]; };

test('whoever is brought in to fight in the middle of his picture starts beyond the neighbourhood under cover, and comes', () => {
  for (const players of [1, 4]) {
    const g = street(players);
    assert.ok(watched(g, 0, 0, 30), 'the street is in the picture');
    // The street has people of its own.
    const v = g.s.army.view, f = v.count, five = [f, f + 1, f + 2, f + 3, f + 4];
    g.runtime.act({ spawn: { unit: 'levy', at: [0, 0, 30], count: 5, fixed: true } });
    assert.equal(v.count, f + 5);
    for (const i of five) {
      assert.ok(!watched(g, ...at(g, i)), `man ${i} appears before him at ${at(g, i)}`);
      assert.ok(Math.hypot(v.x[i], v.z[i] - 60) > 80, `man ${i} starts too close: ${at(g, i)}`);
      for (let j = f; j < i; j++) assert.ok(Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) > 0.5, 'not inside each other');
    }
    let came = 0;
    for (let t = 0; t < 1500 && !came; t++) { tick(g); for (const i of five) if (Math.hypot(v.x[i], v.z[i] - 60) < 15) came++; }
    assert.ok(came, 'he comes to the fight');
  }
});
test('whoever is taken away before his eyes runs off, counts no longer, never vanishes in sight, and keeps his identity on the street', () => {
  const g = street(), v = g.s.army.view, a = g.s.army, f = v.count, four = [f, f + 1, f + 2, f + 3];
  g.runtime.act({ spawn: { unit: 'levy', at: [0, 0, 36], count: 4, fixed: true, pose: 'guard', group: 'post' } });
  for (let t = 0; t < 5; t++) tick(g);
  for (const i of four) assert.ok(watched(g, ...at(g, i)), 'he stands in the picture');
  for (const i of four) assert.ok(g.runtime.retire(v.id[i]));
  for (const i of four) assert.ok(a.hp[i] > 0, `man ${i} vanished in sight, on the spot`);
  assert.equal(g.runtime.alive('post'), 0, 'for the mission he is gone at once');
  let was: Vec3[] = four.map((i) => at(g, i)), there = 4, t = 0;
  for (; t < 900 && there; t++) {
    const seen = four.map((i) => a.hp[i] > 0 && watched(g, ...at(g, i)));
    tick(g);
    there = 0;
    for (const [k, i] of four.entries()) {
      if (a.hp[i] > 0) there++;
      const now = at(g, i);
      assert.ok(Math.hypot(now[0] - was[k][0], now[2] - was[k][2]) < 0.4, 'he runs, he does not jump');
      if (seen[k] && !(a.hp[i] > 0)) assert.ok(!watched(g, ...now) || !g.s.players.some((p) => pictured(g, p, ...now)), `man ${i} vanished in sight at ${now}`);
      was[k] = now;
    }
  }
  assert.equal(there, four.length);
  assert.ok(four.every((i) => Math.hypot(v.x[i], v.z[i]-60) > 75), "they actually run away");
});
test('ten riders who leave in one tick from ten places: everybody gets a way, not only the first three', () => {
  const g = street(), v = g.s.army.view, a = g.s.army, f = v.count, all = [...Array(10).keys()].map((k) => f + k);
  // Without one he runs straight away from the players, and stands before the first rail for good (04, the bowl).
  all.forEach((_, k) => g.runtime.act({ spawn: { unit: 'cavalry', at: [k % 2 ? 3 : -3, 0, 40 - 9 * k], fixed: true, pose: 'guard', group: 'post' + k } }));
  for (let t = 0; t < 5; t++) tick(g);
  for (const i of all) assert.ok(g.runtime.retire(v.id[i]));
  for (let t = 0; t < 40; t++) tick(g);
  assert.deepEqual(all.filter((i) => a.hp[i] > 0 && a.exiting[i] === 1 && !a.herd[i]).map((i) => at(g, i)), [], 'sent off without a way');
});
test('turning away does not erase somebody who cannot get away', () => {
  const g = street(), a = g.s.army, v = a.view, i = v.count;
  g.runtime.act({ spawn: { unit: 'levy', at: [0, 0, 36], fixed: true, pose: 'guard', group: 'post' } });
  for (let t = 0; t < 5; t++) tick(g);
  g.runtime.retire(v.id[i]);
  assert.ok(a.hp[i] > 0, 'he runs first');
  // He is held where he is, eight metres behind the player, who looks the other way.
  let t = 0;
  for (; t < 300 && a.hp[i] > 0; t++) { [v.x[i], v.y[i], v.z[i]] = t < 40 ? [0, 0, 40] : [0, 0, 68]; tick(g); if (t === 45) assert.ok(a.hp[i] > 0 && watched(g, 0, 0, 68), 'the strict rule would keep him'); }
  assert.equal(t, 300);
  assert.ok(a.hp[i] > 0);
});
test('whoever cannot get away and stands nearly beside a player stays: the lens that trails behind him in a dive still shows him', () => {
  const g = street(), a = g.s.army, v = a.view, i = v.count;
  g.runtime.act({ spawn: { unit: 'levy', at: [0, 0, 36], fixed: true, pose: 'guard', group: 'post' } });
  for (let t = 0; t < 5; t++) tick(g);
  g.runtime.retire(v.id[i]);
  // 75 degrees beside him and nearly six metres away. In mission 6 nineteen men went in one step there while four players dived past them.
  const hold = (steps: number, at: Vec3) => { for (let t = 0; t < steps && a.hp[i] > 0; t++) { [v.x[i], v.y[i], v.z[i]] = at; tick(g); } };
  hold(150, [5.5, 0, 58.5]);
  assert.ok(a.hp[i] > 0, 'he vanished beside the player');
  // 112 degrees: farther round than his shoulder, and at five metres still at the edge of the picture.
  hold(150, [5.5, 0, 62.2]);
  assert.ok(a.hp[i] > 0, 'he vanished a little behind the player');
  hold(12, [0, 0, 68]);
  assert.ok(a.hp[i] > 0, 'still there behind him');
});
test('whoever cannot get away stays while the lens may still be coming round after a fast turn', () => {
  const g = street(), a = g.s.army, v = a.view, i = v.count;
  g.runtime.act({ spawn: { unit: 'levy', at: [0, 0, 36], fixed: true, pose: 'guard', group: 'post' } });
  for (let t = 0; t < 5; t++) tick(g);
  g.runtime.retire(v.id[i]);
  const hold = (steps: number, at: Vec3) => { for (let t = 0; t < steps && a.hp[i] > 0; t++) { [v.x[i], v.y[i], v.z[i]] = at; tick(g); } };
  // 135 degrees beside him, six and a half metres away: 100 degrees beside a lens that is 34 degrees late. In mission 6 five men went in one step so.
  hold(150, [4.6, 0, 64.6]);
  assert.ok(a.hp[i] > 0, 'he vanished while the lens was coming round');
  hold(12, [0, 0, 68]);
  assert.ok(a.hp[i] > 0, 'still there straight behind him');
});
test('a squad whose first man runs off still hears its name, while he runs and afterwards', () => {
  const g = street(), a = g.s.army, v = a.view, f = v.count, post = () => a.groups.indexOf('post');
  g.runtime.act({ spawn: { unit: 'levy', at: [0, 0, 36], count: 3, fixed: true, pose: 'guard', wakes: 'hurt', group: 'post' } });
  for (let t = 0; t < 5; t++) tick(g);
  assert.ok(g.s.acts.squads.some((q) => q.first === f && q.count === 3), 'they are a squad');
  g.runtime.retire(v.id[f]);
  assert.ok(a.hp[f] > 0 && a.group[f] !== post(), 'the first one is on his way');
  const hears = (when: string) => { a.hp[f + 1] = 1; g.runtime.act({ group: 'post', pose: 'resume' }); assert.equal(a.hp[f + 1], a.max[f + 1], when); };
  hears('while he runs');
  for (let t = 0; t < 900 && a.hp[f] > 0; t++) tick(g);
  assert.ok(a.hp[f] > 0);
  const id = v.id[f], look = v.look[f], health = a.hp[f] = 7;
  for (let t = 0; t < 915; t++) {
    [v.x[f], v.y[f], v.z[f]] = [40, 0, -78];
    tick(g);
    if (t < 885) assert.ok(!a.away.includes(f), 'less than 30 seconds away');
  }
  assert.ok(a.away.includes(f));
  hears('when he is away');
  // Turn back towards him after closing the distance.
  [v.x[f], v.y[f], v.z[f]] = [40, 0, -42];
  for (let t = 0; t < 6; t++) tick(g);
  assert.ok(!a.away.includes(f));
  assert.deepEqual([v.id[f], v.look[f], a.hp[f]], [id, look, health]);
  assert.equal(v.pose[f], 7, 'he resumes the retreat');
});
test('a man of the stage goes on in his place: then he is gone at once', () => {
  const g = street(), a = g.s.army, i = a.view.count;
  g.runtime.act({ spawn: { unit: 'levy', at: [0, 0, 36], fixed: true, pose: 'guard' } });
  g.runtime.retire(a.view.id[i], true);
  assert.equal(a.hp[i], 0);
});
test('his picture is taken from behind him and over his right shoulder: what a post before him hides from his eyes it may show', () => {
  // Two metres wide, half a metre before his nose. The lens stands three metres behind him and sees past its edge.
  const g = new Game(config(), { mission: arena({ start: [0, 0, 0] }), buildings: [building(wall([0, 1.5, -0.5], [1.1, 1.5, 0.09]))] });
  g.tick();
  g.s.players[0].yaw = 0;
  assert.equal(hidden(g, 5.5, 0, -26), false, 'the lens looks past it');
  assert.equal(hidden(g, 0, 0, -26), true, 'and not through it');
  // The same line, three times as far: 80 m away a man is a dot, and a group need not wait there until he turns round.
  assert.ok(pictured(g, g.s.players[0], 16.5, 0, -78), 'the lens looks past it there too');
  assert.equal(hidden(g, 16.5, 0, -78), true, 'but nobody waits for that');
});
test('the lens looks through a window, but not through the wall behind it', () => {
  const pane = wall([0, 1.5, -3], [6, 1.5, 0.03], { kind: 'window', surface: 'glass' }), behind = wall([0, 1.5, -6], [6, 1.5, 0.09]);
  const seen = (...panels: ReturnType<typeof wall>[]) => { const g = new Game(config(), { mission: arena({ start: [0, 0, 0] }), buildings: [building(...panels)] }); g.tick(); g.s.players[0].yaw = 0; return pictured(g, g.s.players[0], 0, 0, -26); };
  assert.equal(seen(pane), true, 'a window hides nobody');
  assert.equal(seen(pane, behind), false, 'the wall behind it does');
});
test('a mission that brings somebody in itself is told the nearest place nobody sees', () => {
  const g = street(), p = unseenNear(g, [0, 0, 30]);
  assert.ok(p && !watched(g, ...p) && Math.hypot(p[0], p[2] - 30) < 50, `${p}`);
  assert.deepEqual(unseenNear(g, [50, 0, -40]), [50, 0, -40]);
});
// Low and narrow, so that a man could step off: from a high or a wide one the land knows no way down, and he would stay for that reason alone.
test('the crew of a tower that moves stays on its tower, however well it is seen', () => {
  const course = { pieces: [{ id: 'tower', at: [0, 0, 30] as Vec3, blocks: [{ at: [0, 0.6, 0] as Vec3, half: [0.6, 0.6, 0.6] as Vec3 }], keys: [{ t: 5, move: [0, 0, 4] as Vec3 }] }] };
  const g = new Game(config(3), { mission: arena({ start: [0, 0, 60], areas, course, acts: [{ id: 'street', region: ['town'], beacon: 'gate', population: [], pressure: { limit: 0 }, done: () => false }] }), buildings: [building(...panels)], capacity: 200 });
  g.runtime.act({ director: false });
  for (let t = 0; t < 40; t++) tick(g);
  const v = g.s.army.view, i = v.count;
  assert.ok(watched(g, 0, 1.2, 30), 'the tower is in the picture');
  g.runtime.act({ spawn: { unit: 'levy', at: [0, 1.25, 30], fixed: true, group: 'crew' } });
  assert.equal(v.count, i + 1);
  assert.ok(Math.hypot(v.x[i], v.z[i] - 30) < 0.7 && v.y[i] > 1, `${at(g, i)}`);
});
test('a gate that has come down is no way out: they take another one, and nobody runs into it', () => {
  const gate = (id: string, x: number) => ({ id, at: [x, 0, 45] as Vec3, blocks: [{ at: [0, 1.5, 0] as Vec3, half: [0.3, 1.5, 8.3] as Vec3 }], keys: [{ t: 5, move: [0, 0, 0] as Vec3 }] });
  const g = new Game(config(3), { mission: arena({ start: [0, 0, 60], areas, course: { pieces: [gate('west', -8), gate('east', 8)] }, acts: [{ id: 'street', region: ['town'], beacon: 'gate', population: [], pressure: { limit: 0 }, done: () => false }] }), buildings: [building(...panels)], capacity: 200 });
  g.runtime.act({ director: false });
  for (let t = 0; t < 40; t++) tick(g);
  const v = g.s.army.view, a = g.s.army, f = v.count, six = [0, 1, 2, 3, 4, 5].map((k) => f + k);
  g.runtime.act({ spawn: { unit: 'levy', at: [0, 0, 42], count: 6, fixed: true, pose: 'guard', group: 'post' } });
  for (let t = 0; t < 5; t++) tick(g);
  for (const i of six) g.runtime.retire(v.id[i]);
  assert.ok(six.every((i) => a.hp[i] > 0), 'none of them is gone on the spot');
  let t = 0;
  for (; t < 900 && six.some((i) => a.hp[i] > 0); t++) {
    tick(g);
    for (const i of six) if (a.hp[i] > 0) assert.ok(g.world.course!.overlap(v.x[i], v.y[i], v.z[i], 0.2, 1.6) <= 0.03, `man ${i} stands in the gate at ${at(g, i)}`);
  }
  assert.ok(six.every((i) => a.hp[i] > 0 && Math.hypot(v.x[i], v.z[i]-60) > 70), 'all of them have found another way');
});
test('who is brought in at an edge, over nothing, stays there: he has a way of his own', () => {
  const g = street(), v = g.s.army.view, i = v.count;
  g.runtime.act({ spawn: { unit: 'levy', at: [0, 1.4, 30], fixed: true, group: 'climbs' } });
  assert.equal(v.count, i + 1);
  assert.ok(watched(g, 0, 1.4, 30), 'one sees him there');
  assert.ok(Math.hypot(v.x[i], v.z[i] - 30) < 2, `${at(g, i)}`);
});

test('a different game and an abandoned timeline cannot change where a reinforcement appears', () => {
  const g = street(), other = street(), checkpoint = g.save();
  const ask = (game: Game, z: number) => unseenNear(game, [0, 0, z]);
  const spawn = (z: number) => {
    const i = g.s.army.view.count;
    g.runtime.act({ spawn: { unit: 'levy', at: [0, 0, z], fixed: true } });
    return at(g, i);
  };
  const first = spawn(30);
  assert.equal(watched(g, ...first), false);
  g.restore(checkpoint);
  for (const z of [40, 20, 10]) ask(g, z);
  assert.equal(ask(g, 30), undefined, 'the old result was discarded on restore');
  // The three searches for this tick have been spent, regardless of another game.
  assert.ok(ask(other, 30));
  assert.equal(ask(g, 5), undefined);
  g.restore(checkpoint);
  assert.deepEqual(spawn(30), first);
});

test('a retirement while everyone faces away keeps the same wounded man, even on the search budget boundary', () => {
  const g = street(4), a = g.s.army, v = a.view, f = v.count;
  for (let j = 0; j < 6; j++) {
    g.runtime.act({ spawn: { unit: 'levy', at: [j * 6 - 15, 0, 78], fixed: true, pose: 'guard', group: 'rear' } });
    a.hp[f+j] = 12+j;
  }
  const ids = [...v.id.slice(f,f+6)];
  for (const id of ids) assert.ok(g.runtime.retire(id));
  assert.equal(g.runtime.alive('rear'),0);
  for (let t = 0; t < 600; t++) {
    for (const [i,p] of g.s.players.entries()) {
      p.health = 100;
      g.s.kit[i].frame.yaw = Math.PI * Math.min(1,(t % 16) / 6);
    }
    g.tick();
    for (let j = 0; j < 6; j++) {
      assert.equal(v.id[f+j],ids[j]);
      assert.equal(a.hp[f+j],12+j);
    }
  }
});

for (const height of [1.7, 3]) test(`the director needs cover from the camera for both men behind a ${height} m wall`, () => {
  const g = new Game(config(), { mission: arena({ start: [0, 0, 0], areas, acts: [{ id: 'street', region: ['town'], beacon: 'gate', done: () => false }] }),
    buildings: [building(wall([0, height / 2, -2], [14, height / 2, 0.1]))] });
  g.tick();
  const p = g.s.players[0];
  p.position = [0, 0, 0]; p.yaw = 0;
  const square = g.land.near([0, 0, -58], 3);
  assert.ok(square >= 0);
  assert.equal(pictured(g, p, ...g.land.point(square)), height < 2);
  assert.equal(muster(g, ['manAtArms', 'crossbowman'], square, 'director'), height > 2);
});

test('whoever gets no further while he leaves is given a way of his own once, and no list of them ever grows', () => {
  type Row = { group: number; ids: number[]; last: number[]; was: number[] };
  const g = street(), v = g.s.army.view, first = v.count;
  tick(g);
  for (let k = 0; k < 5; k++) g.runtime.act({ spawn: { unit: 'levy', at: [k * 0.8 - 1.6, 0, 38], fixed: true, stays: true } });
  const men = Array.from({ length: v.count - first }, (_, k) => first + k), spots = men.map((i) => at(g, i));
  assert.equal(men.length, 5);
  for (const i of men) g.runtime.retire(v.id[i]);
  // Something holds every one of them where he is, for a minute.
  for (let t = 0; t < 1800; t++) {
    tick(g);
    men.forEach((i, k) => { [v.x[i], v.y[i], v.z[i]] = spots[k]; });
    const rows = (g.s as unknown as { leaving: Row[] }).leaving, ids = rows.flatMap((l) => l.ids.filter((id) => g.s.army.group[v.id.indexOf(id)] === l.group));
    assert.equal(new Set(ids).size, ids.length, `tick ${t}: one man is in the lists more than once`);
    for (const l of rows) assert.ok(l.ids.length <= men.length && l.last.length === l.ids.length && l.was.length === l.ids.length, `tick ${t}: ${l.ids.length} entries for ${men.length} men`);
  }
  // Let go, each of them still gets away.
  for (let t = 0; t < 1800; t++) tick(g);
  for (const [k, i] of men.entries()) assert.ok(Math.hypot(v.x[i] - spots[k][0], v.z[i] - spots[k][2]) > 8, `${k} still stands there`);
});
