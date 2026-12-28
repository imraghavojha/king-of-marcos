import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import mission from '../../content/missions/01-quiet-hours/index.ts';
import { shy } from '../../content/missions/01-quiet-hours/dropped.ts';
import { ahead, progress, road } from '../../content/missions/01-quiet-hours/places.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import type { Action, Mission } from '../../src/sim/mission.ts';

const M = mission as unknown as Mission;

test('once out of the gate, the way never points backwards', () => {
  let reached = 1,
    seed = 7;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let last = -1;
  for (let i = 1; i + 1 < road.length; i++)
    for (let k = 0; k < 40; k++) {
      // Wanders across the road and back along it, up to 25 m each way.
      const t = Math.min(1, Math.max(0, k / 40 + (roll() - 0.5) * 0.5));
      const p: Vec3 = [
        road[i][0] + (road[i + 1][0] - road[i][0]) * t + (roll() - 0.5) * 50,
        road[i][1],
        road[i][2] + (road[i + 1][2] - road[i][2]) * t + (roll() - 0.5) * 50,
      ];
      reached = progress(p, reached);
      const now = road.indexOf(ahead(p, reached));
      if (now >= 0) {
        assert.ok(now >= last, `${now} after ${last}`);
        last = now;
      }
    }
  assert.equal(last, road.length - 1);
});

test('the loose horse shies from whoever is near, even when no way leads from them to it', () => {
  const horse = { position: [3575.4, -31.9, -346], health: 100, occupants: [] } as { position: number[]; health: number; occupants: number[]; route?: number[][] };
  const player = (x: number, health = 100) => ({ health, vehicle: null, stance: 'stand', position: [x, -31.9, -346] });
  const c = { vehicle: () => horse, counters: {}, tick: 1000, g: { s: { counters: {} } }, players: [player(3574, 0), player(3581), player(3578)], nearest: () => undefined, act: () => {} };
  shy(c as unknown as Parameters<typeof shy>[0]);
  assert.ok(horse.route, 'it goes');
  delete horse.route;
  c.players = [player(3574, 0)];
  c.counters = {};
  shy(c as unknown as Parameters<typeof shy>[0]);
  assert.equal(horse.route, undefined, 'nobody alive is near');
});
test('text stays rare: four words at most for a goal, and never the same goal twice', () => {
  const goals = M.acts!.flatMap((a) => (a.goal ? [a.goal] : []));
  assert.ok(goals.every((g) => g.split(' ').length <= 4));
  assert.equal(new Set(goals).size, goals.length);
  assert.equal(M.acts![0].goal, undefined, 'nothing is explained before the horn');
});

test('nobody starts with a gun, three lie about, and the first one stands behind the door that opens for whoever ran', () => {
  assert.deepEqual(M.weapons, []);
  const guns = (list: Action[] = []) => list.flatMap((a) => ('reward' in a && !['ammo', 'heal', 'repair'].includes(a.reward) ? [a.reward] : [])).sort();
  assert.deepEqual(guns(M.setup), ['doubleBarrel', 'pistol', 'pumpShotgun']);
  const door = M.acts!.flatMap((a) => a.big?.steps ?? []).filter((s) => guns(s.actions).length);
  assert.deepEqual(door.map((s) => [s.id, guns(s.actions)]), [['quiet', ['huntingRifle']]]);
});

const built = existsSync('assets/built/' + INDEX_PATH);
for (const who of ['jumper', 'thief'])
  test(`on the real level, the ${who} still gets to the overpass`, { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
    const { play } = await import('./m1/play.ts');
    const r = play(who, 1);
    assert.equal(r.end, 'finished', JSON.stringify(r));
    assert.ok(r.acts.run !== undefined || r.acts.armed !== undefined, 'the horn went');
  });

// A film once ended after a minute and a half in the stairwell, with nothing happening. Wherever somebody stands, the morning goes on.
const SPOTS: Record<string, Vec3> = { bedroom: [3517.8, -25.36, -294.5], living: [3520.2, -25.36, -297], balcony: [3517.4, -25.36, -300], stairwell: [3508.6, -31.86, -278.8], laundry: [3512.9, -31.86, -282.6], hedge: [3505.5, -32.6, -313.5] };
for (const [name, at] of Object.entries(SPOTS))
  test(`from the ${name} the run begins within a sensible time, and then somebody knows where to`, { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
    const { Game } = await import('../../src/sim/index.ts'), { level } = await import('./m1/level.ts');
    const g = new Game({ mission: M.id, seed: 3, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: M, ...level(M), capacity: 3000 });
    let t = 0, heard = 0, target = false;
    for (; t < 30 * 175 && g.s.objective?.id !== 'run'; t++) {
      if (t === 20 * 30) g.s.players[0].position = [...at];
      for (const e of g.tick().events) if (e.type === 'mission' && /cranks|moment\/|life\//.test(e.phase)) heard = t;
    }
    assert.equal(g.s.objective?.id, 'run', 'still at home after ' + t / 30 + ' s');
    assert.ok(t / 30 < 150, `${name}: ${(t / 30).toFixed(0)} s`);
    assert.ok(heard > 0 && t - heard < 45 * 30, `${name}: nothing to hear for ${((t - heard) / 30).toFixed(0)} s`);
    for (let k = 0; k < 90 && !target; k++) target = !!g.tick().snapshot.objective?.target;
    assert.ok(target, 'nobody shows the way');
  });

test('the dust of both falls starts on the ground, and that of the wing reaches the shutter', { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const { Course } = await import('../../src/shared/course.ts'), { starts } = await import('../../src/shared/gust.ts'), { course } = await import('../../content/missions/01-quiet-hours/run.ts'), { PORCH } = await import('../../content/missions/01-quiet-hours/places.ts');
  const { World } = await import('../../src/sim/world.ts'), { level } = await import('./m1/level.ts'), l = level(mission), w = new World(l.buildings, l.ground, []), c = new Course(course);
  for (const id of ['corner', 'wing']) {
    const i = course.pieces!.findIndex((p) => p.id === id), [front] = course.pieces![i].fronts!;
    c.state.starts[i] = 1;
    const at = starts(c, i, front);
    assert.ok(Math.abs(at[1] - w.groundHeight(at[0], at[2], at[1] + 0.6)) < 0.25, `${id}: starts at ${at.map((v) => v.toFixed(2))}`);
    if (id === 'wing') assert.ok(Math.hypot(at[0] - PORCH[0], at[2] - PORCH[2]) < front.far - 3);
  }
});

// He once stood behind the fallen corner and was ten metres further on in the next picture. The pieces wait for people, not the other way round.
for (const seed of [1, 2])
  test(`alone, seed ${seed}: from the court to the shutter nobody is moved further than he can step`, { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
    const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../../tools/lab/level.ts'), { person } = await import('../../tools/lab/person.ts');
    const s = new Session({ mission: M.id, seed, act: 'run', players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(M.id))()), g = s.game.s, who = person(s.game, seed);
    let snap = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups } as Parameters<typeof who.play>[0], was = [...g.players[0].position], most = 0;
    const steps = new Set<number>(), rank = new Set<number>();
    for (let t = 0; t < 30 * 150 && g.objective?.id !== 'armed'; t++) {
      snap = s.step([who.play(snap)], who.look).snapshot;
      const p = g.players[0].position, step = g.acts.big?.step ?? -1;
      // Look straight at each new man, even when the lab player is looking elsewhere.
      // Smoke provides no cover for this check. A solid must hide head, chest and legs.
      const v = g.army.view;
      for (let i = 0; i < v.count; i++) {
        if (!g.army.groups[g.army.group[i]]?.startsWith('line/') || rank.has(v.id[i])) continue;
        rank.add(v.id[i]);
        for (const h of [0.4, 1.1, 1.8])
          assert.ok(s.game.world.covered(p[0], p[1] + 1.55, p[2], v.x[i], v.y[i] + h, v.z[i]), `man ${v.id[i]} appears at tick ${t}, height ${h}`);
      }
      if (step >= 0) { steps.add(step); most = Math.max(most, Math.hypot(p[0] - was[0], p[2] - was[2])); }
      was = [...p];
    }
    assert.equal(rank.size, 11, 'two charging and nine on the flanks');
    assert.equal(steps.size, 6, 'steps seen: ' + [...steps]);
    assert.ok(most < 0.7, `moved ${most.toFixed(2)} m in one tick`);
  });

// Both once stood among rubble and never took a step, and the first fight had no beginning.
test('the two who run out of the dust get to him, alone', { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../../tools/lab/level.ts'), { person } = await import('../../tools/lab/person.ts');
  const s = new Session({ mission: M.id, seed: 1, act: 'run', players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(M.id))()), g = s.game.s, who = person(s.game, 1), v = g.army.view;
  let snap = { tick: 0, players: g.players, soldiers: v, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups } as Parameters<typeof who.play>[0], armed = 0;
  const { Button } = await import('../../src/shared/types.ts');
  const near = new Map<number, number>(), start = new Map<number, [number, number]>(), advanced = new Set<number>();
  for (let t = 0; t < 30 * 160 && armed < 30 * 15; t++) {
    // A rifle can kill both of them in the lot. Hold fire so the test
    // measures their approach, and never count walking up to a body.
    const input = who.play(snap);
    input.buttons &= ~Button.fire;
    snap = s.step([input], who.look).snapshot;
    if (g.objective?.id === 'armed') armed++;
    const p = g.players[0].position, code = g.army.groups.indexOf('line/charge');
    for (let i = 0; i < v.count; i++) if (code >= 0 && g.army.group[i] === code && g.army.hp[i] > 0) {
      const id = v.id[i];
      if (!start.has(id)) start.set(id, [v.x[i], v.z[i]]);
      const [x, z] = start.get(id)!;
      if (Math.hypot(v.x[i] - x, v.z[i] - z) > 10) advanced.add(id);
      near.set(id, Math.min(near.get(id) ?? 99, Math.hypot(v.x[i] - p[0], v.z[i] - p[2])));
    }
  }
  assert.equal(near.size, 2);
  assert.equal(advanced.size, 2, 'both should get clear of the rubble');
  assert.ok([...near.values()].some((d) => d < 4), 'nearest they came: ' + [...near.values()].map((d) => d.toFixed(1)));
});

// Standing at a door is a useful test only if there isn't a wall between the two people.
for (const crew of [1, 4]) test('the guide stays in sight and waves silently in the kitchen, crew ' + crew, { skip: built ? false : 'city not built' }, async () => {
  const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../../tools/lab/level.ts');
  const players = (['raghav','aadin','dhruv','mohit'] as const).slice(0,crew).map((character,id) => ({ id, character, name: '' }));
  const s = new Session({ mission: M.id, seed: 1, act: 'run', players }, (await levelFor(M.id))()), g = s.game.s;
  s.do({ do: 'god', on: true });
  // Two abreast on the kitchen floor. The old row put the first two
  // players inside the partition, where the guide could never see them.
  for (const p of g.players) {
    p.position = [3523.5 + (p.id % 2) * 0.8, -25.36, -293.45 - Math.floor(p.id / 2) * 0.8];
    const [x, y, z] = p.position;
    assert.ok(!s.game.world.blocked(x, y + 0.15, z, 0.3, 1.5), 'blocked kitchen start ' + p.id);
  }
  const { Stage } = await import('../../tools/lab/witness.ts'), { quietHours } = await import('../../src/client/stage/missions/01.ts');
  const stage = new Stage(quietHours);
  let far = 0, blocked = 0, waved = 0;
  for (let t = 0; t < 30*30; t++) {
    const { snapshot, events } = s.step([]);
    const p = g.players[0].position, q = g.people.find(h => h.id === (crew === 4 ? 'runner0' : 'mate'))!.position;
    const d = Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]);
    far = Math.max(far,d);
    if (s.game.world.covered(p[0],p[1]+1.55,p[2],q[0],q[1]+1.32,q[2])) blocked++;
    assert.ok(!events.some(e => e.type === 'line' && e.id === 'Follow the orange jacket!'));
    if (t % 6 === 0) {
      const frame = stage.read(s.game, snapshot, events);
      const guide = frame.notes.find(n => n.key === (crew === 4 ? 'person:runner0' : 'person:mate'));
      if (t >= 240 && guide?.pose === 'wave' && g.players.some(a => Math.cos(guide.yaw - Math.atan2(q[0]-a.position[0], q[2]-a.position[2])) > 0.9)) waved++;
    }
  }
  assert.ok(far >= 2 && far <= 6.5, 'lead distance ' + far);
  assert.ok(blocked < 90, 'out of sight for ' + blocked + ' ticks');
  assert.ok(waved >= 5, 'waves toward crew after waiting ' + waved);
});
test('the roommate, and the friend of a crew, are heard from where they stand', async () => {
  const { locate } = await import('../../src/client/stage/lines.ts');
  const at: Vec3 = [3570, -32, -366], frame = { m: M, s: { players: [{ id: 0, character: 'raghav', health: 100, position: [3500, -32, -300] }], soldiers: { count: 0, boss: [], id: [] }, objective: { target: [3515, -32, -363] } }, notes: [{ key: 'person:mate', model: 'actor', role: 'resident', position: at }, { key: 'person:runner0', model: 'actor', role: 'resident', position: at }], from: () => false };
  for (const speaker of ['mate', 'student']) {
    const { position } = locate({ type: 'line', id: 'In here!', speaker } as never, frame as never);
    assert.ok(Math.hypot(position![0] - at[0], position![2] - at[2]) < 0.5, `${speaker}: ${position}`);
  }
  const bystander: Vec3 = [3501, -32, -300];
  frame.notes[1].position = bystander;
  const voice = () => locate({ type: 'line', id: 'End of the hall, then downstairs.', speaker: 'mate' }, frame as never);
  assert.equal(voice().entity, 'person:mate');
  frame.s.players.push({ ...frame.s.players[0], id: 1 });
  assert.equal(voice().entity, 'person:runner0');
});
test('with the cables the friend leads through the street doors to the front drive', { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../../tools/lab/level.ts'), { front4 } = await import('../../content/missions/01-quiet-hours/places.ts'), { Button: B } = await import('../../src/shared/types.ts');
  const s = new Session({ mission: M.id, seed: 1, act: 'armed', players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(M.id))()), g = s.game.s, door = front4(-1.75, -2.2), me = g.players[0];
  s.do({ do: 'god', on: true });
  const idle = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
  s.step([idle]);
  const mate = g.people.find((h) => h.id === 'mate')!;
  // They came through building 4, and he takes the cables.
  g.counters['way/came'] = 1;
  let taken = -1, nearest = 99, end = 99;
  for (let t = 0; t < 30 * 75 && end > 3; t++) {
    if (taken < 0) { me.position = [3514.8, -31.9, -362.4]; mate.position = [3519, -32, -362]; }
    // Whoever follows is always just behind him.
    else if (t % 6 === 0) me.position = [mate.position[0] - 1.5, mate.position[1], mate.position[2]];
    s.step([{ ...idle, buttons: taken < 0 && t % 20 < 10 ? B.use : 0 }]);
    if (taken < 0 && g.props.find((p) => p.id === 'leads')?.active === false) taken = t;
    if (taken < 0) continue;
    nearest = Math.min(nearest, Math.hypot(mate.position[0] - door[0], mate.position[2] - door[2]));
    end = Math.hypot(mate.position[0] - 3494, mate.position[2] + 397);
  }
  assert.ok(taken >= 0, 'the cables were never taken');
  assert.ok(nearest > 6, `he came within ${nearest.toFixed(1)} m of the closed shutter`);
  assert.ok(end < 12, `he got no nearer to the truck than ${end.toFixed(0)} m`);
});
test('the pickup, bonnet, family and lead car line up before ignition', async () => {
  const { START, FAMILY, truckAt, truckYaw, on, along, areas } = await import('../../content/missions/01-quiet-hours/places.ts');
  const { departure, S } = await import('../../content/missions/01-quiet-hours/drive.ts');
  assert.deepEqual(on(START).at, truckAt);
  assert.ok(Math.abs(on(START).yaw - truckYaw) < 1e-8);
  assert.ok(START > 165 && START < 166 && FAMILY > START && FAMILY < START + 23);
  assert.ok(S.patrol > START + 60);
  assert.ok(Math.abs(along(areas.hood.center).s - START - 3.1) < 0.01);
  for (const tag of ['theirs', 'escape', 'patrol']) {
    const car = departure.find((a) => 'vehicle' in a && a.tag === tag);
    assert.ok(car && 'vehicle' in car && typeof car.at !== 'string');
    assert.ok(along(car.at).s > START + 10);
  }
});
test('the cables cross the lounge, turn at the porch and pass west of the sign', async () => {
  const { homeward } = await import('../../content/missions/01-quiet-hours/guide.ts');
  const { truckAt } = await import('../../content/missions/01-quiet-hours/places.ts');
  const at = (position: Vec3) => homeward({ counters: {}, players: [{ id: 0, health: 100, position }] } as never, truckAt);
  assert.deepEqual(at([3514.8, -31.9, -363.3]), [3509.5, -31.9, -363.5]);
  assert.deepEqual(at([3509, -31.9, -364]), [3503.5, -32.1, -370.5]);
  assert.deepEqual(at([3504, -32, -371]), [3504.5, -32.3, -382.5]);
  assert.deepEqual(at([3504, -32.3, -383]), truckAt);
});
test('the header waits for the last body, even when dragged or carried', async () => {
  const { clearOfClub } = await import('../../content/missions/01-quiet-hours/index.ts');
  const lounge = [3514, -31.9, -363], desk = [3524, -31.9, -366];
  const trailer = { position: desk, health: 0, stance: 'downed', draggedBy: 0 };
  const carried = { position: desk };
  const crew = { players: [{ position: lounge, carrying: 'ana' }, trailer], person: () => carried };
  assert.equal(clearOfClub(crew as never), false);
  trailer.position = lounge;
  assert.equal(clearOfClub(crew as never), false);
  carried.position = lounge;
  assert.equal(clearOfClub(crew as never), true);
});
// In the first fight five neighbours, the mechanic and the friend stood between the rifle and the men it was for.
for (const crew of [1, 2])
  test(`${crew === 1 ? 'alone' : 'for two'}: when the first shot can fall, nobody of theirs is between them and the men, or in the door`, { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
    const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../../tools/lab/level.ts'), { person } = await import('../../tools/lab/person.ts');
    const s = new Session({ mission: M.id, seed: 1, act: 'run', players: ['raghav', 'aadin'].slice(0, crew).map((character, id) => ({ id, character, name: '' })) } as never, (await levelFor(M.id))()), g = s.game.s, who = Array.from({ length: crew }, (_, i) => person(s.game, 1 + i * 31, i)), v = g.army.view;
    let snap = { tick: 0, players: g.players, soldiers: v, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups } as Parameters<(typeof who)[0]['play']>[0], armed = 0, line = 0, looked = 0, shot = false, before = 0;
    const names = new Set<string>();
    for (let t = 0; t < 30 * 160 && armed < 30 * 20; t++) {
      const out = s.step(who.map((w) => w.play(snap)), ...who.map((w) => w.look));
      snap = out.snapshot;
      if (g.objective?.id === 'armed' && out.events.some((e) => e.type === 'shot')) shot = true;
      if (g.objective?.id !== 'armed' || armed++ % 6) continue;
      for (const p of g.players) for (let i = 0; i < v.count; i++) {
        const dx = v.x[i] - p.position[0], dz = v.z[i] - p.position[2], d = Math.hypot(dx, dz);
        if (!(p.health > 0) || !(g.army.hp[i] > 0) || v.pose[i] || d > 30 || d < 1.5 || Math.abs(v.y[i] - p.position[1]) > 3 || s.game.world.covered(p.position[0], p.position[1] + 1.55, p.position[2], v.x[i], v.y[i] + 1.2, v.z[i])) continue;
        looked++;
        for (const h of g.people) {
          const a = h.position[0] - p.position[0], b = h.position[2] - p.position[2], u = (a * dx + b * dz) / d;
          if (u > 0.4 && u < d - 0.3 && Math.abs(a * dz - b * dx) / d < 0.45) {
            // Later the men are everywhere. Whoever has got away lies low by then, and one shoots over them.
            if (!shot) before++;
            else if (h.mode !== 'hide') line++;
            else continue;
            names.add(h.id); break;
          }
        }
      }
    }
    assert.ok(looked > 20, 'no man was in sight: ' + looked);
    assert.equal(before, 0, 'before the first shot: ' + [...names]);
    assert.ok(line / looked < 0.02, `${line} of ${looked}: ${[...names]}`);
  });

// He once spent half a minute within eight metres of the locked door, and then half a minute alone.
test('from the locked door on it goes one way, alone: down, up, off, and somebody to meet', { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../../tools/lab/level.ts'), { person } = await import('../../tools/lab/person.ts');
  const s = new Session({ mission: M.id, seed: 1, act: 'run', players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(M.id))()), g = s.game.s, who = person(s.game, 1), v = g.army.view, p = g.players[0];
  const { arrives, starts } = await import('../../src/shared/gust.ts');
  let hit: [number, number] | undefined, moved = 0;
  let snap = { tick: 0, players: g.players, soldiers: v, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups } as Parameters<typeof who.play>[0], locked = -1, down = -1, floor = 0, armed = -1, press = 0;
  for (let t = 0; t < 30 * 150 && (armed < 0 || t < armed + 30 * 15); t++) {
    const out = s.step([who.play(snap)], who.look);
    snap = out.snapshot;
    if (locked < 0 && out.events.some((e) => e.type === 'mission' && e.phase === 'run/locked')) locked = t;
    if (g.acts.big?.step === 5 && p.floored) {
      if (down < 0) {
        const course = s.game.world.course!, i = course.piece('wing'), wave = course.def.pieces![i].fronts![0], at = starts(course, i, wave);
        const distance = Math.hypot(at[0] - p.position[0], at[2] - p.position[2]);
        assert.ok(course.age(i, g.time) - wave.t >= arrives(wave, distance), 'he fell before the front reached him');
        hit = [p.position[0], p.position[2]];
        down = t;
      }
      assert.equal(t, down + floor, 'the fall was interrupted');
      assert.equal(p.stance, 'dive');
      moved = Math.max(moved, Math.hypot(p.position[0] - hit![0], p.position[2] - hit![1]));
      floor++;
    }
    if (armed < 0 && g.objective?.id === 'armed') armed = t;
    let n = 0;
    for (let i = 0; i < v.count; i++) if (/^line/.test(g.army.groups[g.army.group[i]] ?? '') && g.army.hp[i] > 0 && !v.pose[i] && g.army.rage[i] > 0) n++;
    if (armed >= 0 && n > 2) press++;
  }
  assert.ok(moved > 1, 'the front did not carry his momentum into the fall');
  assert.ok(floor >= 33, `only ${floor} ticks from the front to standing`);
  assert.ok(locked >= 0 && down > locked && down - locked < 30 * 10, `locked ${locked}, down ${down}`);
  // He falls, slides and gets up by himself now (bodies.ts): 0.8 s at least from where he lies still.
  assert.ok(floor >= 24 && floor <= 75, `on the ground for ${floor} ticks`);
  assert.ok(armed > 0 && armed - down < 30 * 9, `down ${down}, armed ${armed}`);
  // Somebody whose friend has just been killed beside him may lose his temper on top of that, for a moment.
  assert.ok(press < 30 * 15 * 0.15, `more than two of the line pressed him at once for ${press} ticks of ${30 * 15}`);
});

// Four of them once lay under the floor of building 4, among them the cartridges for the first fight.
test('whatever lies about for the errand can be taken', { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../../tools/lab/level.ts');
  const s = new Session({ mission: M.id, seed: 1, act: 'armed', players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(M.id))()), w = s.game.world;
  for (let t = 0; t < 10; t++) s.step([]);
  const under = s.game.s.pickups.filter(({ position: [x, y, z] }) => ![0, 1, 2, 3, 4, 5, 6, 7].some((k) => {
    const px = x + Math.cos(k * 0.785) * 1.5, pz = z + Math.sin(k * 0.785) * 1.5;
    return !w.covered(px, w.groundHeight(px, pz, y + 0.8) + 1, pz, x, y + 0.16, z);
  }));
  assert.deepEqual(under.map((q) => `${q.reward} ${q.position.map((n) => n.toFixed(1))}`), []);
});

// In three of four games one drove off with three still in a fight, or the truck was a wreck before they had the cables.
test('a crew gets its truck: nobody sits in it before it runs, nobody breaks it, and it waits for all of them, but not for ever', { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../../tools/lab/level.ts'), { enter } = await import('../../src/sim/vehicles.ts'), level = await levelFor(M.id);
  const game = (act: string, crew: number) => {
    const s = new Session({ mission: M.id, seed: 1, act, players: ['raghav', 'aadin', 'raghav', 'aadin'].slice(0, crew).map((character, id) => ({ id, character, name: '' })) } as never, level()), g = s.game, truck = g.s.vehicles.find((v) => v.tag === 'truck')!;
    // They cannot be hurt here and stay where they are put.
    const stay = (i: number, away: number) => { const p = g.s.players[i]; if (p.vehicle === null) p.position = [truck.position[0] - away, truck.position[1], truck.position[2] + 1]; p.health = 100; };
    const run = (seconds: number, each: () => void) => { for (let t = 0; t < seconds * 30; t++) { each(); s.step([]); } };
    return { g, truck, stay, run };
  };
  for (const act of ['armed', 'truck']) {
    const { g, truck, stay, run } = game(act, 4);
    run(1, () => stay(0, 2.4));
    assert.equal(enter(g, g.s.players[0], false), false, `${act}: the doors are open`);
    truck.health = 0;
    run(0.2, () => stay(0, 2.4));
    assert.ok(truck.health >= 300, `${act}: broken, ${truck.health}`);
  }
  // Alone everything is as it was.
  { const { g, stay, run } = game('armed', 1); run(1, () => stay(0, 2.4)); assert.equal(enter(g, g.s.players[0], false), true); }
  const { g, truck, stay, run } = game('drive', 4), all = (away: number) => () => [0, 1, 2, 3].forEach((i) => stay(i, i ? away : 2.4));
  run(1, all(40));
  assert.ok(enter(g, g.s.players[0]), 'it runs, and he cannot get in');
  truck.health = 0;
  run(5, all(40));
  assert.ok(truck.throttleLocked && truck.health >= 440, `it does not wait, or it is a wreck: ${truck.health}`);
  assert.ok(Math.hypot(g.s.objective!.target![0] - truck.position[0], g.s.objective!.target![2] - truck.position[2]) < 3, 'the others are not shown the truck');
  // A wreck puts out whoever sat in it, and it runs again.
  enter(g, g.s.players[0]);
  // Two at the doors and one still on his way: it stands. All of them there: they are pulled in, and it goes.
  run(1, () => [0, 1, 2, 3].forEach((i) => stay(i, i === 3 ? 20 : 2.4)));
  assert.ok(truck.throttleLocked, 'it leaves one of them behind');
  run(0.2, all(2.4));
  assert.deepEqual(g.s.players.map((p) => p.vehicle), [truck.id, truck.id, truck.id, truck.id], 'not all of them sit in it');
  assert.ok(!truck.throttleLocked, 'all sit in it, and it stands');
  // Somebody who never comes holds up nobody for more than a minute.
  const late = game('drive', 2);
  late.run(1, () => { late.stay(0, 2.4); late.stay(1, 60); });
  enter(late.g, late.g.s.players[0]);
  late.run(55, () => { late.stay(0, 2.4); late.stay(1, 60); });
  assert.ok(late.truck.throttleLocked, 'it leaves too early');
  late.run(6, () => { late.stay(0, 2.4); late.stay(1, 60); });
  assert.ok(!late.truck.throttleLocked, 'one man holds up everybody');
  // Empty when the minute is over: it still takes along whoever stands beside it.
  const free = game('drive', 3), near = () => [0, 1, 2].forEach((i) => free.stay(i, i ? 7 : 2.4));
  free.run(65, near);
  assert.ok(free.truck.throttleLocked, 'free for the first who comes, and the others stand beside it');
  enter(free.g, free.g.s.players[0]);
  free.run(0.2, near);
  assert.deepEqual(free.g.s.players.map((p) => p.vehicle), [free.truck.id, free.truck.id, free.truck.id], 'one of three drives off alone');
});

test('the lead car clears the parked escape car, the fallen wreck and the bus', async () => {
  const { convoyPose, S } = await import('../../content/missions/01-quiet-hours/drive.ts');
  const { START, on } = await import('../../content/missions/01-quiet-hours/places.ts');
  const { CARS } = await import('../../src/shared/car-specs.ts');
  const wreck = on(S.stone + 5, 2.6), bus = on(S.bus, 1);
  const parked = [
    { x: 3548.5, z: -407.5, yaw: 0.8, spec: CARS.sedan! },
    { x: wreck.at[0], z: wreck.at[2], yaw: wreck.yaw + 1.45, spec: CARS.sedan! },
    { x: bus.at[0], z: bus.at[2], yaw: bus.yaw + 1.35, spec: CARS.bus! },
  ];
  let last = convoyPose(START + 23);
  for (let s = START + 23; s < 1340; s += 0.25) {
    const p = convoyPose(s);
    assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < 0.4, 'jump at ' + s);
    last = p;
    for (const q of parked) {
      const dx = p.x - q.x, dz = p.z - q.z;
      if (Math.hypot(dx, dz) > 12) continue;
      // The projected body rectangles must be separate on at least one axis.
      assert.ok([p.yaw, q.yaw, p.yaw + Math.PI / 2, q.yaw + Math.PI / 2].some(a => {
        const radius = (yaw: number, spec: typeof q.spec) =>
          Math.abs(Math.cos(yaw - a)) * spec.wide + Math.abs(Math.sin(yaw - a)) * spec.long;
        return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) > radius(p.yaw, CARS.sedan!) + radius(q.yaw, q.spec) + 0.25;
      }), 'body overlap at ' + s);
    }
  }
});

test('the mechanic takes 90 s alone or 75 with the clips held, even with four hands', async () => {
  const { charge } = await import('../../content/missions/01-quiet-hours/index.ts');
  const level = (elapsed: number, work: number) => charge({ elapsed, work: () => work } as never);
  assert.ok(level(74.99, 1) < 1);
  assert.equal(level(75, 1), 1);
  assert.ok(level(89.99, 0) < 1);
  assert.equal(level(90, 0), 1);
});

test('time in earlier acts cannot complete the later truck objective', () => {
  const truck = M.acts!.find((a) => a.id === 'truck')!;
  for (const id of ['home', 'run', 'armed']) {
    assert.equal(truck.done({ id, elapsed: 120, work: () => 0 } as never), false);
  }
});
