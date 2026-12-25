import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { PRESS } from '../../src/sim/drive.ts';
import { holds, PLACE } from '../../src/sim/front.ts';
import { BOSSES } from '../../src/shared/look.ts';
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

// ---- The places: only within 10 m, or while he strikes
const count = (g: Game) => [...Array(g.s.army.view.count).keys()].filter((i) => g.s.army.hp[i] > 0);
const put = (g: Game, i: number, x: number, z: number) => { const v = g.s.army.view; v.x[i] = x; v.z[i] = z; v.y[i] = 0; };
/** Everybody a good way off, held there. A crowd, so that no squad (squad.ts) takes them over. */
function apart(players = 3, unit: UnitId = 'manAtArms') {
  // The others are far away: the places at the first one are asked.
  const g = field(players, { count: 16, unit, at: [0, 0, -30], places: [[0, 0, 0], [400, 0, 0], [0, 0, 400], [400, 0, 400]] }), a = g.s.army;
  for (let t = 0; t < 10; t++) { alive(g); g.tick(); }
  const ids = count(g);
  const rest = () => ids.forEach((i, n) => { put(g, i, (n - 8) * 1.4, -30); a.vx[i] = a.vz[i] = a.cast[i] = a.sent[i] = a.wind[i] = a.press[i] = 0; a.tired[i] = 0; });
  rest();
  return { g, a, ids, rest };
}

test('from three players on somebody 20 m away on his way in holds no place, and whoever stands 6 m away is called beside him', () => {
  const { g, a, ids, rest } = apart(), [near, ...far] = ids;
  // Three on their way: as many as front.ts and drive.ts send to one player.
  for (let t = 0; t < 40 && !a.cast[near]; t++) {
    alive(g);
    rest();
    far.slice(0, 3).forEach((i, n) => { put(g, i, (n - 1) * 3, -20); a.cast[i] = 1; a.sent[i] = g.s.time; });
    put(g, near, 0, 6);
    a.delay[near] = 60;
    g.tick();
    assert.ok(far.slice(0, 3).every((i) => !holds(g, i)));
  }
  assert.ok(a.cast[near], 'nobody called him');
  g.tick();
  assert.ok(holds(g, near));
});

test('with two players somebody 20 m away on his way in holds a place, with three he does not, whoever of them is down', () => {
  for (const [players, holding] of [[1, true], [2, true], [3, false], [4, false]] as const)
    for (const down of [0, 1, 2].filter((n) => n < players)) {
      const { g, a, ids, rest } = apart(players), i = ids[0];
      for (let k = players - down; k < players; k++) { g.s.players[k].health = 0; g.s.players[k].stance = 'downed'; g.s.kit[k].bleed = 600; }
      rest();
      put(g, i, 0, -20);
      a.cast[i] = 1;
      a.sent[i] = g.s.time;
      g.tick();
      assert.equal(holds(g, i), holding, `${players} players, ${down} down`);
    }
});

test('from further off it sends nobody to a player to whom three are on their way already', () => {
  // Whoever only stands in a wall of shields is not on his way.
  let sent = 0;
  for (const seed of [1, 2, 3, 4])
    for (const players of [3, 4]) {
      const g = field(players, { seed, count: 24, at: [0, 0, -22] }), a = g.s.army;
      g.tick();
      for (let t = 0; t < 300; t++) {
        alive(g);
        // front.ts calls nobody, so that all of them are drive.ts's own. And some of them fall on the way.
        for (const p of g.s.players) if (g.s.casts[p.id]) g.s.casts[p.id].next = g.s.time + 99;
        if (t % 40 === 39) for (const i of count(g).filter((i) => a.cast[i]).slice(0, 2)) a.hp[i] = 0;
        const was = a.sent.slice(), slot = a.slotUntil.slice(), way = g.s.players.map(() => 0);
        g.tick();
        const ids = count(g), fresh = ids.filter((i) => a.cast[i] && a.sent[i] === g.s.time && !was[i] && !holds(g, i));
        for (const i of ids) if (a.cast[i] && !holds(g, i) && !a.stun[i] && !a.flinch[i] && !a.hold[i] && !a.panic[i] && slot[i] < g.s.time && g.crowd.distance[i] < 24) way[g.playerIndex(a.cast[i] - 1)]++;
        for (const i of fresh) {
          // A few men go in together, with a plan of their own (squad.ts).
          if (g.s.squads[a.cast[i] - 1]) continue;
          sent++;
          const n = way[g.playerIndex(a.cast[i] - 1)];
          assert.ok(n <= 3, `${n} on their way`);
        }
      }
    }
  assert.ok(sent > 5, `only ${sent} sent from afar`);
});

test('the place is his from 10 m on, and a push from 9.8 to 10.3 m does not take it from him', () => {
  const { g, a, ids, rest } = apart(), i = ids[0], at = (d: number) => {
    alive(g);
    rest();
    put(g, i, 0, d);
    a.cast[i] = 1;
    a.delay[i] = 60;
    g.tick();
    return holds(g, i);
  };
  assert.equal(at(PLACE + 0.6), false);
  assert.equal(at(PLACE - 0.4), true);
  // To and fro over the edge: he keeps it all the time.
  for (let n = 0; n < 40; n++) assert.equal(at(n % 2 ? 9.8 : 10.3), true, String(n));
  // Really gone, and then not back before he is near again.
  assert.equal(at(13), false);
  assert.equal(at(PLACE + 0.6), false);
  assert.equal(at(PLACE - 0.4), true);
  // Whoever is no longer called out holds nothing.
  rest();
  put(g, i, 0, 9);
  a.panic[i] = 60;
  g.tick();
  assert.equal(holds(g, i), false);
});

test('from three players on whoever strikes from further off holds a place: a shot, a horse, the head of an army', () => {
  // With three strikes going on from afar as many as he gets are at him, and the man at 6 m is not sent. Without them, he is.
  const sent = (strike: (g: Game, i: number, n: number) => void) => {
    const { g, a, ids, rest } = apart(), [near, ...three] = ids.slice(0, 4);
    let calls = 0;
    for (let t = 0; t < 40; t++) {
      alive(g);
      rest();
      put(g, near, 0, 6);
      a.delay[near] = 60;
      // front.ts has a rule of its own for those it calls. Here only drive.ts is asked.
      g.s.casts[0].next = g.s.time + 99;
      three.forEach((i, n) => { put(g, i, n * 4 - 4, -21); strike(g, i, n); });
      g.tick();
      if (a.sent[near]) calls++;
    }
    return calls;
  };
  const wind = (unit: number) => (g: Game, i: number) => { const a = g.s.army; a.view.unit[i] = unit; a.wind[i] = a.windup[i] = 40; a.target[i] = 0; };
  assert.ok(sent(() => {}) > 0);
  assert.equal(sent(wind(UNITS.indexOf('crossbowman'))), 0);
  assert.equal(sent(wind(UNITS.indexOf('cavalry'))), 0);
  const head = (g: Game, i: number, n: number) => { const a = g.s.army; a.boss[i] = BOSSES.indexOf('champion') + 1 + n; a.view.pose[i] = 8; a.passive[i] = 1; a.blow[i] = g.s.time + 20; };
  assert.equal(sent(head), 0);
});

test('four players and thirty men near, a whole fight: never more than two blows at one of them at once', () => {
  let most = 0, blows = 0;
  for (const seed of [1, 2, 3]) {
    const g = field(4, { seed, count: 30, at: [1, 0, -9] }), a = g.s.army;
    for (let t = 0; t < 1800; t++) {
      alive(g);
      const was = a.wind.slice();
      g.tick();
      const n = [0, 0, 0, 0];
      for (const i of count(g)) {
        if (a.wind[i]) n[g.playerIndex(a.target[i])]++;
        if (a.wind[i] && !was[i]) blows++;
      }
      most = Math.max(most, ...n);
    }
  }
  assert.equal(most, 2);
  assert.ok(blows > 100, `only ${blows} blows`);
});
