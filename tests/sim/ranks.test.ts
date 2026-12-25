import test from 'node:test';
import assert from 'node:assert/strict';
import { Button as B } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { anim as A } from '../../src/sim/state.ts';
import { arena, config } from './arenas.ts';

// Ranks a mission has told to stand, 35 abreast, and a rifle in front of them.
const ACROSS = 25;
function ranks(seed: number, size = 150, more: object = {}) {
  const spawn = (unit: string, count: number) => ({ spawn: { unit, at: [0, 0, 0], count, fixed: true, pose: 'guard', group: 'mass' } });
  const mission = { ...arena({ weapons: ['huntingRifle'], start: [0, 0, -22], setup: [spawn('levy', size - 53), spawn('spearman', 50), spawn('sergeant', 3)] as any }), ...more };
  const g = new Game(config(seed), { capacity: size + 40, mission }), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    const k = (i * 7) % v.count;
    [v.x[i], v.z[i], v.yaw[i]] = [((k % ACROSS) - 12) * 0.95, Math.floor(k / ACROSS) * 1.1, 0];
    [a.steady[i], a.calm[i]] = [4e9, 1];
  }
  return g;
}
/** Aims at the foremost man near the middle and fires until one of the ranks falls. His slot. */
function shoot(g: Game, wide = 5) {
  const a = g.s.army, v = a.view, p = g.s.players[0], f = g.s.kit[0].frame;
  for (let t = 0; t < 240; t++) {
    let j = -1;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.pose[i] && Math.abs(v.x[i]) < wide && (j < 0 || v.z[i] < v.z[j])) j = i;
    const [x, , z] = p.position, up = [...v.pose.keys()].filter((i) => i < v.count && a.hp[i] > 0 && v.pose[i]);
    f.yaw = Math.atan2(x - v.x[j], z - v.z[j]);
    f.pitch = Math.atan2(v.y[j] + 1.1 - 1.62, Math.hypot(v.x[j] - x, v.z[j] - z));
    f.buttons = t % 4 === 3 ? B.fire : 0;
    tick(g);
    const fell = up.filter((i) => !(a.hp[i] > 0));
    if (!fell.length) continue;
    f.buttons = 0;
    return fell.includes(j) ? j : fell[0];
  }
  throw new Error('no shot hits');
}
function tick(g: Game) { g.s.players[0].health = 100; g.tick(); }
const places = (g: Game) => Array.from({ length: g.s.army.view.count }, (_, i) => [g.s.army.view.x[i], g.s.army.view.z[i], g.s.army.view.yaw[i], g.s.army.view.anim[i]]);
const turned = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const LOUD = [A.flinch, A.cower, A.shout, A.shieldWall, A.kneel, A.shove, A.brace] as number[];

/** Who within 5 m of the dead man does something one can see within two seconds, and when each of them begins. */
function beside(g: Game) {
  const v = g.s.army.view, a = g.s.army, was = places(g), hp = a.hp.slice(), dead = shoot(g), began = new Map<number, number>();
  // A rifle goes through more than one man. Whoever is hit himself, or up and coming, does not count.
  const near = was.flatMap(([x, z], i) => (i !== dead && a.hp[i] >= hp[i] && v.pose[i] && Math.hypot(x - was[dead][0], z - was[dead][1]) < 5 ? [i] : []));
  for (let t = 0; t < 60; t++) {
    for (const i of near) if (!began.has(i) && ((v.anim[i] !== was[i][3] && LOUD.includes(v.anim[i])) || turned(v.yaw[i], was[i][2]) > 0.3 || Math.hypot(v.x[i] - was[i][0], v.z[i] - was[i][1]) > 0.4)) began.set(i, t);
    tick(g);
  }
  return { near, began, dead };
}

test('somebody is shot in the ranks: two thirds of those within 5 m do something about it, and not all in the same moment', () => {
  let near = 0, did = 0;
  for (let seed = 1; seed <= 5; seed++) {
    const g = ranks(seed), r = beside(g), at = new Map<number, number>();
    near += r.near.length;
    did += r.began.size;
    for (const t of r.began.values()) at.set(t, (at.get(t) ?? 0) + 1);
    assert.ok(at.size >= 8, `they begin in ${at.size} different ticks`);
    assert.ok(Math.max(...at.values()) <= r.near.length / 3, 'never a third of them in one tick');
  }
  assert.ok(near > 100 && did / near >= 2 / 3, `${did} of ${near}`);
});

test('they keep their place: after one death everybody but the one who closes the gap stands where he stood', () => {
  let closed = 0;
  for (let seed = 1; seed <= 5; seed++) {
    const g = ranks(seed), was = places(g), dead = shoot(g), v = g.s.army.view, a = g.s.army;
    for (let t = 0; t < 600; t++) tick(g);
    const moved = was.flatMap(([x, z], i) => (a.hp[i] > 0 && v.pose[i] && Math.hypot(v.x[i] - x, v.z[i] - z) > 0.3 ? [i] : []));
    // A rifle goes through more than one man, so there can be more than one gap.
    const gaps = was.filter((_, i) => !(a.hp[i] > 0) || !v.pose[i]);
    for (const i of moved) assert.ok(gaps.some(([x, z]) => Math.hypot(v.x[i] - x, v.z[i] - z) < 0.6), 'whoever moved stands in a gap');
    closed += moved.some((i) => Math.hypot(v.x[i] - was[dead][0], v.z[i] - was[dead][1]) < 0.6) ? 1 : 0;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.pose[i]) assert.ok(turned(v.yaw[i], 0) < 0.15, 'and all of them look ahead again');
  }
  assert.ok(closed >= 4, `${closed} of 5 gaps closed`);
});

test('several deaths in one place: that part goes out of range together and comes back later, nobody inside anybody', () => {
  for (let seed = 1; seed <= 2; seed++) {
    const g = ranks(seed), was = places(g), v = g.s.army.view, a = g.s.army;
    for (let n = 0; n < 4; n++) {
      shoot(g, 3);
      for (let t = 0; t < 30; t++) tick(g);
    }
    const away = () => was.filter(([x, z], i) => a.hp[i] > 0 && v.pose[i] === 3 && Math.hypot(v.x[i] - x, v.z[i] - z) > 6).length;
    for (let t = 0; t < 200; t++) tick(g);
    const gone = away();
    assert.ok(gone >= 25, `${gone} go back`);
    assert.ok(gone < v.count * 0.75, 'and the others stay');
    for (let t = 0; t < 1300; t++) tick(g);
    assert.equal(away(), 0, 'they are back');
    const back = was.filter(([x, z], i) => a.hp[i] > 0 && v.pose[i] && Math.hypot(v.x[i] - x, v.z[i] - z) < 1.6).length, live = was.filter((_, i) => a.hp[i] > 0 && v.pose[i]).length;
    // The rest have moved up into the gaps.
    assert.ok(back >= live - (was.length - live), `${back} of ${live} at their places`);
    let inside = 0;
    for (let i = 0; i < v.count; i++) for (let j = 0; j < i; j++) if (a.hp[i] > 0 && a.hp[j] > 0 && Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.35) inside++;
    assert.ok(inside <= 1, `${inside} pairs in each other`);
  }
});

test('a scene that must not move does not: named groups, and everybody in a truce', () => {
  for (const name of ['mass', 'ma*']) {
    const { began } = beside(ranks(1, 150, { unmoved: [name] }));
    assert.equal(began.size, 0, name);
  }
  const g = ranks(1), was = places(g), v = g.s.army.view;
  g.s.weaponsLowered = true;
  g.s.army.hp[40] = 0.01;
  g.events.push({ type: 'soldierDeath', soldier: v.id[40], position: [0, 0, 2], impulse: [0, 0, 5], cause: 'bullet' } as any);
  for (let t = 0; t < 60; t++) tick(g);
  assert.ok(!(g.s as any).ranks, 'nothing begins');
  assert.deepEqual(places(g).map((p) => p.slice(0, 2)), was.map((p) => p.slice(0, 2)));
});

test('the same game twice is the same game, also when it is saved and loaded in between', () => {
  const run = (save: boolean) => {
    let g = ranks(3);
    for (let n = 0; n < 5; n++) {
      shoot(g, 3);
      for (let t = 0; t < 40; t++) tick(g);
      if (save) { const s = g.save(); g = ranks(3); g.restore(s); }
    }
    return places(g);
  };
  assert.deepEqual(run(true), run(false));
});
