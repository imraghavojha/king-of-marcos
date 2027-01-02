import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { poses } from '../../src/sim/roles.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { common } from '../../src/client/stage/common.ts';
import { heroId } from '../../src/shared/city-load.ts';
import { roles } from '../../src/client/stage/people.ts';
import { firstDay as score } from '../../src/client/stage/missions/16-first-day.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { BENCH, BESIDE, BOARD, BREAD, CHAIR, COUNTER, DESK, DOORS, FOUND, FREE, GAME, goesOn, HINT, IDS, LEADS, LOOKOUT, PHONES, PUPILS, ROUND, TABLE, TEACHER, type Id } from '../../content/missions/16-first-day/life.ts';
import { thumb } from '../fixtures/thumb.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';

// Life in the last mission, on its real ground. For each of the ten: it goes on alone, and each way of meeting it comes to an end.
const built = { skip: existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh' };
const level = built.skip ? undefined! : await levelFor('16-first-day');
/** Behind everybody, where nothing of all this can be seen or reached. */
const CAMP: Vec3 = [-343.4, -3.7, 47];
/** Beside it, on the floor, near enough for a hand. */
const HAND: Record<Id, Vec3> = {
  // Beside the crate her lamp stands on, which is solid since 31 December, and beside the chair at the desk. It used to be in both.
  shirts: [BOARD[0] + 0.5, -3.7, BOARD[2] - 1.3], laces: [BENCH[0] - 1, -3.7, BENCH[2] - 1], english: [DESK[0] - 1.4, -7.24, DESK[2] + 0.6], relief: [HINT[0] - 0.6, HINT[1], HINT[2] - 0.4], lesson: [FREE[0][0] + 0.3, -9.05, FREE[0][2] + 0.6],
  chess: [GAME[0] - 1.1, -9.6, GAME[2]], receipts: [COUNTER[0] + 0.2, 0.02, COUNTER[2] - 1], birds: [BREAD[0], 18.1, BREAD[2] - 0.6], dog: [BESIDE[0][0] + 0.6, 4.97, BESIDE[0][2] + 0.4], phones: [FOUND[0] + 0.1, 4.97, FOUND[2] - 1],
};
/** Where somebody stands who has other things to do. */
const AWAY: Record<string, Vec3> = { quad: [-290, -8.8, 30], king: [-29, 0.02, -7.3], class: [-10, 4.97, -9] };
const SOLDIERS: Partial<Record<Id, number>> = { english: 1, relief: 1, lesson: 5, chess: 1, receipts: 1, birds: 1, dog: 1 };
const act = (id: Id) => (goesOn(id, 'quad') ? 'quad' : goesOn(id, 'king') ? 'king' : 'class');

const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
interface How { at?: Vec3; look?: Vec3; buttons?: number; gap?: number; keys?: [forward: number, yaw: number]; each?(): void }
function run(g: Game, seconds: number, { at, look, buttons = 0, gap = 0.5, keys, each }: How = {}) {
  const events: SimEvent[] = [];
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    for (const p of g.s.players) {
      if (at) { p.position = [at[0] + p.id * gap, g.world.groundHeight(at[0], at[2], at[1] + 0.6), at[2]]; p.velocity = [0, 0, 0]; }
      p.health = 100;
      const e = [p.position[0], p.position[1] + 1.62, p.position[2]], d = look && [look[0] - e[0], look[1] - e[1], look[2] - e[2]];
      const held = buttons & Button.fire && i % 10 ? 0 : buttons;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: keys?.[0] ?? 0, yaw: keys?.[1] ?? (d ? Math.atan2(-d[0], -d[2]) : 0), pitch: d ? Math.atan2(d[1], Math.hypot(d[0], d[2])) : 0, weaponSlot: 0, buttons: held & Button.use ? (held & ~Button.use) | thumb(g, g.s.players.indexOf(p)) : held });
    }
    events.push(...g.tick().events);
    each?.();
  }
  return events;
}
function start(where: string, players = 1) {
  const own = level();
  // Twelve hundred kneel on the hill, far from all of this. Without them a test takes a second and not ten.
  own.mission = { ...own.mission, setup: own.mission.setup!.filter((a) => !('spawn' in a && /^(hill|mass)/.test(a.spawn.group ?? ''))) };
  const g = new Game({ seed: 3, mission: '16-first-day', players: (['raghav', 'aadin'] as const).slice(0, players).map((character, id) => ({ id, name: '', character })) }, own);
  if (where !== 'wall') startAt(g, where);
  run(g, where === 'class' ? 8 : 0.2, { at: AWAY[where] ?? CAMP });
  assert.equal(g.runtime.id, where);
  return g;
}
const men = (g: Game, id: Id) => { const a = g.s.army, k = a.groups.indexOf('life/' + id); return [...a.group.subarray(0, a.view.count).keys()].filter((i) => k > 0 && a.group[i] === k && a.hp[i] > 0); };
const there = (g: Game, i: number): Vec3 => { const v = g.s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
const awake = (g: Game, id: Id) => men(g, id).filter((i) => !g.s.army.view.pose[i]).length;
const had = (g: Game, id: Id, what: string) => g.s.counters[`life/${id}/${what}`] !== undefined;
const offered = (g: Game, id: string) => g.s.props.find((p) => p.id === 'life/' + id)!.active;
/** Runs past the table, close enough to hit it. */
const rush = (g: Game) => { run(g, 0.1, { at: [FOUND[0] - 3.2, FOUND[1], FOUND[2] - 1] }); return run(g, 1, { keys: [1, -Math.PI / 2], buttons: Button.sprint }); };
const press = (g: Game, id: Id, at = HAND[id], gap = 0.5) => { for (const p of g.s.props) if (p.id !== 'life/' + id && p.id !== 'life/lesson/2') p.active = p.id.startsWith('life/') ? p.active : false; if (id === 'dog') { const q = g.s.props.find((p) => p.id === 'life/dog')!.position; at = [q[0] + 0.5, 4.97, q[2] + 0.4]; } for (let k = 0; k < 60 && !offered(g, id); k++) run(g, 0.1, { at }); return run(g, 1.4, { at, gap, look: g.s.props.find((p) => p.id === 'life/' + id)!.position, buttons: Button.use }); };
/** One shot into the air. */
const shoot = (g: Game, at: Vec3) => run(g, 0.6, { at, look: [at[0] + 0.5, at[1] + 30, at[2]], buttons: Button.aim | Button.fire });
const shown = (g: Game) => (g as unknown as { output: { snapshot: Snapshot } }).output.snapshot;
/** What somebody sees who stands at `at`, and only what is mine. */
function notes(g: Game, time: Timeline, events: SimEvent[], at?: Vec3) {
  const s = shown(g), view = at ? { ...s, players: s.players.map((p) => ({ ...p, position: at })) } : s, f = time.read(g.mission, view, events);
  common(f, null, 1);
  score(f);
  const keys = f.notes.map((n) => n.key);
  assert.equal(new Set(keys).size, keys.length, 'twice: ' + keys.filter((k, i) => keys.indexOf(k) !== i));
  for (const n of f.notes) { assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key); if (n.model === 'actor') assert.ok(roles.includes(n.role!), n.role); }
  return f.notes.filter((n) => n.key.includes('life/') || n.key === 'neighbour').map((n) => ({ ...n, position: n.position.map((v) => Math.round(v * 100) / 100), yaw: Math.round(n.yaw * 100) / 100 }));
}

test('life: nobody there, and all of it goes round, on the floor and through nothing', built, () => {
  for (const [where, seconds] of [['quad', 125], ['king', 60], ['class', 45]] as const) {
    const g = start(where), last = new Map<number, Vec3>(), off = new Map<number, number>(), went = new Map<Id, number>(), { world } = g, ids = IDS.filter((id) => SOLDIERS[id] && act(id) === where);
    let inside = 0, steps = 0;
    const events = run(g, seconds, { at: AWAY[where], each: () => {
      for (const id of ids) for (const i of men(g, id)) {
        const p = there(g, i), q = last.get(i), d = q ? flat(p, q) : 0;
        assert.ok(d < 0.35, `${id} jumps ${d}`);
        // The chairs have bodies now. Whoever sits on one is in it, and has his feet on the floor under it; getting up he steps over its seat, a third of a second.
        const over = world.groundHeight(p[0], p[2], p[1] + 0.6) - p[1], sits = poses[g.s.army.view.pose[i]] !== 'patrol' && world.groundHeight(p[0], p[2], p[1] + 0.1) - p[1] > -0.35 && over > 0;
        off.set(i, !sits && Math.abs(over) >= 0.35 ? (off.get(i) ?? 0) + 1 : 0);
        assert.ok(off.get(i)! < 12, `${id} is off the floor at ${p}`);
        went.set(id, (went.get(id) ?? 0) + d);
        steps++;
        if (!sits && world.blocked(p[0], p[1] + 0.25, p[2], 0.12, 1.2)) { inside++; if (process.env.WHERE) console.log(id, p.map((v) => v.toFixed(1)).join()); }
        last.set(i, p);
      }
    } });
    assert.equal(g.runtime.id, where);
    for (const id of ids) { assert.equal(men(g, id).length, SOLDIERS[id], id); assert.equal(awake(g, id), 0, id + ' is up'); if (id !== 'receipts' && id !== 'birds') assert.ok(went.get(id)! > 5, `${id} went ${went.get(id)} m`); }
    assert.ok(inside <= steps * 0.01, `${where}: ${inside} of ${steps} steps inside something`);
    const waited = Object.keys(g.s.counters).filter((k) => /^life\/.*\/(used|spoiled|met|mate|sat\d)$/.test(k));
    assert.deepEqual(waited, [], 'something happened without a player');
    if (where === 'class') assert.ok(events.some((e) => e.type === 'mission' && e.phase === 'life/phones/given/0'), 'one phone finds its owner alone');
  }
});

test('life: whoever only walks past is let past', built, () => {
  // Six metres off, not a word, no weapon up: whoever has seen him looks, and nobody gets up.
  const games = new Map(['quad', 'king'].map((where) => { const g = start(where); return [where, [g, structuredClone(g.save())] as const]; }));
  const past: Partial<Record<Id, Vec3>> = { english: [-324, -7.24, -4], relief: [-318, -3.59, -19.2], lesson: [-155, -9.05, -29], chess: [-240, -10.2, 92], receipts: [-24.5, 0.02, -8.5], birds: [-23.2, 18.1, 1.2], dog: [-20.9, 4.97, -8.3] };
  for (const [id, at] of Object.entries(past) as [Id, Vec3][]) {
    const [g, fresh] = games.get(act(id))!;
    g.restore(structuredClone(fresh));
    run(g, 12, { at, look: LOOKOUT });
    assert.equal(awake(g, id), 0, id);
    assert.ok(!had(g, id, 'spoiled') && !had(g, id, 'used'), id);
    assert.equal(men(g, id).length, SOLDIERS[id], id);
  }
});

/** What has to be true some time after somebody has used it. */
const USED: Record<Id, [seconds: number, check: (g: Game) => void]> = {
  shirts: [2, (g) => assert.ok(!g.s.pickups.some((p) => p.reward === 'heal' && flat(p.position, BOARD) < 3))],
  laces: [2, (g) => assert.ok(g.s.pickups.some((p) => p.reward === 'bottle'))],
  english: [40, (g) => assert.equal(men(g, 'english').length, 0, 'he has gone')],
  relief: [45, (g) => { assert.equal(men(g, 'relief').length, 0, 'he has gone'); }],
  lesson: [75, (g) => { assert.ok(had(g, 'lesson', 'ends')); assert.equal(men(g, 'lesson').length, 0, 'they have gone home'); }],
  chess: [14, (g) => assert.ok(had(g, 'chess', 'answer/0'))],
  receipts: [8, (g) => assert.equal(men(g, 'receipts').length, 1, 'he goes on writing')],
  birds: [16, (g) => { assert.equal(men(g, 'birds').length, 0, 'he is free to go'); assert.ok(g.s.told.some((t) => t.id === 'life/birds/with/0')); }],
  dog: [14, (g) => { assert.ok(had(g, 'dog', 'waits')); assert.ok(flat(there(g, men(g, 'dog')[0]), LEADS.at(-1)!) < 0.5, 'he waits at the foot of the stairs'); }],
  phones: [1, (g) => assert.ok(had(g, 'phones', 'given'))],
};
/** And after somebody has fired beside it. */
const SPOILED: Record<Id, [seconds: number, check: (g: Game) => void]> = {
  shirts: [10, (g) => assert.ok(offered(g, 'shirts'), 'she goes on')],
  laces: [15, (g) => assert.ok(offered(g, 'laces'), 'they begin again')],
  english: [1, (g) => assert.ok(awake(g, 'english') === 1)],
  relief: [1, (g) => assert.ok(awake(g, 'relief') === 1)],
  lesson: [1, (g) => assert.equal(awake(g, 'lesson'), 4, 'four are up, and one has only chalk')],
  chess: [1, (g) => assert.ok(awake(g, 'chess') === 1)],
  receipts: [15, (g) => { assert.ok(offered(g, 'receipts')); assert.equal(awake(g, 'receipts'), 0); }],
  birds: [16, (g) => assert.equal(men(g, 'birds').length, 0, 'he goes without them')],
  dog: [15, (g) => { assert.ok(offered(g, 'dog')); assert.equal(awake(g, 'dog'), 0); }],
  phones: [10, (g) => assert.ok(offered(g, 'phones'))],
};
for (const [n, id] of IDS.entries()) {
  test(`life ${n + 1}, ${id}: watched and used, it comes to an end`, built, () => {
    const g = start(act(id)), at = HAND[id];
    run(g, 3, { at });
    assert.equal(awake(g, id), 0, 'being looked at is no reason to fight');
    const events = press(g, id);
    assert.ok(events.some((e) => e.type === 'mission' && e.phase === `life/${id}/used`), 'one can do it where one stands');
    const [seconds, check] = USED[id];
    run(g, seconds, { at: id === 'chess' || id === 'receipts' || id === 'phones' ? at : AWAY[act(id)] });
    check(g);
    assert.equal(awake(g, id), 0);
  });
  test(`life ${n + 1}, ${id}: spoiled, it comes to an end as well`, built, () => {
    const g = start(act(id)), at = HAND[id];
    run(g, 2, { at });
    if (id === 'phones') rush(g);
    else shoot(g, id === 'birds' ? [-23.5, 18.1, 3] : at);
    assert.ok(had(g, id, 'spoiled'), 'nobody minded');
    const [seconds, check] = SPOILED[id];
    run(g, seconds, { at });
    check(g);
  });
  test(`life ${n + 1}, ${id}: the same after a restore, and for whoever joins late`, built, () => {
    for (const does of ['nothing', 'use', 'spoil'] as const) {
      const g = start(act(id)), at = HAND[id], watcher = new Timeline();
      const look = (seconds: number, how: How) => { for (let k = 0; k < seconds * 10; k++) notes(g, watcher, run(g, 0.1, how), at); };
      look(2, { at });
      if (does === 'use') notes(g, watcher, press(g, id), at);
      if (does === 'spoil') notes(g, watcher, id === 'phones' ? rush(g) : shoot(g, at), at);
      look(3, { at });
      // Somebody who comes now has seen nothing of all that.
      assert.deepEqual(notes(g, new Timeline(), [], at), notes(g, watcher, [], at), does + ': joins late');
      const saved = structuredClone(g.save()), mine = () => ({ men: men(g, id).map((i) => there(g, i).map((v) => v.toFixed(3))), counters: Object.entries(g.s.counters).filter(([k]) => k.startsWith('life/')), props: g.s.props.filter((p) => p.id.startsWith('life/')).map((p) => [p.id, p.active]) });
      run(g, 9, { at });
      const once = mine(), seen = notes(g, new Timeline(), [], at);
      g.restore(saved);
      run(g, 9, { at });
      assert.deepEqual(mine(), once, does + ': restored');
      assert.deepEqual(notes(g, new Timeline(), [], at), seen, does + ': looks the same');
    }
  });
}

test('life 5: two chairs are free, and two who sit down are the better for it', built, () => {
  const g = start('quad', 2);
  run(g, 1, { at: HAND.lesson });
  assert.ok(had(g, 'lesson', 'met'), 'he points at the chairs');
  press(g, 'lesson', HAND.lesson, -1.5);
  assert.ok(had(g, 'lesson', 'sat0') && had(g, 'lesson', 'sat1'), Object.keys(g.s.counters).filter((k) => k.startsWith('life/lesson')).join());
});
test('life 6: three moves, and he lays his king down', built, () => {
  const g = start('quad');
  for (let k = 0; k < 3; k++) { assert.ok(offered(g, 'chess'), 'move ' + k); press(g, 'chess'); run(g, 14, { at: HAND.chess }); }
  assert.ok(had(g, 'chess', 'mate') && !had(g, 'chess', 'spoiled'));
  assert.ok(g.s.pickups.some((p) => p.reward === 'heal' && flat(p.position, GAME) < 2));
  run(g, 40, { at: AWAY.quad });
  assert.equal(men(g, 'chess').length, 0);
});
test('life 10: every phone finds somebody, and then there is nothing left to do', built, () => {
  const g = start('class');
  for (let k = 0; k < 60 && (g.s.counters['life/phones/n'] ?? 0) < PHONES; k++) press(g, 'phones');
  assert.equal(g.s.counters['life/phones/n'], PHONES);
  run(g, 6, { at: HAND.phones });
  assert.ok(!offered(g, 'phones'));
});
test('life: at the wall the siege does not end it, and nothing can be used where it does not go on', built, () => {
  const g = start('wall');
  for (const id of IDS) assert.equal(offered(g, id), goesOn(id, 'wall'), id);
  run(g, 60, { at: CAMP });
  assert.ok(g.s.counters.lamps !== undefined, 'the night has begun');
  assert.ok(!had(g, 'shirts', 'spoiled') && !had(g, 'laces', 'spoiled'));
  assert.ok(!men(g, 'lesson').some((i) => !g.s.army.view.pose[i]) && men(g, 'lesson').length === 5, 'nor the class behind their lines');
  startAt(g, 'hill');
  run(g, 1);
  for (const id of IDS) assert.ok(!offered(g, id), id);
});
test('life: whoever took up arms on the Quad does not follow up the hill', built, () => {
  const g = start('quad');
  run(g, 1, { at: HAND.lesson });
  shoot(g, HAND.lesson);
  assert.equal(awake(g, 'lesson'), 4);
  startAt(g, 'hill');
  run(g, 14, { at: [-106, -4, 6] });
  for (const id of ['english', 'relief', 'lesson', 'chess'] as Id[]) assert.equal(men(g, id).length, 0, id);
});
test('life: the two doors that stand open are doors, and of Derrick', built, () => {
  const g = start('quad'), base = g.world.panelBase(DOORS.collapse)!;
  assert.equal(heroId(g.cityIndex!, 'quad-derrick'), DOORS.collapse, 'the house has another number now: DOORS in life.ts');
  for (const k of DOORS.panels) { assert.equal(g.world.boxes[base + k].panel.kind, 'door'); assert.ok(!(g.world.hp[base + k] > 0)); }
});
test('life: never more than two in sight of each other', built, () => {
  const g = start('quad'), w = g.world, eye: Record<Id, Vec3> = { shirts: BOARD, laces: BENCH, english: CHAIR, relief: TABLE, lesson: TEACHER, chess: GAME, receipts: COUNTER, birds: LOOKOUT, dog: BESIDE[0], phones: FOUND };
  for (const a of IDS) {
    const sees = IDS.filter((b) => { if (a === b || act(a) !== act(b)) return false; const p = eye[a], q = eye[b], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d); return l < 70 && w.ray(p[0], p[1] + 1.6, p[2], d[0] / l, d[1] / l, d[2] / l, l - 0.5) < 0; });
    assert.ok(sees.length < 2, `${a} sees ${sees}`);
  }
  assert.ok(PUPILS.every((p) => Math.hypot(p[0] + 148, p[2] - 8) > 30), 'the class is not on the way to the stockade');
  assert.equal(Object.keys(ROUND).length, 10);
});

/** A way on foot over the ground as it is, in steps of 35 cm, with room for the shoulders. */
function way(g: Game, from: Vec3, to: Vec3) {
  const w = g.world, step = 0.35, key = (i: number, k: number, y: number) => `${i},${k},${Math.round(y / 1.1)}`, came = new Map<string, { was: string; at: Vec3 }>();
  let edge = [{ i: Math.round(from[0] / step), k: Math.round(from[2] / step), y: from[1], id: 'start' }];
  came.set('start', { was: '', at: from });
  while (edge.length) {
    const next: typeof edge = [];
    for (const { i, k, y, id } of edge) {
      if (Math.hypot(i * step - to[0], k * step - to[2]) < 0.5 && Math.abs(y - to[1]) < 0.8) { const out: Vec3[] = []; for (let q = id; q; q = came.get(q)!.was) out.push(came.get(q)!.at); return out.reverse(); }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = (i + a) * step, z = (k + b) * step, Y = w.groundHeight(x, z, y + 0.5), q = key(i + a, k + b, Y);
        if (Y - y > 0.36 || y - Y > 2.4 || came.has(q) || w.blocked(x, Y + 0.02, z, 0.36, 1.7) || [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([u, v]) => Math.abs(w.groundHeight(x + u, z + v, Y + 0.5) - Y) > 0.55)) continue;
        came.set(q, { was: id, at: [x, Y, z] });
        next.push({ i: i + a, k: k + b, y: Y, id: q });
      }
    }
    edge = next;
  }
}
for (const [where, ids] of Object.entries({ quad: ['shirts', 'laces', 'english', 'relief', 'lesson', 'chess'], king: ['receipts', 'birds', 'dog'] } as Record<string, Id[]>))
  test(`on foot, ${where}: one gets to each of them`, built, () => {
    const g = start(where), fresh = structuredClone(g.save());
    for (const id of ids) {
      g.restore(structuredClone(fresh));
      const from: Vec3 = id === 'shirts' || id === 'laces' ? CAMP : AWAY[where], line = way(g, [from[0], g.world.groundHeight(from[0], from[2], from[1] + 0.6), from[2]], HAND[id]);
      assert.ok(line, `no way to ${id}`);
      const p = g.s.players[0];
      p.position = [...line[0]];
      let n = 1, still = 0, t = 0;
      for (const end = line.at(-1)!; flat(p.position, end) > 0.6 || Math.abs(p.position[1] - end[1]) > 1; t++) {
        assert.ok(t < 90 * 30, `${id}: he is still at ${p.position.map((v) => v.toFixed(1))}`);
        while (n < line.length - 1 && flat(line[n], p.position) < 0.45 && Math.abs(line[n][1] - p.position[1]) < 1.1) n++;
        still = Math.hypot(p.velocity[0], p.velocity[2]) < 0.5 ? still + 1 : 0;
        p.health = 100;
        // Slowly on stairs, and a hop where a sill stops him, as anybody would.
        g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: Math.abs(line[Math.min(n + 4, line.length - 1)][1] - line[n][1]) > 0.1 ? 0.45 : 1, yaw: Math.atan2(p.position[0] - line[n][0], p.position[2] - line[n][2]), pitch: 0, weaponSlot: 0, buttons: still > 15 && still % 20 === 0 ? Button.jump : 0 });
        g.tick();
      }
    }
  });
