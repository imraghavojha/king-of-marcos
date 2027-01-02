import { later } from '../sim/clock.ts';
import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import mission from '../../content/missions/04-new-year/index.ts';
import { bowl, local } from '../../content/missions/04-new-year/places.ts';
import { RING } from '../../content/missions/04-new-year/camp.ts';
import { ringed } from '../../content/missions/04-new-year/camp.ts';
import { ARM, BARREL, COUCH, DESK, FALLS, HALL, HIDDEN, KENNEL, LINE, PARKED, PEG, RACK, SCRAPS, SHIRT, WALL } from '../../content/missions/04-new-year/life.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { PACE } from '../../src/shared/gait.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { wound } from '../../src/sim/combat.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { handed } from './handed.ts';

// The ten small things of docs/LIFE.md in mission 4. Each goes on by itself, and each way of meeting it comes to an end.
const installed = existsSync('assets/built/' + INDEX_PATH), skip = !installed;
const level = installed ? await levelFor(mission.id) : () => ({ mission });
/** What happens in the next tick. It has to happen inside of it, like a real shot or a real hand. */
const next: ((g: Game) => void)[] = [];
for (const act of mission.acts!) act.beats!.unshift({ id: 'next', when: (c) => { for (const does of next.splice(0)) does((c as unknown as { g: Game }).g); return false; }, actions: [] });
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
type At = Vec3 | ((t: number) => Vec3);
interface How { yaw?: number; pitch?: number; buttons?: number; runs?: boolean; until?(): boolean; each?(t: number): void }
/** Behind the far cell, where nothing of it is. Under the stand, so that the evening above does not begin. */
const NOWHERE = bowl(66, 41, 1);
const GRASS = bowl(25, 40);
function game(n = 1) {
  const g = new Game({ mission: mission.id, seed: 5, players: Array.from({ length: n }, (_, id) => ({ id, character: CREW[id], name: '' })) }, level());
  const said: string[] = [], c = g.s.counters, a = g.s.army, v = a.view;
  let seq = 0;
  /** Everybody is held at a place. Whoever runs, runs on the spot. */
  const run = (seconds: number, at?: At, { yaw = 0, pitch = 0, buttons = 0, runs = false, until, each }: How = {}) => {
    for (let k = 0; k < Math.round(seconds * 30) && !until?.(); k++) {
      const p0 = typeof at === 'function' ? at(k / 30) : at;
      for (const p of g.s.players) {
        if (p0) { p.position = [p0[0], g.world.groundHeight(p0[0], p0[2], p0[1] + 0.6), p0[2]]; if (!runs) p.velocity = [0, 0, 0]; if (p.stance !== 'downed') p.health = Math.max(p.health, 100); }
        g.input(p.id, { seq: ++seq, moveX: 0, moveY: runs ? 1 : 0, yaw, pitch, weaponSlot: 0, buttons: buttons | (runs ? Button.sprint : 0) });
      }
      for (const e of g.tick().events) if (e.type === 'mission') said.push(e.phase);
      each?.(k / 30);
    }
  };
  const men = (group: string) => { const code = g.s.army.groups.indexOf(group), w = g.s.army.view; return [...Array(w.count).keys()].filter((i) => code > 0 && g.s.army.group[i] === code && g.s.army.hp[i] > 0); };
  const there = (i: number): Vec3 => { const w = g.s.army.view; return [w.x[i], w.y[i], w.z[i]]; };
  const up = (group: string) => men(group).filter((i) => !g.s.army.view.pose[i]).length;
  const use = (id: string) => { next.push((g) => assert.ok(g.runtime.activate(g.s.props.findIndex((p) => p.id === id)), id + ' cannot be used')); };
  /** By hand, with the key held, from where somebody would stand, and with his eyes on it: whatever lies behind his back is not meant (src/sim/offers.ts). */
  const work = (id: string, dx = 0, dz = 0, long = 3) => {
    const at = g.s.props.find((p) => p.id === id)!.position, [x, y, z] = local(at), from = bowl(x + dx, z + dz, y - 0.6), n = said.length;
    run(long, from, { yaw: Math.atan2(from[0] - at[0], from[2] - at[2]), buttons: Button.use, until: () => said.includes(id, n) });
    assert.ok(said.includes(id, n), id + ' can be worked from where it is');
    run(0.1, from);
  };
  const shot = (at: Vec3) => { next.push((g) => g.events.push({ type: 'shot', origin: [...at] } as unknown as SimEvent)); };
  run(1 / 30, NOWHERE);
  const person = (id: string) => local(g.runtime.person(id)!.position), painter = () => person('painter');
  return { g, said, run, men, there, up, use, work, shot, painter, person, c: () => g.s.counters, anim: (i: number) => ANIMS[g.s.army.view.anim[i]], act: () => g.runtime.id, a, v, c0: c };
}
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Straight to a round of the evening. */
function round(all: ReturnType<typeof game>, k: number) {
  const { run, said, c } = all;
  run(30, GRASS, { until: () => said.includes('round/1') });
  for (let n = 1; n < k; n++) { c()['over/' + n] = all.g.s.time - 30 * 30; c()['r' + n] ??= all.g.s.time; c().round = n; run(1, GRASS, { until: () => said.includes('round/' + (n + 1)) }); }
  assert.equal(c().round, k);
}
const LIFE = ['life/falls', 'life/dogs', 'life/keeper', 'life/odds', 'life/groom', 'life/ankles', 'life/waltz'];

test('life: all of it goes on without anybody, on free ground, and nobody waits for a player', { skip }, () => {
  const { g, said, run, men, there, up, painter, person, act } = game(), last = new Map<number, Vec3>(), went = new Map<string, number>();
  const others = ['trainer', 'usher'] as const, before = others.map(person), moved = [0, 0];
  let inside = 0, steps = 0, far = 0, was = painter();
  run(150, NOWHERE, { each: () => {
    for (const name of LIFE) for (const i of men(name)) {
      const p = there(i), q = last.get(i), d = q ? flat(p, q) : 0;
      assert.ok(d < 0.2, `${name} jumps ${d}`);
      went.set(name, (went.get(name) ?? 0) + d);
      steps++;
      if (g.world.blocked(p[0], p[1] + 0.1, p[2], 0.2, 1.4)) inside++;
      last.set(i, p);
    }
    const now = painter(), p = bowl(now[0], now[2], now[1]);
    assert.ok(Math.hypot(now[0] - was[0], now[2] - was[2]) < 0.12, 'the painter jumps');
    assert.ok(!g.world.blocked(p[0], p[1] + 0.05, p[2], 0.25, 1.6), `the painter is inside something at ${now}`);
    far = Math.max(far, now[2]);
    was = now;
    others.forEach((id, k) => {
      const p = person(id), q = before[k], w = bowl(p[0], p[2], p[1]), d = Math.hypot(p[0] - q[0], p[2] - q[2]);
      assert.ok(d < 0.12 && !g.world.blocked(w[0], w[1] + 0.05, w[2], 0.25, 1.6), `${id} at ${p}`);
      moved[k] += d;
      before[k] = p;
    });
  } });
  assert.ok(moved[0] > 15 && moved[1] > 12, `${moved}`);
  assert.equal(act(), 'Below');
  for (const name of LIFE) assert.ok(men(name).length > 0 && up(name) === 0, name);
  for (const [name, metres] of [['life/falls', 15], ['life/dogs', 40], ['life/keeper', 25], ['life/groom', 30], ['life/waltz', 60]] as const) assert.ok(went.get(name)! > metres, `${name} went ${went.get(name)} m`);
  assert.ok(inside / steps < 0.002, `${inside} of ${steps} steps inside something`);
  assert.ok(far > LINE.to - ARM - 0.3, `the line ends at ${far}`);
  for (const [k, times] of [['line/begins', 2], ['line/done', 1], ['falls/long', 4], ['dogs/bread', 3], ['waltz/foot', 4], ['count/again', 5]] as const) assert.ok(said.filter((s) => s === k).length >= times, k);
  for (const k of ['line/step', 'line/string', 'line/blot', 'falls/caught', 'falls/deal', 'dogs/bark', 'dogs/fed', 'dogs/loose', 'wall/read', 'wall/dark', 'wall/gone', 'odds/bet', 'girth/loose', 'girth/caught', 'tape/done', 'tape/over', 'waltz/seen', 'count/one', 'count/lost', 'cart/lamps', 'cart/horn']) assert.ok(!said.includes(k), k);
});

test('1, the line: whoever walks through it wet is looked at, and he does that piece again', { skip }, () => {
  const { said, run, painter } = game();
  run(30, NOWHERE);
  const z = painter()[2];
  run(0.4, bowl(LINE.x, z - 0.6));
  assert.ok(said.includes('line/step'));
  run(2.5, bowl(LINE.x + 3, z));
  assert.ok(painter()[2] < z - 0.5, 'he went back');
  // Beside it is not on it, and one who has just been looked at is not looked at again.
  run(14, bowl(LINE.x + 3, z));
  run(3, bowl(LINE.x + 1.2, painter()[2] - 0.5));
  assert.equal(said.filter((s) => s === 'line/step').length, 1);
});
test('1, the line: watched he finishes it, goes home and begins again', { skip }, () => {
  const { said, run, painter } = game();
  run(120, () => { const [x, , z] = painter(); return bowl(x + 2.4, z); }, { until: () => said.filter((s) => s === 'line/begins').length > 1 });
  assert.ok(said.includes('line/done') && said.filter((s) => s === 'line/begins').length === 2);
  assert.ok(painter()[2] < 0);
});
test('1, the line: whoever holds the other end has somebody at the fence when the horses come', { skip }, () => {
  const all = game(), { g, said, run, work, painter, c } = all;
  run(3, NOWHERE);
  work('life/string', 0.4, 0.9);
  assert.ok(said.includes('line/string') && !g.runtime.prop('life/string')!.active);
  round(all, 1);
  run(60, GRASS);
  assert.ok(Math.hypot(painter()[0] - 28.5, painter()[2] - 6) < 0.5, `he is at ${painter()}`);
  round(all, 2);
  said.length = 0;
  run(60, GRASS, { until: () => said.includes('line/pull') });
  run(0.2, GRASS);
  assert.ok(said.includes('line/pull') && said.includes('striper/burst') && said.includes('horses/balk'));
  assert.ok(!g.runtime.prop('striper')!.active);
  run(75, GRASS);
  assert.equal(said.filter((s) => s === 'line/pull').length, 1);
  assert.equal(c()['line/leg'], 0);
  assert.ok(Math.abs(painter()[0] - LINE.x) < 0.3, 'he is back at his line');
});
test('1, the line: a shot, and he begins again from the beginning and is nobody’s friend', { skip }, () => {
  const { g, said, run, use, shot, painter, c } = game();
  use('life/string');
  run(40, NOWHERE);
  const z = painter()[2];
  shot(bowl(LINE.x, z + 8));
  run(3, NOWHERE);
  assert.ok(said.includes('line/blot') && g.runtime.person('painter')!.mode === 'hide' && c()['line/friend'] === undefined && g.runtime.prop('life/string')!.active);
  run(20, NOWHERE);
  assert.ok(painter()[2] < z - 8, `${painter()[2]} of ${z}`);
  assert.equal(said.filter((s) => s === 'line/begins').length, 2);
});

test('2, the fall: walked past, one stands guard and the other is dead, and then they go on', { skip }, () => {
  const { said, run, men, anim, up } = game(), [a, b] = men('life/falls');
  run(9, NOWHERE);
  run(1, bowl(60, 3));
  assert.ok(said.includes('falls/caught') && anim(a) === 'brace' && anim(b) === 'knockdown');
  const n = said.length;
  run(32, NOWHERE);
  assert.ok(said.includes('falls/long', n) && up('life/falls') === 0);
});
test('2, the fall: whoever stays and looks is asked', { skip }, () => {
  const { said, run, up } = game();
  run(11, bowl(61.6, 3.4));
  assert.ok(!said.includes('falls/asks'));
  run(4, bowl(61.6, 3.4));
  assert.ok(said.includes('falls/asks'));
  run(40, bowl(61.6, 3.4));
  assert.equal(up('life/falls'), 0);
});
test('2, the fall: a finger on the chest, and two of the first round go down at the first blow', { skip }, () => {
  const all = game(), { g, said, run, work, men, there, up } = all;
  run(1, NOWHERE);
  work('life/fall', -0.6, 1.2);
  assert.ok(said.includes('falls/deal'));
  run(30, bowl(61.6, 3.4));
  // They are wanted upstairs. Nobody has to see them go.
  assert.equal(up('life/falls'), 0);
  assert.ok(men('life/falls').every((i) => local(there(i))[0] < 56), 'they are on their way');
  round(all, 1);
  run(0.2, GRASS);
  const weak = men('r1').filter((i) => g.s.army.hp[i] === 1);
  assert.equal(weak.length, 2);
  assert.equal(men('life/falls').length, 0);
  wound(g, weak[0], 5, [0, 0, 0], 'melee');
  assert.equal(g.s.army.hp[weak[0]], 0);
  const plain = game();
  round(plain, 1);
  assert.ok(plain.men('r1').every((i) => plain.g.s.army.hp[i] > 20));
});
test('2, the fall: a shot, and they are soldiers, first the one who stood', { skip }, () => {
  const { said, run, shot, men, up, g } = game(), [a, b] = men('life/falls');
  run(5, NOWHERE);
  shot(bowl(60, 5));
  run(1.2, NOWHERE);
  assert.ok(!g.s.army.view.pose[a] && g.s.army.view.pose[b], 'one after the other');
  run(1.2, NOWHERE);
  assert.equal(up('life/falls'), 2);
  assert.ok(!said.includes('falls/deal') && !g.runtime.prop('life/fall')!.active);
});

const BEFORE = bowl(69.9, 22.8), FACING = (p: Vec3) => ({ yaw: Math.atan2(p[0] - WALL[0], p[2] - WALL[2]), pitch: 0 });
test('3, Walter: somebody in a hurry blows out the candle, and then it takes longer to read', { skip }, () => {
  // In a hurry is who has got up to his full pace, however long that takes him.
  const fast = (g: Game) => Math.hypot(g.s.players[0].velocity[0], g.s.players[0].velocity[2]) > PACE.sprint * 0.95;
  const slow = (dark: boolean) => { const { said, run, g } = game(); if (dark) run(4, BEFORE, { runs: true, until: () => fast(g) }); else run(0.6, BEFORE); let t = 0; run(12, BEFORE, { ...FACING(BEFORE), each: (s) => (t = s), until: () => said.includes('wall/read') }); assert.equal(said.includes('wall/dark'), dark); assert.ok(said.includes('wall/read')); return t; };
  const lit = slow(false), dark = slow(true);
  assert.ok(lit > 1.5 && lit < 4 && dark > lit + 3, `${lit} ${dark}`);
});
test('3, Walter: walked past it is a wall', { skip }, () => {
  const { said, run, g } = game();
  run(6, bowl(64, 23), { yaw: 0 });
  assert.ok(!said.some((s) => s.startsWith('wall/')) && g.runtime.prop('life/shirt')!.active);
});
test('3, Walter: what the cross on his wall is lies in the ring, for whoever has read it and for whoever has not', { skip }, () => {
  const { g, said, run, work, c } = game();
  assert.ok(!g.runtime.prop('life/hidden')!.active);
  run(6, GRASS);
  const n = g.s.pickups.length;
  work('life/hidden', 2, 0.6);
  assert.ok(said.includes('wall/found') && c()['wall/read'] === undefined);
  const found = g.s.pickups.slice(n);
  assert.deepEqual(found.map((p) => p.reward).sort(), ['heal', 'poleaxe']);
  for (const p of found) assert.ok(flat(p.position, bowl(...HIDDEN)) < 6 && !g.world.blocked(p.position[0], p.position[1] + 0.05, p.position[2], 0.3, 1.5));
});
test('3, Walter: his shirt is known in the cheap seats, and something comes over the wall for it', { skip }, () => {
  const fav = (shirt: boolean) => { const all = game(), { said, run, use, c } = all; if (shirt) use('life/shirt'); run(1, NOWHERE); /* Nothing is thrown while the herald speaks. */ run(31, GRASS); assert.equal(said.includes('shirt/seen'), shirt); assert.equal(said.includes('gift/0'), shirt); return (c()['fav/6'] ?? 0) - (c()['fav/3'] ?? 0); };
  assert.ok(fav(true) > fav(false) + 8);
});
test('3, Walter: a blow at the plaster, and nobody ever reads it', { skip }, () => {
  const { said, run, use } = game();
  use('cut');
  run(1, BEFORE);
  run(0.6, BEFORE, { yaw: 2.5, buttons: Button.melee });
  assert.ok(said.includes('wall/gone'));
  run(8, BEFORE, FACING(BEFORE));
  assert.ok(!said.includes('wall/read'));
});

const KENNELS = bowl(...KENNEL[1]);
test('the first dog comes up through the open drain before joining the fight', { skip }, () => {
  const all = game(4), { run, c, men, there, up, g, said } = all;
  round(all, 4);
  c().r4 = g.s.time - 25 * 30;
  run(1, GRASS, { until: () => c().cover !== undefined });
  const lid = c().cover, group = 'chain/' + lid, height: number[] = [];
  assert.ok(said.includes('cover/' + lid));
  run(2, GRASS, { until: () => said.includes('dog/' + lid), each() {
    const [i] = men(group);
    if (i === undefined) return;
    const [x, y, z] = there(i);
    height.push(y - g.world.groundHeight(x, z, -35.5));
    if (!said.includes('dog/' + lid)) assert.equal(up(group), 0);
  } });
  assert.ok(said.includes('dog/' + lid) && up(group) === 1);
  assert.ok(height.length >= 10 && height[0] < -0.75);
  for (let k = 1; k < height.length; k++) assert.ok(Math.abs(height[k] - height[k - 1]) < 0.2);
  assert.ok(Math.abs(height.at(-1)!) < 0.03);
});

test('4, the dogs: somebody runs past, they bark, and he only has to point', { skip }, () => {
  const { said, run, up, anim, men } = game();
  run(6, NOWHERE);
  run(1, bowl(49, -12.6), { runs: true });
  assert.ok(said.includes('dogs/bark') && men('life/dogs').every((i) => anim(i) === 'brace') && anim(men('life/keeper')[0]) === 'point');
  run(5, bowl(49, -5));
  assert.equal(up('life/dogs') + up('life/keeper'), 0);
  assert.ok(men('life/dogs').some((i) => anim(i) !== 'brace'));
});
test('4, the dogs: whoever stands still is looked at by the smallest one, from very near', { skip }, () => {
  const { said, run, men, there, up } = game(), me = bowl(50, -13.4);
  let near = 99;
  run(18, me, { each: () => (near = Math.min(near, flat(there(men('life/dogs')[2]), me))) });
  assert.ok(said.includes('dogs/sniffs') && near < 1.7, `${near}`);
  assert.ok(flat(there(men('life/dogs')[2]), me) > 4, 'and goes back');
  assert.equal(up('life/dogs'), 0);
});
test('4, the dogs: fed by hand, three of those under the lids sit down beside whoever did it', { skip }, () => {
  const all = game(), { g, said, run, work, men, there, up, c } = all;
  run(2, NOWHERE);
  work('life/scraps', 0.8, 0.5);
  run(3, bowl(52.4, -14.9));
  assert.ok(said.includes('dogs/fed') && men('life/dogs').every((i) => flat(there(i), SCRAPS) < 2));
  round(all, 4);
  // The Champion has other things to do in this test.
  c().r4 = g.s.time - 120 * 30;
  run(30, GRASS, { until: () => said.filter((s) => s.startsWith('dog/')).length > 3 });
  run(4, GRASS);
  assert.equal(said.filter((s) => s === 'dogs/knows').length, 3);
  const chained = [0, 1, 2, 3, 4, 5].map((k) => 'chain/' + k).filter((k) => men(k).length);
  assert.ok(chained.length >= 4 && chained.reduce((n, k) => n + (up(k) ? 0 : 1), 0) === 3, chained.map((k) => k + up(k)).join());
  // Struck, it is a dog like any other.
  const [mine] = chained.filter((k) => !up(k));
  wound(g, men(mine)[0], 5, [0, 0, 0], 'melee');
  run(0.2, GRASS);
  assert.equal(up(mine), 1);
});
test('4, the dogs: a shot, and they are loose before he is', { skip }, () => {
  const { said, run, shot, up } = game();
  run(4, NOWHERE);
  shot(KENNELS);
  run(1, NOWHERE);
  assert.ok(said.includes('dogs/loose') && up('life/dogs') === 3 && up('life/keeper') === 0);
  run(1.5, NOWHERE);
  assert.equal(up('life/keeper'), 1);
});

const BOOK = bowl(BARREL[0] + 1.6, BARREL[1] - 2.2), WATCHER = bowl(45, 20);
const outsideRing = (p: { position: Vec3 }) => { const [x, , z] = local(p.position); return ringed(x, z) > 1; };
/** Ends a round the way the evening ends it. */
function over(all: ReturnType<typeof game>, k: number) { all.c()['over/' + k] = all.g.s.time; all.run(0.2, GRASS); }
test('5, the odds: whoever walks past is looked over like a horse, whoever stays sees them quarrel', { skip }, () => {
  const { run, men, anim, up } = game(), seen = new Set<string>();
  run(6, GRASS);
  run(1, bowl(41, 21), { runs: true });
  assert.ok(men('life/odds').some((i) => anim(i) === 'point'));
  run(28, BOOK, { each: () => men('life/odds').forEach((i) => seen.add(anim(i))) });
  assert.ok(seen.size >= 4 && up('life/odds') === 0, [...seen].join());
});
test('5, the odds: a bet on yourself, won by whoever stays on his feet and lost by whoever does not', { skip }, () => {
  for (const falls of [false, true]) {
    const all = game(), { g, said, run, work, c, men } = all;
    run(2, GRASS);
    work('life/bet', 1.6, -0.6);
    // Always on the next one.
    const on = c()['odds/bet'];
    assert.ok(said.includes('odds/bet') && on === (c().round ?? 0) + 1 && !g.runtime.prop('life/bet')!.active);
    round(all, on);
    run(1, GRASS);
    for (const k of Object.keys(c())) if (k.startsWith('fell/')) delete c()[k];
    if (falls) c()['fell/0'] = 1;
    const boar = c()['fav/2'] ?? 0, heals = g.s.pickups.filter(outsideRing).length;
    over(all, on);
    assert.ok(said.includes(falls ? 'odds/lost' : 'odds/won') && !said.includes(falls ? 'odds/won' : 'odds/lost'));
    assert.ok(falls ? (c()['fav/2'] ?? 0) <= boar + 1 : (c()['fav/2'] ?? 0) > boar && g.s.pickups.filter(outsideRing).length === heals + 1);
    assert.ok(g.runtime.prop('life/bet')!.active && men('life/odds').length === 2, 'and again');
  }
});
test('5, the odds: somebody shoots at the barrels, and they have a sword for that', { skip }, () => {
  const { said, run, shot, up, g } = game();
  run(1, GRASS);
  shot(bowl(24, 28));
  run(1, GRASS);
  assert.equal(up('life/odds'), 0, 'a shot in the ring is nothing to them');
  shot(BOOK);
  run(1, GRASS);
  assert.ok(said.includes('odds/spilt') && up('life/odds') === 2 && !g.runtime.prop('life/bet')!.active);
});

const HAND = [0.8, 1.2] as const, AT_RACK = bowl(RACK[0] + HAND[0], RACK[1] + HAND[1]);
test('6, the girth: he looks up for whoever comes near, and goes on', { skip }, () => {
  const { run, men, anim, there } = game();
  run(1, GRASS);
  run(1, bowl(30.5, 67.8));
  const [i] = men('life/groom');
  run(12, bowl(30.5, 67.8));
  assert.ok(anim(i) !== 'point' && local(there(i))[2] > 64, 'he sews');
});
test('6, the girth: loosened while he fetches water, and the first rider falls before he has reached the lists', { skip }, () => {
  const all = game(), { g, said, run, work, men, up, there } = all;
  run(24, WATCHER);
  work('life/girth', ...HAND);
  assert.ok(said.includes('girth/loose') && !said.includes('girth/caught'));
  round(all, 2);
  run(40, GRASS, { until: () => said.includes('girth/slips') });
  assert.ok(said.includes('girth/slips') && !said.includes('rider/horn'), 'before he is in the ring');
  const fell = [...Array(g.s.army.view.count).keys()].filter((i) => g.s.army.group[i] === g.s.army.groups.indexOf('r2') && g.s.army.hp[i] <= 0).map((i) => local(there(i)));
  assert.ok(fell.length === 1 && ringed(fell[0][0], fell[0][2]) > 1, `he lies at ${fell}`);
  run(0.2, GRASS);
  assert.ok(g.s.counters['girth/slips'] !== undefined);
  run(60, GRASS);
  assert.equal(said.filter((s) => s === 'girth/slips').length, 1);
  assert.equal(men('life/groom').length + up('life/groom'), 0, 'he has gone with the horses');
});
test('6, the girth: caught, he ties it double. With somebody beside him he is not looking', { skip }, () => {
  const alone = game();
  alone.run(2, WATCHER);
  alone.use('life/girth');
  alone.run(1, AT_RACK);
  assert.ok(alone.said.includes('girth/caught') && alone.anim(alone.men('life/groom')[0]) === 'point');
  round(alone, 2);
  alone.run(30, GRASS);
  assert.ok(!alone.said.includes('girth/slips'));
  const two = game(2);
  two.run(2, WATCHER);
  two.use('life/girth');
  two.g.s.players[0].position = AT_RACK;
  two.g.s.players[1].position = bowl(28.4, 65.4);
  two.run(0.1);
  assert.ok(two.said.includes('girth/loose') && !two.said.includes('girth/caught'));
});
test('6, the girth: a shot, and he runs', { skip }, () => {
  const { said, run, shot, men, up } = game();
  run(1, WATCHER);
  shot(bowl(29, 66));
  run(1, WATCHER);
  assert.ok(said.includes('girth/runs') && up('life/groom') === 0);
  run(20, WATCHER);
  assert.equal(men('life/groom').length, 0);
});

const SOFA = bowl(COUCH[0] + 1.4, COUCH[1] - 0.6);
test('7, the ankles: walked past nothing stops, whoever stays is asked to sit down', { skip }, () => {
  const { said, run, up, person } = game();
  run(2, SOFA, { runs: true });
  assert.ok(!said.includes('tape/asks'));
  const z = person('trainer');
  run(11, SOFA);
  assert.ok(said.includes('tape/asks') && up('life/ankles') === 0);
  run(25, SOFA);
  assert.ok(Math.hypot(person('trainer')[0] - z[0], person('trainer')[2] - z[2]) > 1, 'the next one');
});
test('7, the ankles: taped, and between the rounds there is somebody behind the lists with a bottle', { skip }, () => {
  const all = game(), { g, said, run, work, person } = all;
  run(1, NOWHERE);
  // He is hurt, and being taped is what makes him well. Until 31 December a bag fell out of nothing beside the couch instead.
  let n = g.s.pickups.length;
  const tick = g.tick.bind(g), p = g.s.players[0], got: number[] = [];
  g.tick = () => { if (!got.length) p.health = 40; const r = tick(); for (const e of r.events) if (e.type === 'supply' && e.player === p.id) { got.push(e.amount); assert.equal(p.health, 100); } return r; };
  work('life/tape', 1.2, -0.5, 4);
  g.tick = tick;
  assert.ok(said.includes('tape/done'));
  assert.deepEqual(got, [60], 'once, and all of it');
  assert.equal(g.s.pickups.length, n, 'and no bag lies there');
  round(all, 1);
  run(12, GRASS);
  // Behind the fence, and not where he stood before: that was in the barrels at 36.2, 44.
  assert.ok(Math.hypot(person('trainer')[0] - 37.4, person('trainer')[2] - 41.2) < 0.4, `${person('trainer')}`);
  over(all, 1);
  n = g.s.pickups.filter(outsideRing).length;
  run(2.5, GRASS);
  assert.equal(said.filter((s) => s === 'tape/bottle').length, 1);
  assert.equal(g.s.pickups.filter(outsideRing).length, n + 1);
});
test('7, the ankles: a shot, and he is under the table and nobody is taped any more', { skip }, () => {
  const { g, said, run, shot, up } = game();
  run(1, NOWHERE);
  shot(bowl(48, 26));
  run(1.6, NOWHERE);
  assert.ok(said.includes('tape/over') && up('life/ankles') === 1 && g.runtime.person('trainer')!.mode === 'hide' && !g.runtime.prop('life/tape')!.active);
  run(1.6, NOWHERE);
  assert.equal(up('life/ankles'), 2);
});

const PASSAGE = bowl(HALL[0], 9.6);
test('8, the waltz: come upon, they look at a wall, and then they go on', { skip }, () => {
  const { said, run, men, there, up } = game();
  run(4, NOWHERE);
  run(2, PASSAGE);
  assert.ok(said.includes('waltz/seen'));
  const [a, b] = men('life/waltz');
  assert.ok(flat(there(a), there(b)) > 1.6, 'as far apart as two metres allow');
  let near = 9;
  run(16, PASSAGE, { each: () => (near = Math.min(near, flat(there(a), there(b)))) });
  assert.ok(near < 1 && up('life/waltz') === 0, `${near}`);
});
test('8, the waltz: a bow, and in the last round the squires know who it is', { skip }, () => {
  const all = game(), { g, said, run, work, men, up, there, c } = all;
  run(1, NOWHERE);
  work('life/bow', 0, -1.8);
  assert.ok(said.includes('waltz/bowed') && up('life/waltz') === 0);
  round(all, 4);
  c().r4 = g.s.time - 34 * 30;
  run(12, GRASS, { until: () => said.includes('waltz/salutes') });
  run(3, GRASS);
  assert.ok(men('squires').length === 2 && up('squires') === 0, `${men('squires').length} ${up('squires')}`);
  for (const i of men('squires')) { const [x, , z] = local(there(i)); assert.ok(ringed(x, z) > 1, 'outside the gate'); }
  wound(g, men('squires')[0], 5, [0, 0, 0], 'melee');
  run(0.3, GRASS);
  assert.ok(up('squires') > 0, 'struck, they are squires');
});
test('8, the waltz: a shot, and three seconds in which nobody has seen anything', { skip }, () => {
  const { run, shot, up } = game();
  run(2, NOWHERE);
  shot(PASSAGE);
  run(2, NOWHERE);
  assert.equal(up('life/waltz'), 0);
  run(1.4, NOWHERE);
  assert.equal(up('life/waltz'), 2);
});

test('9, the clicker: everybody who goes through is one, and a shot makes it nought', { skip }, () => {
  const { said, run, shot, c, g } = game();
  run(1, bowl(70, -6));
  run(1, bowl(77, -6));
  run(1, bowl(70, -6));
  assert.equal(c()['count/n'], 2);
  assert.equal(said.filter((s) => s === 'count/one').length, 2);
  shot(bowl(80, -6));
  run(1, bowl(70, -6));
  assert.ok(said.includes('count/lost') && c()['count/n'] === 0 && g.runtime.person('usher')!.mode === 'hide');
  run(8, bowl(77, -6));
  assert.ok(c()['count/n'] === 1 && g.runtime.person('usher')!.mode === 'wait');
});
test('9, the clicker: watched he goes to the door, looks in and comes back, and says nothing', { skip }, () => {
  const { said, run, person } = game(), far: number[] = [];
  run(27, bowl(80, -6), { each: () => far.push(person('usher')[0]) });
  assert.ok(Math.min(...far) < 74.4 && Math.abs(far.at(-1)! - DESK[0]) < 0.3);
  assert.ok(said.filter((s) => s === 'count/again').length >= 2 && !said.includes('count/one') && !said.includes('count/lost'));
});
test('10, the cart: walked past in the dark it is a cart', { skip }, () => {
  const { g, said, run } = game();
  run(3, bowl(75, 26), { yaw: Math.PI });
  assert.ok(!said.some((s) => s.startsWith('cart/')) && g.runtime.prop('life/blanket')!.active);
});
test('9, the clicker: with his lamp up those who are still inside find the door by themselves', { skip }, () => {
  const out = (lamp: boolean) => {
    const { g, said, run, use, person } = game();
    if (lamp) use('life/lamp');
    run(0.5, NOWHERE);
    assert.equal(said.includes('count/lamp'), lamp);
    // Midnight comes while the tower stands. The lamp is for afterwards.
    g.s.counters.broken = g.s.counters.midnight = g.s.time;
    g.s.next = 'Out';
    for (const id of ['bars', 'farBars', 'back', 'farBack']) g.runtime.prop(id)!.active = false;
    const far = () => g.s.people.filter((h) => h.kind === 'prisoner' && local(h.position)[0] > 82).length, from = g.s.time;
    run(60, bowl(46, -22), { until: () => far() >= 7 });
    const after = (g.s.time - from) / 30;
    run(0.2, bowl(46, -22));
    return { far: far(), after, said };
  };
  // Without it they come out as well, after they have waited for somebody. With it they come at once.
  const dark = out(false), lit = out(true);
  assert.ok(dark.far >= 7 && lit.far >= 7, `${dark.far} ${lit.far}`);
  assert.ok(lit.after < dark.after - 5 && !dark.said.includes('count/come'), `${dark.after} ${lit.after}`);
  assert.ok(lit.said.includes('count/come') && lit.said.includes('count/fits'));
});

const CART = bowl(PARKED[0] - 2, PARKED[1] - 1);
test('10, the cart: a blanket for everybody who comes, and the others are not theirs', { skip }, () => {
  for (const n of [1, 3]) {
    const { g, said, run, work } = game(n);
    run(0.5, NOWHERE);
    // All of them reach for it in the same moment. A press counts a quarter of a second longer (src/sim/offers.ts), so the second one gets the next blanket without asking again.
    const gift = handed(g, () => { for (let k = 0; k < n && g.runtime.prop('life/blanket')!.active; k++) { work('life/blanket', 0.9, -0.9); run(0.4, NOWHERE); } });
    assert.equal(said.filter((s) => s === 'cart/blanket').length, n);
    assert.ok(!g.runtime.prop('life/blanket')!.active && gift.heal.length === n && !gift.lies, JSON.stringify(gift));
  }
});
test('10, the cart: looked at its lamps come on, it can be driven, and struck its horn does not stop', { skip }, () => {
  const { g, said, run } = game();
  const look = { yaw: Math.atan2(CART[0] - bowl(...PARKED)[0], CART[2] - bowl(...PARKED)[2]) };
  run(1, CART, { ...look });
  assert.ok(!said.includes('cart/lamps'));
  run(4, CART, { ...look });
  assert.ok(said.includes('cart/lamps'));
  const car = g.s.vehicles.find((v) => v.tag === 'walter')!;
  assert.ok(car && flat(car.position, bowl(...PARKED)) < 0.6 && !said.includes('cart/horn'), 'it stands where he left it');
  car.health -= 30;
  run(0.2, CART);
  assert.ok(said.includes('cart/horn') && said.includes('count/lost'));
});

const OURS = /^(line|falls|wall|shirt|dogs|odds|girth|tape|waltz|count|cart)/;
test('life: a checkpoint in the middle goes on as if nobody had saved', { skip }, () => {
  // Once with everything untouched, and once with a friend in each of the ten.
  for (const met of [false, true]) {
    const { g, run, use, men, there, person } = game();
    const state = () => [...LIFE.flatMap((n) => men(n).map((i) => [...there(i), g.s.army.view.anim[i], g.s.army.view.pose[i]])), ...['painter', 'trainer', 'usher'].map(person)].flat().map((x) => x.toFixed(3)).join();
    const told = () => g.s.told.map((t) => t.id).filter((t) => OURS.test(t)).sort().join() + g.s.props.filter((p) => p.id.startsWith('life/')).map((p) => +p.active).join('');
    run(17, NOWHERE);
    if (met) for (const id of ['string', 'fall', 'shirt', 'scraps', 'bet', 'girth', 'tape', 'bow', 'lamp', 'blanket']) use('life/' + id);
    run(2, NOWHERE);
    const save = structuredClone(g.save());
    run(25, NOWHERE);
    const first = state(), said = told();
    g.restore(save);
    run(25, NOWHERE);
    assert.equal(state(), first);
    assert.equal(told(), said);
  }
});
test('life: what somebody has earned under the stand is still his after a checkpoint in the last round', { skip }, () => {
  const all = game(), { g, said, run, use, men, up, c } = all;
  use('life/bow');
  use('life/scraps');
  round(all, 4);
  c().r4 = g.s.time - 120 * 30;
  const save = structuredClone(g.save());
  for (let k = 0; k < 2; k++) {
    said.length = 0;
    if (k) g.restore(structuredClone(save));
    run(45, GRASS, { until: () => said.includes('waltz/salutes') && said.includes('dogs/knows') });
    run(1, GRASS);
    assert.ok(said.includes('waltz/salutes') && said.includes('dogs/knows') && men('squires').length === 2 && up('squires') === 0, `${k}: ${up('squires')}`);
  }
});
test('life: whoever joins late is told what has happened, and nothing begins again for him', { skip }, () => {
  const { g, run, use, painter } = game();
  for (const id of ['string', 'fall', 'shirt', 'scraps', 'bet', 'girth', 'tape', 'bow', 'lamp', 'blanket']) use('life/' + id);
  run(30, NOWHERE);
  const z = painter()[2];
  g.join({ id: 1, character: 'aadin', name: '' });
  run(1, NOWHERE);
  assert.ok(Math.abs(painter()[2] - z) < 1);
  for (const k of ['line/begins', 'line/string', 'falls/deal', 'wall/shirt', 'dogs/fed', 'odds/bet', 'girth/caught', 'tape/done', 'waltz/bowed', 'count/lamp', 'cart/blanket']) assert.ok(g.s.told.some((t) => t.id === k), k);
  assert.ok(!g.runtime.prop('life/shirt')!.active);
});
test('life: during the tower nothing of it is said, done or called for, and whoever was borrowed is given back', { skip }, () => {
  const all = game(), { g, said, run, use, men, up, there, anim, person, c, act } = all;
  for (const id of ['bow', 'lamp', 'scraps']) use('life/' + id);
  round(all, 4);
  c().r4 = g.s.time - 120 * 30;
  run(45, GRASS, { until: () => said.includes('waltz/salutes') && said.includes('dogs/knows') });
  assert.equal(up('squires'), 0);
  c().broken = c().midnight = g.s.time;
  g.s.next = 'The tower';
  run(1, GRASS);
  assert.equal(act(), 'The tower');
  const n = said.length, at = ['painter', 'trainer', 'usher'].map(person), stood = men('squires').map((i) => [i, there(i)] as const);
  run(20, GRASS);
  const alive = new Set(men('squires'));
  // They run two metres, under the seats, and cower there. Whoever passes may shove one of them back a little: then he still cowers.
  for (const [i, p] of stood) assert.ok(!alive.has(i) || flat(there(i), p) > 2 || ['flee', 'cower'].includes(anim(i)), 'nobody goes on standing there and saluting');
  assert.deepEqual(said.slice(n).filter((s) => OURS.test(s) || s.startsWith('life/')), []);
  assert.deepEqual(['painter', 'trainer', 'usher'].map(person), at);
  assert.ok(g.s.people.every((h) => c()['call/' + h.id] === undefined));
});
test('life: when the show is over everybody down there goes home, and an act that begins later has nobody in it', { skip }, () => {
  const all = game(), { run, men, up, painter, c } = all;
  round(all, 1);
  c().broken = all.g.s.time;
  // Those who can be seen from the tower go on walking. The painter waits until it lies there.
  run(20, GRASS);
  all.g.s.next = 'Out';
  run(90, GRASS, { until: () => painter()[0] > 70 && LIFE.every((n) => !men(n).length) });
  for (const n of LIFE) assert.equal(men(n).length + up(n), 0, n);
  assert.ok(painter()[0] > 70, `the painter is at ${painter()}`);
});
test('life: everything one can use can be reached and is free to stand at', { skip }, () => {
  const { g } = game();
  for (const p of [PEG, SCRAPS, bowl(...FALLS[1]), WALL, bowl(...HIDDEN), bowl(...BARREL), bowl(...RACK), bowl(...COUCH), bowl(...DESK), bowl(...PARKED)]) {
    let free = 0;
    for (let k = 0; k < 16; k++) { const x = p[0] + Math.cos(k * 0.39) * 1.5, z = p[2] + Math.sin(k * 0.39) * 1.5, y = g.world.groundHeight(x, z, p[1] + 0.3); if (!g.world.blocked(x, y, z, 0.32, 1.7)) free++; }
    assert.ok(free >= 5, `${local(p)}: ${free}`);
  }
});
test('life: whoever stands beside one of them sees it, and nothing is drawn twice or without an end', { skip }, async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { common } = await import('../../src/client/stage/common.ts'), { life } = await import('../../src/client/stage/missions/04-life.ts'), { roles } = await import('../../src/client/stage/people.ts');
  const { g, run, use, said, painter } = game(), time = new Timeline();
  let most = 0, before: Snapshot | null = null;
  const from = (at: Vec3) => {
    const s = structuredClone(g.tick().snapshot);
    s.players = s.players.map((p) => ({ ...p, position: at }));
    const f = time.read(g.mission, s, []);
    common(f, before, 1);
    before = s;
    life(f);
    const keys = f.notes.map((n) => n.key);
    assert.equal(new Set(keys).size, keys.length, 'twice: ' + keys.filter((k, i) => keys.indexOf(k) !== i));
    for (const n of f.notes) { assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1, ...(n.leftHand ?? []), ...(n.rightHand ?? [])].every(Number.isFinite), n.key); if (n.model === 'actor') assert.ok(roles.includes(n.role!), n.role); }
    most = Math.max(most, keys.filter((k) => k.startsWith('life/')).length);
    return { keys, n: (start: string) => keys.filter((k) => k.startsWith('life/' + start)).length, get: (k: string) => f.notes.find((x) => x.key === k)! };
  };
  const hall = bowl(LINE.x, 20);
  from(hall);
  run(0.1, NOWHERE);
  assert.equal(from(hall).n('line'), 0);
  run(20, NOWHERE);
  from(hall); run(0.1, NOWHERE);
  const first = from(hall), him = first.get('person:painter');
  assert.ok(first.n('line') >= 5 && first.n('line') <= 8, `${first.n('line')}`);
  assert.ok(him.role === 'janitor' && him.leftHand && flat(him.leftHand, him.position) < 0.5, 'his hands are on it');
  // The machine is in front of him, and the paint ends at its nozzle.
  assert.ok(local(first.get('life/machine').position)[2] > painter()[2] + 1);
  const chalk = from(BEFORE);
  assert.ok(chalk.n('chalk/edge') === 20 && chalk.n('chalk/cross') === 2 && chalk.n('chalk/night') === 11 && chalk.keys.includes('life/walterFlame') && chalk.keys.includes('life/shirt'));
  // Up is up: every stroke lies flat on the wall, and the cross is where the wagon is.
  const cross = local(chalk.get('life/chalk/cross1').position), wall = local(WALL);
  const [up, right] = [HIDDEN[0] - RING.x, HIDDEN[1] - RING.z];
  assert.ok(Math.sign(cross[1] - wall[1]) === Math.sign(up) && Math.sign(cross[2] - wall[2]) === Math.sign(right) && Math.abs(cross[0] - wall[0]) < 0.02, `${cross} ${wall}`);
  use('life/shirt'); use('life/scraps'); use('cut');
  run(1, BEFORE);
  run(0.6, BEFORE, { yaw: 2.5, buttons: Button.melee });
  const after = from(BEFORE);
  assert.ok(said.includes('wall/gone'), 'the plaster holds');
  assert.ok(after.n('chalk') === 0 && after.n('crumbs') === 5 && !after.keys.includes('life/shirt') && !after.keys.includes('life/walterFlame') && SHIRT.length === 3);
  assert.equal(from(KENNELS).get('life/bucket').pitch, 1.5);
  assert.ok(from(bowl(62, 4)).keys.includes('life/fallsLight'));
  // The other six, each from where somebody would stand.
  for (const [at, ...keys] of [[BOOK, 'life/slate', 'life/oddsLight'], [AT_RACK, 'life/saddle3', 'life/girth0', 'life/pail'], [SOFA, 'life/couch', 'life/seat1', 'life/tapeLight'], [PASSAGE, 'life/cap1', 'life/waltzLight'], [bowl(77, -7), 'life/desk', 'life/usherfire'], [CART, 'life/box', 'life/fold2', 'life/gapLight']] as [Vec3, ...string[]][]) {
    const seen = from(at).keys;
    for (const k of keys) assert.ok(seen.includes(k), k);
  }
  assert.equal(from(SOFA).get('person:trainer').role, 'coach');
  const low = local(from(bowl(77, -7)).get('life/usher').position)[1];
  use('life/lamp');
  run(1, NOWHERE);
  from(NOWHERE); run(0.1, NOWHERE);
  const old = from(bowl(77, -7));
  assert.ok(old.get('person:usher').role === 'elder' && local(old.get('life/usher').position)[1] > low + 0.8, 'he holds it up');
  run(75, NOWHERE);
  assert.ok(from(hall).n('line') >= 23);
  run(6, GRASS);
  assert.ok(from(GRASS).keys.includes('life/bundle'));
  assert.ok(most < 110, `${most} things`);
});
