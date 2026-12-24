// Mission 9, act `down`: two of theirs with a chest on the same stairs. content/missions/09-top-down/crate.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { EDGE, HAMMER, LANDING, MEN, where } from '../../content/missions/09-top-down/crate.ts';
import { inTower, spot } from '../../content/missions/09-top-down/places.ts';
import { Button } from '../../src/shared/types.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { built, flat, M, tower, toward } from './tower.ts';

/** On nine, his round done except for the book, and nobody of theirs near. */
async function stairs(crew = 1, seed = 5, at: Vec3 = spot(9, ...EDGE, 0.05)) {
  const t = await tower(crew, seed), { g } = t, n = g.s.counters;
  t.step();
  for (const id of ['throw/0', 'fell/0', 'fell/1', 'fell/2', 'warn/0', 'warn/1', 'warn/2', 'guard/found', 'guard/follows', 'said/broken', 'radio/answered']) n[id] = g.s.time;
  g.s.army.hp.fill(0);
  g.runtime.act({ goto: 'down' } as never);
  g.s.players.forEach((p, i) => { const [x, y] = inTower(at[0], at[2]), q = spot(9, x + [0, 1.2, 2.4, 1.2][i], y + [0, 0.6, 0, 1.6][i]); t.put(p, [q[0], at[1], q[2]]); });
  t.step();
  const has = (id: string) => t.heard.includes(id), until = (what: () => boolean, seconds: number, drive?: Parameters<typeof t.step>[0], safe = true) => { for (let k = 0; k < seconds * 30 && !what(); k++) t.step(drive, safe); return what(); };
  const man = (k: number) => { const a = g.s.army, code = a.groups.indexOf(MEN[k]); for (let i = 0; i < a.view.count; i++) if (code >= 0 && a.group[i] === code && a.hp[i] > 0) return i; return -1; };
  const place = (i: number): Vec3 => { const v = g.s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
  return { ...t, n, p: g.s.players[0], has, until, man, place };
}

for (const crew of [1, 4])
  test(`${crew} at the edge of the light: nobody is seen, and the hammer is fetched`, built, async () => {
    const t = await stairs(crew), { g, has, until } = t;
    assert.ok(until(() => has('crate/steps'), 2), 'they are heard overhead');
    const from = g.s.time;
    assert.ok(until(() => t.n['crate/s'] > HAMMER - 3, 20));
    assert.ok(g.s.time - from > 30 * 4, 'long before one sees them');
    for (const id of ['crate/down', 'crate/hammer', 'crate/found', 'crate/up', 'crate/there']) assert.ok(until(() => has(id), 20, undefined, false), id);
    assert.ok(!has('crate/heard'));
    assert.ok(g.s.players.every((p) => p.health === 100));
    assert.equal(t.act(), 'down', 'and the big moment waits for them, not for the chest');
  });

test('the marker keeps to the dark while they are on the stairs, and then it goes down', built, async () => {
  const t = await stairs(), { g, has, until } = t, dark = spot(9, ...EDGE), near = () => flat(g.s.objective!.target as unknown as Vec3, dark) < 0.5;
  assert.ok(until(() => has('crate/down'), 25));
  assert.ok(near(), JSON.stringify(g.s.objective));
  assert.ok(until(() => has('crate/there'), 40));
  t.step();
  assert.ok(!near());
});

test('over the low wall between the flights, while the two of them talk', built, async () => {
  const t = await stairs(), { p, has, until } = t;
  assert.ok(until(() => has('crate/down'), 25));
  t.put(p, spot(9, -6.2, -4, -1.1));
  let k = 0;
  const eight = () => p.position[1] < spot(8, 0, 0, 0.4)[1] && p.stance !== 'air';
  assert.ok(until(eight, 9, () => {
    const [x] = inTower(p.position[0], p.position[2]);
    k++;
    return { yaw: toward(p, x > -7.6 ? spot(9, -9.5, -4) : spot(9, -8.1, 1)), walk: 1, buttons: Button.crouch | (x > -7.4 && k % 10 < 3 ? Button.jump : 0) };
  }, false), 'he is on eight');
  assert.ok(!has('crate/heard'));
  assert.ok(p.health > 80, 'and has all his bones: ' + p.health);
});

test('in the light: one of them wonders, and then there are two men to deal with', built, async () => {
  const t = await stairs(), { p, has, until } = t;
  assert.ok(until(() => has('crate/down'), 25));
  t.put(p, spot(9, -6.1, -4.6, -1.2));
  assert.ok(until(() => has('crate/wonders'), 2));
  assert.ok(until(() => has('crate/heard'), 2));
  assert.ok(until(() => p.health < 100, 12, undefined, false), 'they mean it');
});

test('a shot is an answer as well', built, async () => {
  const t = await stairs(), { has, until } = t;
  assert.ok(until(() => has('crate/steps'), 3));
  t.wait(2);
  assert.ok(until(() => has('crate/heard'), 2, () => ({ buttons: Button.fire })));
});

test('quietly: first the one who looks for his hammer, then the one who looks for him, and the lamp is theirs', built, async () => {
  const t = await stairs(), { p, has, until, man, place } = t;
  assert.ok(until(() => has('crate/found'), 40));
  const strike = (k: number) => {
    const i = man(k), at = place(i), yaw = t.g.s.army.view.yaw[i];
    t.put(p, [at[0] + 1.1 * Math.sin(yaw), at[1] + 0.05, at[2] + 1.1 * Math.cos(yaw)]);
    return until(() => man(k) < 0, 1.6, (q) => ({ yaw: toward(q, at), buttons: t.g.s.time % 12 < 3 ? Button.melee : 0 }));
  };
  assert.ok(strike(1));
  assert.ok(!has('crate/heard'), 'the one on the landing has heard nothing');
  t.put(p, spot(9, ...EDGE, 0.05));
  assert.ok(until(() => t.n['crate/looked'] !== undefined, 20), 'he comes up without the lamp');
  assert.ok(strike(0));
  assert.ok(!has('crate/heard'));
  t.step();
  const lamp = t.g.s.props.find((q) => q.id === 'crate')!, [x, y, up] = where(LANDING);
  assert.ok(flat(lamp.position, spot(9, x, y, up)) < 0.1, 'it stands where they have left it');
  t.put(p, spot(9, x, y + 0.4, up + 0.05));
  assert.ok(until(() => has('crate/lamp/1'), 3, (q) => ({ yaw: toward(q, lamp.position), buttons: Button.use })));
});

test('whoever leaves him alone with it, and is not there when he comes up, is looked for', built, async () => {
  const t = await stairs(), { has, until, man } = t;
  assert.ok(until(() => has('crate/found'), 40));
  t.g.s.army.hp[man(1)] = 0;
  assert.ok(until(() => has('crate/heard'), 20));
});

test('they do not come where somebody stands, nor after somebody has gone on ahead', built, async () => {
  const above = await stairs(1, 5, spot(10, -2, 3, 0.05)), ahead = await stairs(1, 5, spot(8, -8, 5, 0.05));
  above.wait(6);
  ahead.wait(3);
  assert.ok(!above.has('crate/steps') && !ahead.has('crate/steps'));
});

test('whoever runs on ahead of them is not held up, and nobody looks for him once it is about to happen', built, async () => {
  const t = await stairs(), { has, until } = t;
  assert.ok(until(() => t.n['crate/s'] > HAMMER, 25));
  t.put(t.p, spot(8, -6, 5, 0.05));
  assert.ok(until(() => t.act() === 'lean', 12), 'the big moment is not late');
  t.wait(4);
  assert.ok(!has('crate/heard'));
});
