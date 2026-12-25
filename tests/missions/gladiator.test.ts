import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import mission from '../../content/missions/04-new-year/index.ts';
import { bowl, local, outside, seats } from '../../content/missions/04-new-year/places.ts';
import { COVERS, givenBack } from '../../content/missions/04-new-year/evening.ts';
import { WON, won } from '../../content/missions/04-new-year/crowd.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { hurt, wound } from '../../src/sim/combat.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';

// Rules of the evening, on the installed city because most of them are about places. gladiator-runs.ts plays all of it.
const installed = existsSync('assets/built/' + INDEX_PATH);
const level = installed ? await levelFor(mission.id) : () => ({ mission });
function game(n = 1) {
  const g = new Game({ mission: mission.id, seed: 3, players: Array.from({ length: n }, (_, id) => ({ id, character: 'raghav' as const, name: '' })) }, level());
  const said: string[] = [];
  const run = (seconds: number, at?: Vec3, until?: () => boolean) => {
    for (let k = 0; k < seconds * 30 && !until?.(); k++) {
      if (at) for (const p of g.s.players) { p.position = [...at]; if (p.stance !== 'downed') p.health = 100; }
      for (const e of g.tick().events) if (e.type === 'mission') said.push(e.phase);
    }
  };
  /** Stands at a thing and holds the key until it has been done. */
  const work = (id: string) => {
    const i = mission.props!.findIndex((p) => p.id === id),
      [x, y, z] = g.s.props[i].position,
      at: Vec3 = [x, g.world.groundHeight(x, z, y), z];
    for (let k = 0; k < 150 && !g.s.used.includes(id); k++) {
      const p = g.s.players[0];
      p.position = [...at];
      g.input(p.id, { seq: k, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: Button.use });
      run(1 / 30);
    }
    g.input(g.s.players[0].id, { seq: 200, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    assert.ok(g.s.used.includes(id), id + ' can be worked from where it stands');
    return i;
  };
  return { g, said, run, work, c: g.s.counters, act: () => g.runtime.id };
}
const grass = bowl(25, 40);

test('places survive the trip through world space, and the stand is full', { skip: !installed }, () => {
  for (const [x, y, z] of [[0, 0.18, 27], [66, 0.3, 15], [-46, 5, 27]]) local(bowl(x, z, y)).forEach((v, i) => assert.ok(Math.abs(v - [x, y, z][i]) < 1e-9));
  assert.ok(seats.length > 2400 && seats.length < 3400, String(seats.length));
  assert.ok(outside(bowl(0, 146)) && outside(bowl(3, -83)) && outside(bowl(86, 14)) && !outside(grass));
});
test('squeezed in beside the lockers one is still in the cell, and is sent to its door', { skip: !installed }, () => {
  const { g, run } = game(), to = () => local(g.s.objective!.target!);
  for (const at of [bowl(69, 9.45, 0.26), bowl(66, 15, 0.3)]) {
    run(0.2, at);
    assert.ok(Math.hypot(to()[0] - 62, to()[2] - 13.1) < 1, to().join());
  }
  run(0.2, bowl(65, 8, 0.2));
  assert.ok(to()[2] > 40, 'and outside its wall to the tunnel');
});
test('hands are tied, and nobody has to do anything about it', { skip: !installed }, () => {
  const { g, said, run } = game();
  assert.ok(g.s.players[0].unarmed && g.s.weaponsLowered);
  run(56);
  assert.ok(said.includes('film/below') && said.includes('gate/opens'));
  assert.ok(g.s.weaponsLowered);
  run(1, bowl(45, 46));
  assert.ok(said.includes('hands/cut') && !g.s.weaponsLowered);
});
test('the evening reaches midnight and a way out with nobody lifting a hand', { skip: !installed }, () => {
  const { g, said, run, act, c } = game();
  run(1, grass);
  assert.equal(act(), 'The bowl');
  run(1100, grass, () => said.includes('moment/tower'));
  // From here on nobody holds him to the grass, and somebody pulls him up.
  // The shells of midnight are light and sparks. Nothing burns up there after them.
  // And where they lie afterwards nobody else lies or stands, alive or dead: the lens is on the ground with them.
  let shells = 0, sky = 0, close = 99, warm = -1, begun = -1;
  run(100, undefined, () => {
    shells = Object.keys(c).filter((k) => k.startsWith('tm/shell')).length;
    sky = Math.max(sky, g.s.fires.filter((f) => Math.abs(local(f.position)[1]) > 20).length);
    if (c['tm/warm'] && warm < 0) warm = g.s.time;
    if (c['tm/midnight'] && begun < 0) begun = g.s.time;
    if (c['tm/thousands'] && g.s.time > c['tm/thousands'] + 60 && !c['tm/tunnel']) { const v = g.s.army.view, p = g.s.players[0].position; for (let i = 0; i < v.count; i++) close = Math.min(close, Math.hypot(v.x[i] - p[0], v.z[i] - p[2])); }
    return act() === 'Out';
  });
  assert.ok(close > 4 && close < 99, close.toFixed(1) + ' m to the nearest of them');
  assert.ok(warm > 0 && begun - warm > 60, 'the first shell is drawn once before midnight, ' + ((begun - warm) / 30).toFixed(1) + ' s');
  assert.equal(shells, 12);
  assert.equal(sky, 0);
  for (const step of ['round/1', 'round/2', 'round/3', 'round/4', 'evening/breaks', 'stadium/salvo']) assert.ok(said.includes(step), step);
  // Outside alone is not enough. Three minutes and forty seconds after midnight the others have found their own way.
  const midnight = () => (g.s.time - c.midnight) / 30;
  run(20, bowl(0, 147));
  assert.equal(act(), 'Out');
  assert.ok(said.includes('mast/lands'));
  run(300, bowl(0, 147), () => midnight() > 218);
  assert.ok(act() === 'Out' && !said.includes('stadium/encore'));
  run(4, bowl(0, 147));
  // The walk through the camp is an act of its own (road.ts), and it begins in silence.
  assert.ok(act() === 'The road' && !said.includes('stadium/encore'));
});
test('each way of breaking it works, once', { skip: !installed }, () => {
  // The lights only end it from the third round on. Before that somebody still comes with lanterns.
  for (const [prop, cause, round] of [['breaker', 'break/breaker', 3], ['wire', 'break/show', 1], ['mastWinch', 'break/mast', 1]] as const) {
    const { said, run, act, work } = game();
    run(500, grass, () => said.includes('round/' + round));
    assert.ok(said.includes('round/' + round));
    work(prop);
    // A hundred seconds of everything at once, then the tower.
    run(200, grass, () => said.includes('moment/tower'));
    run(100, undefined, () => act() === 'Out');
    assert.equal(act(), 'Out');
    assert.deepEqual(said.filter((s) => s.startsWith('break/')), [cause]);
    assert.equal(said.filter((s) => s === 'mast/falls').length, 1);
  }
});
test('dark in the first round: eighteen seconds, lanterns, and the evening goes on', { skip: !installed }, () => {
  const { said, run, c, work } = game();
  run(30, grass, () => said.includes('round/1'));
  work('breaker');
  run(2, grass);
  assert.ok(said.includes('stadium/dark') && c.broken === undefined);
  run(20, grass);
  assert.ok(said.lastIndexOf('stadium/floodlights') > said.lastIndexOf('stadium/dark') && c.broken === undefined);
});
test('darkness before the first round is put right, and the breaker can be used again', { skip: !installed }, () => {
  const { g, said, run, c, work } = game();
  run(2);
  const i = work('breaker');
  run(20, bowl(66, 15, 0.3));
  assert.equal(c.broken, undefined);
  assert.ok(said.lastIndexOf('stadium/floodlights') > said.indexOf('stadium/dark') && g.s.props[i].active);
});
test('a won crowd takes its own marshals, and that ends the evening', { skip: !installed }, () => {
  const { g, said, run, c } = game();
  run(1, grass);
  for (const k of [2, 5, 6]) c['fav/' + k] = WON;
  assert.equal(won(g.runtime), 3);
  run(12, grass);
  assert.ok(said.includes('crowd/turns') && said.includes('break/crowd') && said.includes('marshal/5'));
  assert.equal(g.runtime.alive('marshal/5'), 0);
});
test('an act never begins with everybody on the ground', { skip: !installed }, () => {
  const { g, said, run, act, work } = game(2);
  run(30, grass, () => said.includes('round/1'));
  work('wire');
  run(5, grass);
  for (let k = 0; k < 30 * 30 && act() !== 'Out'; k++) {
    for (const p of g.s.players) { p.health = 0; p.stance = 'downed'; }
    g.tick();
    assert.ok(act() !== 'Out' || g.s.players.some((p) => p.health > 0));
  }
});
test('a group that goes down in the first round is helped up before the game goes back to its checkpoint', { skip: !installed }, () => {
  // The simulation waits 60 ticks for friends who are all on the ground. Help that comes later than that never comes at all.
  for (const n of [2, 4]) {
    const { g, said, run } = game(n);
    run(30, grass, () => said.includes('round/1'));
    run(2, grass);
    said.length = 0;
    for (const p of g.s.players) { p.health = 0; p.stance = 'downed'; }
    let up = false;
    run(4, undefined, () => (up = g.s.players.some((p) => p.health > 0)));
    assert.ok(up && said.includes('crowd/count') && !said.includes('restore'), `${n} players: ${said}`);
  }
});
test('the king asks one question, and whoever waits is back in the ring and will see him again', { skip: !installed }, () => {
  const { g, said, run, c } = game();
  run(30, grass, () => said.includes('round/1'));
  g.s.players[0].position = bowl(-44, 27, 5.2);
  run(12);
  assert.ok(said.includes('king/asks') && !said.includes('moment/thrown'));
  assert.ok(local(g.s.players[0].position)[0] < -40, 'he is held where he was taken');
  run(9, undefined, () => said.includes('moment/thrown'));
  assert.ok(said.includes('king/nods') && local(g.s.players[0].position)[0] > -8 && c['king/gone'] === undefined);
  assert.equal(c.broken, undefined);
  // The second time nobody asks him anything.
  said.length = 0;
  g.s.players[0].position = bowl(-44, 27, 5.2);
  run(4, undefined, () => said.includes('moment/thrown'));
  assert.ok(said.includes('moment/thrown') && !said.includes('king/asks'));
});
test('a hand raised against the king brings the Champion at once', { skip: !installed }, () => {
  const { g, said, run, c } = game();
  run(30, grass, () => said.includes('round/1'));
  g.s.players[0].position = bowl(-44, 27, 5.2);
  run(6);
  for (let k = 0; k < 60 && !said.includes('king/struck'); k++) {
    g.input(0, { seq: 5000 + k, moveX: 0, moveY: 0, yaw: g.s.players[0].yaw, pitch: 0, buttons: Button.melee, weaponSlot: 0 });
    run(1 / 30);
  }
  run(1);
  assert.ok(said.includes('king/struck') && said.includes('champion/enters'));
  assert.equal(c.round, 4);
});
/** Straight to his round, with him on his feet or in the saddle. */
function ring() {
  const all = game(), { g, run, c } = all;
  run(30, grass, () => all.said.includes('round/1'));
  c['ch/now'] = 1;
  run(0.2, grass);
  const a = g.s.army, him = a.boss.findIndex((b) => b > 0), at = (): Vec3 => [a.view.x[him], a.view.y[him], a.view.z[him]];
  return { ...all, him, at };
}
test('plate is plate: he can be hammered at from morning to night, and he does not even stop', { skip: !installed }, () => {
  const { g, run, c, him, said } = ring(), a = g.s.army, before = a.hp[him], from: Vec3 = [a.view.x[him], 0, a.view.z[him]];
  c['ch/fought'] = 1;
  for (let k = 0; k < 150 && !said.includes('champion/salute'); k++) { if (k % 10 === 0) wound(g, him, 40, [0, 0, 0], 'melee'); run(1 / 30, bowl(12, 20)); }
  assert.equal(a.hp[him], before);
  assert.ok(Math.hypot(a.view.x[him] - from[0], a.view.z[him] - from[2]) > 3 || said.includes('champion/salute'));
});
test('he kneels, and whoever stands beside him then has him on their side', { skip: !installed }, () => {
  const { g, run, c, him, said, at } = ring();
  c['ch/fought'] = 1;
  g.runtime.act({ boss: 'champion', role: 'foot' });
  c['ch/hits'] = 2;
  c['ch/mode'] = 3;
  c['ch/at'] = g.s.time;
  wound(g, him, 60, [0, 0, 0], 'melee');
  run(0.1, at());
  assert.ok(said.includes('moment/yield'));
  const kneels = at();
  run(14, [kneels[0] + 1.4, kneels[1], kneels[2]], () => said.includes('champion/spared'));
  assert.ok(said.includes('king/hand') && said.includes('champion/spared'));
  assert.ok(Math.hypot(at()[0] - kneels[0], at()[2] - kneels[2]) < 0.6, 'he has not moved from the spot');
  assert.equal(c.broken, undefined);
});
test('the mood, the round and the lights survive a checkpoint', { skip: !installed }, () => {
  const { g, said, run, c } = game();
  run(1, grass);
  c['fav/2'] = 17;
  const save = g.save();
  run(20, grass);
  g.restore(save);
  said.length = 0;
  run(0.2, grass);
  assert.equal(g.s.counters['fav/2'], 17);
  assert.ok(said.includes('stadium/floodlights'));
});
test('walking off ends in a net, and back at the mouth of the tunnel', { skip: !installed }, () => {
  const { g, said, run, c } = game();
  run(40, bowl(88, 14, 0.3));
  assert.equal(c.broken, undefined);
  // He may have been taken back once already. What counts is the next time.
  said.length = 0;
  for (let k = 0; k < 90; k++) {
    g.s.players[0].position = said.includes('moment/dragged') ? g.s.players[0].position : bowl(88, 14, 0.3);
    if (!said.includes('moment/dragged')) g.s.players[0].netTicks = 90;
    run(1 / 30);
  }
  assert.ok(said.includes('moment/dragged') && !outside(g.s.players[0].position));
});
test('a dog under the grass never gets further than its chain', { skip: !installed }, () => {
  const { g, run, said, c } = game();
  run(1, grass);
  c.round = 3;
  c.r3 = g.s.time;
  c['over/3'] = g.s.time;
  c['tower/down'] = g.s.time;
  run(70, grass, () => said.some((s) => s.startsWith('dog/')));
  const k = Number(said.find((s) => s.startsWith('dog/'))!.slice(4)), a = g.s.army, group = a.groups.indexOf('chain/' + k), i = a.group.indexOf(group);
  for (let n = 0; n < 200; n++) { run(1 / 30, grass); assert.ok(Math.hypot(a.view.x[i] - bowl(...COVERS[k])[0], a.view.z[i] - bowl(...COVERS[k])[2]) < 6.2); }
});
// idle.ts. The line at the foot of the seats and the men by the cells are looked at longer than anybody else.
test('whoever stands in line has something to do, stays where he stands, and is still when the stadium is', { skip: !installed }, () => {
  const { g, run, c } = game(),
    a = g.s.army,
    v = a.view as typeof a.view & { gesture?: Uint8Array },
    mine = [...Array(v.count).keys()].filter((i) => /^(line|marshal|escort)/.test(a.groups[a.group[i]])),
    from = mine.map((i) => [v.x[i], v.z[i]]),
    did = new Map<string, Set<string>>();
  let most = 0;
  assert.ok(mine.length > 40);
  for (let s = 0; s < 150; s++) {
    run(1);
    mine.forEach((i, k) => {
      most = Math.max(most, Math.hypot(v.x[i] - from[k][0], v.z[i] - from[k][1]));
      const name = a.groups[a.group[i]], n = v.gesture?.[i];
      if (n) did.set(name, (did.get(name) ?? new Set()).add(String(n)));
      assert.ok(v.pose[i], name + ' has woken from it');
    });
  }
  for (let k = 0; k < 7; k++) assert.ok((did.get('line/' + k)?.size ?? 0) >= 3, `line/${k}: ${[...(did.get('line/' + k) ?? [])]}`);
  assert.ok((did.get('escort')?.size ?? 0) >= 2);
  assert.ok(most < 1.05, `${most} m`);
  c.hush = g.s.time + 900;
  run(8);
  assert.equal(mine.filter((i) => v.gesture?.[i]).length, 0, 'somebody goes on while everybody holds his breath');
});

test('it is a show: one or two get part of every wound back, three and four have each other and get nothing', { skip: !installed }, () => {
  // One and two players: these numbers and no others, or their games change.
  for (const crew of [1, 2]) assert.deepEqual([0, 1, 2, 3, 4, 5].map((round) => givenBack(round, crew)), [0, 0.6, 0.55, 0.5, 0.4, 0]);
  for (const crew of [3, 4]) assert.deepEqual([0, 1, 2, 3, 4, 5].map((round) => givenBack(round, crew)), [0, 0, 0, 0, 0, 0]);
  const left = (crew: number) => {
    const { g, run } = game(crew);
    run(60, bowl(20, 27), () => g.s.counters.round === 1);
    assert.equal(g.s.counters.round, 1);
    const p = g.s.players[0], had = p.health;
    // Between two ticks, as a blow comes from the mission itself: it is read in the same tick in which it is told.
    const act = g.mission.acts![g.s.step].beats![0], when = act.when!;
    const once = { done: false };
    act.when = (c) => { if (!once.done) { once.done = true; hurt(g, p, 20, [p.position[0], p.position[1], p.position[2] - 1]); } return when(c); };
    try { run(1 / 30); } finally { act.when = when; }
    assert.ok(once.done);
    return had - p.health;
  };
  assert.deepEqual([left(1), left(2), left(3), left(4)], [8, 8, 20, 20]);
});
