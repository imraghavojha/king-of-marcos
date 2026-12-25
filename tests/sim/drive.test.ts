import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { PRESS } from '../../src/sim/drive.ts';
import { guardOf, pushed, warned } from '../../src/sim/pressure.ts';
import { UNITS } from '../../src/shared/constants.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

// How many press in at once (src/sim/drive.ts), the pause after a push, and that nobody strikes somebody who lies there.

const START: Vec3[] = [[0, 0, 0], [3, 0, 0], [0, 0, 3], [3, 0, 3]];
/** Sixteen men in front of them, on one side. */
function field(players: number, { seed = 1, at = [0, 0, -15] as Vec3, count = 16, unit = 'manAtArms' as UnitId, places = START } = {}) {
  const g = new Game(config(seed, players), { capacity: 64, mission: arena({ setup: [{ spawn: { unit, count, at, fixed: true, yaw: Math.PI } }] }) });
  g.s.players.forEach((p, k) => (p.position = [...places[k]]));
  return g;
}
/** Per player: who strikes at him or has been called out for him and is not on the ground. */
function pressing(g: Game) {
  const a = g.s.army, v = a.view, out = g.s.players.map(() => [] as number[]);
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || a.stun[i]) continue;
    const id = a.wind[i] ? a.target[i] : a.cast[i] ? a.cast[i] - 1 : -1, k = g.playerIndex(id);
    if (k >= 0) out[k].push(i);
  }
  return out;
}
const alive = (g: Game) => { for (const p of g.s.players) if (p.health > 0) p.health = 100; };

for (const players of [1, 2, 3, 4])
  test(`${players} on their feet: ${PRESS[players]} press in at once, and never more than two blows at one of them`, () => {
    let n = 0, enough = 0, blows = 0;
    for (const seed of [1, 2, 3]) {
      const g = field(players, { seed });
      for (let t = 0; t < 600; t++) {
        alive(g);
        g.tick();
        const a = g.s.army, m = g.s.players.map(() => 0);
        for (let i = 0; i < a.view.count; i++) if (a.wind[i]) m[g.playerIndex(a.target[i])]++;
        blows = Math.max(blows, ...m);
        if (t < 90) continue;
        n++;
        if (pressing(g).flat().length >= PRESS[players]) enough++;
      }
    }
    assert.ok(enough / n > 0.9, `${enough} of ${n}`);
    assert.ok(blows <= 2 && blows > 0, String(blows));
  });

test('all of them stand on one side, and still they come from two', () => {
  let n = 0, two = 0;
  for (const seed of [1, 2, 3, 4]) {
    const g = field(1, { seed }), v = g.s.army.view;
    for (let t = 0; t < 750; t++) {
      alive(g);
      g.tick();
      if (t < 240) continue;
      const q = g.s.players[0].position, turns = pressing(g)[0].map((i) => Math.atan2(v.x[i] - q[0], v.z[i] - q[2]));
      if (turns.length < 2) continue;
      n++;
      if (turns.some((x) => turns.some((y) => Math.abs(Math.atan2(Math.sin(x - y), Math.cos(x - y))) > 1.2))) two++;
    }
  }
  assert.ok(two / n > 0.5, `${two} of ${n}`);
});

test('whoever stands alone has more of them than each of the others', () => {
  const sum = [0, 0, 0];
  for (const seed of [1, 2, 3]) {
    // Two together, one 26 m away, and as many men near each place.
    const g = new Game(config(seed, 3), { capacity: 64, mission: arena({ setup: [-14, 14].map((x) => ({ spawn: { unit: 'manAtArms' as const, count: 14, at: [x, 0, -13] as Vec3, fixed: true, yaw: Math.PI } })) }) });
    [[-15, 0, 0], [-12, 0, 0], [14, 0, 0]].forEach((at, k) => (g.s.players[k].position = at as Vec3));
    for (let t = 0; t < 450; t++) {
      alive(g);
      g.tick();
      if (t > 90) pressing(g).forEach((men, k) => (sum[k] += men.length));
    }
  }
  assert.ok(sum[2] > sum[0] && sum[2] > sum[1], String(sum));
});

test('after a hard push nobody begins a blow at him for 0.7 s, once, and it is not renewed', () => {
  let begun = 0;
  for (const seed of [1, 2, 3, 4]) {
    const g = field(1, { seed }), a = g.s.army, p = g.s.players[0];
    for (let t = 0; t < 240; t++) { alive(g); g.tick(); }
    for (let round = 0; round < 6; round++) {
      // One of theirs may have shoved him a moment ago.
      while (g.s.time < (guardOf(g, p).still ?? 0)) { alive(g); g.tick(); }
      const from = g.s.time;
      pushed(g, p);
      const until = guardOf(g, p).still!;
      assert.ok(until === from + 21);
      for (let t = 0; t < 60; t++) {
        alive(g);
        const was = a.wind.slice(), pressed = a.press.slice();
        // Pushed again meanwhile: the first one counts.
        if (g.s.time === from + 10) pushed(g, p);
        assert.ok(g.s.time >= until || guardOf(g, p).still === until);
        g.tick();
        for (let i = 0; i < a.view.count; i++)
          if ((a.wind[i] && !was[i]) || (a.press[i] && !pressed[i])) {
            assert.ok(g.s.time >= until, `began ${g.s.time - from} ticks after the push`);
            begun++;
          }
      }
    }
  }
  assert.ok(begun > 20, `only ${begun} blows at all`);
});

test('nobody begins or finishes a blow or a shot at somebody who is down', () => {
  let dropped = 0;
  for (const unit of ['manAtArms', 'crossbowman', 'dog'] as const)
    for (const seed of [1, 2, 3]) {
      const g = field(2, { seed, unit, at: [0, 0, -9] }), a = g.s.army, p = g.s.players[0];
      for (let t = 0; t < 400; t++) {
        alive(g);
        g.tick();
        if ([...a.wind.slice(0, a.view.count)].some((w, i) => w > 3 && a.target[i] === p.id)) break;
      }
      const begun = [...Array(a.view.count).keys()].filter((i) => a.wind[i] && a.target[i] === p.id);
      p.health = 0;
      p.stance = 'downed';
      g.s.kit[0].bleed = 600;
      dropped += begun.length;
      for (let t = 0; t < 120; t++) {
        alive(g);
        const events = g.tick().events;
        for (let i = 0; i < a.view.count; i++) assert.ok(!(a.wind[i] && a.target[i] === p.id), `${unit}: ${t} ticks later`);
        assert.ok(!events.some((e) => (e.type === 'playerHurt' || e.type === 'playerPush' as string) && (e as { player: number }).player === p.id));
      }
    }
  assert.ok(dropped >= 6, String(dropped));
});

test('every blow and shot of every unit is seen coming for at least 0.7 s', () => {
  const short: string[] = [];
  let seen = 0;
  for (const unit of UNITS) {
    if (unit === 'boss') continue;
    const g = field(1, { unit, count: 5, at: [0, 0, -7] }), a = g.s.army, began = new Map<number, number>();
    let least = Infinity;
    for (let t = 0; t < 900; t++) {
      alive(g);
      const was = a.wind.slice();
      g.tick();
      for (let i = 0; i < a.view.count; i++) {
        if (a.wind[i] && !was[i]) began.set(i, a.wind[i]);
        if (a.press[i] === 0 && was[i] === 1 && began.has(i)) least = Math.min(least, began.get(i)!);
      }
    }
    if (least < Infinity) seen++;
    if (least < 21) short.push(`${unit} ${least}`);
  }
  const g = field(1);
  assert.ok(warned(g, 1) > 11 && warned(g, 14) >= 21);
  assert.ok(seen > 15, `only ${seen} units struck at all`);
  assert.deepEqual(short, []);
});

test('it sends nobody in a truce, a duel or a big moment, or while they are let to rest', () => {
  for (const quiet of [(g: Game) => (g.s.weaponsLowered = true), (g: Game) => (g.s.acts.big = { step: 0, over: false } as never)]) {
    const g = field(2);
    for (let t = 0; t < 200; t++) {
      alive(g);
      quiet(g);
      g.tick();
      assert.ok(!g.s.army.sent.some((x) => x > 0));
    }
  }
});
