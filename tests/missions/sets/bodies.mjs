import assert from 'node:assert/strict';
import test from 'node:test';
import { SET_ID, stands } from '../../../src/shared/stage-set.ts';
import { Button } from '../../../src/shared/types.ts';
import { applyDamage } from '../../../src/client/core/level.ts';
import { setTick } from '../../../src/sim/stage-set.ts';
import { Game } from '../../../src/sim/index.ts';
import { startAt } from '../../../src/sim/start-at.ts';
import { levelFor } from '../../../tools/lab/level.ts';
import { differs, gather, join } from '../../../tools/sets/build.mjs';
import { loadCars } from '../../../tools/sets/scene.mjs';
import { kept } from './sets.mjs';

const ID = '02-toll-road',
  ONLY = (act) => act === 0,
  first = (set) => ({
    things: set.things.flatMap((t) => {
      const when = t.when.filter((w) => w.acts.includes(0)).map((w) => ({ ...w, acts: [0] }));
      return when.length ? [{ ...t, when }] : [];
    }),
  });

test('a crate that somebody puts on a stage is missed at once, and so is one that he takes away', async () => {
  await loadCars();
  const at = [2575, -24.9, -447];
  const more = join(await gather(ID, ONLY, (score) => (f) => (score(f), f.put('forgotten', 'crate', at, { yaw: 0.4 }))));
  const added = differs(more, first(kept(ID)));
  assert.equal(added.length, 1, added.join('\n'));
  assert.match(added[0], /forgotten \(crate\).*no body/);
  const less = join(
    await gather(ID, ONLY, (score) => (f) => (score(f), f.notes.splice(0, f.notes.length, ...f.notes.filter((n) => n.key !== 'camppot')))),
  );
  const gone = differs(less, first(kept(ID)));
  assert.equal(gone.length, 1, gone.join('\n'));
  assert.match(gone[0], /camppot .*not drawn/);
  // Cloth gives way: no body, and no complaint either.
  const soft = join(await gather(ID, ONLY, (score) => (f) => (score(f), f.put('cloak', 'shawl', at))));
  assert.deepEqual(differs(soft, first(kept(ID))), []);
});

test('a thing is there in its acts, until its signal, after another one, and while the prop lies there', () => {
  const thing = (w) => ({ key: 'x', model: 'crate', surface: 'wood', boxes: [], when: [w] });
  const state = (act, tick, told, at) => ({
    act,
    tick,
    told: new Map(told),
    prop: () => (at ? { active: true, position: at } : undefined),
  });
  assert.ok(stands(thing({ acts: [1] }), state(1, 5, [])));
  assert.ok(!stands(thing({ acts: [1] }), state(0, 5, [])));
  assert.ok(!stands(thing({ acts: [1], until: ['a'] }), state(1, 5, [['a', 3]])));
  const later = thing({ acts: [1], from: ['a', 30], ends: ['b'], with: ['c'] });
  assert.ok(
    !stands(
      later,
      state(1, 40, [
        ['a', 20],
        ['c', 1],
      ]),
    ),
    'too early',
  );
  assert.ok(!stands(later, state(1, 90, [['a', 20]])), 'without the other signal');
  assert.ok(
    stands(
      later,
      state(1, 90, [
        ['a', 20],
        ['c', 1],
        ['b', 10],
      ]),
    ),
    'b came first',
  );
  assert.ok(
    !stands(
      later,
      state(1, 90, [
        ['a', 20],
        ['c', 1],
        ['b', 60],
      ]),
    ),
    'b came after it',
  );
  const tied = thing({ acts: [1], at: [['p', 1, 2, 3]] });
  assert.ok(stands(tied, state(1, 5, [], [1, 2, 3])));
  assert.ok(!stands(tied, state(1, 5, [], [1.5, 2, 3])));
  assert.ok(!stands(tied, state(1, 5, [])));
});

test('host, client and a restored game have the same things, and a thing appears only once the player is out of it', async () => {
  const load = await levelFor(ID),
    options = () => [{ mission: ID, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, load()];
  const g = new Game(...options()),
    // The world of a client: the same start, and from then on nothing but the events.
    other = new Game(...options()).world,
    base = g.world.panelBase(SET_ID),
    { things } = g.mission.set,
    count = things.length,
    up = (w) => Array.from({ length: count }, (_, i) => (w.hp[base + i] > 0 ? 1 : 0)).join('');
  const step = (n) => {
    for (let k = 0; k < n; k++) applyDamage(other, structuredClone(g.tick().events));
  };
  step(3);
  assert.ok(up(g.world).includes('1'));
  assert.equal(up(other), up(g.world));
  const i = things.findIndex((t) => t.key === 'camppot'),
    [x, y, z] = things[i].boxes[0];
  assert.ok(g.world.hp[base + i] > 0);
  // Solid for a body, for a shot and for the lens, in both worlds.
  for (const w of [g.world, other]) {
    assert.ok(w.blocked(x, y - 0.2, z, 0.3, 1.6, true), 'a man stands in it');
    assert.ok(w.ray(x - 4, y, z, 1, 0, 0, 6) >= 0, 'a shot goes through it');
  }
  const before = g.copy(),
    was = up(g.world);
  g.runtime.act({ signal: 'down/pot' });
  step(2);
  assert.equal(g.world.hp[base + i], 0, 'the broken one is no longer drawn and still stops people');
  assert.equal(up(other), up(g.world));
  assert.ok(!g.world.blocked(x, y - 0.2, z, 0.2, 1.4, true));
  // Back to the save with somebody on the spot: it waits for him.
  g.restore(before);
  step(1);
  assert.equal(up(g.world), was, 'a restored game has the things of its moment');
});

test('the same step gives the same things twice over', async () => {
  const load = await levelFor(ID);
  const run = () => {
    const g = new Game({ mission: ID, seed: 7, players: [{ id: 0, character: 'raghav', name: '' }] }, load()),
      out = [];
    for (let k = 0; k < 90; k++) {
      if (k === 20) g.runtime.act({ signal: 'down/tentA' });
      out.push(
        ...g
          .tick()
          .events.filter((e) => e.type === 'walls')
          .map((e) => JSON.stringify([k, e])),
      );
    }
    return out;
  };
  const a = run();
  assert.ok(a.some((s) => s.includes(String(SET_ID))));
  assert.deepEqual(run(), a);
});

test('what comes while a player or a car is in it becomes solid only once they are out, and beside it at once', async () => {
  const load = await levelFor(ID),
    g = new Game({ mission: ID, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, load()),
    { things } = g.mission.set,
    i = things.findIndex((t) => t.key === 'camppot'),
    base = g.world.panelBase(SET_ID) + i,
    [x, , z] = things[i].boxes[0],
    p = g.s.players[0],
    car = g.s.vehicles.find((v) => v.kind === 'pickup') ?? g.s.vehicles[0];
  const y = g.world.groundHeight(x + 6, z, things[i].boxes[0][1] + 2);
  const at = (who, dx) => {
    who.position = [x + dx, y, z];
    who.velocity = [0, 0, 0];
  };
  const appears = () => {
    g.world.setPanel(base, false);
    g.events.length = 0;
    setTick(g);
    return g.world.hp[base] > 0;
  };
  at(car, 60);
  p.vehicle = null;
  at(p, 0);
  assert.equal(appears(), false, 'solid with a man in it');
  at(p, 5);
  assert.equal(appears(), true, 'not solid though he stands beside it');
  car.yaw = 0;
  at(car, 0.5);
  assert.equal(appears(), false, 'solid with a car in it');
  at(car, 6);
  assert.equal(appears(), true, 'not solid though the car stands beside it');
  // A soldier who runs through is let out first. One who only stands there does not hold it up: he may sit on it.
  const { army: a } = g.s,
    k = [...Array(a.view.count).keys()].find((n) => a.hp[n] > 0 && !a.aboard[n] && !a.climb[n]);
  const soldier = (dx, pose) => {
    a.view.x[k] = x + dx;
    a.view.y[k] = y;
    a.view.z[k] = z;
    a.view.pose[k] = pose;
    a.goX[k] = a.goZ[k] = a.ledV[k] = 0;
  };
  soldier(0, 7);
  assert.equal(appears(), false, 'solid with a fleeing soldier in it');
  soldier(5, 7);
  assert.equal(appears(), true, 'not solid though he runs beside it');
  soldier(0, 0);
  assert.equal(appears(), true, 'a soldier who only stands there holds it up');
  a.goX[k] = 1.4;
  a.goAt[k] = g.s.time;
  assert.equal(appears(), false, 'solid with a walking soldier in it');
});

test('who stands on it in a pose comes down when it is taken away', async () => {
  const load = await levelFor(ID),
    g = new Game({ mission: ID, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, load()),
    { army: a, players } = g.s,
    b = a.view;
  g.tick();
  // On the slope of the tent, half a metre up: less than the 0.6 m that a pose may hang over its floor.
  const [x, z] = [2588.46, -444.82],
    floor = g.world.groundHeight(x, z, -25.3),
    i = [...Array(b.count).keys()].find((k) => a.hp[k] > 0 && !a.boss[k] && !a.aboard[k] && !a.deck[k] && !a.climb[k]);
  assert.ok(i !== undefined);
  // He begins in a car. Falls are worked out near a player only, so he gets out and stands beside the tent.
  for (const v of g.s.vehicles) v.occupants = v.occupants.filter((o) => o !== players[0].id);
  players[0].vehicle = null;
  players[0].position = [x + 6, floor, z];
  const stand = () => {
    b.x[i] = x;
    b.z[i] = z;
    b.y[i] = floor + 0.52;
    b.pose[i] = 1;
    a.vy[i] = 0;
  };
  stand();
  g.tick();
  stand();
  g.runtime.act({ signal: 'down/tentA' });
  for (let k = 0; k < 30; k++) g.tick();
  assert.ok(Math.hypot(players[0].position[0] - x, players[0].position[2] - z) < 9, 'the player is not beside him');
  assert.ok(Math.hypot(b.x[i] - x, b.z[i] - z) < 1.5, 'he is somewhere else');
  assert.ok(b.y[i] - floor < 0.06, `he hangs ${(b.y[i] - floor).toFixed(2)} m over the ground`);
});

test('what hangs on a part of the town goes when that part goes', async () => {
  // The room that slides into the lake takes one tour boat with it and pushes the other away. At the mooring nothing is drawn after that, and a player in the
  // room was carried through a boat that only his body met.
  const id = '05-still-water',
    g = new Game({ mission: id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(id))()),
    w = g.world;
  startAt(g, 'hall');
  g.tick();
  for (const [key, piece] of [
    ['boat/east', 'barge'],
    ['boat/west', 'adrift'],
  ]) {
    const [x, y, z] = g.mission.set.things.find((t) => t.key === key).boxes[0],
      n = w.course.piece(piece),
      stops = () => w.blocked(x, y - 0.2, z, 0.3, 1.2, false);
    assert.ok(stops(), `${key} lies there and stops nobody`);
    g.runtime.act({ piece, do: 'start' });
    for (let k = 0; k < 90 && !(w.course.state.starts[n] > 0 && g.s.time > w.course.state.starts[n] + 1); k++) g.tick();
    assert.ok(w.course.begun(n), `${piece} has not begun`);
    assert.ok(!stops(), `${key} has gone and still stops people`);
  }
});

test('whoever begins at a later act stands beside its things and not in them', async () => {
  const id = '10-epiphany',
    g = new Game({ mission: id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(id))()),
    base = g.world.panelBase(SET_ID);
  startAt(g, 'star');
  g.tick();
  const { things } = g.mission.set,
    engine = things.findIndex((t) => t.key === 'engineBody' && t.when[0].acts.includes(g.s.step)),
    [x, , z] = things[engine].boxes.at(-1),
    p = g.s.players[0].position;
  assert.ok(g.world.hp[base + engine] > 0, 'the generator is drawn and nobody can lean on it');
  assert.ok(Math.hypot(p[0] - x, p[2] - z) > 0.5, 'he begins in the generator');
});

test('a thing on the ground is drawn where its body is, and not on top of it', async () => {
  const id = '04-new-year',
    g = new Game({ mission: id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(id))()),
    { set } = g.mission,
    w = g.world;
  await loadCars();
  const rows = (await gather(id)).filter((r) => r.ground && r.boxes);
  let seen = 0;
  for (const r of rows) {
    const own = set.things.findIndex((t) => t.key === r.key && t.model === r.model);
    if (own < 0) continue;
    const [x, y, z] = r.at,
      hp = w.panelBase(SET_ID) + own;
    w.hp[hp] = 0;
    const alone = w.thingFloor(x, y, z);
    w.hp[hp] = 100;
    assert.ok(
      Math.abs(w.thingFloor(x, y, z) - alone) < 1e-6,
      `${r.key} is lifted by its own body: ${w.thingFloor(x, y, z)} instead of ${alone}`,
    );
    // The ordinary floor is the top of it: whoever steps there stands on it.
    if (w.groundHeight(x, z, y + 0.65) > alone + 0.1) seen++;
  }
  assert.ok(seen > 0, 'nothing here that could lift itself: the test proves nothing');
});
test('whatever can be dragged comes along from every side, although it has a body where it stands', async () => {
  let tried = 0;
  for (const id of ['02-toll-road', '09-top-down', '10-epiphany']) {
    const make = await levelFor(id),
      { mission } = make(),
      things = mission.set.things;
    for (const [k, def] of (mission.props ?? []).entries()) {
      if (!def.heavy) continue;
      const t = things.find((t) => t.when.some((w) => w.at?.some(([prop]) => prop === def.id) && !w.from)),
        w = t?.when.find((w) => w.at?.some(([prop]) => prop === def.id) && !w.from);
      assert.ok(t, `${id}: ${def.id} has no body at all`);
      const [, X, Y, Z] = w.at.find(([prop]) => prop === def.id);
      // When the mission offers it is its own affair (the bales of 9 wait for the lift): here it is offered from the first act in which it stands there.
      const act = w.acts.find((n) => mission.acts[n]);
      let sides = 0,
        came = 0;
      for (let turn = 0; turn < 4; turn++) {
        const g = new Game({ mission: id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, make());
        startAt(g, mission.acts[act].id);
        const a = (turn * Math.PI) / 2,
          p = g.s.players[0],
          prop = g.s.props[k];
        const tick = (buttons) => {
          p.health = 100;
          prop.active = true;
          g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: buttons ? -1 : 0, yaw: a, pitch: 0, weaponSlot: 0, buttons });
          g.tick();
        };
        for (let n = 0; n < 20; n++) tick(0);
        // As near as he gets from there, looking at it. He goes backwards with it.
        let r = 0.5;
        const at = () => [X + Math.sin(a) * r, 0, Z + Math.cos(a) * r];
        for (; r < 2.2; r += 0.1) {
          const [x, , z] = at(),
            y = g.world.groundHeight(x, z, Y + 0.5);
          if (Math.abs(y - Y) < 0.5 && !g.world.blocked(x, y, z, 0.36, 1.7)) break;
        }
        if (r >= 2.2) continue;
        const [x, , z] = at();
        p.position = [x, g.world.groundHeight(x, z, Y + 0.5), z];
        p.velocity = [0, 0, 0];
        for (let n = 0; n < 75; n++) tick(Button.use);
        if (p.dragging === undefined && Math.hypot(prop.position[0] - X, prop.position[2] - Z) < 0.01) continue;
        sides++;
        if (Math.hypot(prop.position[0] - X, prop.position[2] - Z) > 0.3) came++;
      }
      tried++;
      assert.ok(sides > 2, `${id}: ${def.id} can be taken hold of from ${sides} sides`);
      assert.ok(came >= sides - 1, `${id}: ${def.id} is held fast by its own body: ${came} of ${sides} sides`);
    }
  }
  assert.equal(tried, 4);
});
