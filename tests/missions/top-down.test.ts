import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import mission from '../../content/missions/09-top-down/index.ts';
import { LIPS } from '../../content/missions/09-top-down/lean.ts';
import { stages } from '../../content/missions/09-top-down/stages.ts';
import { AWAY, building, clearance, course, floorOf, HALF, holes, inTower, levels, lookouts, OPEN, spot, storey, WINDOWS, type Side } from '../../content/missions/09-top-down/places.ts';
import { toLocal } from '../../src/shared/course.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Button } from '../../src/shared/types.ts';
import type { PlayerState, SimEvent, Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { Game } from '../../src/sim/index.ts';

const M = mission as unknown as Mission, built = { skip: !existsSync('assets/built/' + INDEX_PATH) };
const cast = ['raghav', 'aadin', 'dhruv', 'mohit'] as const;
const member = (i: number) => ({ id: i + 1, name: 'p' + (i + 1), character: cast[i] });

/** The real tower with some people in it. `keep` leaves the army alone, otherwise nobody disturbs the measurement. */
async function tower(crew = 1, seed = 5) {
  const { levelFor } = await import('../../tools/lab/level.ts');
  const g = new Game({ mission: M.id, seed, players: Array.from({ length: crew }, (_, i) => member(i)) } as never, (await levelFor(M.id))() as never);
  const heard: string[] = [];
  const act = () => M.acts![g.s.step]?.id ?? 'end';
  const put = (p: PlayerState, at: Vec3) => {
    p.position = [...at];
    p.velocity = [0, 0, 0];
    delete p.stunt;
    delete g.s.counters['air/' + p.id];
  };
  const step = (drive?: (p: PlayerState, i: number) => { yaw?: number; walk?: number; buttons?: number }, safe = true) => {
    g.s.players.forEach((p, i) => {
      if (safe && p.health > 0) p.health = 100;
      const d = drive?.(p, i) ?? {};
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: d.walk ?? 0, yaw: d.yaw ?? 0, pitch: 0, weaponSlot: 0, buttons: d.buttons ?? 0 });
    });
    const { events } = g.tick();
    for (const e of events) if (e.type === 'mission' && e.phase) heard.push(String((e as { signal?: string }).signal ?? e.phase));
    return events;
  };
  /** For measuring the building alone: nobody pushes, drags or shoots. */
  const calm = (seconds: number) => {
    for (let t = 0; t < seconds * 30; t++) {
      if (t % 15 === 0) g.s.army.hp.fill(0);
      step();
    }
  };
  const wait = (seconds: number, drive?: Parameters<typeof step>[0]) => { for (let t = 0; t < seconds * 30; t++) step(drive); };
  const men = (group: string) => {
    const a = g.s.army, code = a.groups.indexOf(group);
    let up = 0;
    for (let i = 0; i < a.view.count; i++) if (a.group[i] === code && a.hp[i] > 0 && a.view.pose[i] !== 7) up++;
    return up;
  };
  return { g, heard, act, put, step, wait, calm, men };
}
type Tower = Awaited<ReturnType<typeof tower>>;
const toward = (p: PlayerState, [x, , z]: Vec3) => Math.atan2(p.position[0] - x, p.position[2] - z);
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Walks a line of points with real legs, over whatever can be vaulted. */
function walk(t: Tower, points: Vec3[], seconds = 40) {
  const p = t.g.s.players[0];
  let n = 0, stuck = 0, last: Vec3 = [...p.position];
  for (let k = 0; k < seconds * 30 && n < points.length; k++) {
    t.step(() => ({ yaw: toward(p, points[n]), walk: 1, buttons: Button.sprint | (stuck > 10 && k % 8 < 2 ? Button.jump : 0) }));
    if (k % 6 === 0) {
      stuck = flat(p.position, last) < 0.3 ? stuck + 6 : 0;
      last = [...p.position];
    }
    if (flat(p.position, points[n]) < 1.2) n++;
  }
  return n === points.length;
}

test('text is rare: four words at most for a goal, no clocks, no old steps', () => {
  assert.deepEqual(M.objectives, []);
  assert.deepEqual(M.acts!.map((a) => a.id), ['roof', 'knocking', 'down', 'lean', 'cloth', 'out', 'look']);
  for (const a of M.acts!) assert.ok(!a.goal || a.goal.split(' ').length <= 4, a.goal);
  assert.equal(M.clock, undefined);
});

test('what is open from the start is where the mission thinks it is', built, async () => {
  const { g } = await tower(), base = g.world.panelBase(building)!;
  const kinds = OPEN.map((id) => { const { panel } = g.world.boxes[base + id]; return panel.kind + storey(panel.center[1] - panel.half[1]); });
  assert.deepEqual(kinds, ['window1', 'wall4', 'window4', 'wall6', 'window6', 'floor6', 'floor7', 'floor10', 'floor11', 'roof12', 'floor10', 'floor11', 'roof12', 'partition1', 'partition1', 'partition1']);
  assert.ok(OPEN.every((id) => g.world.hp[base + id] <= 0));
});

/** Which floor under somebody's feet went in this tick. */
function fellUnder(g: Game, events: SimEvent[], before: Vec3[], beyond = -99) {
  const base = g.world.panelBase(building)!, out: string[] = [];
  for (const e of events) {
    if ((e.type !== 'collapse' && e.type !== 'panelBreak') || e.building !== building) continue;
    for (const id of e.type === 'collapse' ? e.panels : [e.panel]) {
      const { panel: q } = g.world.boxes[base + id];
      if ((q.kind !== 'floor' && q.kind !== 'roof') || inTower(q.center[0], q.center[2])[0] < beyond) continue;
      g.s.players.forEach((p, i) => {
        const [x, y, z] = before[i], c = Math.cos(q.yaw), s = Math.sin(q.yaw), dx = x - q.center[0], dz = z - q.center[2];
        if ((p.health > 0 || p.stance === 'downed') && Math.abs(y - q.center[1] - q.half[1]) < 0.35 && Math.abs(dx * c - dz * s) < q.half[0] && Math.abs(dx * s + dz * c) < q.half[2]) out.push(`player ${p.id} on floor ${floorOf(p)}, panel ${id}, ${(g.s.time / 30).toFixed(1)} s`);
      });
    }
  }
  return out;
}

/** Is he on the half that leans, or in it? */
function riding(g: Game, p: PlayerState) {
  const course = g.world.course!, i = course.piece('half');
  if (course.state.gone.includes(i) || !course.state.starts[i]) return false;
  const [x, y, z] = toLocal(course.pose(i), p.position);
  return Math.abs(x) < 7.7 && Math.abs(z) < 13.6 && y > -0.2 && y < 14;
}

for (const [crew, seed] of [[1, 1], [2, 3], [4, 2]])
  test(`${crew} who play it: no floor falls while somebody alive is on it, and it ends`, built, async () => {
    const t = await tower(crew, seed), { seeker } = await import('../../tools/lab/players.ts');
    const { g } = t, bots = g.s.players.map((_, i) => seeker(g, seed * 10 + i));
    const { Timeline } = await import('../../src/client/stage/score.ts'), { common } = await import('../../src/client/stage/common.ts');
    const { topDown } = await import('../../src/client/stage/missions/09.ts'), stage = new Timeline(), odd = new Set<string>();
    let snap = g.tick().snapshot, falls = 0, seen: SimEvent[] = [];
    for (let k = 0; k < 30 * 420 && t.act() !== 'end'; k++) {
      const before = g.s.players.map((p) => [...p.position] as Vec3);
      // Whoever is out waits for the others and shoots back. The bot by itself loses patience and goes in again.
      g.s.players.forEach((p, i) => {
        const f = bots[i].play(snap, i), waits = g.s.counters['out/' + p.id] !== undefined && !g.s.players.some((q) => q.stance === 'downed' && flat(q.position, p.position) < 20);
        g.input(p.id, { ...f, ...(waits && { moveX: 0, moveY: 0, buttons: f.buttons & (Button.fire | Button.reload) }), seq: k + 2 });
      });
      const out = g.tick();
      snap = out.snapshot;
      falls += out.events.filter((e) => e.type === 'collapse' && e.building === building && e.panels.length > 9).length;
      // In one single step the half that leans takes the place of the real floors, under everybody's feet and at the same height.
      const swap = out.events.some((e) => e.type === 'mission' && e.phase === 'eight/goes');
      // In that one step the piece takes the place of the pond half, and only of that.
      assert.deepEqual(fellUnder(g, out.events, before, swap ? HALF.crack : -99), []);
      if (swap) g.s.players.forEach((p, i) => p.health > 0 && assert.ok(p.position[1] > levels[7] - 0.3 && p.position[1] < levels[8], 'whoever is alive is on eight when the piece takes over, ' + p.position[1]));
      // And it only goes down once nobody is on it.
      if (g.runtime.piece('half') > 20) assert.deepEqual(g.s.players.filter((p) => riding(g, p)).map((p) => p.id), []);
      // The staging sees the same game: everything somewhere, and nothing there twice.
      seen.push(...out.events);
      if (k % 6) continue;
      const f = stage.read(g.mission, snap, seen), keys = new Set<string>();
      seen = [];
      common(f, null, 1);
      topDown(f);
      for (const q of f.notes) {
        if (![...q.position, q.yaw ?? 0, q.pitch ?? 0, q.roll ?? 0, q.size ?? 1].every(Number.isFinite)) odd.add('nowhere: ' + q.key);
        if (keys.has(q.key)) odd.add('twice: ' + q.key);
        keys.add(q.key);
      }
    }
    assert.deepEqual([...odd], []);
    assert.equal(t.act(), 'end');
    assert.ok(falls >= 7, falls + ' falls');
  });

test('no weapon takes a floor from under anybody, however often it hits what carries it', built, async () => {
  const t = await tower(1), { g } = t, p = g.s.players[0], base = g.world.panelBase(building)!, { explode } = await import('../../src/sim/combat.ts');
  t.wait(1);
  // The four walls that carry the floor by the nets on four. Three stones for every cloth land right beside them.
  for (const [id, level] of [[748, 4], [861, 5], [591, 3]] as const) {
    const { panel } = g.world.boxes[base + id];
    assert.ok(panel.kind === 'floor' && storey(panel.center[1] + 0.3) === level && panel.supports.length > 1, id + ' is a floor of ' + storey(panel.center[1] + 0.3));
    const at: Vec3 = [panel.center[0], panel.center[1] + panel.half[1] + 0.02, panel.center[2]];
    for (let round = 0; round < 12; round++) {
      for (const on of [id, ...panel.supports]) {
        const q = g.world.boxes[base + on].panel, inside = spot(level, -3, 0);
        const [dx, dz] = [inside[0] - q.center[0], inside[2] - q.center[2]], d = Math.hypot(dx, dz) || 1;
        for (const side of [1, -1]) explode(g, [q.center[0] + (side * dx) / d, q.center[1] + (on === id ? 0.6 : 0), q.center[2] + (side * dz) / d], 8.5, 'boulder', 420);
      }
      t.put(p, at);
      const before = [[...p.position] as Vec3], events = [...t.step()];
      for (let k = 0; k < 35; k++) events.push(...t.step());
      assert.deepEqual(fellUnder(g, events, before), []);
      assert.ok(g.world.hp[base + id] > 0, `floor ${id} is gone after round ${round + 1}`);
    }
  }
});

test('every stage waits for the last of four, whichever stairs the others took', built, async () => {
  const t = await tower(4), { g } = t, [a, b, c, d] = g.s.players;
  t.put(a, spot(6, -8, 2));
  t.put(b, spot(6, -8, 3));
  t.put(c, spot(6, 3, 2));
  t.put(d, spot(10, 8, -10));
  const fallen = () => stages.map((_, n) => (g.s.counters['fell/' + n] !== undefined ? n : -1)).filter((n) => n >= 0);
  t.calm(60);
  assert.deepEqual(fallen(), [0], 'the last one stands under the hill corner');
  t.put(d, spot(9, -4, 2));
  t.calm(30);
  assert.deepEqual(fallen(), [0, 1, 2], 'he stands on nine');
  // A floor lands on the one below it, so that one has to be empty as well.
  t.put(d, spot(8, 9, -4));
  t.calm(30);
  assert.deepEqual(fallen(), [0, 1, 2], 'nine would come down on his head');
  t.put(d, spot(7, 3, -4.5));
  t.calm(30);
  assert.deepEqual(fallen(), [0, 1, 2, 3], 'he stands on seven');
  t.put(d, spot(4, 3, 3));
  t.calm(30);
  assert.deepEqual(fallen(), [0, 1, 2, 3], 'the other three are on six, right under it');
  for (const p of [a, b, c]) t.put(p, spot(5, -8 + p.id, 2));
  t.calm(30);
  assert.deepEqual(fallen(), [0, 1, 2, 3, 4]);
  assert.ok(g.s.players.every((p) => p.health > 0));
});

test('nobody is left behind: somebody downed on eight holds the floors and the end until he is up or gone', built, async () => {
  const t = await tower(2), { g } = t, [a, b] = g.s.players, { hurt } = await import('../../src/sim/combat.ts');
  t.calm(1);
  for (const id of ['throw/0', 'fell/0', 'fell/1', 'guard/found', 'cloth/done']) g.s.counters[id] = g.s.time;
  // Behind the part of the floor that tips.
  t.put(b, spot(8, -3, -0.6));
  t.put(a, spot(8, -3.9, -0.6));
  t.calm(1);
  hurt(g, b, 1000, [b.position[0], b.position[1], b.position[2] + 1]);
  assert.equal(b.stance, 'downed');
  t.put(a, spot(1, 60, 0, 6));
  for (let k = 0; k < 30 * 60 && b.stance === 'downed'; k++) {
    if (k % 15 === 0) g.s.army.hp.fill(0);
    const before = g.s.players.map((p) => [...p.position] as Vec3), events = t.step();
    assert.deepEqual(fellUnder(g, events, before), []);
    if (b.stance !== 'downed') break;
    assert.notEqual(t.act(), 'look');
    assert.ok(!t.heard.some((h) => h === 'kellam/fall/4'), 'eight stands while he lies on it');
  }
});

test('the one who joins late starts beside a friend, and the tower waits for him as well', built, async () => {
  const t = await tower(1), { g } = t, p = g.s.players[0];
  t.put(p, spot(5, -8, 2));
  t.wait(50);
  assert.ok(g.join(member(1) as never));
  t.wait(1);
  const late = g.s.players[1];
  assert.ok(flat(late.position, p.position) < 12 && Math.abs(late.position[1] - p.position[1]) < 2, 'he is at ' + late.position);
  t.put(p, spot(1, -12, 6));
  // Whatever hurts him now is the building.
  t.calm(50);
  assert.ok(g.s.counters['fell/4'] !== undefined, 'seven and eight are gone');
  assert.equal(g.s.counters['fell/5'], undefined, 'six is the ceiling over the late one');
  assert.equal(late.health, 100);
});

const ways: Record<string, { from: Vec3; points: Vec3[] }> = {
  // Door on three, bridge, down to the hill.
  hill: { from: spot(3, 4, 4.6), points: [spot(3, 8, 4.6), spot(3, 8, -0.6), spot(3, 13, -0.6), spot(3, 20, -4), spot(3, 34, -4), spot(3, 40.6, -4), spot(3, 40.4, 4.8), spot(3, 52, 6), spot(3, 66, 2)] },
  front: { from: spot(1, -3.3, 6), points: [spot(1, -3.3, 20), spot(1, -3.3, 31), spot(1, -3.3, 60)] },
  // Any pane of the ground floor.
  pond: { from: spot(1, -20, 5), points: [spot(1, -32, 5), spot(1, -54, 5)] },
};
for (const [name, { from, points }] of Object.entries(ways))
  test('way out: ' + name, built, async () => {
    const t = await tower(), { g } = t, p = g.s.players[0];
    t.put(p, from);
    t.wait(0.5);
    if (name === 'pond')
      g.runtime.run([{ collapse: building, panels: g.world.boxes.filter((q) => q.b === building && q.panel.kind === 'window' && Math.abs(q.panel.center[1] - levels[0] - 1.6) < 1.7 && flat(q.panel.center, spot(1, -25, 5)) < 3).map((q) => q.id) }]);
    const there = walk(t, points);
    assert.ok(there || clearance(p.position[0], p.position[2]) > AWAY, 'he got to ' + inTower(p.position[0], p.position[2]).map(Math.round) + ' at ' + p.position[1].toFixed(1));
    // He turns round to it.
    t.wait(20, () => ({ yaw: toward(p, spot(9, 0, 0)) }));
    assert.ok(t.heard.includes('look/back'), 'act ' + t.act());
    assert.ok(t.heard.includes('kellam/fall/6'), 'the tower is down');
    assert.ok(p.health > 0);
  });

test('running away is not the end: it falls when somebody turns round, or stands about for ten seconds', built, async () => {
  for (const [turns, stays] of [[true, true], [false, true], [false, false]]) {
    const t = await tower(), p = t.g.s.players[0], away = () => ({ yaw: toward(p, spot(9, 0, 0)) + Math.PI });
    t.put(p, spot(1, -3.3, turns || stays ? 60 : 78));
    p.position[1] = t.g.world.groundHeight(p.position[0], p.position[2], levels[0]);
    t.wait(5, away);
    assert.notEqual(t.act(), 'look');
    t.wait(turns ? 0.5 : 7, turns ? () => ({ yaw: away().yaw + Math.PI }) : away);
    assert.equal(t.act() === 'look', turns || stays, t.act());
  }
});

test('whoever is sent running keeps running, however loud it gets', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0], a = g.s.army;
  t.wait(1);
  g.s.counters['guard/found'] = g.s.time;
  t.wait(0.2);
  const [x, , z] = spot(1, -3, 34);
  t.put(p, [x, g.world.groundHeight(x, z, -32), z]);
  for (let k = 0; k < 30 * 12; k++) {
    t.step();
    if (k % 45 === 0) g.runtime.run([{ blast: spot(1, 10, 60), radius: 1, damage: 0 }]);
  }
  for (const group of ['front', 'ranks']) {
    const code = a.groups.indexOf(group), poses: Record<number, number> = {};
    for (let i = 0; i < a.view.count; i++) if (a.group[i] === code && a.hp[i] > 0) poses[a.view.pose[i]] = (poses[a.view.pose[i]] ?? 0) + 1;
    assert.deepEqual(Object.keys(poses), ['7'], group + ' ' + JSON.stringify(poses));
  }
});

test('nobody of theirs is left standing on a table', built, async () => {
  for (const seed of [1, 2, 3, 13]) {
    const { g, wait } = await tower(2, seed), a = g.s.army, v = a.view, code = a.groups.indexOf('feast');
    wait(1);
    let feast = 0;
    for (let i = 0; i < v.count; i++) if (a.group[i] === code && a.hp[i] > 0) {
      feast++;
      assert.ok(v.y[i] - levels[storey(v.y[i]) - 1] < 0.4, `seed ${seed}: ${(v.y[i] - levels[storey(v.y[i]) - 1]).toFixed(2)} m up`);
    }
    assert.ok(feast > 3);
  }
});

test('nobody is shut in at the foot of the tower beside the entrance', built, async () => {
  const t = await tower(), p = t.g.s.players[0], [x, , z] = spot(1, 8.2, 21.6);
  t.put(p, [x, -33.9, z]);
  t.wait(0.3);
  assert.ok(walk(t, [spot(1, 12, 25), spot(1, 16, 34)], 8), 'he got to ' + inTower(p.position[0], p.position[2]).map((v) => v.toFixed(1)));
});

/** The crown is down and nobody has to be waited for: the moment comes as soon as they are all in the room on eight. */
function crownless({ g }: Tower) {
  for (const id of ['throw/0', 'fell/0', 'fell/1', 'fell/2']) g.s.counters[id] = g.s.time;
}
/** Until the half has come down. */
async function leaned(t: Tower) {
  crownless(t);
  t.g.s.players.forEach((p, i) => t.put(p, spot(8, 3 + i, 3)));
  for (let k = 0; k < 30 * 70 && t.g.s.counters['lean/rest'] === undefined; k++) t.step();
  assert.ok(t.g.s.counters['lean/rest'] !== undefined, 'it is over');
}

test('the half that leans takes everybody along, and nobody down with it', built, async () => {
  const t = await tower(4), { g } = t, [runs, stands, late, short] = g.s.players;
  crownless(t);
  // One will run for it, one does nothing at all, one has put the thing down on nine, and one jumps too short.
  t.put(runs, spot(8, -8, 3));
  t.put(stands, spot(8, -9, 5));
  t.put(late, spot(9, 5, -11));
  t.put(short, spot(8, -5, 9));
  t.step();
  const piece = () => g.runtime.piece('half'), hauled = new Set<number>(), slid = new Set<number>();
  let over = 0, hung = false, stairs = false;
  for (let k = 0; k < 30 * 80 && g.s.counters['lean/rest'] === undefined; k++) {
    if (k % 15 === 0) g.s.army.hp.fill(0);
    const from = g.s.players.map((p) => [...p.position] as Vec3), age = piece();
    const events = t.step((p) => {
      // One of them goes up to the boards, and that begins it.
      if (p === runs && !age && inTower(p.position[0], p.position[2])[0] < -5.5) return { yaw: toward(p, spot(8, -4, 3)), walk: 1 };
      const goal = spot(8, 5, p === short ? 9 : 3), dash = { yaw: toward(p, goal), walk: 1, buttons: Button.sprint };
      if (p === runs && age > 11.3 && !over) return { ...dash, buttons: Button.sprint | (age > 13 && inTower(p.position[0], p.position[2])[0] > -4 && k % 8 < 2 ? Button.jump : 0) };
      // Walks off the edge without a jump.
      if (p === short && age > 9 && age < 18 && !hung) return dash;
      return {};
    });
    if (g.s.players.some((p) => p.stunt?.kind === 'skid')) g.s.players.forEach((p) => p.stunt?.kind === 'skid' && slid.add(p.id));
    hung ||= short.stunt?.kind === 'hang' || short.stunt?.kind === 'held';
    g.s.players.forEach((p, i) => { if (Math.hypot(...p.position.map((v, n) => v - from[i][n])) > 2.5) hauled.add(p.id); });
    if (!over && age > 11 && !riding(g, runs) && floorOf(runs) === 8 && !runs.stunt && inTower(runs.position[0], runs.position[2])[0] > -1) over = age;
    if (age > 20) for (const p of g.s.players) assert.ok(!riding(g, p), `player ${p.id} goes down with it`);
    if (age === 0) stairs ||= g.s.players.some((p) => floorOf(p) < 8);
    assert.ok(!events.some((e) => e.type === 'mission' && e.phase === 'restore'));
  }
  assert.ok(!stairs, 'no way past it before');
  assert.ok(over > 11 && over < 19.2, 'he got across on his own legs, at ' + over.toFixed(1));
  assert.ok(!hauled.has(runs.id) && hauled.has(stands.id) && hauled.has(late.id), 'hauled: ' + [...hauled]);
  assert.ok(slid.has(stands.id), 'who does nothing slides');
  assert.ok(hung || floorOf(short) >= 7, 'whoever walks off without a jump hangs from the lip or lands one floor down, he is on ' + floorOf(short));
  for (const p of g.s.players) assert.ok(p.health > 0 && p.stance !== 'downed' && floorOf(p) >= 6, `player ${p.id}: ${p.health} on ${floorOf(p)}`);
  assert.ok(g.world.course!.state.gone.includes(g.world.course!.piece('half')));
});

test('wherever somebody hangs from the torn edge, there is room to be pulled up', built, async () => {
  const t = await tower(1), { g } = t, tight: string[] = [];
  await leaned(t);
  for (const e of course.edges!.filter((e) => LIPS.includes(e.id))) {
    const length = Math.hypot(e.b[0] - e.a[0], e.b[2] - e.a[2]), [ox, oz] = e.out;
    for (let u = 0.2; u <= length - 0.15; u += 0.1) {
      const k = u / length, x = e.a[0] + (e.b[0] - e.a[0]) * k - 0.5 * ox, z = e.a[2] + (e.b[2] - e.a[2]) * k - 0.5 * oz, y = e.a[1] + 0.02;
      if (g.world.blocked(x, y, z, 0.31, 1.29) || [0, 0.1].every((d) => Math.abs(g.world.groundHeight(x + d, z + d, y + 0.4) - y) > 0.3)) tight.push(`${e.id} ${inTower(x, z).map((v) => v.toFixed(1))}`);
    }
  }
  assert.deepEqual(tight, []);
});

test('from the roof to nine and back without either of the stairs', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0];
  g.s.army.hp.fill(0);
  for (const { level, foot, height, to: [dx, dy] } of holes) {
    const [x, y] = inTower(foot[0], foot[2]), on = spot(level, x + 6 * dx, y + 6 * dy);
    t.put(p, spot(level, x - 1.8 * dx, y - 1.8 * dy));
    // He climbs the way he came, and steps off ahead.
    for (let k = 0; k < 30 * 9 && p.position[1] < foot[1] + height - 0.3; k++) t.step(() => ({ yaw: toward(p, p.motion?.action === 'ladder' ? on : foot), walk: 1 }));
    t.wait(1, () => ({ yaw: toward(p, on), walk: 0.6 }));
    assert.equal(floorOf(p), level + 1, `up from ${level}: ${p.position[1].toFixed(1)} at ${inTower(p.position[0], p.position[2]).map((v) => v.toFixed(1))}`);
    // And down through the hole, which nobody is hurt by.
    t.put(p, spot(level + 1, x - 1.4 * dx, y - 1.4 * dy, 0.1));
    t.wait(2);
    assert.equal(floorOf(p), level);
    assert.equal(p.health, 100);
  }
});

test('the beam along the edge of the roof stops feet and bullets', built, async (t) => {
  const { g } = await tower(), w = g.world;
  // A city that was compiled before the beam had a body has 1842 panels in the tower.
  if (w.boxes.filter((b, i) => b.b === building && b.owner === i).length < 1906) return t.skip('the tower has to be compiled again: hero.ts build jc-kellam');
  for (const [x, y, dx, dy] of [[-6.3, 14.9, 0, 1], [-10, -18.5, 0, -1], [13.7, 3, 1, 0], [-19.7, -5, -1, 0]]) {
    const from = spot(12, x, y, 0.6), to = spot(12, x + dx, y + dy, 0.6);
    assert.ok(w.ray(...from, to[0] - from[0], 0, to[2] - from[2], 2) >= 0, `a shot through the edge at ${x}, ${y}`);
    const on = spot(12, x + 0.83 * dx, y + 0.83 * dy);
    assert.ok(Math.abs(w.groundHeight(on[0], on[2], on[1] + 1.1) - on[1] - 0.92) < 0.03, `a cup stands on it at ${x}, ${y}`);
  }
});

test('there is a way up onto everything that stands on the roof', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0];
  g.s.army.hp.fill(0);
  for (const { id, foot, height, to: [dx, dy] } of lookouts) {
    const [x, y] = inTower(foot[0], foot[2]), on = spot(12, x + 6 * dx, y + 6 * dy);
    t.put(p, spot(12, x - 1.2 * dx, y - 1.2 * dy));
    for (let k = 0; k < 30 * 6 && p.position[1] < foot[1] + height - 0.3; k++) t.step(() => ({ yaw: toward(p, on), walk: 1 }));
    t.wait(0.7, () => ({ yaw: toward(p, on), walk: 0.6 }));
    assert.ok(p.position[1] > foot[1] + height - 0.35, `${id}: ${(p.position[1] - foot[1]).toFixed(2)} of ${height}`);
  }
});

test('the nets carry somebody down from eight, and he counts as out', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0];
  await leaned(t);
  t.put(p, spot(8, 8.6, 6.8));
  t.wait(0.3);
  const yaw = toward(p, spot(8, 20, 6.8));
  for (let k = 0; k < 30 * 20 && !(floorOf(p) === 3 && !p.stunt); k++) t.step(() => ({ yaw, walk: 1 }));
  assert.equal(floorOf(p), 3, 'he is at ' + inTower(p.position[0], p.position[2]) + ' ' + p.position[1]);
  assert.ok(p.health > 0);
  t.wait(1);
  assert.equal(t.act(), 'out');
});

/** Takes a roll on five and hangs it from this window, with nothing but the use button. */
function hang(t: Tower, side: Side, level: number) {
  const { g } = t, p = g.s.players[0], use = () => ({ buttons: Button.use });
  t.put(p, spot(5, 1.4, 2.2));
  t.wait(0.4);
  t.wait(1, use);
  assert.ok(t.heard.includes('cloth/taken'), 'he has a roll');
  const options = WINDOWS.filter((w) => w.side === side && w.level === level), w = options[Math.floor(options.length / 2)];
  const inside: Vec3 = side === 'front' ? spot(level, w.x, 10.6) : spot(level, 9.4, w.y);
  t.put(p, inside);
  t.wait(0.4);
  t.wait(1.6, use);
  assert.ok(t.heard.includes('cloth/' + side), 'it hangs over ' + side);
  t.put(p, spot(level, -8, 2));
}
const groups: Record<Side, string> = { front: 'front', nets: 'climbers', bridge: 'bridge' };
for (const [side, level] of [['front', 6], ['nets', 5], ['bridge', 4]] as const)
  test('red over the ' + side, built, async () => {
    const t = await tower(), { g } = t;
    t.put(g.s.players[0], spot(5, -8, 2));
    // Long enough for somebody to be on the nets.
    t.wait(side === 'nets' ? 9 : 1);
    const before = t.men(groups[side]);
    assert.ok(before > 0, 'somebody is there');
    hang(t, side, level);
    const hung = g.s.counters['cloth/hung'];
    t.wait(10);
    assert.ok(t.heard.includes('cloth/took/' + side));
    const at = ['horn', 'l0', 'l1', 'l2'].map((k) => (g.s.counters['cloth/' + k] - hung) / 30);
    [1.5, 5, 6, 7].forEach((s, i) => assert.ok(Math.abs(at[i] - s) < 0.1, 'stone at ' + at));
    assert.equal(t.men(groups[side]), 0, 'nobody of them stays');
    assert.ok(g.s.players[0].health > 0);
    if (side === 'nets') {
      t.wait(30);
      assert.equal(t.men('climbers'), 0, 'nobody climbs any more');
    }
    if (side === 'front') assert.ok(g.runtime.piece('heap') > 0, 'rubble where the canopy was');
  });

test('whoever runs straight on after the opening is stopped by the railing', built, async () => {
  const t = await tower(), p = t.g.s.players[0];
  t.wait(8, () => ({ yaw: M.yaw, walk: 1, buttons: Button.sprint }));
  assert.ok(p.health > 0 && floorOf(p) === 12, p.stance + ' on ' + floorOf(p));
});

test('a fall from the roof kills, but not somebody nothing can hurt, and no act begins with a dead man', built, async () => {
  for (const health of [100, 1e9]) {
    const t = await tower(), { g } = t, p = g.s.players[0];
    t.wait(0.5);
    p.health = health;
    t.put(p, spot(12, -3, 20));
    let restarts = 0, last = g.s.time, dead = false;
    for (let k = 0; k < 30 * 12; k++) {
      t.step(undefined, false);
      if (g.s.time < last) restarts++;
      last = g.s.time;
      dead ||= p.stance === 'dead' || p.stance === 'downed';
      assert.ok(!(g.s.players[0].stance === 'dead' && g.s.players[0].health > 0), 'dead with health left');
    }
    assert.equal(dead, health === 100);
    assert.ok(restarts <= 1, restarts + ' restarts');
  }
});

test('whoever stands still gets a stone beside him, and nothing worse', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0];
  g.s.army.hp.fill(0);
  t.put(p, spot(9, 6, 3));
  for (let k = 0; k < 30 * 43; k++) {
    t.step(undefined, false);
    if (k % 30 === 0) g.s.army.hp.fill(0);
  }
  assert.ok(t.heard.includes('stone/beside'));
  assert.equal(p.health, 100);
});

test('nobody fights in the hospital until a player does', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0], a = g.s.army;
  // Everybody else is out of it.
  t.put(p, spot(3, -9, 2));
  const beds = () => { let up = 0; for (let i = 0; i < a.view.count; i++) if (a.groups[a.group[i]] === 'wounded' && a.hp[i] > 0 && !a.view.pose[i]) up++; return up; };
  t.wait(15);
  assert.equal(beds(), 0);
  t.wait(0.5, () => ({ buttons: Button.fire }));
  t.wait(1);
  assert.ok(t.heard.includes('ward/shot'));
  assert.ok(beds() > 0 && beds() <= 2, beds() + ' got up');
});

test('no camera of the two scenes stands in a wall or looks at one right in front of it', built, async () => {
  const { above, down } = await import('../../src/client/stage/film/scenes/top-down.ts'), { g } = await tower(), w = g.world;
  for (const scene of [above, down]) {
    const { origin, yaw } = scene.place as { origin: Vec3; yaw: number }, c = Math.cos(yaw), s = Math.sin(yaw);
    const out = ([x, y, z]: Vec3): Vec3 => [origin[0] + x * c + z * s, origin[1] + y, origin[2] - x * s + z * c];
    assert.ok(scene.shots.length > 0);
    scene.shots.forEach((shot, i) => {
      for (const k of [0, shot.eye.length - 1]) {
        const eye = out(shot.eye[k][1] as Vec3), look = out(shot.look[Math.min(k, shot.look.length - 1)][1] as Vec3), d = look.map((v, j) => v - eye[j]), far = Math.hypot(...d), [x, y, z] = d.map((v) => v / far);
        assert.ok(eye[1] > w.groundHeight(eye[0], eye[2], eye[1] + 0.2) + 0.15, `shot ${i} above the floor`);
        const free = w.ray(...eye, x, y, z, far) < 0 ? far : w.distance;
        assert.ok(free > Math.min(far, 1.5) - 0.05, `shot ${i} sees ${free.toFixed(1)} m`);
      }
    });
  }
});
