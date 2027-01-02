import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { FRONT, FRONTMEN } from '../../content/missions/02-toll-road/trap.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// Mission 2, the car park of the burger place: the box of two carts, on the real ground. What it promises whatever anybody does in it.
const level = await levelFor('02-toll-road');
type Hands = { moveX?: number; moveY?: number; yaw?: number; buttons?: number };
/** On the road down to the burger place, at the wheel, as everybody comes. */
function comes(players = 1, seed = 5) {
  const g = new Game({ seed, mission: '02-toll-road', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: (['raghav', 'aadin', 'mohit', 'dhruv'] as const)[id] })) }, level());
  const v = g.runtime.vehicle('truck')!;
  g.runtime.act({ goto: 'strip' });
  v.position = [2500, g.world.groundHeight(2500, -367, -26), -367];
  v.yaw = Math.PI / 2; v.speed = 10; v.health = 500; v.occupants = [];
  g.s.players.forEach((p, i) => { p.position = [...v.position]; if (i < 2) { p.vehicle = v.id; p.stance = 'driving'; v.occupants.push(p.id); } });
  return { g, v };
}
const said = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
const rolling = (g: Game) => g.s.counters['trap/at'] !== undefined, over = (g: Game) => g.s.counters['trap/over'] !== undefined;
function play(g: Game, seconds: number, does: (id: number) => Hands, until?: () => boolean, each?: (events: SimEvent[]) => void) {
  const all: SimEvent[] = [];
  for (let i = 0; i < seconds * 30 && !until?.(); i++) {
    for (const p of g.s.players) g.input(p.id, { moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons: 0, ...does(p.id), seq: g.s.time + 1 });
    const { events } = g.tick();
    each?.(events);
    all.push(...events);
  }
  return all;
}
/** Down the road until it is shut, and then his hands off the wheel. */
const caught = (g: Game) => play(g, 20, () => ({ moveY: rolling(g) ? 0 : 1 }), () => g.s.counters['trap/shut'] !== undefined);
function stand(g: Game, id: number, at: Vec3) {
  const p = g.s.players[id];
  for (const v of g.s.vehicles) v.occupants = v.occupants.filter((o) => o !== id);
  p.vehicle = null; p.stance = 'stand'; p.velocity = [0, 0, 0];
  p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 1.5), at[2]];
}

test('one hears the second cart before anything can hurt', () => {
  for (const n of [1, 2]) {
    const { g } = comes(n);
    let began = 0, first = Infinity;
    const events = play(g, 25, () => ({ moveY: rolling(g) ? 0 : 1 }), undefined, (now) => {
      if (said(now, 'trap/roll')) began = g.s.time;
      if (began && first === Infinity && said(now, 'trap/pole')) first = g.s.time;
    });
    assert.equal(said(events, 'trap/roll'), 1);
    assert.ok(began && (first - began) / 30 >= 2, `${n}: after ${((first - began) / 30).toFixed(1)} s`);
    assert.ok(said(events, 'trap/glass/left') + said(events, 'trap/glass/right') > 0, 'the glass goes first');
  }
});
test('forward: the truck shoves the cart along until it turns over', () => {
  const { g, v } = comes();
  caught(g);
  const from = g.s.time, events = play(g, 40, () => ({ moveY: 1 }), () => over(g));
  assert.equal(said(events, 'trap/over'), 1);
  assert.ok((g.s.time - from) / 30 > 5, 'not at once');
  assert.ok(g.s.players[0].health > 0 && v.health > 300, `${g.s.players[0].health} ${v.health}`);
});
test('back: a little slack and the hook drops off, then the other cart goes over', () => {
  const { g } = comes();
  caught(g);
  play(g, 6, () => ({}), () => g.s.counters['trap/hook'] !== undefined);
  const events = play(g, 25, () => ({ moveY: -1 }), () => over(g));
  assert.equal(said(events, 'trap/slack'), 1);
  assert.equal(said(events, 'trap/back'), 1);
});
test('on foot: one lifts the shafts while the other sits in it', () => {
  const { g } = comes(2);
  caught(g);
  const events = play(g, 12, (id) => {
    g.s.players[id].health = 100;
    if (id === 0) return {};
    const at = g.runtime.prop('trap/front')!.position;
    stand(g, 1, [at[0] - 1.4, at[1], at[2] + 1.2]);
    // He looks at what he takes hold of: the key does not reach behind his back.
    return { buttons: Button.use, yaw: Math.atan2(-1.4, 1.2) };
  }, () => over(g));
  assert.equal(said(events, 'trap/lifted'), 1);
});
test('whoever shoots them all has the way free, and nothing is left to lift', () => {
  const { g } = comes();
  caught(g);
  const band = g.s.bands.find((b) => b.plan === 'tollbox')!;
  for (const i of band.slots) g.s.army.hp[i] = 0;
  const events = play(g, 1, () => ({}));
  assert.equal(said(events, 'trap/men'), 1);
  assert.equal(g.runtime.prop('trap/front')!.active, false);
});
test('whoever sits still is let out in the end, and the poles alone do not put anybody down', () => {
  const { g } = comes();
  let low = 100;
  const events = play(g, 60, () => ({ moveY: rolling(g) ? 0 : 1 }), () => over(g), () => { low = Math.min(low, g.s.players[0].health); });
  assert.equal(said(events, 'trap/axle'), 1);
  assert.ok(low > 0 && low < 90, String(low));
});
test('a truck nobody stays with is rolled off, whole, and not out of the world', () => {
  const { g, v } = comes();
  caught(g);
  stand(g, 0, [2380, -28.5, -362]);
  const from: Vec3 = [...v.position], health = v.health;
  const events = play(g, 60, () => { g.s.players[0].health = 100; return {}; }, () => over(g)), gone = Math.hypot(v.position[0] - from[0], v.position[2] - from[2]);
  assert.equal(said(events, 'trap/take'), 1);
  assert.ok(gone > 3 && gone < 30, `${gone.toFixed(1)} m`);
  assert.ok(v.health >= health - 60 && v.health > 0, String(v.health));
});
test('whoever comes back to it in time finds it where it stands', () => {
  const { g, v } = comes();
  caught(g);
  stand(g, 0, [2380, -28.5, -362]);
  play(g, 40, () => { g.s.players[0].health = 100; return {}; }, () => (g.s.counters['trap/rolled'] ?? 0) > 3);
  assert.ok(!over(g));
  const at = v.position[0];
  play(g, 3, () => { g.s.players[0].health = 100; stand(g, 0, [v.position[0] - 3, v.position[1], v.position[2] + 3]); return {}; });
  assert.ok(Math.abs(v.position[0] - at) < 0.6, `${Math.abs(v.position[0] - at).toFixed(1)} m further`);
});
test('on foot nobody rolls a cart at him, and the act goes on', () => {
  const { g } = comes();
  stand(g, 0, [FRONT[0] + 12, FRONT[1], FRONT[2]]);
  const events = play(g, 12, () => { g.s.players[0].health = 100; return { moveY: 1, yaw: Math.PI / 2 }; });
  assert.equal(said(events, 'trap/roll'), 0);
  assert.equal(g.runtime.prop('trap/front')!.active, false);
  assert.ok(g.s.players[0].position[0] < FRONT[0], 'he walks past it');
});
test('afterwards nothing drives through a cart: it is knocked to the side', () => {
  const { g, v } = comes();
  caught(g);
  const band = g.s.bands.find((b) => b.plan === 'tollbox')!;
  for (const i of band.slots) g.s.army.hp[i] = 0;
  play(g, 1, () => ({}));
  const from: Vec3 = [...v.position];
  let least = Infinity;
  play(g, 6, () => { g.s.players[0].health = 100; return { moveY: 1 }; }, undefined, () => { const at = g.runtime.prop('trap/front')!.position; least = Math.min(least, Math.hypot(at[0] - v.position[0], at[2] - v.position[2])); });
  assert.ok(Math.hypot(v.position[0] - from[0], v.position[2] - from[2]) > 8, 'the way is free');
  assert.ok(least > 1.6, `${least.toFixed(1)} m from the middle of the truck`);
});
test('in another act the box is over', () => {
  const { g } = comes();
  caught(g);
  g.runtime.act({ goto: 'batteries' });
  play(g, 0.5, () => ({}));
  assert.ok(over(g));
  assert.equal(g.runtime.prop('trap/front')!.active, false);
  assert.ok(!g.s.bands.some((b) => b.plan === 'tollbox'));
  assert.ok(g.s.army.groups.includes(FRONTMEN));
});
test('the same hands, the same box, also after a restored checkpoint', () => {
  const run = (again: boolean) => {
    const { g, v } = comes(2, 9);
    caught(g);
    // Both save: with a save the engine lets go of everything and begins anew, and that alone moves somebody by a millimetre. Here it is asked what the restoring changes, and that is nothing.
    const save = g.save();
    if (again) { play(g, 6, () => ({ moveY: -1 })); g.restore(save); }
    play(g, 12, () => ({ moveY: 1 }));
    const w = g.runtime.vehicle('truck') ?? v;
    return JSON.stringify([w.position, w.health, g.runtime.prop('trap/front')!.position, g.runtime.prop('trap/back')!.position, g.s.players.map((p) => p.health)]);
  };
  assert.equal(run(false), run(false));
  assert.equal(run(true), run(false));
});
