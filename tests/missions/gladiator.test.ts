import { ANIMS } from '../../src/shared/constants.ts';
import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startAt } from '../../src/lab/adapter.ts';
import mission from '../../content/missions/04-new-year/index.ts';
import { bowl, local, outside, seats, west } from '../../content/missions/04-new-year/places.ts';
import { BEFORE, runners, SHOULDERS, shoulders, type Runner } from '../../content/missions/04-new-year/runners.ts';
import { Course, toWorld } from '../../src/shared/course.ts';
import { course, big, BEAT, FALL, heed } from '../../content/missions/04-new-year/moment.ts';
import { DECK, ladders } from '../../content/missions/04-new-year/camp.ts';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';
import { rolls } from '../../content/missions/04-new-year/siege.ts';
import { COVERS } from '../../content/missions/04-new-year/evening.ts';
import { WON, won } from '../../content/missions/04-new-year/crowd.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { shoot, wound } from '../../src/sim/combat.ts';
import { struck } from '../../src/shared/bodies.ts';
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
test('out by the back door of a cell, the marker leads round behind the cells and does not jump to and fro', { skip: !installed }, () => {
  const { g, run } = game(), to = () => local(g.s.objective!.target!), near = (x: number, z: number) => assert.ok(Math.hypot(to()[0] - x, to()[2] - z) < 0.5, `${to().map((v) => v.toFixed(1))}, not ${x}, ${z}`);
  // Behind the wall of the cell at z 9 it changed with every step between its front door and the tunnel, 32 m apart.
  for (const z of [6.8, 8.5, 9.05, 9.6, 14, 25, 37]) { run(0.2, bowl(70.2, z, 0.2)); near(70.7, 39.5); }
  run(0.2, bowl(70.7, 39.3, 0.2)); near(66, 41.5);
  // The newer passage takes the open end of the wall at x 58, then goes straight through.
  run(0.2, bowl(66, 41.3, 0.9)); near(62.5, 45.6);
  run(0.2, bowl(62.5, 45.6, 0.9)); near(42, 46);
  run(0.2, bowl(55, 46, 0.6)); near(42, 46);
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
test('midnight reaches a player who stayed on the field without collecting him', { skip: !installed }, () => {
  const { g, said, run, act, c } = game();
  run(1, grass);
  assert.equal(act(), 'The bowl');
  run(1100, grass, () => said.includes('moment/tower'));
  // He refuses the ladder. The tower still falls, without taking him to the deck or into the tunnel.
  let shells = 0, sky = 0, warm = -1, begun = -1, highest = -Infinity;
  run(100, undefined, () => {
    shells = Object.keys(c).filter((k) => k.startsWith('tm/shell')).length;
    sky = Math.max(sky, g.s.fires.filter((f) => Math.abs(local(f.position)[1]) > 20).length);
    if (c['tm/warm'] && warm < 0) warm = g.s.time;
    if (c['tm/midnight'] && begun < 0) begun = g.s.time;
    const p = g.s.players[0];
    highest = Math.max(highest, local(p.position)[1]);
    assert.notEqual(p.stunt?.kind, 'swept');
    return act() === 'Out';
  });
  assert.equal(act(), 'Out');
  assert.ok(highest < 4, 'idle player stayed on the field, peak ' + highest.toFixed(2) + ' m');
  assert.ok(!said.includes('moment/hauled'));
  assert.ok(warm > 0 && begun - warm > 60, 'the first shell is drawn once before midnight, ' + ((begun - warm) / 30).toFixed(1) + ' s');
  assert.equal(shells, 12);
  assert.equal(sky, 0);
  for (const step of ['round/1', 'round/2', 'round/3', 'round/4', 'evening/breaks', 'stadium/salvo']) assert.ok(said.includes(step), step);
  // A brief chance to turn back, without a three-minute wait for unseen followers.
  run(6, bowl(0, 147));
  assert.equal(act(), 'Out');
  assert.ok(said.includes('mast/lands'));
  run(6, bowl(0, 147));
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
test('the king asks once without moving a visitor off the deck', { skip: !installed }, () => {
  const { g, said, run, c } = game();
  run(30, grass, () => said.includes('round/1'));
  g.s.players[0].position = bowl(-44, 27, 5.2);
  run(12);
  assert.ok(said.includes('king/asks') && !said.includes('moment/thrown'));
  assert.ok(local(g.s.players[0].position)[0] < -40, 'he is held where he was taken');
  run(9, undefined, () => said.includes('king/nods'));
  assert.ok(said.includes('king/nods') && local(g.s.players[0].position)[0] < -40 && c['king/gone'] === undefined);
  assert.equal(c.broken, undefined);
  // The second time nobody asks him anything.
  said.length = 0;
  g.s.players[0].position = bowl(-44, 27, 5.2);
  run(4, undefined, () => said.includes('moment/thrown'));
  assert.ok(!said.includes('moment/thrown') && !said.includes('king/asks'));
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
test('walking off can end in a net but never a teleport', { skip: !installed }, () => {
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
  assert.ok(!said.includes('moment/dragged') && outside(g.s.players[0].position));
});
test('a dog under the grass never gets further than its chain', { skip: !installed }, () => {
  const { g, run, said, c } = game();
  run(1, grass);
  c.round = 3;
  c.r3 = g.s.time;
  c['over/3'] = g.s.time;
  c['tower/down'] = g.s.time;
  run(70, grass, () => {
    const a = g.s.army, v = a.view;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]]?.startsWith('chain/')) {
      const floor = g.world.groundHeight(v.x[i], v.z[i], grass[1] + 0.5);
      assert.ok(v.y[i] >= floor - 0.1, 'the dog came up through solid turf');
    }
    return said.some((s) => s.startsWith('dog/'));
  });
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

test('the tower offers a ladder and a reachable rail, with no automatic collection', () => {
  assert.equal(big.pass, true);
  assert.deepEqual(course.lines?.map((l) => [l.id, l.kind, l.on]), [['ladder', 'climb', 'tower']]);
  assert.equal(course.edges?.find((e) => e.id === 'rail')?.on, 'tower');
});

test('a player crossing the rush brushes real shoulders on both tiers, with no jump between files', () => {
  for (const speed of [-3, 0, 1, 6]) {
    const props = SHOULDERS.map((id) => ({ id, position: [0, 0, 0] as Vec3, active: false }));
    const host: Runner[] = [], drawn: Runner[] = [], prev = new Map<number, [number, number, number]>();
    const velocity = bowl(0, speed).map((v, i) => v - bowl(0, 0)[i]) as Vec3;
    let brushes = 0, stagger = 0;
    for (let tick = 0; tick < 450; tick++) {
      const t = tick / 30, position = bowl(-15, 46.5 + speed * (t - 6), 0.2);
      const players = [{ id: 0, position, velocity, vehicle: null, health: 100 }];
      const count = runners(t, players, props, host, true);
      const shown = runners(t, players, props, drawn, false);
      assert.deepEqual(host.slice(0, count), drawn.slice(0, shown).filter((r) => r.near));
      for (let i = 0; i < count; i++) {
        const r = host[i], before = prev.get(r.id);
        if (before && before[0] === tick - 1) assert.ok(Math.hypot(r.x - before[1], r.z - before[2]) < 0.4);
        prev.set(r.id, [tick, r.x, r.z]);
        if (Math.hypot(position[0] - r.x, position[2] - r.z) <= 0.66) brushes++;
        stagger = Math.max(stagger, r.stagger);
      }
    }
    assert.ok(brushes && stagger > 0.32);
  }
});

test('the rush stays on the field and clears after the last file, with a gap to escape on either side', { skip: !installed }, () => {
  const { g } = game(2), c = g.world.course!;
  g.tick();
  const [inside, outside] = g.s.players;
  inside.position = bowl(-15, 46.5, 0.2);
  outside.position = bowl(-15, 54, 0.2);
  for (const p of g.s.players) { p.velocity = [0, 0, 0]; p.vehicle = null; }
  g.runtime.act({ stream: 'rush', do: 'start' });
  const start = c.state.streams![0][1], point = (z: number): Vec3 => bowl(-15, z, 1.1);
  assert.equal(c.flow(point(46.5), start), null);
  let high = 0, contacts = 0;
  const drawn: Runner[] = [];
  for (let tick = start; tick < start + 30 * 24; tick++) {
    assert.equal(c.flow(point(54), tick), null);
    assert.equal(c.flow(point(39), tick), null);
    const v = c.flow(point(46.5), tick)?.v;
    if (v) { assert.equal(v[1], 0); high = Math.max(high, v[0]); }
    g.s.time = tick;
    const time = (tick - start + 12) / 30 - BEFORE;
    shoulders(g.runtime, time, g.s.props);
    for (const h of c.state.throws ?? []) {
      if (h.at !== tick || !h.stands) continue;
      const n = runners(time, g.s.players, g.s.props, drawn, false);
      assert.ok(drawn.slice(0, n).some((r) => Math.hypot(r.x - inside.position[0], r.z - inside.position[2]) <= 0.7));
      // Same announced contact. Stepping aside during the warning must avoid it.
      c.now = tick;
      const dodge = structuredClone(inside), take = structuredClone(inside);
      dodge.position = bowl(-15, 49, 0.2);
      struck(dodge, c);
      struck(take, c);
      assert.deepEqual(dodge.velocity, [0, 0, 0]);
      assert.ok(Math.hypot(...take.velocity) > 0 && !take.floored);
      assert.equal(take.velocity[1], 0);
      contacts++;
    }
  }
  assert.ok(contacts > 0 && high > 4 && high < 7);
  assert.equal(c.flow(point(46.5), start + 30 * 24), null);
  const hits = c.state.throws ?? [];
  assert.ok(hits.length > 0);
  for (const h of hits) {
    assert.ok(h.stands && h.player === inside.id && h.near && h.push);
    assert.equal(h.push[1], 0);
    assert.ok(Math.hypot(...h.push) <= 3);
  }
});


test('the tower gives a warning without throwing anybody off before the rail slips', () => {
  const run = new Course(course), i = run.piece('tower');
  run.state.starts[i] = 1;
  // The pivot is fourteen metres below the deck. Test where boots and hands actually meet the wood.
  for (const point of [[0, 13.98, 0], [-2.24, 15.14, 0], [1.7, 13.98, 1.7]] as Vec3[]) {
    let previous = toWorld(run.path(i, 1), point), vx = 0, vz = 0, hardest = 0;
    for (let t = 1; t / 30 < FALL.slips; t++) {
      const next = toWorld(run.path(i, t + 1), point);
      const x = (next[0] - previous[0]) * 30, z = (next[2] - previous[2]) * 30;
      hardest = Math.max(hardest, Math.hypot(x - vx, z - vz));
      previous = next;
      vx = x;
      vz = z;
    }
    assert.ok(hardest < 3.5, point + ' changes speed by ' + hardest + ' m/s');
  }
});

test('the mast foot rolls without a sideways kick and reaches the tower on the blow', () => {
  const run = new Course(course), i = run.piece('mast');
  run.state.starts[i] = 1;
  let previous = run.path(i, 1).p, vx = 0, vz = 0;
  for (let t = 1; t <= 30 * (BEAT.struck - BEAT.mast + 1); t++) {
    const next = run.path(i, t + 1).p;
    const x = (next[0] - previous[0]) * 30, z = (next[2] - previous[2]) * 30;
    assert.ok(Math.hypot(x - vx, z - vz) < 1.5, 'mast foot at tick ' + t);
    previous = next;
    vx = x;
    vz = z;
  }
  const [x, y, z] = local(run.path(i, 1 + (BEAT.struck - BEAT.mast) * 30).p);
  assert.ok(Math.hypot(x + 45.4, y - 3.3, z - 55.5) < 0.2);
});

test('the shattered deck releases a fallen rider on the rows and leaves the posts solid', { skip: !installed }, () => {
  const { g } = game();
  startAt(g, 'The tower');
  for (let i = 0; i < 1600 && !g.world.course!.state.gone.includes(g.world.course!.piece('tower')); i++) g.tick();
  const wreck = g.world.course!, tower = wreck.piece('tower'), frame = wreck.piece('frame');
  assert.ok(wreck.state.gone.includes(tower), 'the intact deck must leave with the boards');
  assert.equal(wreck.state.starts[frame], wreck.state.starts[tower] + Math.ceil((BEAT.over - BEAT.slam) * 30));
  assert.equal(wreck.overlap(...bowl(-43.7819, 43.4396, 2.2271), 0.31, 0.89), 0, 'no invisible rail pinning a fallen rider on the rows');
  // overlap takes the feet. Put the centre of the prone capsule on the timber.
  const [x, y, z] = toWorld(wreck.pose(frame), [1.95, 6.9, 1.95]);
  assert.ok(wreck.overlap(x, y - (0.89 - 0.31), z, 0.31, 0.89) > 0, 'broken posts still block the way');
  assert.equal(wreck.found, frame);
});

test('both box ladders clear the lip through their whole grab radius and lead onto the deck', { skip: !installed }, () => {
  const { g } = game();
  const at = bowl(-42.022, 31.082, 3.598);
  assert.equal(g.world.ladderAt(...at), undefined, 'the old south approach cannot lift a player through the box');
  for (const l of ladders) {
    const [x, , z] = local(l.foot);
    for (let j = 0; j < 24; j++) {
      const angle = j * Math.PI / 12;
      const foot = bowl(x + 0.599 * Math.cos(angle), z + 0.599 * Math.sin(angle), 3.598);
      assert.equal(g.world.ladderAt(...foot)?.id, l.id);
      assert.ok(!g.world.blocked(...foot, 0.31, 1.75), l.id + ' at ' + j);
    }
    let p = { ...g.s.players[0], position: [...l.foot] as Vec3, motion: newMotion(), yaw: west };
    let gained = false;
    for (let tick = 0; tick < 90; tick++) {
      const next = stepMovement(p, { seq: tick, moveX: 0, moveY: 1, yaw: west, pitch: 0, weaponSlot: 0, buttons: 0 }, g.world);
      const [u, y] = local(next.position);
      if (u < -42.32 && Math.abs(y - DECK) < 0.06) { gained = true; break; }
      p = { ...next, motion: next.motion! };
    }
    assert.ok(gained, l.id + ' missed the deck at ' + local(p.position));
  }
});

test('the lit ropes can be cut with a strike and a short use, in either order', { skip: !installed }, () => {
  for (const side of [0, 1]) {
    const { g, run, c, work, said } = game();
    run(1, grass);
    c.round = 2;
    c['over/2'] = g.s.time - 300;
    run(26, grass, () => c['tower/there'] !== undefined);
    run(0.1, grass);
    assert.equal(g.s.objective?.goal, 'Cut both lit ropes');
    const x = 13 + (side ? 2.7 : -2.7), here = bowl(x, 20.7), id = 'lashing' + side;
    run(0.1, here);
    assert.deepEqual(g.s.objective?.target, g.runtime.prop(id)!.position);
    const [X, , Z] = g.runtime.prop(id)!.position;
    for (let k = 1; k <= 25 && !said.includes('tower/cut' + side); k++) {
      g.input(0, { seq: k, moveX: 0, moveY: 0, yaw: Math.atan2(here[0] - X, here[2] - Z), pitch: 0, weaponSlot: 0, buttons: Button.melee });
      run(1 / 30, here);
    }
    assert.equal(g.runtime.prop(id)?.active, false);
    assert.equal(g.s.objective?.goal, 'Cut the last rope');
    const before = g.s.time;
    work('lashing' + (1 - side));
    run(1 / 30);
    assert.ok(g.s.time - before <= 20 && said.includes('tower/falls'));
    assert.equal(g.s.objective?.target, null);
  }
});

test('crossbow bolts through both lamp knots bring down the siege tower', { skip: !installed }, () => {
  const { g, run, c } = game();
  run(1, grass);
  c.round = 2;
  c['over/2'] = g.s.time - 300;
  run(26, grass, () => c['tower/there'] !== undefined);
  run(0.1, grass);
  for (const k of [0, 1]) {
    const to = g.runtime.prop('knot' + k)!.position;
    const from = bowl(k ? 21 : 5, 22, 1.6);
    const delta = to.map((v, i) => v - from[i]);
    shoot(g, 'crossbow', from, delta.map((v) => v / Math.hypot(...delta)) as Vec3, 0);
    rolls(g.runtime);
    assert.equal(g.runtime.prop('knot' + k)!.active, false);
    assert.equal(g.runtime.prop('lashing' + k)!.active, false);
  }
  assert.equal(g.runtime.alive('tower'), 0);
});


test('the arena camera makes room for two unarmoured fighters but ignores fallen men and the row above', () => {
  const { g } = game(), { snapshot } = g.tick(), p = g.s.players[0], v = snapshot.soldiers;
  p.stance = 'stand';
  v.count = 2;
  for (const i of [0, 1]) {
    v.x[i] = grass[0] + i + 1;
    v.y[i] = grass[1];
    v.z[i] = grass[2];
    v.flags[i] = 0;
    if (v.pose) v.pose[i] = 0;
    v.anim[i] = ANIMS.indexOf('run');
  }
  const guide = () => mission.approach('The bowl', grass, p, snapshot);
  assert.ok(guide()?.wider);
  assert.equal(guide()?.pull, 0);
  v.y[1] += 3;
  assert.equal(guide(), null);
  v.y[1] -= 3;
  v.anim[1] = ANIMS.indexOf('death');
  assert.equal(guide(), null);
});

test('from the left door the arena cart can set off without reversing into camp', { skip: !installed }, () => {
  const { g } = game();
  startAt(g, 'The bowl');
  const cart = g.s.vehicles.find(v => v.tag === 'cart')!;
  const p = g.s.players[0], [x, y, z] = cart.position, { yaw } = cart;
  p.position = [x - 2.4 * Math.cos(yaw), y + 0.1, z + 2.4 * Math.sin(yaw)];
  for (let t = 0; t < 219; t++) {
    g.input(0, { seq: t + 1, moveX: 0, moveY: t >= 99 ? 1 : 0, yaw: yaw - Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: t >= 15 && t < 24 ? Button.use : 0 });
    g.tick();
    if (t >= 98) assert.equal(p.vehicle, cart.id, 'at the wheel');
  }
  const forward = (x - cart.position[0]) * Math.sin(yaw) + (z - cart.position[2]) * Math.cos(yaw);
  assert.ok(forward > 10, 'only ' + forward.toFixed(2) + ' m in four seconds on the throttle');
});

test('before the first blow the levy face the player and show a shove, and a won round stays won', { skip: !installed }, () => {
  const { g, c, run } = game();
  startAt(g, 'The bowl');
  const p = g.s.players[0], a = g.s.army, v = a.view;
  let seen = false;
  for (let k = 0; k < 30 * 6; k++) {
    g.tick();
    for (let i = 0; i < v.count; i++) {
      if (a.groups[a.group[i]] !== 'r1' || ANIMS[v.anim[i]] !== 'shove') continue;
      const x = v.x[i] - p.position[0], z = v.z[i] - p.position[2];
      if ((x * Math.sin(v.yaw[i]) + z * Math.cos(v.yaw[i])) > 0.8 * Math.hypot(x, z)) seen = true;
    }
  }
  assert.ok(seen, 'no challenge before the levy attack');
  assert.equal(p.health, 100);
  c.round = 2;
  c['over/2'] = g.s.time;
  run(0.1);
  assert.doesNotMatch(g.s.objective!.goal ?? '', /levy/i);
});

test('when the ladder closes the player below sees the exit and the player above sees the deck', { skip: !installed }, () => {
  const { g } = game();
  startAt(g, 'The tower');
  const p = g.s.players[0];
  for (const step of ['midnight', 'mast', 'tips']) {
    p.position = bowl(-27.6, 40.1);
    const [x, y] = local(heed(step, g.runtime));
    assert.ok(x > -27.6 && y < 1, step + ' points at ' + [x, y]);
    const run = g.world.course!;
    p.position = toWorld(run.pose(run.piece('tower')), [0, 13.98, 0]);
    assert.ok(local(heed(step, g.runtime))[1] > 13);
  }
});
