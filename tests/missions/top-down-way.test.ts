import test from 'node:test';
import assert from 'node:assert/strict';
import { areas, building, floorOf, inTower, spot, storey } from '../../content/missions/09-top-down/places.ts';
import { Button } from '../../src/shared/types.ts';
import type { PlayerState, SimEvent, Vec3 } from '../../src/shared/types.ts';
import { built, flat, M, tower, type Tower } from './tower.ts';

// ---- The long way down: what is between the stairs
/** As if they had come this far. The floors above are down, and they stand where this act begins. */
async function later(act: string, at: Vec3, crew = 1, seed = 3) {
  const t = await tower(crew, seed), { g } = t, n = g.s.counters, order = M.acts!.map((a) => a.id), after = (id: string) => order.indexOf(act) >= order.indexOf(id);
  t.step();
  const done = ['throw/0', 'fell/0', 'fell/1', 'guard/found', 'guard/follows', 'fell/2', 'fell/3', 'lean/skip', 'said/broken'];
  if (after('ward')) done.push('fell/4', 'fell/5', 'cloth/done', 'stairs/gone', 'lift/go', 'lift/down');
  if (after('saws')) done.push('ward/asked', 'ward/lit', 'ward/crack', 'ward/moved');
  if (after('last')) done.push('two/seen', 'two/slack', 'two/leans', 'two/stands');
  if (after('knocking') && !after('down')) done.splice(3);
  for (const id of done) n[id] = g.s.time;
  if (after('lift')) (n['cloth/times'] = 2), (n['cloth/done'] = g.s.time);
  g.runtime.act({ goto: act } as never);
  g.s.players.forEach((p, i) => t.put(p, [at[0] + 0.7 * i, at[1], at[2]]));
  t.step();
  const p = g.s.players[0], hold = (q: Vec3, seconds: number, buttons: number = Button.use) => { t.put(p, q); t.wait(0.3); t.wait(seconds, (_, i) => (i ? {} : { buttons })); };
  const quiet = () => g.s.army.hp.fill(0), until = (what: () => boolean, seconds: number, drive?: Parameters<Tower['step']>[0]) => { for (let k = 0; k < seconds * 30 && !what(); k++) t.step(drive); return what(); };
  const has = (id: string) => t.heard.includes(id);
  return { ...t, n, p, hold, quiet, until, has };
}

test('the aerial slips in the middle of her sentence, and the next corner waits until somebody has held it', built, async () => {
  const t = await tower(1), { g } = t, p = g.s.players[0], n = g.s.counters, radio = spot(12, 4.9, 3.9), foot = spot(12, 1.1, -4.2);
  const at = (q: Vec3, seconds: number) => { for (let k = 0; k < seconds * 30; k++) { if (k % 15 === 0) g.s.army.hp.fill(0); if (flat(p.position, q) > 0.6) t.put(p, q); t.step(() => ({ buttons: Button.use })); } };
  t.wait(0.5);
  at(radio, 2.4);
  assert.ok(t.heard.includes('radio/on'));
  for (let k = 0; k < 30 * 40 && !t.heard.includes('mast/down'); k++) { if (k % 15 === 0) g.s.army.hp.fill(0); t.step(); }
  assert.ok(t.heard.includes('mast/down'), 'the stone takes it');
  const mast = M.props!.find((q) => q.id === 'mast')!.at as Vec3, up: Vec3 = [foot[0], g.world.groundHeight(foot[0], foot[2], mast[1] + 0.6), foot[2]];
  at(up, 6);
  assert.ok(t.heard.includes('mast/up'));
  at(radio, 1.6);
  assert.ok(t.heard.includes('radio/answer'));
  t.wait(6);
  assert.ok(t.heard.includes('mast/slips') && !t.heard.includes('mast/held'));
  assert.equal(n['fell/1'], undefined, 'nobody throws at the corner it stands on');
  at(up, 16);
  assert.ok(t.heard.includes('mast/held'));
  t.wait(6);
  assert.equal(t.act(), 'knocking');
});

test('the door on nine: with the bar, and ten goes on sleeping', built, async () => {
  const t = await later('knocking', spot(9, -5.4, -8.7)), { g, has } = t;
  assert.ok(t.until(() => has('door/heard'), 2));
  t.wait(0.2);
  assert.equal(t.act(), 'door');
  t.put(t.p, spot(10, 1.9, 3.6));
  t.wait(6);
  t.hold(spot(10, 1.9, 3.6), 1.4);
  assert.ok(has('bar/taken'));
  t.hold(spot(9, -5.2, -8.9), 6);
  assert.ok(has('door/open'), 'it gives');
  assert.ok(!has('ten/woken'), 'and nobody has woken up');
  t.put(t.p, spot(9, -5.2, -11.4));
  assert.ok(t.until(() => has('guard/found'), 3));
  assert.equal(t.act(), 'down');
  // His last round, and then he comes along.
  const seen = ['guard/pane', 'guard/handle', 'guard/book'];
  assert.ok(t.until(() => seen.every(has), 80), t.heard.filter((h) => h.startsWith('guard')).join());
  assert.ok(t.until(() => t.n['guard/follows'] !== undefined, 12));
});

test('the door on nine: through the wall, and ten is awake', built, async () => {
  const t = await later('knocking', spot(9, -5.4, -8.7)), { g, has } = t, { explode } = await import('../../src/sim/combat.ts');
  t.wait(1);
  const wall = g.world.boxes.find((q, i) => q.b === building && q.owner === i && q.panel.kind === 'partition' && Math.hypot(...inTower(q.panel.center[0], q.panel.center[2]).map((v, k) => v - [-5.42, -10.68][k])) < 0.5 && storey(q.panel.center[1] - q.panel.half[1] + 0.3) === 9)!;
  for (let k = 0; k < 6 && !has('door/open'); k++) { explode(g, [...wall.panel.center] as Vec3, 3, 'boulder', 600); t.wait(0.4); }
  assert.ok(has('door/open') && has('ten/woken'));
});

test('whoever drops to eight before he has been at the door finds the stairs on his side free', built, async () => {
  for (const [x, side] of [[4, 0], [-9, 1]] as const) {
    const t = await later('knocking', spot(8, x, 3)), { g } = t;
    for (let k = 0; k < 30 * 12; k++) { if (k % 15 === 0) t.quiet(); t.step(); }
    assert.ok(t.has('eight/desks/' + side), t.heard.filter((h) => h.startsWith('eight')).join());
    assert.equal(g.s.counters['lean/go'], undefined, 'and it waits for him');
  }
});

/** Down on the roof of the lift, with everybody on it. */
async function ride(crew: number) {
  const t = await later('lift', spot(5, -3, -3), crew);
  const { g } = t;
  // Those three things are only on once the stairs are gone, so everything as it is after the third stone.
  assert.ok(t.until(() => t.n['stairs/gone'] !== undefined, 8), 'the stairs go');
  for (const id of ['load0', 'load1']) if (!g.s.used.includes(id)) g.s.used.push(id);
  g.s.players.forEach((p, i) => t.put(p, spot(5, -3.6 + 0.45 * i, -3 + 0.2 * (i % 2), 0.06)));
  t.wait(0.5);
  g.s.used.push('brake');
  assert.ok(t.until(() => t.n['lift/go'] !== undefined, 12), 'it goes');
  return t;
}
for (const [crew, helps] of [[1, true], [4, false]] as const)
  test(`the lift with ${crew}: it stops, it hangs, it goes on${helps ? ' as soon as somebody pushes' : ' by itself after a while'}, and nobody is hurt`, built, async () => {
    const t = await ride(crew), { g, has } = t;
    let worst = 100;
    const safe = (seconds: number, what: () => boolean) => { for (let k = 0; k < seconds * 30 && !what(); k++) { t.step(undefined, false); worst = Math.min(worst, ...g.s.players.map((p) => p.health)); } return what(); };
    assert.ok(safe(40, () => has('lift/jam')));
    for (const id of ['lift/stops', 'lift/chest', 'lift/looks', 'lift/knock']) assert.ok(has(id), id);
    const from = g.s.time;
    if (helps) { t.wait(2); g.s.used.push('hook'); }
    assert.ok(safe(60, () => has('lift/free')));
    assert.ok(helps ? g.s.time - from < 30 * 4 : g.s.time - from > 30 * 20, 'after ' + (g.s.time - from) / 30);
    assert.ok(safe(20, () => has('lift/down')));
    assert.ok(!has('lift/heard'));
    assert.equal(worst, 100, 'whoever keeps still is a sack of flour');
    for (const p of g.s.players) assert.equal(floorOf(p), 3);
    t.wait(13);
    assert.equal(t.act(), 'ward');
  });

test('the lift: a shot over their heads, and they let go of the brake', built, async () => {
  const t = await ride(1), { g, has } = t;
  assert.ok(t.until(() => has('lift/chest'), 30));
  t.wait(0.4, () => ({ buttons: Button.fire }));
  assert.ok(has('lift/heard'));
  assert.ok(t.until(() => has('lift/down'), 12));
  assert.ok(g.s.players[0].health > 0 && floorOf(g.s.players[0]) === 3);
});

test('the hospital: a lamp, three men, and nobody lifts them twice; what went astray before does not count', built, async () => {
  const t = await later('lift', spot(5, -9, 3)), { g, has, n } = t, a = g.s.army;
  g.runtime.act({ goto: 'ward' } as never);
  t.put(t.p, spot(3, 2.4, 2));
  t.step();
  // Hit by something that was still in the air.
  const code = a.groups.indexOf('wounded'), one = [...a.group].findIndex((q, i) => q === code && a.hp[i] > 0);
  a.hp[one] -= 1;
  t.wait(5);
  assert.ok(!has('ward/shot'), 'nobody holds that against them');
  assert.ok(n['ward/asked'] !== undefined, 'he asks');
  t.hold(spot(3, 2.6, 2.9), 15.5);
  assert.ok(has('ward/light') && has('ward/hit'));
  assert.ok(t.until(() => has('ward/crack'), 3));
  for (const k of [0, 1, 2]) {
    const h = g.s.people.find((q) => q.id === 'bed' + k)!;
    assert.equal(h.kind, 'wounded');
    const [x, y] = inTower(h.position[0], h.position[2]);
    t.hold(spot(3, x, y - 0.7), 2.4);
    assert.equal(h.mode, 'carry', 'he has number ' + k);
    t.put(t.p, spot(3, 1.4, 1.4));
    assert.ok(t.until(() => has('ward/bed/' + k), 3), 'he lies in the middle of the house');
  }
  assert.ok(t.until(() => t.act() === 'saws', 14), t.act());
  t.hold(spot(3, 1.2, 1.2), 2);
  assert.ok(!t.p.carrying, 'they have been carried once');
});

/** Three ropes. Slowly and one after the other, or not at all. */
test('the archive: whoever stays between the shelves cuts three ropes, and holds the beam', built, async () => {
  const t = await later('saws', spot(2, -9.4, 9)), { g, has } = t;
  t.wait(0.5);
  for (const [k, [x, y]] of ([[-9.4, 10], [5.4, 10.2], [-4.9, -9.6]] as const).entries()) {
    // The man with his ear on the column hears, and it is about hands here, not about eyes.
    g.s.counters['two/eye'] = 0;
    t.hold(spot(2, x + (k === 1 ? 0.8 : -0.4), y - (k === 2 ? -0.8 : 0.4)), 3.2);
    assert.ok(has('two/rope/' + k), 'rope ' + k);
  }
  assert.ok(!has('two/alarm'), 'nobody has seen anybody');
  assert.ok(t.until(() => has('two/leans'), 8));
  assert.ok(!t.heard.some((h) => h.startsWith('two/gives')), 'nothing has given way');
  t.hold(spot(2, 1.9, 5.7), 12.5);
  assert.ok(has('two/presses') && has('two/stands'));
  assert.ok(t.until(() => t.act() === 'last', 6), t.act());
});

test('the archive: loud, somebody outside pulls, and it still goes on', built, async () => {
  const t = await later('saws', spot(2, -1.4, 3)), { has } = t;
  t.wait(1);
  t.wait(0.5, () => ({ buttons: Button.fire }));
  assert.ok(t.until(() => has('two/alarm'), 4));
  assert.ok(t.until(() => has('two/gives/0') || has('two/gives/1') || has('two/gives/2'), 20));
  assert.ok(t.until(() => t.act() === 'last', 100), t.act());
  assert.ok(t.p.health > 0);
});

test('the archive: with nobody left at the windlass nothing is pulled', built, async () => {
  const t = await later('saws', spot(2, -1.4, 3)), { has, g } = t, a = g.s.army;
  t.wait(2);
  const code = a.groups.indexOf('windlass'), two = [...a.group].flatMap((q, i) => (q === code && a.hp[i] > 0 ? [i] : []));
  assert.equal(two.length, 2);
  for (const i of two) assert.ok(floorOf({ position: [a.view.x[i], a.view.y[i], a.view.z[i]] } as unknown as PlayerState) === 2, 'they stand on the canopy');
  t.wait(0.5, () => ({ buttons: Button.fire }));
  assert.ok(two.every((i) => a.view.pose[i] === 4), 'and have their backs to the house');
  for (const i of two) a.hp[i] = 0;
  assert.ok(t.until(() => has('two/leans'), 5));
  t.wait(20);
  assert.ok(!t.heard.some((h) => h.startsWith('two/gives')));
});

test('the last man: over the bridge between lowered crossbows, or not', built, async () => {
  for (const shoots of [false, true]) {
    // Whoever has him on his back has no hand free. It is the friend who raises his gun.
    const t = await later('last', spot(3, -1.2, 2), shoots ? 2 : 1), { g, has } = t;
    assert.ok(t.until(() => has('ward/empty'), 3));
    const h = g.s.people.find((q) => q.id === 'last')!, [x, y] = inTower(h.position[0], h.position[2]);
    t.hold(spot(3, x, y - 0.7), 2.4);
    assert.equal(h.mode, 'carry');
    t.put(t.p, spot(3, 18, -1));
    t.wait(1);
    assert.ok(has('bridge/lowers'));
    if (shoots) {
      t.wait(0.6, (_, i) => ({ buttons: i ? Button.fire : 0 }));
      assert.ok(t.until(() => has('pact/broken') || t.act() === 'out', 4));
      assert.ok(t.until(() => t.act() === 'out', 5), t.act());
      continue;
    }
    t.put(t.p, [areas.litter.center[0] + 1, areas.litter.center[1] + 0.2, areas.litter.center[2]]);
    assert.ok(t.until(() => has('last/home'), 3));
    assert.ok(t.until(() => t.act() === 'drive', 4), t.act());
  }
});

test('the drive: he looks in, they make room, and they are home; whoever gets out is driven after', built, async () => {
  const { person } = await import('../../tools/lab/person.ts'), { led } = await import('../../src/lab/adapter.ts');
  for (const leaves of [false, true]) {
    const t = await later('last', spot(3, 20, -1)), { g, has, n } = t;
    t.wait(0.5);
    n['last/home'] = g.s.time;
    const h = g.s.people.find((q) => q.id === 'last')!;
    h.position = [...areas.litter.center];
    t.put(t.p, [areas.van.center[0] + 3, areas.van.center[1], areas.van.center[2]]);
    const bot = person(g, 5, 0);
    let snap = g.tick().snapshot, worst = 100;
    for (let k = 0; k < 30 * 170 && !has('drive/home'); k++) {
      const out = leaves && has('drive/pass');
      // Out of it, and never in again. He goes along beside it.
      const v = g.s.vehicles.find((q) => q.kind === 'suburban')!;
      if (out && t.p.vehicle !== null) { v.occupants.splice(0); t.p.vehicle = null; }
      if (out && k % 20 === 0) t.put(t.p, [v.position[0] + 5, g.world.groundHeight(v.position[0] + 5, v.position[2], v.position[1] + 1), v.position[2]]);
      g.input(1, out ? { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 } : { ...bot.play(led(g, snap)), seq: g.s.time + 1 });
      const r = g.tick();
      snap = r.snapshot;
      for (const e of r.events) if (e.type === 'mission' && e.phase) t.heard.push(String((e as { signal?: string }).signal ?? e.phase));
      worst = Math.min(worst, t.p.health);
    }
    const drive = t.heard.filter((q) => q.startsWith('drive')).join();
    for (const id of ['drive/halt', 'drive/stood', 'drive/looks', 'drive/pass', 'drive/home']) assert.ok(has(id), id + ' of ' + drive);
    assert.equal(has('drive/lena'), leaves, drive);
    if (!leaves) for (const id of ['drive/throw', 'drive/kin', 'drive/found', 'drive/through']) assert.ok(has(id), id + ' of ' + drive);
    assert.ok(worst > 60, 'nobody shoots at them: ' + worst);
    assert.ok(t.until(() => t.act() === 'look', 8), t.act());
  }
});
