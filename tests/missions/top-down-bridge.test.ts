// Mission 9, act `last`: over the bridge with one of theirs. content/missions/09-top-down/bridge.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHAKES } from '../../content/missions/09-top-down/bridge.ts';
import { inTower, spot } from '../../content/missions/09-top-down/places.ts';
import { Button } from '../../src/shared/types.ts';
import { built, flat, tower, toward } from './tower.ts';

/** Before the act `last`, with the man on the first one's back, at the door to the bridge. */
async function crossing(crew = 1, seed = 3) {
  const t = await tower(crew, seed), { g } = t, n = g.s.counters;
  t.step();
  for (const id of ['throw/0', 'fell/0', 'fell/1', 'guard/found', 'guard/follows', 'fell/2', 'fell/3', 'lean/skip', 'said/broken', 'fell/4', 'fell/5', 'cloth/done', 'stairs/gone', 'lift/go', 'lift/down', 'ward/asked', 'ward/lit', 'ward/crack', 'ward/moved', 'two/seen', 'two/slack', 'two/leans', 'two/stands']) n[id] = g.s.time;
  g.runtime.act({ goto: 'last' } as never);
  g.s.players.forEach((p, i) => t.put(p, spot(3, -1.2 + 0.8 * i, 2, 0.05)));
  const has = (id: string) => t.heard.includes(id), until = (what: () => boolean, seconds: number, drive?: Parameters<typeof t.step>[0]) => { for (let k = 0; k < seconds * 30 && !what(); k++) t.step(drive, false); return what(); };
  assert.ok(until(() => has('ward/empty'), 3));
  const p = g.s.players[0], h = g.s.people.find((q) => q.id === 'last')!, [x, y] = inTower(h.position[0], h.position[2]);
  t.put(p, spot(3, x, y - 0.7, 0.05));
  assert.ok(until(() => h.mode === 'carry', 4, (_, i) => ({ buttons: i ? 0 : Button.use })));
  t.put(p, spot(3, 14, -0.6, 0.05));
  /** Straight across. Whoever goes with him keeps two metres behind. */
  const on = (q: typeof p, i: number) => ({ yaw: toward(q, spot(3, 42, -5.6)), walk: i && flat(q.position, p.position) < 2 ? 0 : 1 });
  const bows = () => Object.keys(n).filter((k) => k.startsWith('bridge/low/')).length;
  return { ...t, n, p, h, has, until, on, bows };
}

for (const crew of [1, 4])
  test(`${crew} on the bridge: a hand shakes, a bolt beside him, all bows up; whoever stands still is let through, and nobody is hurt`, built, async () => {
    const t = await crossing(crew), { g, has, until, on, bows } = t;
    assert.ok(until(() => has('bridge/shakes'), 12, on));
    assert.ok(has('bridge/raised'));
    const from = g.s.time;
    assert.ok(until(() => has('bridge/bolt'), 5, on));
    assert.ok(g.s.time - from >= SHAKES * 30 && SHAKES >= 2, 'one sees it for more than two seconds');
    assert.equal(bows(), 0, 'all of them are up again');
    const stood = g.s.time;
    assert.ok(until(() => has('bridge/pushed'), 6), 'somebody pushes it down');
    assert.equal(t.n['said/bridge'], undefined, 'nobody tells him to walk on before that');
    assert.ok(g.s.time - stood < 30 * 4);
    assert.equal(t.heard.filter((k) => k === 'bridge/bolt').length, 1, 'and it stays the only one');
    assert.ok(until(() => bows() >= 5, 5), 'one after the other');
    const low = Object.entries(t.n).filter(([k]) => k.startsWith('bridge/low/')).map(([, v]) => v);
    assert.ok(new Set(low).size >= Math.min(4, low.length - 1), 'and not all at once: ' + low);
    assert.ok(g.s.players.every((p) => p.health === 100));
    assert.ok(!has('pact/broken') && t.act() === 'last');
  });

test('whoever just walks on gets another one beside him and none into him, and is across', built, async () => {
  const t = await crossing(1, 4), { p, has, until, on } = t;
  assert.ok(until(() => inTower(p.position[0], p.position[2])[0] > 38.5, 25 * 3.5 / 3.2, (q, i) => ({ ...on(q, i), walk: 0.5 })), 'across');   // The same way at the jog of 27 December: 3.2 m/s, it was 3.5.
  assert.ok(has('bridge/bolt') && p.health === 100 && p.carrying === 'last' && !has('pact/broken'));
  t.wait(1);
  assert.ok(has('bridge/pushed'));
});

test('without him on his back nobody shoots, and nobody lowers anything either', built, async () => {
  const t = await crossing(2, 5), { g, has, until, on } = t, [, friend] = g.s.players;
  t.put(friend, spot(3, 15, -0.7, 0.05));
  assert.ok(until(() => inTower(friend.position[0], friend.position[2])[0] > 36, 20, (q, i) => (i ? { ...on(q, 0), buttons: Button.sprint } : {})));
  assert.ok(has('bridge/raised') && !has('bridge/shakes') && !has('bridge/bolt') && !has('pact/broken'));
});

test('put down in the middle of it, and picked up again: it calms down, and there is no second boy', built, async () => {
  const t = await crossing(1, 6), { g, has, until, on, h } = t;
  assert.ok(until(() => has('bridge/bolt'), 16, on));
  g.runtime.act({ person: 'last', mode: 'drop' } as never);
  t.wait(3);
  assert.ok(has('bridge/pushed') && !has('pact/broken') && h.mode !== 'carry');
  assert.equal(t.heard.filter((k) => k === 'bridge/shakes').length, 1);
});

test('a friend who raises his gun while the bows are up has decided it: outside, as before', built, async () => {
  const t = await crossing(2, 7), { has, until, on } = t;
  assert.ok(until(() => has('bridge/up'), 16, on));
  assert.ok(until(() => t.act() === 'out', 6, (_, i) => ({ buttons: i ? Button.fire : 0 })), t.act());
  assert.ok(has('pact/broken'));
});

// They were all gone by nine in every real game, and none of the tests above saw it, because they begin right before the bridge.
test('the shots on the roof wake them, and they are still on the bridge when it has to be quiet on nine', built, async () => {
  const t = await tower(1, 3), { g } = t, a = g.s.army, v = a.view, p = g.s.players[0];
  t.step();
  const code = a.groups.indexOf('bridge'), ours = () => [...Array(v.count).keys()].filter((i) => a.group[i] === code && a.hp[i] > 0), all = ours().length;
  assert.ok(all >= 6);
  g.runtime.act({ goto: 'door' } as never);
  t.put(p, spot(9, -2, 2, 0.05));
  t.wait(0.5);
  g.runtime.act({ group: 'bridge', pose: 'join' } as never);
  g.s.counters['door/heard'] = g.s.time;
  t.wait(6);
  assert.equal(ours().length, all);
  assert.ok(ours().every((i) => { const [x, y] = inTower(v.x[i], v.z[i]); return x > 20 && x < 36 && y > -10 && y < 7; }), 'and where they belong');
});
