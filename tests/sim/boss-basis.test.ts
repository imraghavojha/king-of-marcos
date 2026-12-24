import assert from 'node:assert/strict';
import test from 'node:test';
import { Button as B } from '../../src/shared/types.ts';
import { wound } from '../../src/sim/combat.ts';
import { archivist, def as archivistDef } from '../../src/sim/bosses/archivist.ts';
import { body, CHANGE, ended, TELL, type Def } from '../../src/sim/bosses/basis.ts';
import { def as studyDef, study } from '../../src/sim/bosses/champion.ts';
import { def as heraldDef, herald } from '../../src/sim/bosses/herald.ts';
import { def as riderDef, PASS, rider } from '../../src/sim/bosses/rider.ts';
import { Ring, shoot, walk, type Keys } from './boss-ring.ts';

// What is the same for all of them. The boss here is the plainest one there can be: he walks up and strikes.
const PLAIN: Def = {
  name: 'plain', boss: 'champion', phases: ['one', 'two', 'three'], gives: 0.4, spawn: { at: [0, 0, -12], yaw: Math.PI },
  blows: [{ id: 'chop', tell: 16, shape: 'arc', reach: 2.6, arc: 0.1, damage: 30, rest: 30 }],
};
const plain = (d: Def = PLAIN) => (c: Parameters<typeof body>[0]) => {
  const b = body(c, d);
  if (!b || b.end) return;
  if (b.changing) return void (b.since('hurtAt') === CHANGE - 1 && b.phase < 2 && b.enter(b.phase + 1));
  if (b.blow() || b.open) return;
  const p = b.pick(60);
  if (p && b.go(p.position, 3.5, 2)) b.strike('chop', p.position, p);
};
const LIB = { floor: 0, way: [[0, 0, -20], [12, 0, -20], [12, 0, -32], [-12, 0, -32]] as [number, number, number][], book: [-9, 0, -13] as [number, number, number], desk: [0, 0, -27] as [number, number, number] };
const LAND = { at: [0, 0, -40] as [number, number, number], yaw: Math.PI, field: { center: [0, 0, -20] as [number, number, number], radius: 40 }, through: [[60, 0, 0], [70, 0, 0], [70, 0, 20], [90, 0, 20]] as [number, number, number][], inside: (p: ArrayLike<number>) => p[0] > 60 };
const STAGE = { desk: [0, 0, -6] as [number, number, number], marks: [[4, 0, -5], [-4, 0, -5]] as [number, number, number][], empty: [-5, 0, -2] as [number, number, number], wings: [[-9, 0, -4], [9, 0, -4]] as [number, number, number][], radius: 12, door: [0, 0, -14] as [number, number, number] };
const LISTS = { at: [0, 0, -35] as [number, number, number], yaw: Math.PI, middle: [0, 0, -15] as [number, number, number] };
export const ALL: [string, (c: Parameters<typeof body>[0]) => void][] = [
  ['archivist', (c) => archivist(c, LIB)], ['rider', (c) => rider(c, LAND)], ['herald', (c) => herald(c, STAGE)], ['study', (c) => study(c, LISTS)], ['plain', plain()],
];
const AT: [number, number, number][] = [[0, 0, 0], [3, 0, 1], [-3, 0, 1], [0, 0, 4]];
const ring = (run: (c: Parameters<typeof body>[0]) => void, players = 1, difficulty?: 'easy' | 'hard') => new Ring(run, players, AT, {}, 5, difficulty);

test('nobody is struck sooner than 0.45 s after the tell, on any difficulty', () => {
  const defs = [archivistDef(LIB), riderDef(LAND), heraldDef(STAGE), studyDef(LISTS), PLAIN];
  for (const difficulty of ['easy', undefined, 'hard'] as const) {
    const r = ring(plain(), 1, difficulty);
    r.play(20, () => ({}), (q) => q.count('plain/blow/chop') > 0);
    const told = r.when('plain/blow/chop')[0] - r.when('plain/tell/chop')[0];
    assert.ok(told >= TELL && told / 30 >= 0.45, `${difficulty}: ${told}`);
  }
  for (const d of defs) for (const b of d.blows) assert.ok(b.tell >= TELL && (b.fixed ?? TELL) >= TELL, `${d.name}/${b.id}`);
  assert.ok(PASS.tell >= TELL && PASS.fixed >= TELL);
});
test('with a rifle, however fast, it takes as many wounds as he has phases, and time to breathe between them', () => {
  const r = ring(plain());
  r.play(40, (_, q) => shoot(q), (q) => !!ended(q.g.runtime, 'plain'));
  assert.deepEqual([r.count('plain/wound/1'), r.count('plain/wound/2'), r.count('plain/end/yields')], [1, 1, 1]);
  assert.ok(r.when('plain/wound/2')[0] - r.when('plain/wound/1')[0] >= CHANGE);
  assert.ok(r.when('plain/end/yields')[0] / 30 < 15, 'and the gun is still a gun');
});
test('no blast, no knife and no accident takes him in one go, and no kill is counted for it', () => {
  const r = ring(plain());
  r.play(0.5);
  const kills = r.g.s.kills;
  wound(r.g, r.slot, 5000, [0, 0, -1], 'blast');
  r.play(0.1);
  assert.equal(r.count('plain/wound/1'), 1);
  assert.ok(r.hp > 0);
  assert.equal(r.g.s.kills, kills);
  assert.equal(r.events.some((e) => e.type === 'soldierDeath'), false);
});
test('he has the same health for four as for one', () => {
  for (const [name, run] of ALL) {
    const one = ring(run), four = ring(run, 4, 'hard');
    one.play(0.2);
    four.play(0.2);
    assert.equal(one.hp, 340, name);
    assert.equal(four.hp, 340, name);
  }
});
test('giving up is not dying: whoever wants him dead after that has to do it himself', () => {
  const r = ring(plain());
  r.play(40, (_, q) => shoot(q), (q) => !!ended(q.g.runtime, 'plain'));
  const hurt = { ...r.hurt };
  r.play(6);
  assert.ok(r.hp > 0, 'he is still alive if nobody shoots');
  assert.deepEqual(r.hurt, hurt, 'and touches nobody any more');
  r.play(6, (_, q) => (q.hp > 0 ? shoot(q) : {}), (q) => q.count('plain/end/killed') > 0);
  assert.equal(r.count('plain/end/killed'), 1);
  assert.equal(ended(r.g.runtime, 'plain'), 'yields', 'the mission still knows that he had given up');
});
test('nobody is held twice within twenty seconds, whoever held them first', () => {
  let asked = 0, got: number[] = [];
  const r = ring((c) => {
    const b = body(c, PLAIN);
    if (!b) return;
    asked++;
    if (b.grip(c.players[0], 20)) { got.push(c.tick); b.takes(c.players[0]); }
  });
  // Somebody else's net first.
  r.play(1);
  got = [];
  r.g.s.players[0].netTicks = 20;
  r.play(45);
  assert.ok(asked > 1000);
  assert.ok(got.length >= 1 && got.length <= 2, `${got.length} times`);
  for (let k = 1; k < got.length; k++) assert.ok(got[k] - got[k - 1] >= 600);
  assert.ok(got[0] >= 30 + 600, 'the net counts as well');
});
test('somebody who comes later is told where the fight stands, and gets four seconds to look round', () => {
  for (const [name, run] of ALL) {
    const r = ring(run, 2);
    r.play(8, busy);
    r.said.length = 0;
    r.g.addPlayer({ id: 2, character: 'dhruv', name: '' });
    const from = r.t;
    r.play(4, (n, q) => (n === 2 ? {} : busy(n, q)), (q) => { assert.notEqual(q.mem(name + '/last'), 2, `${name}: chosen after ${q.t - from} ticks`); return false; });
    assert.ok(r.said.some((s) => s.what.startsWith(name + '/now/') && s.t - from <= 2), name);
  }
});
test('a place that cannot be reached any more stops nobody', () => {
  // Somebody has blown up the floor: what the mission gave him now lies ten metres above him.
  const up = (p: readonly number[]) => [p[0], 10, p[2]] as [number, number, number];
  const a = ring((c) => archivist(c, { ...LIB, way: [LIB.way[0], up([0, 0, -32]), LIB.way[2]] }));
  a.play(60, () => ({ buttons: B.crouch }));
  assert.ok(a.mem('archivist/n') >= 2, 'the Archivist goes on with his round');
  const h = ring((c) => herald(c, { ...STAGE, desk: STAGE.desk, marks: STAGE.marks.map(up) }));
  h.play(1);
  h.g.s.counters['boss/herald/phase'] = 1;
  h.play(40, () => ({ yaw: 0 }), (q) => q.said.filter((s) => s.what.startsWith('herald/writes/')).length > 2);
  assert.ok(h.said.filter((s) => s.what.startsWith('herald/writes/')).length > 2, 'the Herald goes on reading');
  const r = ring((c) => rider(c, { ...LAND, through: LAND.through.map(up), inside: () => true }));
  r.play(75);
  assert.ok(r.count('rider/phase/field') >= 1, 'the rider gives the house up');
});
/** Plays a bit of everything, the same way every time. */
const busy = (n: number, q: Ring): Keys => {
  const k = Math.floor(q.t / 40 + n) % 5;
  return k === 0 ? shoot(q, n) : k === 1 ? { yaw: 0, moveX: 1, buttons: B.sprint } : k === 2 ? { buttons: B.crouch } : k === 3 ? walk(q, n, q.slot < 0 ? [0, 0, 0] : q.boss) : { yaw: 0, moveX: -1 };
};
for (const [name, run] of ALL) {
  test(`${name}: a saved fight goes on exactly as the one that was not saved`, () => {
    const a = ring(run, 2);
    a.play(14, busy);
    const saved = a.g.save();
    const b = ring(run, 2);
    b.g.restore(saved);
    // The one that was saved also begins its next tick with a restore, so that both hear the same.
    a.g.restore(saved);
    a.said.length = b.said.length = 0;
    a.play(14, busy);
    b.play(14, busy);
    assert.deepEqual(b.said, a.said);
    assert.equal(b.hp, a.hp);
    assert.deepEqual(b.boss, a.boss);
    assert.ok(b.said.some((s) => s.what.startsWith(name + '/now/')), 'and says where it stands');
  });
  test(`${name}: what the fight remembers is small`, () => {
    const r = ring(run, 4);
    r.play(20, busy);
    const own = Object.fromEntries(Object.entries(r.g.s.counters).filter(([k]) => /^(boss|grip|floor)\//.test(k)));
    assert.ok(Object.keys(own).length < 90 && JSON.stringify(own).length < 3200, `${Object.keys(own).length} numbers, ${JSON.stringify(own).length} bytes`);
  });
  test(`${name}: one, two, three and four people can all be in it, and nobody is always the one`, () => {
    for (const players of [1, 2, 3, 4]) {
      const r = ring(run, players);
      r.play(25, busy);
      assert.equal(r.g.s.players.length, players);
      assert.ok(r.said.some((s) => s.what.startsWith(name + '/')), `${players}`);
      const turns = r.mem(name + '/turns');
      if (players > 1 && turns !== undefined) assert.ok(turns <= 3, `${turns} times the same person with ${players} people`);
    }
  });
}
