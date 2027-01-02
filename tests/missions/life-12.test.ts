import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import mission from '../../content/missions/12-quiet-floor/index.ts';
import { alarmed, slot, sounds } from '../../content/missions/12-quiet-floor/ears.ts';
import { BOOKS, CHESS, CHESTS, GAP, MIC, OUTSIDE, PHONES, SHOES, SLEEPER, SLOT, TALLY, VOLUME, chestAt, covers, hushed, plays } from '../../content/missions/12-quiet-floor/life.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { guardOf } from '../../src/sim/pressure.ts';

// Ten small things that go on in the library whether anybody comes or not (docs/LIFE.md), in the real house.
const M = mission as unknown as Mission, built = { skip: !existsSync('assets/built/' + INDEX_PATH) };
const { levelFor } = await import('../../tools/lab/level.ts');
const level = built.skip ? null : await levelFor(M.id);
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** In the Quad, behind everybody who is out there. */
const AWAY: Vec3 = [-304, 0, 92];

function house(act = 'quiet', seed = 4) {
  const g = new Game({ mission: M.id, seed, players: [{ id: 0, name: '', character: 'raghav' }] } as never, level!() as never), heard: string[] = [];
  // Loading a checkpoint puts new ones in their place.
  const t = { g, heard, get a() { return g.s.army; }, get v() { return g.s.army.view; }, get n() { return g.s.counters; }, get p() { return g.s.players[0]; } };
  g.s.next = act;
  let stands: Vec3 = AWAY, low = true, runs = false;
  const step = (buttons = 0) => {
    // Held where he is put, on the ground there, ducked unless a test wants something else.
    const p = t.p;
    p.position = [stands[0], g.world.groundHeight(stands[0], stands[2], stands[1] + (stands === AWAY ? 9 : 0.6)), stands[2]];
    // Somebody who runs, on the spot: he makes as much noise as one who gets somewhere.
    p.velocity = [0, 0, runs ? -7 : 0];
    p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: runs ? 1 : 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: buttons | (runs ? Button.sprint : low ? Button.crouch : 0) });
    const { events, snapshot } = g.tick();
    for (const e of events) if (e.type === 'mission' && e.phase) heard.push(e.phase);
    return { events, snapshot };
  };
  const wait = (seconds: number, each?: () => void, buttons = 0) => { for (let k = 0; k < seconds * 30; k++) { step(buttons); each?.(); } };
  const until = (what: () => boolean, seconds = 90) => { for (let k = 0; k < seconds * 30 && !what(); k++) step(); return what(); };
  const put = (at: Vec3 = AWAY, ducked = true, noisy = false) => { stands = at; low = ducked; runs = noisy; };
  /** How far the loudest of it carries, just now. */
  const loud = () => Math.max(0, ...sounds(g.runtime).map((s) => s.reach));
  const i = (id: string, k = 0) => slot(g.runtime, `life/${id}/${k}`), at = (id: string, k = 0): Vec3 => { const { v } = t; return [v.x[i(id, k)], v.y[i(id, k)], v.z[i(id, k)]]; };
  const use = (from: Vec3, seconds = 0.4) => { put(from); wait(0.2); wait(seconds, undefined, Button.use); put(); };
  const prop = (id: string) => g.s.props.find((q) => q.id === id)!;
  /** Nobody else in the house matters here, and nobody is to disturb a measurement. */
  const alone = (...keep: string[]) => { const { a, v } = t; for (let k = 0; k < v.count; k++) if (!keep.some((w) => a.groups[a.group[k]].startsWith(w))) a.hp[k] = 0, v.y[k] = -60; };
  const count = (what: string) => heard.filter((s) => s === what).length;
  wait(0.2);
  return Object.assign(t, { step, wait, until, put, i, at, use, prop, alone, count, loud });
}
type House = ReturnType<typeof house>;
const doing = (t: House, id: string, k = 0) => ANIMS[t.v.anim[t.i(id, k)]];

test('life, nobody there: all of it goes on by itself, on the floor, through nothing, and nobody jumps', built, () => {
  const t = house(), { g } = t, { v } = t, last = new Map<string, Vec3>(), walls = new Map<string, number>(), all = plays.flatMap((p) => p.men.map((_, k) => [p.id, k] as const));
  t.wait(200, () => {
    for (const [id, k] of all) {
      const key = id + k, at = t.at(id, k), old = last.get(key);
      assert.ok(v.pose[t.i(id, k)] > 0, key + ' looks for a fight');
      assert.ok(Math.abs(g.world.groundHeight(at[0], at[2], at[1] + 0.6) - at[1]) < 0.12, `${key} is off the floor at ${at.map((q) => q.toFixed(1))}`);
      if (old) assert.ok(flat(at, old) < 0.12, `${key} jumps ${flat(at, old).toFixed(2)} m at ${at.map((q) => q.toFixed(1))}, ${g.s.time / 30} s`);
      if (g.world.blocked(at[0], at[1] + 0.15, at[2], 0.15, 1.4)) walls.set(`${key} ${at.map((q) => q.toFixed(0))}`, (walls.get(`${key} ${at.map((q) => q.toFixed(0))}`) ?? 0) + 1);
      last.set(key, at);
    }
  });
  assert.deepEqual([...walls], [], 'nobody walks through anything');
  for (const p of plays) {
    if (p.loop.length) assert.ok(t.n[`life/${p.id}/round`] >= 2, p.id + ' comes round');
    for (const { cue } of p.loop) if (cue) assert.ok(t.heard.includes(cue), cue);
  }
  assert.ok(!alarmed(g.runtime), 'nobody rings');
  assert.ok(!t.heard.some((s) => s.endsWith('/spoiled')));
});

/** Somebody who shows himself to him, standing, until he has made up his mind. */
function spoil(t: House, id: string, k: number, off: Vec3) {
  const until = (what: () => boolean, seconds: number) => { for (let n = 0; n < seconds * 30 && !what(); n++) { const m = t.at(id, k), yaw = t.v.yaw[t.i(id, k)]; t.put([m[0] - Math.sin(yaw) * off[2] + off[0], m[1], m[2] - Math.cos(yaw) * off[2]], false); t.step(); } return what(); };
  const seen = until(() => t.heard.includes(`life/${id}/spoiled`), 25);
  t.put();
  return seen;
}

test('exam: he copies, corrects and never looks up; past him one gets ducked', built, () => {
  const t = house();
  t.alone('life/exam');
  // Behind his chair and out of the light of his candle, ducked, for a whole round.
  t.put([-399, 13, 33.2]);
  t.wait(60);
  assert.ok(!t.heard.includes('monk/stops') && !alarmed(t.g.runtime), 'whoever creeps by is not heard');
  assert.ok(t.n['life/exam/round'] >= 1);
});
test('exam, used: the page can be taken only while he is away, and then he looks for it under the table and hears nothing', built, () => {
  const t = house();
  t.alone('life/exam');
  assert.ok(!t.prop('exam').active, 'not under his nose');
  assert.ok(t.until(() => t.prop('exam').active, 40));
  t.use([-402.6, 13, 37.0]);
  assert.ok(t.g.runtime.used('exam'));
  assert.ok(t.until(() => t.heard.includes('life/exam/misses'), 30));
  // Deaf and with his back to everybody: somebody runs behind him.
  t.wait(4);
  const at = t.at('exam');
  t.put([at[0], at[1], at[2] - 3], false, true);
  t.wait(12, () => assert.ok(t.loud() > 5, 'somebody runs'));
  t.put();
  assert.ok(!t.heard.includes('monk/stops') && !alarmed(t.g.runtime));
  assert.ok(t.until(() => t.n['life/exam/step'] === 0, 60), 'and then he goes on from memory');
});
test('exam, spoiled: first he puts his pen down, then he runs for the rope, and a man rings and no sound', built, () => {
  const t = house();
  t.alone('life/exam');
  assert.ok(spoil(t, 'exam', 0, [0, 0, 2.6]));
  const at = t.at('exam');
  t.wait(1.6);
  assert.ok(flat(at, t.at('exam')) < 0.3, 'he is still with his papers');
  assert.ok(!alarmed(t.g.runtime));
  assert.ok(t.until(() => alarmed(t.g.runtime), 40), 'he rings');
  t.wait(3);
  assert.equal(doing(t, 'exam'), 'cower', 'and then he sits under his table');
  // Stopped on the way nobody rings.
  const u = house();
  u.alone('life/exam');
  assert.ok(spoil(u, 'exam', 0, [0, 0, 2.6]));
  u.wait(3);
  u.a.hp[u.i('exam')] = 0;
  u.wait(30);
  assert.ok(!alarmed(u.g.runtime));
  assert.ok(u.prop('exam').active, 'the page is still there, for whoever wants it');
});

test('chest: every one of them ends at the window, and under their feet nobody hears another pair', built, () => {
  const t = house('quiet'), { g } = t;
  t.alone('life/chest', 'monk/kettle');
  assert.ok(t.until(() => t.n['life/chest/s'] === 2, 20));
  // The one in front has turned round by then.
  t.wait(1.5);
  const c = chestAt(g.runtime);
  // Behind the second one: he has his chin on the lid and looks ahead.
  // Beside the row: the chests that still wait have bodies since 31 December, and he ran on the spot against the next one.
  t.put([c[0] - 0.45, 13, c[2] - 3], false, true);
  t.wait(0.2);
  assert.ok(sounds(g.runtime).length > 0, 'somebody runs');
  assert.equal(sounds(hushed(g.runtime)).length, 0, 'and nobody hears it');
  t.put();
  assert.ok(t.until(() => t.n['life/chest/s'] === 3, 40), 'they rest');
  t.step();
  assert.equal(covers(g.runtime).filter((m) => flat(m.at, chestAt(g.runtime)) < 0.1).length, 0, 'and then it is quiet');
  assert.ok(t.until(() => t.heard.includes(`life/chest/stacked/${CHESTS}`), 620), 'all of them');
  t.wait(20);
  assert.equal(doing(t, 'chest'), 'idle');
  assert.ok(!alarmed(g.runtime));
});
test('chest, used: a strap cut half through holds as far as the desks, and then the whole floor looks there', built, () => {
  const t = house();
  assert.ok(t.until(() => t.n['life/chest/s'] === 2, 20));
  assert.ok(!t.prop('strap').active, 'not while they carry it');
  assert.ok(t.until(() => t.prop('strap').active, 120), 'the next one stands there alone');
  const s = t.prop('strap').position;
  t.use([s[0] - 1.1, 13, s[2]], 2);
  assert.ok(t.g.runtime.used('strap'), 'cut');
  assert.ok(t.until(() => t.heard.includes('life/chest/crash'), 90));
  assert.ok(t.g.s.lures.length > 1, 'heads turn');
  // Thirty seconds on their knees.
  t.wait(5);
  assert.ok([0, 1].every((k) => ['kneel', 'walk'].includes(doing(t, 'chest', k))));
  assert.ok(t.until(() => t.heard.includes('life/chest/gathered'), 40));
  assert.ok(t.until(() => t.heard.includes('life/chest/stacked/2'), 120), 'and it goes on');
  assert.ok(!alarmed(t.g.runtime));
});
test('chest, spoiled: they set it down before they do anything else, and only then does one run', built, () => {
  const t = house();
  t.alone('life/chest');
  assert.ok(t.until(() => t.n['life/chest/s'] === 2, 20));
  t.wait(3);
  // Stand in the carrying aisle. Reapplying a lateral offset after each head turn
  // made the player orbit the porter, including behind the study shelves.
  const [x, y, z] = t.at('chest');
  assert.ok(!t.g.world.covered(x, y + 1.5, z, x, y + 1.3, z + 3.4));
  t.put([x, y, z + 3.4], false);
  assert.ok(t.until(() => t.heard.includes('life/chest/spoiled'), 3));
  t.put();
  const at = t.at('chest');
  t.wait(2.2);
  assert.ok(flat(at, t.at('chest')) < 0.3 && !alarmed(t.g.runtime), 'full hands');
  assert.ok(t.until(() => alarmed(t.g.runtime), 60));
  // One of them down: the other one stays with the chest and does not carry it alone.
  const u = house();
  u.alone('life/chest');
  u.a.hp[u.i('chest', 1)] = 0;
  const d = u.n['life/chest/d'];
  u.wait(40);
  assert.equal(u.n['life/chest/d'], d);
});

test('sleeper: he covers steps while he snores, also for the blind man, and holds his breath in between', built, () => {
  const t = house(), { g } = t;
  t.alone('life/sleeper');
  let loud = 0, all = 0;
  t.wait(26, () => { all++; if (covers(g.runtime).some((m) => m.at === SLEEPER)) loud++; });
  assert.ok(loud / all > 0.55 && loud / all < 0.68, `${loud} of ${all}`);
  t.put([SLEEPER[0] - 1.2, SLEEPER[1], SLEEPER[2]]);
  t.wait(20);
  assert.ok(!t.heard.includes('life/sleeper/wakes'), 'nobody wakes him by creeping past');
});
test('sleeper, used: under his blanket he snores without a pause; the Archivist does the same for him', built, () => {
  const t = house(), { g } = t;
  t.alone('life/sleeper');
  t.use([SLEEPER[0] - 1.2, SLEEPER[1], SLEEPER[2]]);
  assert.ok(t.heard.includes('life/sleeper/covered'));
  t.wait(60, () => assert.ok(covers(g.runtime).length === 1, 'without a pause'));
  assert.ok(t.until(() => t.heard.includes('life/sleeper/slips'), 60) && t.prop('blanket').active, 'and it slips again');
  const u = house();
  assert.ok(u.until(() => u.heard.includes('life/sleeper/father'), 120), 'he comes past');
});
test('sleeper, spoiled: something falls beside him, he calls, and the blind man comes; then he sleeps again', built, () => {
  const t = house(), { g } = t;
  t.wait(1);
  g.events.length = 0;
  t.a.hp[t.i('sleeper')] -= 1;
  const him = () => { const i = t.v.id.indexOf(g.runtime.boss('archivist')!.id); return [t.v.x[i], t.v.y[i], t.v.z[i]] as Vec3; };
  t.wait(3);
  assert.ok(t.heard.includes('life/sleeper/wakes') && !t.heard.includes('life/sleeper/calls'), 'slowly');
  t.a.hp[t.i('sleeper')] = t.a.max[t.i('sleeper')];
  t.wait(2);
  assert.ok(t.heard.includes('life/sleeper/calls'));
  const near = flat(him(), SLEEPER);
  if (near < 25) { assert.ok(t.heard.includes('blind/hears'), 'he hears it'); assert.ok(t.until(() => flat(him(), SLEEPER) < 3, 20), 'and comes'); }
  assert.ok(!alarmed(g.runtime), 'nobody rings for that');
  t.wait(40);
  assert.ok(covers(g.runtime).length || t.until(() => covers(g.runtime).some((m) => m.at === SLEEPER), 10), 'he sleeps again');
});

test('priest: his lamp comes out to the landing for two seconds in fourteen, and whoever waits gets by', built, () => {
  const t = house();
  t.alone('life/priest');
  t.wait(100);
  assert.ok(t.count('life/priest/looks') >= 3 && t.count('life/priest/looks') <= 9, String(t.count('life/priest/looks')));
  assert.ok(!t.heard.includes('monk/stops'));
});
test('priest, used: the volume from the cart on two goes into the gap on three, and he reads and rings for nothing any more', built, () => {
  const t = house();
  t.alone('life/priest');
  assert.ok(!t.prop('gap').active, 'nothing to put there yet');
  t.use([VOLUME[0] - 0.9, 3.18, VOLUME[2]]);
  assert.ok(t.g.runtime.used('volume') && t.prop('gap').active);
  assert.ok(t.until(() => t.at('priest')[2] > 16 && t.at('priest')[0] < -407, 60));
  t.use([GAP[0] + 0.6, 8.6, GAP[2] - 0.8]);
  assert.ok(t.g.runtime.used('gap'));
  assert.ok(t.until(() => t.heard.includes('life/priest/finds'), 70), 'he finds it');
  t.wait(12);
  const at = t.at('priest');
  assert.ok(at[0] < -408.5 && Math.abs(t.v.yaw[t.i('priest')] - Math.PI / 2) < 0.5, 'with his back to the stair');
  // Somebody runs up the stair behind him.
  t.put([-402.3, 8.6, 16], false, true);
  t.wait(10, () => assert.ok(t.loud() > 5, 'somebody runs'));
  assert.ok(!t.heard.includes('monk/stops') && !alarmed(t.g.runtime));
});
test('priest, spoiled: seen in the light of his lamp one has to be quicker than he is', built, () => {
  const t = house();
  t.alone('life/priest');
  assert.ok(spoil(t, 'priest', 0, [0, 0, 1.6]));
  assert.ok(t.until(() => alarmed(t.g.runtime), 60));
});

test('slot: she comes when the guard at the gate is far away, and there is one more on the cart each time', built, () => {
  const t = house(), { g } = t;
  const gate = () => { const k = slot(g.runtime, 'monk/gate'); return [t.v.x[k], 0, t.v.z[k]] as Vec3; };
  let least = Infinity, was = 0;
  t.wait(100, () => { const n = t.count('life/slot/comes'); if (n > was) { least = Math.min(least, flat(gate(), OUTSIDE)); was = n; } });
  assert.ok(was >= 2 && least > 10, `${was} times, ${least.toFixed(1)} m`);
  assert.ok(t.heard.includes('life/slot/laid/1') && t.heard.includes('life/slot/laid/2'));
  assert.ok(t.until(() => t.heard.includes('life/slot/home'), 500), 'when the bag is empty she goes home');
  assert.equal(t.count('life/slot/falls'), BOOKS);
  const her = () => g.runtime.person('returns')!.position;
  assert.ok(t.until(() => flat(her(), SLOT) > 30, 60), 'and is gone');
});
test('slot, used: three books lie there, each makes heads turn inside, and nobody is woken by one', built, () => {
  const t = house(), { g } = t;
  for (let k = 0; k < 3; k++) { t.use([OUTSIDE[0], 3.18, OUTSIDE[2] + 0.2]); t.wait(3); }
  assert.ok(t.heard.includes('life/slot/pushed/3') && !t.prop('slot').active, 'no more than three');
  assert.ok(t.until(() => t.heard.includes('life/slot/laid/3'), 90), 'the novice carries each of them away');
  assert.ok(!alarmed(g.runtime));
});
test('slot, spoiled: when somebody runs she is behind her pillar again, and comes back later', built, () => {
  const t = house();
  t.alone('life/novice');
  assert.ok(t.until(() => t.heard.includes('life/slot/comes'), 60));
  t.put([-398, 3.18, 37], false, true);
  t.wait(0.5);
  t.put();
  assert.ok(t.heard.includes('life/slot/runs'), 'she has ears as well');
  assert.ok(t.until(() => t.count('life/slot/comes') >= 2, 200), 'she comes back');
});

test('shoes: without them somebody runs as softly as others walk, and nobody else does', built, () => {
  const t = house(), { g } = t;
  t.alone();
  const reach = () => { t.put([-402.2, 3.18, 28], false, true); t.wait(0.1); const [s] = sounds(hushed(g.runtime)); t.put(); return s.reach; };
  const before = reach();
  t.use([SHOES[0] + 0.5, 3.18, SHOES[2] + 0.6]);
  assert.ok(t.heard.includes('life/shoes/off/0'));
  const after = reach();
  assert.ok(before > 12 && after < 5, `${before} and ${after}`);
  t.use([SHOES[0] + 0.5, 3.18, SHOES[2] + 0.6]);
  assert.ok(t.heard.includes('life/shoes/on/0') && reach() === before, 'and on again');
  // Walking is walking.
  assert.ok(t.prop('shoes').active);
});

test('voice: four times it says that they close, and for eleven seconds nobody on two, three and four hears a foot', built, () => {
  const t = house(), { g } = t;
  assert.ok(t.until(() => t.heard.includes('life/voice/1'), 110));
  t.put([-404, 13, 33], false, true);
  t.wait(0.1);
  assert.ok(t.loud() > 5, 'somebody runs');
  assert.equal(sounds(hushed(g.runtime)).length, 0);
  // Not where the blind man is. It has never been loud up there.
  t.put([-398, 17.4, 60], false, true);
  t.wait(0.1);
  assert.equal(sounds(hushed(g.runtime)).length, 1);
  t.put();
  t.wait(12);
  assert.ok(!covers(g.runtime).some((m) => m.reach === 80));
  assert.ok(t.until(() => t.heard.includes('life/voice/4'), 480));
  t.wait(160);
  assert.equal(t.heard.filter((s) => /^life\/voice\/\d/.test(s)).length, 4, 'and then it is closed');
  assert.ok(!alarmed(g.runtime), 'a voice wakes nobody');
});
test('voice, used: at the desk where one asks it can be had at once; shot, it is silent for good', built, () => {
  const t = house(), stand: Vec3 = [MIC[0] + 0.2, 3.18, MIC[2] - 1.2];
  t.wait(10);
  t.use(stand);
  assert.ok(t.heard.includes('life/voice/1') && !t.prop('mic').active, 'now');
  t.g.runtime.activate(t.g.s.props.indexOf(t.prop('micShot')));
  t.wait(200);
  assert.ok(t.heard.includes('life/voice/dead') && !t.heard.includes('life/voice/2') && !t.prop('mic').active);
});

test('chess: he asks across the Quad, and somebody answers; he has his back to whoever walks by', built, () => {
  const t = house();
  t.alone('life/chess');
  t.put([-388.6, 13, 67.5]);
  assert.ok(t.until(() => t.heard.includes('life/chess/moves'), 60));
  assert.ok(t.heard.includes('life/chess/answers') && !t.heard.includes('monk/stops'));
});
test('chess, used: somebody has moved for him, and he stares at it and is deaf; it is mate', built, () => {
  const t = house();
  t.alone('life/chess');
  assert.ok(!t.prop('board').active);
  assert.ok(t.until(() => t.prop('board').active, 90), 'while he fetches wax');
  t.use([CHESS.board[0] - 0.9, 13, CHESS.board[2] + 0.4]);
  assert.ok(t.g.runtime.used('board'));
  assert.ok(t.until(() => t.heard.includes('life/chess/stares'), 40));
  t.put([-388, 13, 66], false, true);
  t.wait(20, () => assert.ok(t.loud() > 5, 'somebody runs'));
  t.put();
  assert.ok(!t.heard.includes('monk/stops'));
  assert.ok(t.until(() => t.heard.includes('life/chess/mate'), 20));
  assert.ok(t.until(() => t.count('life/chess/sends') >= 2, 60), 'the next game');
});
test('chess, spoiled: he runs for the rope like anybody else', built, () => {
  const t = house();
  t.alone('life/chess');
  // On his way to the wax he has the whole floor before him.
  assert.ok(t.until(() => t.n['life/chess/step'] === 5, 60));
  assert.ok(spoil(t, 'chess', 0, [0, 0, 2.2]));
  assert.ok(t.until(() => alarmed(t.g.runtime), 60));
});

test('the blind man lifts his staff at nobody who has only just got up, and at everybody else', built, () => {
  const t = house(), { g } = t;
  t.wait(1);
  const him = () => { const i = t.v.id.indexOf(g.runtime.boss('archivist')!.id); return [t.v.x[i] + 1.2, t.v.y[i], t.v.z[i]] as Vec3; };
  // Beside him, running on the spot, in the two seconds after getting up (players.ts).
  guardOf(g, t.p).helps = g.s.time + 60;
  for (let k = 0; k < 58; k++) { t.put(him(), false, true); t.step(); }
  assert.equal(t.count('blind/lifts'), 0, 'at once again');
  for (let k = 0; k < 40 && !t.count('blind/lifts'); k++) { t.put(him(), false, true); t.step(); }
  assert.equal(t.count('blind/lifts'), 1, 'and then he hears him');
});
test('tally: he holds up his hand while the blind man is near the door above, and waves when he is not', built, () => {
  const t = house(), { g } = t;
  let wrong = 0;
  t.wait(150, () => {
    const him = g.runtime.boss('archivist')!, j = t.v.id.indexOf(him.id), d = Math.hypot(t.v.x[j] + 385, t.v.z[j] - 84), says = t.n['life/tally/says'];
    if ((d < 32 && says !== 2) || (d > 39 && says !== 1)) wrong++;
  });
  assert.ok(wrong < 6, `${wrong} ticks wrong`);
  assert.ok(t.heard.includes('life/tally/waves') && t.heard.includes('life/tally/holds'), 'both');
});
test('tally, used: he gives what he has to throw, and later he is outside; spoiled, he was never there', built, () => {
  const t = house(), { g } = t;
  t.use([TALLY[0] - 1.1, 15.2, TALLY[2] - 0.2]);
  assert.ok(t.heard.includes('life/tally/takes'));
  assert.ok(t.p.holding || g.s.pickups.some((q) => q.reward === 'bottle' && flat(q.position, TALLY) < 2), 'a bottle');
  assert.ok(t.until(() => t.heard.includes('life/tally/out'), 60));
  // That is when he sets off. He goes on his own feet, and nobody sets him down outside.
  let was = [...g.runtime.person('tally')!.position] as Vec3, step = 0;
  assert.ok(t.until(() => {
    const now = [...g.runtime.person('tally')!.position] as Vec3;
    step = Math.max(step, flat(now, was));
    was = now;
    return flat(now, TALLY) > 20;
  }, 20), `he is still ${flat(was, TALLY).toFixed(1)} m from his place`);
  assert.ok(step < 0.35, `${step.toFixed(2)} m in one tick`);
  const u = house();
  u.wait(1);
  u.put([-385.2, 15.2, 89], false, true);
  u.wait(0.5);
  assert.ok(u.heard.includes('life/tally/hides') && !u.prop('lookout').active, 'gone');
  u.put();
  assert.ok(u.until(() => u.n['life/tally/says'] > 0, 60), 'after a while he is back');
});

test('phones: he hears nothing at all; pulled out, all of six hears it, and one floor down he who listens comes', built, () => {
  const t = house(), { g } = t;
  t.alone('life/phones', 'blind');
  t.put([-405, 21.8, 13], false, true);
  t.wait(20, () => assert.ok(t.loud() > 5, 'somebody runs'));
  assert.ok(!t.heard.includes('monk/stops') && doing(t, 'phones') !== 'cower');
  t.use([PHONES.plug[0] + 0.9, 21.8, PHONES.plug[2] + 1]);
  assert.ok(t.heard.includes('life/phones/loud'));
  const him = () => { const j = t.v.id.indexOf(g.runtime.boss('archivist')!.id); return [t.v.x[j], t.v.y[j], t.v.z[j]] as Vec3; }, before = flat(him(), PHONES.at);
  t.wait(3);
  if (before < 30) assert.ok(t.until(() => flat(him(), PHONES.at) < 3.5, 20), 'he stands under the table');
  assert.ok(t.until(() => t.heard.includes('life/phones/off'), 20));
  t.wait(8);
  assert.equal(doing(t, 'phones'), 'pray');
  assert.ok(!t.prop('plug').active && !alarmed(g.runtime));
});

const PICTURE = async () => ({ ...(await import('../../src/client/stage/score.ts')), score: (await import('../../src/client/stage/missions.ts')).SCORES[M.id] });
test('life: a checkpoint in the middle of all of it goes on the same way every time, and who comes late sees the same', built, async () => {
  const { Timeline, score } = await PICTURE(), t = house(), { g } = t, draw = (await score!()), watcher = new Timeline();
  let sent: SimEvent[] = [];
  const see = (line: InstanceType<typeof Timeline>, s: never, events: SimEvent[]) => { const f = line.read(g.mission, s, events); draw(f); return f.notes.filter((n) => n.key.startsWith('life/')).map((n) => `${n.key} ${n.model} ${n.position.map((q) => q.toFixed(2))} ${n.yaw.toFixed(2)} ${(n.roll ?? 0).toFixed(1)}`).sort(); };
  const mine = () => plays.flatMap((p) => p.men.flatMap((_, k) => [...t.at(p.id, k), t.v.anim[t.i(p.id, k)], t.v.yaw[t.i(p.id, k)]])).concat(Object.entries(g.s.counters).filter(([k]) => k.startsWith('life/')).flat() as number[]);
  // Everything that can be used is used as soon as it can be. Every floor is looked at.
  const views: Vec3[] = [[-402.5, 3.18, 26], [-400, 8.6, 18.5], [-399, 13, 33.2], [-388, 17.4, 60], [-385.5, 15.2, 89], [-397, 21.8, 4]];
  let compared = 0;
  for (let part = 0; part < 18; part++) {
    t.put(views[part % 6]);
    for (let k = 0; k < 330; k++) { const { events, snapshot } = t.step(); sent.push(...events); if (k % 30 === 0) { watcher.read(g.mission, snapshot, sent); sent = []; } }
    for (const q of g.s.props) if (['exam', 'strap', 'blanket', 'volume', 'gap', 'slot', 'shoes', 'mic', 'board', 'lookout', 'plug'].includes(q.id) && q.active && part % 3 === 1) g.runtime.activate(g.s.props.indexOf(q));
    const { events, snapshot } = t.step();
    const there = see(watcher, snapshot as never, [...sent, ...events]), late = see(new Timeline(), snapshot as never, events);
    sent = [];
    assert.deepEqual(late, there, `part ${part}`);
    assert.equal(new Set(late.map((n) => n.split(' ')[0])).size, late.length, 'no two things under one name');
    compared += late.length;
    if (part % 4 !== 3) continue;
    const saved = g.save(), again = () => { g.restore(saved); t.wait(8); return mine(); }, first = again();
    t.wait(5);
    assert.deepEqual(again(), first, `loaded twice in part ${part}`);
    g.restore(saved);
  }
  assert.ok(compared > 100, 'something was drawn: ' + compared);
});
test('life: whoever ignores all of it is not held up by it: nothing of it stands in the only way for a minute', built, () => {
  const t = house(), way: Vec3[] = [[-398.5, 13, 29], [-402, 13, 33.5], [-409, 13, 45], [-392, 13, 62], [-387.5, 13, 70], [-386, 13, 83]];
  // How long he would have to wait at each of these places until none of them looks at it.
  for (const q of way) {
    let busy = 0, most = 0;
    t.wait(60, () => {
      const looks = plays.some((p) => p.men.some((m, k) => { const at = t.at(p.id, k), d = flat(at, q), yaw = t.v.yaw[t.i(p.id, k)]; return m.rope && Math.abs(at[1] - q[1]) < 2 && d < 8 && (-(q[0] - at[0]) * Math.sin(yaw) - (q[2] - at[2]) * Math.cos(yaw)) / Math.max(0.1, d) > 0.5; }));
      busy = looks ? busy + 1 : 0;
      most = Math.max(most, busy);
    });
    assert.ok(most < 30 * 30, `${q}: ${(most / 30).toFixed(0)} s`);
  }
});
