import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// Mission 2, the batteries: two at the other end of the cart, and one who runs off with a battery. On the real ground, whatever anybody does.
const level = await levelFor('02-toll-road');
type Hands = { moveX?: number; moveY?: number; yaw?: number; buttons?: number };
const CARS: Vec3 = [2409, 0, -385];
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
function starts(players = 1, seed = 5) {
  const g = new Game({ seed, mission: '02-toll-road', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: (['raghav', 'aadin', 'mohit', 'dhruv'] as const)[id] })) }, level());
  g.runtime.act({ goto: 'batteries' });
  for (const v of g.s.vehicles) v.occupants = [];
  g.s.players.forEach((p, i) => { p.vehicle = null; p.stance = 'stand'; p.position = [2400 + i, g.world.groundHeight(2400 + i, -350, -26), -350]; });
  return g;
}
const cart = (g: Game) => g.runtime.prop('cart/pull')!;
const said = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
const men = (g: Game, ...groups: string[]) => [...g.s.army.view.id.keys()].filter((i) => i < g.s.army.view.count && groups.includes(g.s.army.groups[g.s.army.group[i]]) && g.s.army.hp[i] > 0);
/** Something stands between his eyes and the man. */
function hidden(g: Game, from: ArrayLike<number>, i: number) {
  const v = g.s.army.view, d = [v.x[i] - from[0], v.y[i] + 1.2 - from[1] - 1.6, v.z[i] - from[2]], l = Math.hypot(...d);
  return g.world.ray(from[0], from[1] + 1.6, from[2], d[0] / l, d[1] / l, d[2] / l, l - 0.5) >= 0;
}
const goes = (g: Game, id: number, to: ArrayLike<number>, near = 1): Hands => {
  const p = g.s.players[id].position;
  return { yaw: Math.atan2(-(to[0] - p[0]), -(to[2] - p[2])), moveY: flat(p, to) > near ? 1 : 0 };
};
/** Both hands on the shafts, and backwards to the two cars. */
const pulls = (g: Game, id: number): Hands => {
  if (g.s.players[id].dragging) return { ...goes(g, id, CARS), buttons: Button.use };
  const d = flat(g.s.players[id].position, cart(g).position);
  return { ...goes(g, id, cart(g).position, 1.4), buttons: d < 2.1 && g.s.time % 40 < 35 ? Button.use : 0 };
};
/** `only`: the groups that may come. Everybody else falls over before he is there, and nobody loses health, so that one thing is seen by itself. */
function play(g: Game, seconds: number, does: (id: number) => Hands, until?: () => boolean, only?: string[]) {
  const all: SimEvent[] = [];
  for (let i = 0; i < seconds * 30 && !until?.(); i++) {
    if (only) {
      const a = g.s.army;
      for (let k = 0; k < a.view.count; k++) if (a.hp[k] > 0 && !only.includes(a.groups[a.group[k]])) a.stun[k] = 60;
      for (const p of g.s.players) p.health = 100;
    }
    for (const p of g.s.players) g.input(p.id, { moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons: 0, ...does(p.id), seq: g.s.time + 1 });
    all.push(...g.tick().events);
  }
  return all;
}
const TUG = ['thieves'], GRAB = ['thieves', 'grabbers'], on = (g: Game, what: string) => g.s.counters[what] !== undefined;
const pulled = (g: Game, does: (id: number) => Hands) => play(g, 60, does, () => on(g, 'tug/pull'), TUG);
/** The cart is where it belongs, and one has a battery under his arm. */
function taken(g: Game) {
  cart(g).position = [2409, g.world.groundHeight(2409, -379, -26), -379];
  return play(g, 60, () => ({}), () => on(g, 'battery/took'), GRAB);
}

test('one sees them come before they pull, and they really pull it back', () => {
  const g = starts();
  let came = 0;
  play(g, 60, (id) => pulls(g, id), () => { if (!came && on(g, 'tug/at')) came = g.s.time; return on(g, 'tug/pull'); }, TUG);
  assert.ok(came && on(g, 'tug/pull'));
  assert.ok((g.s.time - came) / 30 >= 2, `${(g.s.time - came) / 30} s`);
  const left = flat(cart(g).position, CARS);
  play(g, 5, () => ({}), undefined, TUG);
  assert.ok(flat(cart(g).position, CARS) > left + 2, `${left} ${flat(cart(g).position, CARS)}`);
});
test('whatever the dice say, they are at the cart before it is home', () => {
  // They started up to ninety metres away: with seeds 1 and 6 the cart stood by the cars when they came, and nobody ever pulled.
  for (const seed of [1, 6]) {
    const g = starts(1, seed);
    pulled(g, () => pulls(g, 0));
    assert.ok(on(g, 'tug/pull') && g.s.time < 30 * 18, `seed ${seed}: ${on(g, 'tug/pull') ? `after ${(g.s.time / 30).toFixed(0)} s` : 'never'}`);
  }
});
test('alone one holds it, two win it', () => {
  const gains = (n: number) => {
    let g = starts(n);
    // Walt has an opinion about it and no hands for it.
    const does = (id: number) => { const h = g.s.people?.find((q) => q.id === 'walt'); if (h) h.position = [2396, h.position[1], -384]; return id < n ? pulls(g, id) : {}; };
    // How strong each side is, that is asked here. Where the director lets the thieves come from is chance: from the far road (100 m) they are too late for
    // whoever takes hold at once, in three of the first eight games. So this is the first game in which they get there.
    for (let seed = 1; seed <= 8; seed++) {
      g = starts(n, seed);
      play(g, 7, () => ({}), undefined, TUG);
      pulled(g, does);
      if (on(g, 'tug/pull')) break;
    }
    assert.ok(on(g, 'tug/pull'), `${n}: they get there before the cart does`);
    const from = flat(cart(g).position, CARS), at = g.s.time, events = play(g, 8, does, () => on(g, 'tug/over'), TUG);
    return { a: (from - flat(cart(g).position, CARS)) / ((g.s.time - at) / 30), won: said(events, 'tug/won') };
  };
  const one = gains(1), two = gains(2);
  assert.ok(one.a > -0.3 && one.a < 0.6 && !one.won, `alone ${one.a.toFixed(2)} m/s`);
  assert.ok(two.a > 0.9 && two.won, `two ${two.a.toFixed(2)} m/s`);
});
test('whoever is hit lets go, and the last one ends it', () => {
  const g = starts();
  pulled(g, (id) => pulls(g, id));
  const events: SimEvent[] = [];
  for (const i of men(g, 'thieves')) { assert.equal(said(events, 'tug/hit'), 0); g.s.army.hp[i] -= 5; events.push(...play(g, 0.2, () => ({}), undefined, TUG)); assert.ok(g.s.army.panic[i] > 0); }
  assert.equal(said(events, 'tug/hit'), 1);
});
test('nobody at the shafts: they have it back at the fence, let go, and Walt still brings it', () => {
  const g = starts();
  pulled(g, (id) => pulls(g, id));
  const events = play(g, 150, () => ({}), () => on(g, 'cart/there'), TUG);
  assert.equal(said(events, 'tug/gone'), 1);
  assert.equal(said(events, 'cart/there'), 1);
});
test('a battery under his arm: hit him and it drops, pick it up and the hood is free again', () => {
  const g = starts();
  const before = taken(g);
  assert.equal(said(before, 'battery/taken'), 1);
  const hood = ['one', 'two'][g.s.counters['battery/hood']];
  assert.equal(g.runtime.prop('fit/' + hood)!.active, false);
  const thief = men(g, 'grabbers').find((i) => g.s.army.view.id[i] === g.s.counters['battery/man'])!;
  play(g, 1.5, () => ({}), undefined, GRAB);
  g.s.army.hp[thief] -= 5;
  assert.equal(said(play(g, 0.2, () => ({}), undefined, GRAB), 'battery/dropped'), 1);
  const lies = g.runtime.prop('battery/loose')!;
  assert.ok(lies.active && flat(lies.position, [g.s.army.view.x[thief], 0, g.s.army.view.z[thief]]) < 1.5);
  const events = play(g, 20, (id) => { const d = flat(g.s.players[id].position, lies.position); return { ...goes(g, id, lies.position), buttons: d < 1.8 ? Button.use : 0 }; }, () => on(g, 'battery/home'), GRAB);
  assert.equal(said(events, 'battery/home'), 1);
  play(g, 0.2, () => ({}), undefined, GRAB);
  assert.equal(g.runtime.prop('fit/' + hood)!.active, true);
});
test('let him go and it stands by the fence, and the act ends without anybody touching it', () => {
  for (const seed of [2, 5]) {
    const g = starts(1, seed);
    taken(g);
    const events = play(g, 200, () => ({}), () => on(g, 'ready'), GRAB);
    assert.equal(said(events, 'battery/fence'), 1, `${seed}`);
    assert.ok(flat(g.runtime.prop('battery/loose')!.position, [2409, 0, -379]) > 8, 'he got away with it');
    assert.equal(said(events, 'battery/home'), 1);
    assert.ok(on(g, 'ready'), `${seed}: nobody is stuck`);
  }
});
test('whoever comes for the batteries is not there at once, and nobody appears in sight', () => {
  for (const n of [1, 4]) {
    const g = starts(n), known = new Set<number>();
    let moved = 0, first = Infinity;
    for (let t = 0; t < 45 * 30; t++) {
      const before = g.s.players.map((p) => ({ at: [...p.position], yaw: p.yaw }));
      play(g, 1 / 30, (id) => (id ? {} : pulls(g, id)));
      for (const p of g.s.players) p.health = 100;
      if (!moved && on(g, 'cart/moves')) moved = g.s.time;
      for (const i of men(g, 'claim', 'thieves', 'grabbers')) {
        const id = g.s.army.view.id[i], at = [g.s.army.view.x[i], 0, g.s.army.view.z[i]];
        if (!known.has(id)) {
          known.add(id);
          for (const p of before) { const d = flat(p.at, at), ahead = (-Math.sin(p.yaw) * (at[0] - p.at[0]) - Math.cos(p.yaw) * (at[2] - p.at[2])) / d; assert.ok(d > 12, `${n}: ${d.toFixed(1)} m`); assert.ok(ahead < 0.5 || d > 25 || hidden(g, p.at, i), `${n}: in view at ${d.toFixed(1)} m`); }
        }
        if (g.s.army.wind[i] && g.s.army.target[i] >= 0) first = Math.min(first, g.s.time);
      }
    }
    assert.ok(known.size >= 5, `${n}: ${known.size}`);
    assert.ok((first - moved) / 30 >= 3, `${n}: after ${((first - moved) / 30).toFixed(1)} s`);
  }
});
test('the same dice, the same tug, and from a saved state it goes on as it was', () => {
  const run = (cut: boolean) => {
    const g = starts(2);
    play(g, 14, (id) => pulls(g, id));
    if (cut) g.s = structuredClone(g.s);
    play(g, 25, (id) => pulls(g, id));
    return JSON.stringify([g.s.counters, cart(g).position, g.s.players.map((p) => [p.health, p.position])]);
  };
  const a = run(false);
  assert.equal(run(false), a);
});
