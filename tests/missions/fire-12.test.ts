import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import mission from '../../content/missions/12-quiet-floor/index.ts';
import { climbs } from '../../content/missions/12-quiet-floor/fire.ts';
import { forced } from '../../src/shared/stunts.ts';
import { at, fireCourse, FIVE, FOUR, SEVEN, SIX } from '../../content/missions/12-quiet-floor/well.ts';
import { led } from '../../src/lab/adapter.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { quietFloor } from '../../src/client/stage/missions/12.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { person } from '../../tools/lab/person.ts';

// The fire climbs: the big moment of mission 12, in the real house. That nobody can miss it is measured by `npm run lab -- moments 12`.
const M = mission as unknown as Mission, built = { skip: !existsSync('assets/built/' + INDEX_PATH) }, STEPS = climbs.steps.map((s) => s.id);
const { levelFor } = await import('../../tools/lab/level.ts');
const { Session } = await import('../../src/lab/session.ts');
const level = built.skip ? null : await levelFor(M.id);

interface How { act?: string; crew?: number; seed?: number; bell?: boolean; blind?: boolean; until?: (p: Play) => boolean; each?: (p: Play) => void; seconds?: number }
interface Play { g: InstanceType<typeof Session>['game']; s: Snapshot; events: SimEvent[]; heard: string[]; steps: [string, number][]; t: number; low: number }
/** Somebody plays it who does nothing wrong. */
function play({ act = 'fire', crew = 1, seed = 1, bell = false, blind = true, until = (p) => p.heard.includes('big/over'), each, seconds = 200 }: How = {}): Play {
  const names = ['raghav', 'aadin', 'mohit', 'dhruv'] as const, players = names.slice(0, crew).map((character, id) => ({ id, character, name: '' }));
  const session = new Session({ mission: M.id, seed, players, act }, level!()), g = session.game, who = players.map((_, i) => person(g, seed + 31 * i, i));
  const p: Play = { g, s: { tick: 0, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups }, events: [], heard: [], steps: [], t: 0, low: 100 };
  /** Everybody goes by the marker on his own screen. */
  const own = (i: number): Snapshot => {
    const s = led(g, p.s), act = M.acts!.find((a) => a.id === s.objective?.id), to = act?.mark?.(g.runtime, g.s.players[i]);
    return to ? { ...s, objective: { ...s.objective!, target: to as Vec3 } } : s;
  };
  if (bell) g.runtime.act({ signal: 'alkek/dark' });
  for (; p.t < seconds * 30 && !until(p); p.t++) {
    ({ snapshot: p.s, events: p.events } = session.step(who.map((w, i) => w.play(own(i))), ...who.map((w) => w.look)));
    for (const e of p.events) {
      if (e.type === 'brought') who[g.s.players.findIndex((q) => q.id === e.player)]?.brought(e.yaw);
      if (e.type === 'mission' && e.phase) { p.heard.push(e.phase); if (e.phase.startsWith('big/')) p.steps.push([e.phase.slice(4), p.t / 30]); }
    }
    for (const q of g.s.players) p.low = Math.min(p.low, q.health);
    if (!blind && p.t === 2) { const a = g.s.army; for (let i = 0; i < a.view.count; i++) if (a.boss[i]) a.hp[i] = 0; }
    each?.(p);
  }
  return p;
}
const group = (p: Play, name: string) => { const a = p.g.s.army, k = a.groups.indexOf(name), v = a.view; return [...Array(v.count).keys()].filter((i) => k > 0 && a.group[i] === k && a.hp[i] > 0).map((i): Vec3 => [v.x[i], v.y[i], v.z[i]]); };
/** The floor over the open stair, field by field. */
const fields = (p: Play) => [SEVEN, SIX, FIVE].map((y) => [3.38, -3.74].map((v) => { const w = p.g.world, x = -396 + 0.9 * Math.cos(0.14) + v * Math.sin(0.14), z = 17 - 0.9 * Math.sin(0.14) + v * Math.cos(0.14); return w.groundHeight(x, z, y + 0.5) > y - 0.6; }));
const ORDER = [...STEPS, 'over'];

test('the fire has its own act between the dark and the door, and nobody walks into it by himself', () => {
  const at = M.acts!.findIndex((a) => a.id === 'fire');
  assert.deepEqual(M.acts!.slice(at - 1, at + 2).map((a) => a.id), ['dark', 'fire', 'door']);
  assert.equal(M.acts![at].enter, 'done');
  assert.ok(M.acts![at].settle!.length);
  for (const q of fireCourse.pieces!.filter((q) => q.from)) assert.equal(q.from!.building, 26);
});
for (const [name, how] of [['nobody has heard anything', {}], ['the bell has rung and the candles are out', { bell: true, seed: 2 }], ['somebody has killed the blind man', { blind: false, seed: 3 }]] as [string, How][]) {
  test(`the fire, when ${name}: every step in its turn, everybody out alive`, built, () => {
    let landed = NaN;
    forced.ticks = 0;
    const p = play({ ...how, until: (q) => q.t / 30 >= (q.steps.find(([id]) => id === 'over')?.[1] ?? Infinity) + 12,
      each: (q) => {
        if (Number.isNaN(landed) && q.steps.at(-1)?.[0] === 'bell') landed = q.g.s.players[0].position[1];
        if (q.steps.length) for (const o of q.g.s.players) assert.ok(o.position[1] > 2, 'fell down the house at ' + q.g.runtime.big);
      },
    });
    assert.deepEqual(p.steps.map((s) => s[0]), ORDER);
    const long = p.steps.at(-1)![1] - p.steps[0][1];
    assert.ok(long > 55 && long < 110, `${long} s`);
    assert.ok(p.low >= 35, 'it drives him on and does not kill him: ' + p.low);
    assert.equal(group(p, 'copyists').length, 6);
    assert.equal(forced.ticks, 0, 'a line forced the player through a surface');
    // A surviving copyist in view must finish leaving on foot. Follow the exit through
    // the corner before requiring all the seats to be filled.
    const saved = [...group(p, 'copyists'), ...group(p, 'life/sleeper/0')];
    assert.ok(saved.every(([x, y]) => x > -350 && y < 0), 'remaining copyists at ' + JSON.stringify(saved));
    for (let k = 0; k < 4; k++) { const h = p.g.runtime.person('reader/' + k)!; assert.ok(Math.abs(h.position[1] - 3.18) < 0.6 && Math.hypot(h.position[0] + 407, h.position[2] - 63) < 6, 'reader ' + k); }
    assert.deepEqual(fields(p), [[false, false], [false, false], [false, false]]);
    // `bell` begins when he has landed: on floor 4. After that nobody holds him. The stairwell beside him is open, and some step into it: unhurt onto
    // the stair at floor 3 (traced, 24 December). Not into the cellar.
    assert.ok(Math.abs(landed - FOUR) < 1, 'landed at ' + landed);
    assert.ok(p.g.s.players[0].position[1] > 5, 'ends at ' + p.g.s.players[0].position[1]);
    assert.equal(p.heard.filter((h) => h === 'alkek/horn').length, 0);
    assert.ok(p.heard.includes(how.blind === false ? 'fire/rings' : 'fire/taps'));
  });
}
test('the fire takes six fields of the floor, five rows of shelves and nothing else of the house', built, () => {
  let whole = 0;
  const count = (p: Play) => { let n = 0; const w = p.g.world; for (let i = w.panelBase(26)!; w.boxes[i]?.b === 26; i++) if (w.active(i)) n++; return n; };
  const p = play({ seed: 4, each: (q) => { if (q.t === 0) whole = count(q); } });
  assert.equal(whole - count(p), 11);
});
test('the fire with four of them: sheet jumpers land and the stairs stay open for anyone who misses the sheet', built, () => {
  forced.ticks = 0;
  const jumps = new Set<number>(), p = play({ crew: 4, seed: 5, each: (q) => { for (const o of q.g.s.players) if (o.stunt?.kind === 'swept' && fireCourse.lines![o.stunt.on].id === 'jump') jumps.add(o.id); } });
  assert.deepEqual(p.steps.map((s) => s[0]), ORDER);
  assert.ok(jumps.size >= 2, 'the party can jump together');
  assert.equal(forced.ticks, 0, 'a latecomer was dragged through a wall');
  for (const o of p.g.s.players) {
    assert.ok(o.health > 0 && o.position[1] > -4, `player ${o.id} at ${o.position}`);
    if (jumps.has(o.id)) assert.ok(o.position[1] < FOUR + 1, 'did not land: ' + o.position);
    else assert.notEqual(o.stunt?.kind, 'swept');
  }
});
for (const seed of [5, 1]) test(`the fire with four of them, seed ${seed}: everybody takes the banner, also whoever was pushed aside, and nobody goes down the well`, built, () => {
  const cloth = new Set<number>(), fell = new Set<string>(), p = play({ crew: 4, seed, each: (q) => {
    for (const o of q.g.s.players) {
      if (o.stunt?.kind === 'swept' && fireCourse.lines![o.stunt.on].id === 'cloth') cloth.add(o.id);
      if (o.health <= 0 || o.stance === 'downed') fell.add(`${o.id} at ${o.position.map((n) => n.toFixed(1))} in ${q.g.runtime.big}`);
    }
  } });
  assert.deepEqual([...fell], [], 'at the bottom of the well');
  assert.equal(cloth.size, 4, 'took the banner: ' + [...cloth]);
  assert.deepEqual(p.steps.map((s) => s[0]), ORDER);
});
test('after the fire the way is open: down, the four students and the boy with them, the copyists safe', built, () => {
  let safe = 0;
  const p = play({ until: (q) => { if (!safe && q.heard.includes('stacks/safe')) safe = q.t; return !!safe && q.t > safe + 240; }, seed: 1, seconds: 420 });
  assert.ok(safe, 'got as far as ' + p.g.s.objective?.id);
  assert.ok(p.heard.indexOf('fire/home') < p.heard.indexOf('door'));
  for (const id of ['reader/0', 'reader/1', 'reader/2', 'reader/3', 'tally']) { const at = p.g.runtime.person(id)!.position; assert.ok(at[0] > -386 && at[1] < 3.4, `${id} is not out on the steps, but at ${at}`); }
});
test('whoever reads the names in the very moment the last act begins has saved the copyists all the same', built, () => {
  const players = [{ id: 0, character: 'raghav' as const, name: '' }], session = new Session({ mission: M.id, seed: 1, players, act: 'names' }, level!()), g = session.game, bench = g.s.props.find((q) => q.id === 'names')!;
  g.runtime.activate(g.s.props.indexOf(bench));
  const heard: string[] = [];
  for (let t = 0; t < 60 && g.s.objective; t++) for (const e of session.step([{ seq: t, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }]).events) if (e.type === 'mission' && e.phase) heard.push(e.phase);
  assert.ok(heard.includes('names/read') || g.s.used.includes('names')); assert.ok(heard.includes('stacks/safe'), heard.join(' '));
});
test('whoever starts behind the fire finds the house as it has left it', built, () => {
  const p = play({ act: 'door', until: (q) => q.t > 8 * 30 });
  assert.deepEqual(fields(p), [[false, false], [false, false], [false, false]]);
  assert.equal(group(p, 'copyists').length, 6);
  for (const at of group(p, 'copyists')) assert.ok(at[0] > -350 && at[1] < 0, 'copyist at ' + at);
  assert.equal(p.g.runtime.person('reader/0')!.position[1] < 5, true);
});
test('the pictures of the fire: nothing twice, nothing nowhere, never more real flames than there are', built, () => {
  const time = new Timeline();
  let most = 0, lights = 0, blazes = 0;
  const p = play({ seed: 2, crew: 2, each: (q) => {
    const f = time.read(M, { ...q.s, course: q.g.world.course!.state } as Snapshot, q.events);
    if (q.t % 6) return;
    quietFloor(f);
    const mine = f.notes.filter((n) => n.key.startsWith('fire/') || n.key.startsWith('far/fire')), keys = f.notes.map((n) => n.key);
    assert.equal(new Set(keys).size, keys.length, 'twice: ' + keys.find((k, i) => keys.indexOf(k) !== i));
    for (const n of mine) assert.ok(n.position.every(Number.isFinite) && (n.size ?? 1) > 0, `${n.key} at ${n.position} size ${n.size}`);
    most = Math.max(most, mine.length); lights = Math.max(lights, mine.filter((n) => n.model === 'light').length); blazes = Math.max(blazes, mine.filter((n) => n.model === 'blaze').length);
  } });
  assert.ok(p.heard.includes('big/over'));
  assert.ok(blazes > 6 && blazes <= 11, blazes + ' real fires');
  assert.ok(lights <= 16 && most < 240, `${lights} lights, ${most} things`);
});
test('while the list is read, those who got out sit in the grass, each in his own place', built, () => {
  const seats = new Map<string, Vec3>();
  play({ act: 'names', until: (q) => q.t > 6 * 30, each: (q) => {
    if (q.t < 90) return;
    const a = q.g.s.army, v = a.view;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && q.g.s.counters['fire/seat/' + v.id[i]] !== undefined) seats.set(a.groups[a.group[i]] + '/' + v.id[i], [v.x[i], v.y[i], v.z[i]]);
  } });
  assert.ok([...seats.keys()].some((k) => k.startsWith('blind/')) && seats.size >= 9, [...seats.keys()].join());
  const all = [...seats.values()];
  for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.7, `${a} and ${b}`);
});

test('two who run off in different directions before it begins do not hold it up for ever', built, () => {
  const session = new Session({ mission: M.id, seed: 3, players: [{ id: 0, character: 'raghav', name: '' }, { id: 1, character: 'aadin', name: '' }], act: 'fire' }, level!()), g = session.game, still = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 };
  // One on the way down the corner stair, one still on floor 7, but at the other end of it.
  const run = (seconds: number) => {
    for (let t = 0; t < seconds * 30; t++) {
      const { events } = session.step([still, still]);
      assert.ok(!events.some((e) => e.type === 'brought' || e.type === 'moved'));
    }
  };
  run(0.1);
  g.s.players[0].position = [-420, 8.6, 89];
  g.s.players[1].position = [-399, 26.2, 3.5];
  assert.equal(g.runtime.big, '');
  run(14);
  assert.notEqual(g.runtime.big, '', 'it has begun');
  assert.ok(g.s.players[0].position[1] < FOUR && g.s.players[1].position[1] > SIX, 'the stairs and the gallery remain separate');
});

test('both fire descents clear the real edges after the floor has fallen', built, () => {
  const session = new Session({ mission: M.id, seed: 3, players: [{ id: 0, character: 'raghav', name: '' }], act: 'door' }, level!());
  const g = session.game, p = g.s.players[0], course = g.world.course!;
  const tick = () => session.step([{ seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }]);
  for (let t = 0; t < 240; t++) tick();
  for (const [name, start, floor] of [['cloth', at(0.7, -7.6, SEVEN), FIVE], ['jump', at(-2.3, 3, FIVE), FOUR]] as const) {
    // The banner ends with a roll. Let him get up before testing the second lip.
    for (let t = 0; t < 60 && p.floored; t++) tick();
    session.do({ do: 'teleport', player: 0, to: start });
    const on = fireCourse.lines!.findIndex((l) => l.id === name);
    course.state.sweeps = [{ at: g.s.time + 1, on, near: start, radius: 0.7 }];
    forced.ticks = 0;
    let seen = false;
    for (let t = 0; t < 220; t++) {
      tick();
      if (p.stunt?.kind === 'swept' && p.stunt.on === on) seen = true;
      else if (seen) break;
      assert.equal(forced.ticks, 0, name + ' forced at ' + p.position);
    }
    assert.ok(seen && !p.stunt, name + ' ended at ' + p.position);
    assert.equal(forced.ticks, 0);
    assert.ok(Math.abs(p.position[1] - floor) < 0.35, name + ' landed at ' + p.position);
  }
});
