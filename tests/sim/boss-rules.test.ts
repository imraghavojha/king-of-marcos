import assert from 'node:assert/strict';
import test from 'node:test';
import { Game, type Act, type Mission } from '../../src/sim/index.ts';
import { Button as B } from '../../src/shared/types.ts';
import type { Panel } from '../../src/shared/city.ts';
import { helpless, mayControl } from '../../src/sim/control.ts';
import { polygon } from '../../src/sim/region.ts';
import { body, CHANGE, ended, strikes, type C, type Def } from '../../src/sim/bosses/basis.ts';
import { escort } from '../../src/sim/bosses/escort.ts';
import { herald } from '../../src/sim/bosses/herald.ts';
import { rider } from '../../src/sim/bosses/rider.ts';
import { archivist } from '../../src/sim/bosses/archivist.ts';
import { arena, building, config, wall } from './arenas.ts';
import { face, far, Ring, shoot, toss, type Keys } from './boss-ring.ts';

// What bosses share with the rest of the army: control.ts, bands.ts, armour.ts and the director.
const DEF: Def = {
  name: 'plain', boss: 'champion', phases: ['one', 'two', 'three'], gives: 0.4, spawn: { at: [0, 0, -12], yaw: Math.PI },
  blows: [{ id: 'chop', tell: 16, shape: 'arc', reach: 2.6, arc: 0.1, damage: 12, push: 7, rest: 24 }],
};
const plain = (more?: (c: C, b: NonNullable<ReturnType<typeof body>>) => void) => (c: C) => {
  const b = body(c, DEF);
  if (!b || b.end) return;
  more?.(c, b);
  if (b.changing) return void (b.since('hurtAt') === CHANGE - 1 && b.phase < 2 && b.enter(b.phase + 1));
  if (b.blow() || b.open) return;
  const p = b.pick(60);
  if (p && b.go(p.position, 3.5, 2)) b.strike('chop', p.position, p);
};
const heal = (r: Ring) => { for (const p of r.g.s.players) p.health = 100; };

// ---- Control
test('he strikes as often as he likes, but throws somebody only once in twenty seconds', () => {
  const r = new Ring(plain(), 1, [[0, 0, 0]]), thrown: number[] = [];
  let blows = 0;
  r.play(90, () => {}, (q) => {
    heal(q);
    if (q.events.some((e) => e.type === 'playerHurt')) blows++;
    if (Math.hypot(q.p().velocity[0], q.p().velocity[2]) > 4 && q.t - (thrown.at(-1) ?? -99) > 15) thrown.push(q.t);
    return false;
  });
  assert.ok(blows > 15, `${blows} blows`);
  assert.ok(thrown.length >= 3, `${thrown.length} times thrown`);
  for (let k = 1; k < thrown.length; k++) assert.ok(thrown[k] - thrown[k - 1] >= 600, thrown.join());
});
test('after somebody else\'s net he hurts, but does not throw as well', () => {
  const r = new Ring(plain(), 1, [[0, 0, 0]]);
  r.play(2, () => {}, (q) => { heal(q); return false; });
  r.p().netTicks = 10;
  let fast = 0, hurt = 0;
  r.play(19, () => {}, (q) => { heal(q); fast = Math.max(fast, Math.hypot(q.p().velocity[0], q.p().velocity[2])); if (q.events.some((e) => e.type === 'playerHurt')) hurt++; return false; });
  assert.ok(hurt > 2);
  assert.ok(fast < 3, `${fast} m/s`);
});
test('nobody raises a hand against somebody in a net, and nobody throws a net while he raises his', () => {
  const r = new Ring(plain(), 1, [[0, 0, 0]]);
  r.play(8, () => {}, (q) => { heal(q); return q.count('plain/blow/chop') > 0; });
  r.play(1.5, () => {}, (q) => { q.p().netTicks = 5; return false; });
  r.said.length = 0;
  r.play(3, () => {}, (q) => { q.p().netTicks = 5; heal(q); return false; });
  assert.equal(r.count('plain/tell/chop'), 0);
  delete r.p().netTicks;
  // And the other way round, long after the net.
  let asked = 0;
  r.play(40, () => {}, (q) => {
    heal(q);
    const tell = q.when('plain/tell/chop').at(-1), blow = q.when('plain/blow/chop').at(-1) ?? -1;
    if (tell !== undefined && tell > blow && q.t > tell) { asked++; assert.ok(!mayControl(q.g, q.p(), 60)); }
    return false;
  });
  assert.ok(asked > 50, `${asked} ticks`);
});
test('the captain does not ride down whoever is held already', () => {
  const r = new Ring((c) => rider(c, { at: [0, 0, -40], yaw: Math.PI, field: { center: [0, 0, -20], radius: 40 }, through: [[160, 0, 0]], inside: () => false }), 1, [[0, 0, 0]]);
  r.play(12, () => {}, (q) => { q.p().netTicks = 5; return false; });
  assert.ok(helpless(r.g, r.p()));
  assert.equal(r.count('rider/tell/pass'), 0);
  delete r.p().netTicks;
  r.play(10, () => {}, (q) => q.count('rider/tell/pass') > 0);
  assert.equal(r.count('rider/tell/pass'), 1);
});

// ---- The first time
const TWO: Def = { ...DEF, blows: [{ ...DEF.blows[0], damage: 90 }, { id: 'stamp', tell: 16, shape: 'spot', reach: 3, damage: 90, rest: 24 }] };
/** He does nothing but strike, now this way, now that. */
const wild = (c: C) => {
  const b = body(c, TWO);
  if (!b || b.end || b.blow() || b.open) return;
  const p = b.pick(60);
  if (p && b.go(p.position, 3.5, 2)) b.strike(b.get('n') % 2 ? 'stamp' : 'chop', p.position, p) && b.add('n');
};
for (const d of ['easy', undefined, 'hard'] as const) test(`each attack is shown once: slower, with a larger sign, and nobody dies of it (${d ?? 'regular'})`, () => {
  const r = new Ring(wild, 1, [[0, 0, 0]], {}, 5, d);
  r.play(40, () => ({}), (q) => q.p().health <= 0);
  for (const id of ['chop', 'stamp']) {
    assert.equal(r.count('plain/first/' + id), 1);
    assert.equal(r.when('plain/first/' + id)[0], r.when('plain/tell/' + id)[0]);
  }
  const [chop, stamp] = ['chop', 'stamp'].map((id) => r.when('plain/blow/' + id)[0] - r.when('plain/tell/' + id)[0]);
  assert.ok(chop >= 40 && stamp >= 40, `${chop} and ${stamp} ticks`);
  // He is standing still, so he dies. But of the third one, which he has seen.
  assert.ok(r.p().health <= 0 && r.count('plain/blow/chop') + r.count('plain/blow/stamp') >= 3);
  const between = r.when('plain/tell/stamp')[0] - r.when('plain/blow/chop')[0];
  assert.ok(between >= 90, `three seconds to get away, not ${between} ticks`);
});
test('one who walks away after the first one is not reached by the second', () => {
  const since = (q: Ring) => (q.count('plain/blow/chop') ? q.t - q.when('plain/blow/chop')[0] : -1);
  // Another one stays where he is. He shows when the second blow falls, and that it would hit.
  const stays = new Ring(wild, 1, [[0, 0, 0]]);
  let once = 0;
  stays.play(20, () => ({}), (q) => { if (since(q) === 1) once = q.hurt[0]; return q.count('plain/blow/stamp') > 0; });
  stays.play(0.2);
  const falls = since(stays);
  assert.ok(once > 0 && stays.count('plain/blow/stamp') === 1 && stays.hurt[0] > once, `the second one hits whoever stays: ${once}, then ${stays.hurt[0]}`);
  // Late, and without a sprint: sixty ticks after the first blow he understands. He is watched until the second one would have fallen.
  const r = new Ring(wild, 1, [[0, 0, 0]]);
  r.play(20, (_, q) => (since(q) > 60 ? { yaw: face(q.boss, q.p().position), moveY: 1 } : {}), (q) => since(q) >= falls);
  assert.equal(since(r), falls);
  assert.equal(r.hurt[0], once);
  assert.equal(r.count('plain/blow/stamp'), 0);
  assert.ok(far(r.p().position, r.boss) > 2.4);
});
test('even with next to no health nobody dies of what they have never seen, and whoever joins later learns it as well', () => {
  const r = new Ring(wild, 1, [[0, 0, 0]]);
  r.p().health = 6;
  r.play(9, () => ({}), (q) => q.count('plain/blow/chop') > 0);
  assert.ok(r.p().health > 0);
  // Somebody who has been far away for all of it.
  const s = new Ring(wild, 2, [[0, 0, 0], [0, 0, 150]]);
  s.play(40, () => ({}), (q) => { q.p().health = 100; return q.count('plain/blow/stamp') > 1; });
  assert.ok(s.mem('plain/saw/chop/0') && !s.mem('plain/saw/chop/1'));
  s.p().position = [0, 0, 150];
  s.p(1).position = [s.boss[0], 0, s.boss[2] + 1.8];
  s.play(12, () => ({}), (q) => (q.hurt[1] ?? 0) > 0);
  assert.ok(s.p(1).health > 0 && s.hurt[1] > 0, `${s.p(1).health}`);
});
test('all three of them: nobody is killed by an attack that is new to him, standing right in it', () => {
  const who: [string, (c: C) => void][] = [
    ['herald', (c) => herald(c, DESK)],
    ['rider', (c) => rider(c, { at: [0, 0, -40], yaw: Math.PI, field: { center: [0, 0, -20], radius: 40 }, through: [[160, 0, 0]], inside: () => false })],
    ['archivist', (c) => archivist(c, { floor: 0, way: [[0, 0, -20], [12, 0, -20]], book: [-9, 0, -13], desk: [0, 0, -27] })],
  ];
  for (const [name, run] of who) {
    // Everybody is nearly dead already, and nobody moves out of the way. Two steps inside the stage: on its edge a blow puts him off it.
    const r = new Ring(run, 1, [[0, 0, -2]]), known = new Set<string>();
    let lessons = 0;
    r.play(60, (n, q) => (name === 'archivist' ? { yaw: face(q.p().position, q.boss), moveY: q.t % 60 < 40 && far(q.p().position, q.boss) > 1.5 ? 1 : 0 } : {}), (q) => {
      const down = q.events.some((e) => e.type === 'playerDowned'), now = q.said.filter((s) => s.t === q.t).map((s) => s.what);
      const what = now.map((s) => (s === 'rider/struck' ? 'pass' : s === 'herald/weight' ? 'light' : s.match(/\/blow\/(.+)/)?.[1])).find(Boolean);
      // The one that was announced as the first. If it met nobody, it has been seen all the same.
      if (what && !known.has(what) && q.count(`${name}/first/${what}`)) { known.add(what); lessons++; assert.ok(!down, `${name}: ${what}`); }
      if (q.p().health > 0) q.p().health = 40;
      return down;
    });
    assert.ok(lessons > 0, name + ' has taught nothing');
  }
});

// ---- Armour
test('when his helmet is gone a shot at the back of his head counts', () => {
  for (const bare of [false, true]) {
    const r = new Ring((c) => { const b = body(c, DEF); if (b) { b.set('yaw', 0); r.g.s.army.view.yaw[b.i] = Math.PI; } }, 1, [[0, 0, 0]]);
    r.play(0.2);
    // He looks the other way.
    r.g.s.army.view.yaw[r.slot] = 0;
    if (bare) { strikes(r.g.runtime, 'plain'); r.play(2); }
    const before = r.hp, v = r.g.s.army.view, i = r.slot;
    let glanced = 0, hits = 0;
    r.play(1.5, () => { v.yaw[i] = Math.PI; const d = far(r.p().position, r.boss); return { yaw: face(r.p().position, r.boss), pitch: Math.atan2(0.12, d), buttons: B.aim | B.fire }; }, (q) => {
      for (const e of q.events) if (e.type === 'soldierHit' && e.part === 'head') { hits++; if (e.armor === 'deflect') glanced++; }
      return false;
    });
    assert.ok(hits > 1, `${hits} hits on the head`);
    if (bare) { assert.ok(r.hp < before); assert.ok(glanced < hits); }
  }
});

// ---- The escort
const DESK = { desk: [0, 0, -14] as [number, number, number], marks: [[0, 0, -14]] as [number, number, number][], empty: [-5, 0, -9] as [number, number, number], wings: [[-14, 0, -14], [14, 0, -14]] as [number, number, number][], radius: 14, door: [0, 0, -24] as [number, number, number] };
/** Nobody strikes and he stands still, so that only the wall decides. */
const guarded = (c: C) => { const b = body(c, DEF); if (b && !b.end) { escort(b); if (b.changing && b.since('hurtAt') === CHANGE - 1 && b.phase < 2) b.enter(b.phase + 1); } };
const legs = (r: Ring, n = 0): Keys => ({ ...shoot(r, n), pitch: Math.atan2(-1.05, far(r.p(n).position, r.boss)) });
const wounds = (r: Ring) => r.mem('plain/wounds') ?? 0;
test('the wall comes with him, stands between, and what stops the bullets can be seen', () => {
  const r = new Ring(guarded, 1, [[0, 0, 0]]), alone = new Ring((c) => { body(c, DEF); }, 1, [[0, 0, 0]]);
  r.play(4);
  alone.play(4);
  const v = r.g.s.army.view, men = [...Array(v.count).keys()].filter((i) => i !== r.slot);
  assert.equal(men.length, 2);
  for (const i of men) {
    assert.ok(v.shield[i], 'with a shield');
    assert.ok(far([v.x[i], 0, v.z[i]], r.p().position) < far(r.boss, r.p().position) - 1, 'in front of him');
  }
  // Ticks of shooting from the front until he is hurt for the first time.
  const until = (q: Ring) => { const from = q.t; q.play(20, (n) => (q.p(n).ammo ? legs(q, n) : { buttons: B.reload }), () => { heal(q); return wounds(q) > 0; }); return q.t - from; };
  const without = until(alone), with_ = until(r);
  assert.ok(without < 40, `without them it is as easy as ever, ${without}`);
  assert.ok(with_ > without * 2, `${with_} with, ${without} without`);
});
test('one alone gets past the wall in two ways: round it, or with a grenade', () => {
  const round = new Ring(guarded, 1, [[0, 0, -4]]);
  round.play(3);
  // Runs round him in a circle, and shoots from wherever he is.
  round.play(25, (n, q) => {
    const p = q.p(n), turn = Math.atan2(p.position[0] - q.boss[0], p.position[2] - q.boss[2]) + 0.6, to = [q.boss[0] + Math.sin(turn) * 7, 0, q.boss[2] + Math.cos(turn) * 7];
    return q.t % 150 < 75 ? { yaw: face(p.position, to), moveY: 1, buttons: B.sprint } : p.ammo ? legs(q, n) : { buttons: B.reload };
  }, (q) => { heal(q); return wounds(q) > 0; });
  assert.ok(wounds(round) > 0, 'round it');
  const through = new Ring(guarded, 1, [[0, 0, 1]]);
  through.play(3);
  let grenades = 0;
  const shields = () => { const v = through.g.s.army.view; return [...Array(v.count).keys()].filter((i) => i !== through.slot && v.shield[i]).length; };
  assert.equal(shields(), 2);
  through.play(0.3, (_, q) => toss(q, 0, [0, 0, -9.5], false));
  through.play(4, (_, q) => toss(q, 0, [0, 0, -9.5], true));
  assert.ok(shields() < 2 || wounds(through) > 0, 'one grenade');
  through.play(25, (n, q) => (q.p(n).ammo ? legs(q, n) : { buttons: B.reload }), (q) => { heal(q); return wounds(q) > 0; });
  assert.ok(wounds(through) > 0, 'and then bullets');
});
test('a friend on the other side sees his back', () => {
  const r = new Ring(guarded, 2, [[0, 0, -4], [0, 0, -21]]);
  r.play(4);
  assert.equal(r.g.s.army.view.count, 5, 'and for two of them there are more, not stronger ones');
  r.play(6, (n, q) => (n === 1 || q.p(n).ammo === 0 ? (q.p(n).ammo ? legs(q, n) : { buttons: B.reload }) : {}), (q) => { heal(q); return wounds(q) > 0; });
  assert.ok(wounds(r) > 0);
});
test('hurt, and they are shaken for two and a half seconds; beaten, and they have nothing left to guard', () => {
  const r = new Ring(guarded, 1, [[0, 0, 0]]);
  r.play(4);
  strikes(r.g.runtime, 'plain');
  r.play(1);
  assert.equal(r.count('band/escort/shaken'), 1);
  for (let k = 0; k < 6 && !ended(r.g.runtime, 'plain'); k++) { strikes(r.g.runtime, 'plain'); r.play(2); }
  assert.equal(ended(r.g.runtime, 'plain'), 'yields');
  r.play(1);
  assert.equal(r.g.s.bands.length, 0);
});
test('the escort goes on in the same way from a checkpoint', () => {
  const r = new Ring((c) => herald(c, { ...DESK, escort: true }), 1, [[0, 0, 0]]);
  r.play(5);
  const saved = r.g.save(), where = () => [...r.g.s.army.view.x.subarray(0, r.g.s.army.view.count)].map((x) => x.toFixed(3)).join();
  r.play(6);
  const first = where();
  r.g.restore(saved);
  r.play(6);
  assert.equal(where(), first);
});

// ---- The director
const panels: Panel[] = [];
for (const x of [-40, -13, 13, 40]) for (const z of [-60, -30, 0, 30, 60])
  for (const [dx, dz, hx, hz] of [[0, -7, 7, 0.1], [0, 7, 7, 0.1], [-7, 0, 0.1, 7], [7, 0, 0.1, 7]]) panels.push(wall([x + dx, 1.5, z + dz], [hx, 1.5, hz], { health: 1e9 }));
const areas: Mission['areas'] = { town: polygon([[-60, -85], [60, -85], [60, 85], [-60, 85]], 1.5, 3), gate: { center: [0, 0, -80], radius: 4 } };
function street(boss: ((c: C) => void) | null, more: Partial<Act> = {}) {
  const act: Act = { id: 'street', region: ['town'], beacon: 'gate', population: [], done: () => false, beats: [{ id: 'boss', when: (c) => { boss?.(c); return false; }, actions: [] }], ...more };
  return new Game(config(3, 1), { mission: arena({ start: [0, 0, 70], areas, acts: [act] }), buildings: [building(...panels)], capacity: 600 });
}
const there: Def = { ...DEF, spawn: { at: [0, 0, 58], yaw: 0 } };
function sent(g: Game, seconds: number, at: [number, number, number] = [0, 0, 70]) {
  const said: string[] = [];
  for (let t = 0; t < seconds * 30; t++) {
    g.s.players[0].position = [at[0], at[1], at[2] + Math.sin(t / 50) * 12 - 0];
    g.s.players[0].health = 100;
    for (const e of g.tick().events) if (e.type === 'mission' && /^(encounter|special)\//.test(e.phase)) said.push(e.phase);
    g.s.acts.heat = {};
    const v = g.s.army.view;
    for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.pose[i]) g.runtime.retire(v.id[i]);
  }
  return said;
}
test('while somebody fights him nobody else is sent, and afterwards he has eight seconds to himself', () => {
  assert.ok(sent(street(null), 90).length > 2, 'without him the director sends');
  const g = street((c) => { const b = body(c, there); if (b && !b.end && c.elapsed > 85) b.finish('yields'); });
  assert.deepEqual(sent(g, 90), []);
  assert.equal(ended(g.runtime, 'plain'), 'yields');
  assert.ok(g.s.acts.said.some((x) => x.band === 'boss/plain'), 'and the director remembers him like any other');
  assert.ok(sent(g, 60).length > 0, 'then the war goes on');
});
test('what the author orders comes all the same, and whoever runs from him has the war again', () => {
  const g = street((c) => { body(c, there); });
  sent(g, 10);
  g.runtime.act({ encounter: { band: 'procession' } });
  assert.ok(sent(g, 30).some((x) => x.startsWith('encounter/procession')));
  const away = street((c) => { body(c, there); });
  assert.ok(sent(away, 90, [0, 0, -40]).length > 0);
});
