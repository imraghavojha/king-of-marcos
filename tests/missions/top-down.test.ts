import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import mission from '../../content/missions/09-top-down/index.ts';
import { LIPS } from '../../content/missions/09-top-down/lean.ts';
import { CAKE, CANDLES, CHAIR, COPIER, MESS, PANE, PHONE, PLUMB, SWEEPS, plays, sweeps, things } from '../../content/missions/09-top-down/life.ts';
import { LOADING } from '../../content/missions/09-top-down/shaft.ts';
import { stages } from '../../content/missions/09-top-down/stages.ts';
import { areas, AWAY, building, clearance, course, floorOf, HALF, holes, inTower, levels, lookouts, OPEN, spot, storey, WINDOWS, type Side } from '../../content/missions/09-top-down/places.ts';
import { toLocal } from '../../src/shared/course.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { ANIMS } from '../../src/shared/constants.ts';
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
  assert.deepEqual(M.acts!.map((a) => a.id), ['roof', 'knocking', 'door', 'down', 'lean', 'cloth', 'lift', 'ward', 'saws', 'last', 'drive', 'out', 'look']);
  for (const a of M.acts!) assert.ok(!a.goal || a.goal.split(' ').length <= 4, a.goal);
  assert.equal(M.clock, undefined);
});

test('what is open from the start is where the mission thinks it is', built, async () => {
  const { g } = await tower(), base = g.world.panelBase(building)!;
  const kinds = OPEN.map((id) => { const { panel } = g.world.boxes[base + id]; return panel.kind + storey(panel.center[1] - panel.half[1]); });
  assert.deepEqual(kinds, ['window1', 'wall4', 'window4', 'wall6', 'window6', 'floor6', 'floor7', 'floor10', 'floor11', 'roof12', 'floor10', 'floor11', 'roof12', 'partition1', 'partition1', 'partition1', 'floor5', 'floor4', 'floor3']);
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
    for (let k = 0; k < 30 * 1080 && t.act() !== 'end'; k++) {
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
      if (k % 24) continue;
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
    // In the act that sends people out. Before it a whole army stands in front of the door, and holds.
    t.wait(1);
    g.runtime.act({ goto: 'out' } as never);
    t.step();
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
  g.runtime.act({ goto: 'out' } as never);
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
  // And the man behind the door on nine has had his time.
  g.s.counters['guard/found'] = g.s.time - 1500;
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

test('nobody misses the moment: not for a fight, not for the stairs, and not through a window', built, async () => {
  const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../../tools/lab/level.ts');
  const quit: Record<string, (k: number) => Vec3 | null> = {
    // He stays by the desks at the far end and never looks at the boards.
    'stands apart': () => null,
    // Up again to nine, and then out of the window on the hill side, down to the van.
    'goes back up': (k) => (k === 30 * 6 ? spot(9, 7.7, -4.9) : null),
    'falls out': (k) => (k === 30 * 6 ? spot(9, 7.7, -4.9) : k === 30 * 14 ? [93, M.areas!.van.center[1], 28] : null),
    'runs down': (k) => (k === 30 * 6 ? spot(5, 2, 2) : null),
    // Off again after half a second, every time.
    'runs off': (k) => (k % 15 === 0 ? spot(8, 5, -4) : null),
  };
  for (const [who, moves] of Object.entries(quit)) {
    const session = new Session({ mission: M.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: 'lean' } as never, (await levelFor(M.id))() as never), { game: g } = session, p = g.s.players[0], n = g.s.counters, still = { seq: 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 };
    session.do({ do: 'god', on: true });
    let k = 0, acts = new Set<string>(), close = 0;
    for (; k < 30 * 75 && n['lean/go'] === undefined; k++) {
      const to = moves(k);
      if (to) (p.position = [...to]), (p.velocity = [0, 0, 0]), delete n['air/' + p.id];
      session.step([still as never], [0, 0] as never);
      acts.add(M.acts![g.s.step]?.id ?? 'end');
      // The house holds its breath: nobody new comes at him down the stairs, or up them.
      const { army: a } = g.s, v = a.view;
      if (k > 30 * 3) for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && Math.abs(v.y[i] - p.position[1]) < 2 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 12 && clearance(v.x[i], v.z[i]) <= 0) close++;
    }
    assert.ok(n['lean/go'] !== undefined, who + ': it never began, he is at ' + p.position.map(Math.round));
    assert.deepEqual([...acts], ['lean'], who + ' has not left the act before');
    assert.ok(storey(p.position[1]) === 8, who + ' is up there when it begins');
    assert.ok(close < 90, who + ': men came at him for ' + close + ' steps');
  }
});

test('whoever begins again above eight does not stand about there, and nothing on five calls him out of a window', built, async () => {
  const t = await later('down', spot(8, -8, 5)), { n, until, quiet, g } = t, rolls = () => g.s.props.filter((q) => q.id.startsWith('roll') && q.active).length;
  quiet();
  delete n['fell/2'];
  delete n['lean/skip'];
  t.wait(1);
  assert.equal(rolls(), 0, 'from eight nobody gets at the cloth on five');
  assert.ok(until(() => n['lean/go'] !== undefined || t.act() === 'lean', 15), 'it does not wait half a minute for the crown');
  const u = await later('cloth', spot(5, -3, 8));
  u.quiet();
  u.wait(1);
  assert.equal(u.g.s.props.filter((q) => q.id.startsWith('roll') && q.active).length, 3);
});

test('a stage takes nothing from the house next door, however old the tower in the city is', built, async () => {
  const { drop } = await import('../../content/missions/09-top-down/tower.ts');
  const t = await tower(), { g } = t, w = g.world, base = w.panelBase(building)!, count = w.boxes.filter((q) => q.b === building).length, next = Array.from({ length: 80 }, (_, k) => count + k), up = () => next.filter((id) => w.hp[base + id] > 0).length;
  t.step();
  const was = up();
  assert.ok(was > 20, 'there is a house behind the last number');
  drop(g.runtime as never, next);
  assert.equal(up(), was);
});

test('two of theirs in one place: one steps aside, whoever he is', built, async () => {
  const t = await later('lift', spot(5, -9, 9)), { g } = t, a = g.s.army, v = a.view, at = spot(5, 4, 3);
  t.quiet();
  g.runtime.act({ spawn: { unit: 'levy', at, group: 'pairs', fixed: true, pose: 'spectate' } } as never);
  g.runtime.act({ spawn: { unit: 'levy', at, group: 'pairs', fixed: true, pose: 'spectate' } } as never);
  t.step();
  const code = a.groups.indexOf('pairs'), two = Array.from({ length: v.count }, (_, i) => i).filter((i) => a.group[i] === code && a.hp[i] > 0), gap = () => Math.hypot(v.x[two[0]] - v.x[two[1]], v.z[two[0]] - v.z[two[1]]);
  assert.equal(two.length, 2);
  for (const axis of [v.x, v.z]) axis[two[1]] = axis[two[0]];
  t.wait(3);
  assert.ok(gap() > 0.4, 'they are ' + gap().toFixed(2) + ' m apart');
});

test('the man behind the door does not wait for ever', built, async () => {
  const t = await later('knocking', spot(9, -5.4, -8.7)), { has } = t;
  assert.ok(t.until(() => has('door/heard'), 5), 'somebody hears him');
  t.put(t.p, spot(9, 4, 9));
  assert.ok(t.until(() => has('door/open'), 125, () => (t.g.s.time % 15 || t.quiet(), {})), 'he puts his shoulder to it');
  assert.ok(t.until(() => t.n['guard/found'] !== undefined, 5) || t.act() === 'door');
});

test('wherever somebody hangs from the torn edge, there is room to be pulled up', built, async () => {
  const t = await tower(1), { g } = t, tight: string[] = [];
  await leaned(t);
  for (const e of course.edges!.filter((e) => LIPS.includes(e.id))) {
    const length = Math.hypot(e.b[0] - e.a[0], e.b[2] - e.a[2]), [ox, oz] = e.out;
    const at = (u: number, d: number): Vec3 => { const k = u / length; return [e.a[0] + (e.b[0] - e.a[0]) * k - d * ox, e.a[1] + 0.02, e.a[2] + (e.b[2] - e.a[2]) * k - d * oz]; };
    const free: number[] = [];
    for (let u = 0.25; u <= length - 0.25; u += 0.05) if (!g.world.blocked(...at(u, 0.5), 0.31, 1.29)) free.push(u);
    // The engine leads him along to the nearest free place. That has to be near, and has to have a floor.
    for (let u = 0; u <= length; u += 0.1) {
      const to = free.reduce((a, b) => (Math.abs(b - u) < Math.abs(a - u) ? b : a), Infinity), [x, y, z] = at(to, 0.5);
      if (Math.abs(to - u) > 1.6 || [0, 0.1].every((d) => Math.abs(g.world.groundHeight(x + d, z + d, y + 0.4) - y) > 0.3)) tight.push(`${e.id} ${u.toFixed(1)} to ${to.toFixed(1)}`);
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

test('the nets carry somebody down from eight, and into the hospital', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0];
  await leaned(t);
  t.put(p, spot(8, 8.6, 6.8));
  t.wait(0.3);
  const yaw = toward(p, spot(8, 20, 6.8));
  for (let k = 0; k < 30 * 20 && !(floorOf(p) === 3 && !p.stunt); k++) t.step(() => ({ yaw, walk: 1 }));
  assert.equal(floorOf(p), 3, 'he is at ' + inTower(p.position[0], p.position[2]) + ' ' + p.position[1]);
  assert.ok(p.health > 0);
  t.wait(20);
  assert.equal(t.act(), 'ward');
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
  g.runtime.act({ goto: 'ward' } as never);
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

// ---- Ten small things that go on whether anybody comes or not (docs/LIFE.md)
const doorstep: Record<string, [number, number, number]> = { boots: [11, 7, 2], phone: [8, -8, -10], copier: [5, 7, 2], listener: [3, 7, 2], bowl: [2, 7, 2] };
/** Somebody one floor above it, who sees nothing of it, and the moment on eight is over if it lies below. */
async function above(id: string) {
  const t = await tower(1, 5), { g } = t, p = g.s.players[0], [level, x, y] = doorstep[id], play = plays.find((q) => q.id === id)!;
  if (level < 9) g.s.counters['lean/skip'] = g.s.time;
  const stay = (seconds: number) => { for (let k = 0; k < seconds * 30; k++) { if (k % 20 === 0) t.put(p, spot(level, x, y)); t.step(); } };
  const a = g.s.army, v = a.view, n = g.s.counters;
  const slot = (k = 0) => { const code = a.groups.indexOf(`life/${id}/${k}`); for (let i = 0; i < v.count; i++) if (code >= 0 && a.group[i] === code && a.hp[i] > 0) return i; return -1; };
  const until = (what: () => boolean, seconds = 60) => { for (let k = 0; k < seconds * 30 && !what(); k++) { if (k % 20 === 0) t.put(p, spot(level, x, y)); t.step(); } return what(); };
  const use = (at: Vec3) => { t.put(p, at); t.wait(0.3); t.wait(1.4, () => ({ buttons: Button.use })); };
  const at = (k = 0) => inTower(v.x[slot(k)], v.z[slot(k)]);
  return { ...t, p, play, stay, slot, until, use, at, n, a, v };
}
const far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

for (const { id, level, men, loop } of plays)
  test('life, nobody there: ' + id + ' goes round by itself, on the floor and through nothing', built, async () => {
    const t = await above(id), { g, v } = t, cues = loop.flatMap((s) => s.cue ?? []);
    let far = 0, off = 0, awake = 0, last: number[] | undefined;
    for (let k = 0; k < 30 * 75; k++) {
      if (k % 20 === 0) t.put(t.p, spot(...doorstep[id]));
      t.step();
      men.forEach((_, m) => {
        const i = t.slot(m);
        if (i < 0) return;
        if (!v.pose[i]) awake++;
        const h = Math.abs(g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.9) - v.y[i]);
        // Climbing on or off something takes a moment.
        off = h > 0.2 ? off + 1 : 0;
        assert.ok(off < 40, `${id}: ${h.toFixed(2)} m off the floor at ${inTower(v.x[i], v.z[i])}`);
        if (m) return;
        if (last) far = Math.max(far, Math.hypot(v.x[i] - last[0], v.z[i] - last[1]));
        last = [v.x[i], v.z[i]];
      });
    }
    assert.ok(t.n[`life/${id}/round`] >= 1, 'it comes round');
    assert.equal(awake, 0, 'and nobody of them looks for a fight');
    assert.ok(far < 0.06, 'no man jumps');
    for (const c of cues) assert.ok(t.heard.includes(c), c);
    assert.equal(storey(v.y[t.slot()]), level);
  });

test('life on ten: caught in somebody else\'s boots he puts them down, and is gone', built, async () => {
  for (const worn of [false, true]) {
    const t = await above('boots');
    assert.ok(t.until(() => t.n['life/boots/step'] === (worn ? 5 : 2)));
    const [x, y] = t.at();
    t.put(t.p, spot(10, x - 1.5, y));
    t.wait(1);
    assert.ok(t.heard.includes(worn ? 'boots/dropped' : 'boots/caught'), t.heard.slice(-4).join());
    const pair = t.g.s.props.find((q) => q.id === 'pair')!;
    assert.ok(pair.active && Math.abs(pair.position[1] - levels[9]) < 0.1, 'the pair stands on the floor');
    t.wait(9);
    assert.equal(t.slot(), -1, 'he has taken the stairs');
  }
  // Spoiled from afar: the pair does not stay in the air.
  const t = await above('boots');
  assert.ok(t.until(() => t.n['life/boots/step'] === 4 && t.n['life/boots/t'] === 0));
  t.a.hp[t.slot()] = 0;
  t.stay(1);
  assert.ok(t.g.s.props.find((q) => q.id === 'pair')!.position[1] < levels[9] + 0.1);
});

test('life on ten and nine: the cake feeds everybody beside it once, the candle is lit, and the sweeper can be switched off', built, async () => {
  const t = await above('boots'), { g, p } = t, q = () => g.s.props.find((q) => q.id === 'sweeper')!;
  t.put(p, spot(10, CAKE[0], CAKE[1] - 1.1));
  t.wait(0.3);
  p.health = 40;
  t.step(() => ({ buttons: Button.use }), false);
  for (let k = 0; k < 10; k++) t.step(() => ({ buttons: Button.use }), false);
  assert.ok(t.heard.includes('cake/cut') && p.health >= 64 && p.health < 70, 'health ' + p.health);
  t.use(spot(9, CANDLES[0], CANDLES[1] + 1.1));
  assert.ok(t.heard.includes('candles/lit'));
  // It goes its rounds, over the floor and never into a wall, and turns away from feet.
  const lap = SWEEPS.reduce((sum, a, k) => sum + far(a, SWEEPS[(k + 1) % SWEEPS.length]), 0);
  for (let m = 0; m < lap; m += 0.25) {
    const [x, y] = sweeps(m), [X, Y, Z] = spot(9, x, y, 0.3);
    for (let i = 0; i < 8; i++) assert.ok(g.world.ray(X, Y, Z, Math.cos(i * 0.785), 0, Math.sin(i * 0.785), 0.17) < 0, `a wall at ${x.toFixed(1)}, ${y.toFixed(1)}`);
  }
  t.put(p, spot(9, 7, 7.2));
  const a = [...q().position];
  t.wait(4);
  assert.ok(q().active && Math.abs(Math.hypot(q().position[0] - a[0], q().position[2] - a[2]) - 2) < 0.6, 'half a metre a second');
  const [x, y] = inTower(q().position[0], q().position[2]);
  t.use(spot(9, x + 0.9, y));
  assert.ok(t.heard.includes('sweeper/off') && !q().active);
  const b = [...q().position];
  t.wait(2);
  assert.deepEqual([...q().position], b);
});

test('life on eight: whoever cuts the line has something heavy to throw', built, async () => {
  const t = await above('boots');
  t.use(spot(8, PLUMB[0], PLUMB[1] - 1));
  assert.ok(t.heard.includes('plumb/cut'));
  assert.ok(t.g.s.pickups.some((q) => Math.hypot(q.position[0] - spot(8, ...PLUMB)[0], q.position[2] - spot(8, ...PLUMB)[2]) < 1) || JSON.stringify(t.g.s.kit[0]).includes('brick'), 'the lead');
});

test('life on seven: it rings, and he shows you whom it is for; answered or shot, it is quiet', built, async () => {
  for (const how of ['use', 'shot'] as const) {
    const t = await above('phone'), stand = spot(7, PHONE[0] + 0.4, PHONE[1] + 1.4);
    t.stay(3);
    t.put(t.p, stand);
    t.wait(3);
    assert.ok(t.heard.includes('phone/yours'));
    assert.ok(t.v.pose[t.slot()] > 0, 'he does not fight over it');
    if (how === 'use') t.use(stand);
    else {
      t.g.runtime.activate(t.g.mission.props!.findIndex((q) => q.id === 'phoneShot'));
      t.wait(0.5);
    }
    assert.ok(t.g.s.used.includes(how === 'use' ? 'phone' : 'phoneShot'));
    const rings = () => t.heard.filter((s) => s === 'phone/rings').length, n = rings();
    t.wait(13);
    assert.equal(rings(), n, how);
    assert.ok(t.g.s.props.filter((q) => q.id.startsWith('phone')).every((q) => !q.active));
  }
});

test('life outside six: he passes in his lunch, or lets go when it gets loud, and is at the van in the end', built, async () => {
  for (const loud of [false, true]) {
    const t = await above('phone'), him = () => t.g.s.people.find((q) => q.id === 'cleaner')!;
    t.put(t.p, spot(7, 4, 3));
    t.wait(1);
    const h = him().position[1];
    assert.ok(h > levels[5] - 0.6 && h < levels[5] + 0.5, 'in front of six');
    const inside = spot(6, PANE[0], PANE[1] + 1.4);
    t.put(t.p, inside);
    if (loud) t.wait(0.4, () => ({ buttons: Button.fire }));
    else {
      t.put(t.p, inside);
      t.wait(1);
      for (let k = 0; k < 40 && !t.heard.includes('six/window'); k++) { t.put(t.p, inside); t.step(() => ({ buttons: k % 8 < 4 ? Button.use : 0 })); }
      assert.ok(t.g.s.used.includes('cleaner'));
    }
    assert.equal(t.heard.includes('six/lets-go'), loud);
    t.put(t.p, spot(6, 6, 6));
    t.wait(loud ? 9 : 24);
    // He stays a floor ahead of the one he has fed, and nobody sees much more of the one who has been shot at.
    assert.ok(him().position[1] < levels[loud ? 2 : 3] + 0.5, 'he is down at ' + him().position[1]);
  }
});

test('life on four: caught, they take the stairs; the button works for anybody, once', built, async () => {
  const t = await above('copier');
  assert.ok(t.until(() => t.heard.includes('copier/sheet/0')), 'they hang one up');
  assert.ok(t.until(() => t.n['life/copier/step'] === 2));
  t.stay(0.8);
  assert.ok(t.v.y[t.slot(0)] > levels[3] + 0.9, 'he sits on it');
  t.put(t.p, spot(4, COPIER.at[0], COPIER.at[1] - 2.4));
  t.wait(1);
  assert.ok(t.heard.includes('copier/caught'));
  const n = t.heard.filter((s) => s === 'copier/flash').length;
  t.use(spot(4, COPIER.at[0], COPIER.at[1] - 1.3));
  assert.equal(t.heard.filter((s) => s === 'copier/flash').length, n + 1);
  t.wait(9);
  assert.deepEqual([t.slot(0), t.slot(1)], [-1, -1]);
});

test('life on two: while he listens every saw stands still, and one sound sends all of them down', built, async () => {
  const t = await above('listener'), saws = () => { const code = t.a.groups.indexOf('saws'), list: number[] = []; for (let i = 0; i < t.v.count; i++) if (t.a.group[i] === code && t.a.hp[i] > 0) list.push(i); return list; };
  assert.ok(saws().length > 3);
  assert.ok(t.until(() => t.n['life/listener/step'] === 1));
  t.stay(1);
  assert.ok(saws().every((i) => t.v.anim[i] === 0), 'nobody saws');
  // Not a sound: whoever stands behind him is told so, and nothing happens.
  const [x, y] = t.at();
  t.put(t.p, spot(2, x, y - 2.6));
  t.wait(1);
  assert.ok(t.heard.includes('two/hush') && !t.heard.includes('two/runs'));
  t.wait(0.2, () => ({ buttons: Button.fire }));
  t.wait(1);
  assert.ok(t.heard.includes('two/runs'));
  t.wait(3);
  assert.ok(saws().every((i) => t.v.pose[i] === 7), 'all of them run');
});

test('life on one: the seventh bowl can be eaten, and six men take that badly', built, async () => {
  // Up here nobody has made an agreement with anybody.
  const t = await above('bowl'), mess = () => { const code = t.a.groups.indexOf('mess'); let up = 0; for (let i = 0; i < t.v.count; i++) if (t.a.group[i] === code && t.a.hp[i] > 0 && !t.v.pose[i]) up++; return up; };
  assert.ok(t.until(() => t.n['life/bowl/step'] === 2));
  t.stay(1);
  assert.equal(mess(), 0);
  t.n['ward/shot'] = t.g.s.time;
  t.g.runtime.act({ goto: 'out' } as never);
  t.put(t.p, spot(1, MESS.bowl[0] + 1.4, MESS.bowl[1] - 0.2));
  t.wait(0.4);
  assert.equal(t.v.anim[t.slot()], ANIMS.indexOf('cower'), 'he has a ladle, and ducks');
  t.use(spot(1, MESS.bowl[0] + 1.4, MESS.bowl[1] - 0.2));
  assert.ok(t.heard.includes('bowl/eaten'));
  t.wait(1);
  assert.ok(mess() >= 5, mess() + ' got up');
});

test('life: nothing on another floor can be used, and nothing at all while the tower splits', built, async () => {
  const t = await tower(), ids = things.map((q) => q.id), on = () => t.g.s.props.filter((q) => q.active && ids.includes(q.id)).map((q) => q.id).sort(), p = t.g.s.players[0];
  t.wait(1);
  assert.deepEqual(on(), []);
  for (const [level, x, y, there] of [[10, 5, 6.5, ['cake', 'pair']], [9, 7, 7.2, ['candles', 'sweeper']], [11, 5, 2, []]] as const) {
    t.put(p, spot(level, x, y));
    t.wait(0.5);
    assert.deepEqual(on(), there, 'on ' + level);
  }
  t.g.s.counters['lean/ready'] = t.g.s.time;
  t.put(p, spot(9, 7, 7.2));
  t.wait(0.5);
  assert.deepEqual(on(), []);
});

test('life on the roof: whoever climbs up to the chair finds what the watcher left', built, async () => {
  const { g } = await tower(), [X, Y, Z] = spot(12, CHAIR.at[0], CHAIR.at[1], CHAIR.up);
  assert.ok(Math.abs(g.world.groundHeight(X, Z, Y + 0.6) - Y) < 0.05);
  assert.ok(g.s.pickups.some((q) => Math.hypot(q.position[0] - X, q.position[2] - Z) < 1.2 && Math.abs(q.position[1] - Y) < 1), 'a rifle beside it');
});

// ---- The long way down: what is between the stairs
/** As if they had come this far. The floors above are down, and they stand where this act begins. */
async function later(act: string, at: Vec3, crew = 1, seed = 3) {
  const t = await tower(crew, seed), { g } = t, n = g.s.counters, order = M.acts!.map((a) => a.id), after = (id: string) => order.indexOf(act) >= order.indexOf(id);
  t.step();
  const done = ['throw/0', 'fell/0', 'fell/1', 'guard/found', 'guard/follows', 'fell/2', 'fell/3', 'lean/skip', 'said/broken'];
  if (after('ward')) done.push('fell/4', 'fell/5', 'cloth/done', 'stairs/gone', 'lift/go', 'lift/down');
  if (after('saws')) done.push('ward/asked', 'ward/lit', 'ward/crack', 'ward/moved');
  if (after('last')) done.push('two/seen', 'two/slack', 'two/leans', 'two/stands');
  if (after('knocking') && !after('down')) done.splice(3);
  for (const id of done) n[id] = g.s.time;
  if (after('lift')) (n['cloth/times'] = 2), (n['cloth/done'] = g.s.time);
  g.runtime.act({ goto: act } as never);
  g.s.players.forEach((p, i) => t.put(p, [at[0] + 0.7 * i, at[1], at[2]]));
  t.step();
  const p = g.s.players[0], hold = (q: Vec3, seconds: number, buttons: number = Button.use) => { t.put(p, q); t.wait(0.3); t.wait(seconds, (_, i) => (i ? {} : { buttons })); };
  const quiet = () => g.s.army.hp.fill(0), until = (what: () => boolean, seconds: number, drive?: Parameters<Tower['step']>[0]) => { for (let k = 0; k < seconds * 30 && !what(); k++) t.step(drive); return what(); };
  const has = (id: string) => t.heard.includes(id);
  return { ...t, n, p, hold, quiet, until, has };
}

test('the aerial slips in the middle of her sentence, and the next corner waits until somebody has held it', built, async () => {
  const t = await tower(1), { g } = t, p = g.s.players[0], n = g.s.counters, radio = spot(12, 4.9, 3.9), foot = spot(12, 1.1, -4.2);
  const at = (q: Vec3, seconds: number) => { for (let k = 0; k < seconds * 30; k++) { if (k % 15 === 0) g.s.army.hp.fill(0); if (flat(p.position, q) > 0.6) t.put(p, q); t.step(() => ({ buttons: Button.use })); } };
  t.wait(0.5);
  at(radio, 2.4);
  assert.ok(t.heard.includes('radio/on'));
  for (let k = 0; k < 30 * 40 && !t.heard.includes('mast/down'); k++) { if (k % 15 === 0) g.s.army.hp.fill(0); t.step(); }
  assert.ok(t.heard.includes('mast/down'), 'the stone takes it');
  const mast = M.props!.find((q) => q.id === 'mast')!.at as Vec3, up: Vec3 = [foot[0], g.world.groundHeight(foot[0], foot[2], mast[1] + 0.6), foot[2]];
  at(up, 6);
  assert.ok(t.heard.includes('mast/up'));
  at(radio, 1.6);
  assert.ok(t.heard.includes('radio/answer'));
  t.wait(6);
  assert.ok(t.heard.includes('mast/slips') && !t.heard.includes('mast/held'));
  assert.equal(n['fell/1'], undefined, 'nobody throws at the corner it stands on');
  at(up, 16);
  assert.ok(t.heard.includes('mast/held'));
  t.wait(6);
  assert.equal(t.act(), 'knocking');
});

test('the door on nine: with the bar, and ten goes on sleeping', built, async () => {
  const t = await later('knocking', spot(9, -5.4, -8.7)), { has } = t;
  assert.ok(t.until(() => has('door/heard'), 2));
  t.wait(0.2);
  assert.equal(t.act(), 'door');
  t.put(t.p, spot(10, 1.9, 3.6));
  t.wait(6);
  t.hold(spot(10, 1.9, 3.6), 1.4);
  assert.ok(has('bar/taken'));
  t.hold(spot(9, -5.2, -8.9), 6);
  assert.ok(has('door/open'), 'it gives');
  assert.ok(!has('ten/woken'), 'and nobody has woken up');
  t.put(t.p, spot(9, -5.2, -11.4));
  assert.ok(t.until(() => has('guard/found'), 3));
  assert.equal(t.act(), 'down');
  // His last round, and then he comes along.
  const seen = ['guard/pane', 'guard/handle', 'guard/book'];
  assert.ok(t.until(() => seen.every(has), 80), t.heard.filter((h) => h.startsWith('guard')).join());
  assert.ok(t.until(() => t.n['guard/follows'] !== undefined, 12));
});

test('the door on nine: through the wall, and ten is awake', built, async () => {
  const t = await later('knocking', spot(9, -5.4, -8.7)), { g, has } = t, { explode } = await import('../../src/sim/combat.ts');
  t.wait(1);
  const wall = g.world.boxes.find((q, i) => q.b === building && q.owner === i && q.panel.kind === 'partition' && Math.hypot(...inTower(q.panel.center[0], q.panel.center[2]).map((v, k) => v - [-5.42, -10.68][k])) < 0.5 && storey(q.panel.center[1] - q.panel.half[1] + 0.3) === 9)!;
  for (let k = 0; k < 6 && !has('door/open'); k++) { explode(g, [...wall.panel.center] as Vec3, 3, 'boulder', 600); t.wait(0.4); }
  assert.ok(has('door/open') && has('ten/woken'));
});

test('whoever drops to eight before he has been at the door finds the stairs on his side free', built, async () => {
  for (const [x, side] of [[4, 0], [-9, 1]] as const) {
    const t = await later('knocking', spot(8, x, 3)), { g } = t;
    for (let k = 0; k < 30 * 12; k++) { if (k % 15 === 0) t.quiet(); t.step(); }
    assert.ok(t.has('eight/desks/' + side), t.heard.filter((h) => h.startsWith('eight')).join());
    assert.equal(g.s.counters['lean/go'], undefined, 'and it waits for him');
  }
});

/** Down on the roof of the lift, with everybody on it. */
async function ride(crew: number) {
  const t = await later('lift', spot(5, -3, -3), crew);
  const { g } = t;
  // Those three things are only on once the stairs are gone, so everything as it is after the third stone.
  assert.ok(t.until(() => t.n['stairs/gone'] !== undefined, 8), 'the stairs go');
  for (const id of ['load0', 'load1']) if (!g.s.used.includes(id)) g.s.used.push(id);
  g.s.players.forEach((p, i) => t.put(p, spot(5, -3.6 + 0.45 * i, -3 + 0.2 * (i % 2), 0.06)));
  t.wait(0.5);
  g.s.used.push('brake');
  assert.ok(t.until(() => t.n['lift/go'] !== undefined, 12), 'it goes');
  return t;
}
test('the bales: one pulls them across the red floor, two are faster, and for whoever does neither the house does it', built, async () => {
  const took: number[] = [];
  for (const [crew, hands] of [[1, 1], [2, 2], [1, 0]]) {
    const t = await later('lift', spot(5, 4, 3), crew), { g, n, quiet } = t, shaft = spot(5, ...LOADING), ready = () => ['load0', 'load1'].every((id) => g.s.used.includes(id));
    assert.ok(t.until(() => n['stairs/gone'] !== undefined, 8));
    t.wait(0.2);
    const from = g.s.time, bales = ['load0', 'load1'].map((id) => g.s.props.find((q) => q.id === id)!);
    if (hands) for (const bale of bales) {
      g.s.players.forEach((p, i) => t.put(p, [bale.position[0] + (shaft[0] - bale.position[0]) * 0.13, bale.position[1], bale.position[2] + (shaft[2] - bale.position[2]) * 0.13 + 0.5 * i]));
      for (let k = 0; k < 30 * 9 && !g.s.used.includes(bale.id); k++) {
        if (k % 15 === 0) quiet();
        // Backwards, with one hand on it.
        t.step((p) => ({ yaw: Math.atan2(shaft[0] - p.position[0], shaft[2] - p.position[2]), walk: -1, buttons: Button.use }));
      }
      assert.ok(g.s.used.includes(bale.id), `${crew}: ${bale.id} is at ${inTower(bale.position[0], bale.position[2]).map(Math.round)}`);
    } else assert.ok(t.until(() => (g.s.time % 15 || quiet(), ready()), 45), 'the house lets them slide');
    took.push((g.s.time - from) / 30);
    assert.ok(ready());
  }
  assert.ok(took[1] < took[0] * 0.8 && took[2] > took[0] * 1.6 && took[2] < 36, 'seconds: ' + took.map((v) => v.toFixed(1)));
});
for (const [crew, helps] of [[1, true], [4, false]] as const)
  test(`the lift with ${crew}: it stops, it hangs, it goes on${helps ? ' as soon as somebody pushes' : ' by itself after a while'}, and nobody is hurt`, built, async () => {
    const t = await ride(crew), { g, has } = t;
    let worst = 100;
    const safe = (seconds: number, what: () => boolean) => { for (let k = 0; k < seconds * 30 && !what(); k++) { t.step(undefined, false); worst = Math.min(worst, ...g.s.players.map((p) => p.health)); } return what(); };
    assert.ok(safe(40, () => has('lift/jam')));
    for (const id of ['lift/stops', 'lift/chest', 'lift/looks', 'lift/knock']) assert.ok(has(id), id);
    const from = g.s.time;
    if (helps) { t.wait(2); g.s.used.push('hook'); }
    assert.ok(safe(60, () => has('lift/free')));
    assert.ok(helps ? g.s.time - from < 30 * 4 : g.s.time - from > 30 * 20, 'after ' + (g.s.time - from) / 30);
    assert.ok(safe(20, () => has('lift/down')));
    assert.ok(!has('lift/heard'));
    assert.equal(worst, 100, 'whoever keeps still is a sack of flour');
    for (const p of g.s.players) assert.equal(floorOf(p), 3);
    t.wait(13);
    assert.equal(t.act(), 'ward');
  });

test('the lift: a shot over their heads, and they let go of the brake', built, async () => {
  const t = await ride(1), { g, has } = t;
  assert.ok(t.until(() => has('lift/chest'), 30));
  t.wait(0.4, () => ({ buttons: Button.fire }));
  assert.ok(has('lift/heard'));
  assert.ok(t.until(() => has('lift/down'), 12));
  assert.ok(g.s.players[0].health > 0 && floorOf(g.s.players[0]) === 3);
});

test('the hospital: a lamp, three men, and nobody lifts them twice; what went astray before does not count', built, async () => {
  const t = await later('lift', spot(5, -9, 3)), { g, has, n } = t, a = g.s.army;
  g.runtime.act({ goto: 'ward' } as never);
  t.put(t.p, spot(3, 2.4, 2));
  t.step();
  // Hit by something that was still in the air.
  const code = a.groups.indexOf('wounded'), one = [...a.group].findIndex((q, i) => q === code && a.hp[i] > 0);
  a.hp[one] -= 1;
  t.wait(5);
  assert.ok(!has('ward/shot'), 'nobody holds that against them');
  assert.ok(n['ward/asked'] !== undefined, 'he asks');
  t.hold(spot(3, 2.6, 2.9), 15.5);
  assert.ok(has('ward/light') && has('ward/hit'));
  assert.ok(t.until(() => has('ward/crack'), 3));
  for (const k of [0, 1, 2]) {
    const h = g.s.people.find((q) => q.id === 'bed' + k)!;
    assert.equal(h.kind, 'wounded');
    const [x, y] = inTower(h.position[0], h.position[2]);
    t.hold(spot(3, x, y - 0.7), 2.4);
    assert.equal(h.mode, 'carry', 'he has number ' + k);
    t.put(t.p, spot(3, 1.4, 1.4));
    assert.ok(t.until(() => has('ward/bed/' + k), 3), 'he lies in the middle of the house');
  }
  assert.ok(t.until(() => t.act() === 'saws', 14), t.act());
  t.hold(spot(3, 1.2, 1.2), 2);
  assert.ok(!t.p.carrying, 'they have been carried once');
});

/** Three ropes. Slowly and one after the other, or not at all. */
test('the archive: whoever stays between the shelves cuts three ropes, and holds the beam', built, async () => {
  const t = await later('saws', spot(2, -9.4, 9)), { g, has } = t;
  t.wait(0.5);
  for (const [k, [x, y]] of ([[-9.4, 10], [5.4, 10.2], [-4.9, -9.6]] as const).entries()) {
    // The man with his ear on the column hears, and it is about hands here, not about eyes.
    g.s.counters['two/eye'] = 0;
    t.hold(spot(2, x + (k === 1 ? 0.8 : -0.4), y - (k === 2 ? -0.8 : 0.4)), 3.2);
    assert.ok(has('two/rope/' + k), 'rope ' + k);
  }
  assert.ok(!has('two/alarm'), 'nobody has seen anybody');
  assert.ok(t.until(() => has('two/leans'), 8));
  assert.ok(!t.heard.some((h) => h.startsWith('two/gives')), 'nothing has given way');
  t.hold(spot(2, 1.9, 5.7), 12.5);
  assert.ok(has('two/presses') && has('two/stands'));
  assert.ok(t.until(() => t.act() === 'last', 6), t.act());
});

test('the archive: loud, somebody outside pulls, and it still goes on', built, async () => {
  const t = await later('saws', spot(2, -1.4, 3)), { has } = t;
  t.wait(1);
  t.wait(0.5, () => ({ buttons: Button.fire }));
  assert.ok(t.until(() => has('two/alarm'), 4));
  assert.ok(t.until(() => has('two/gives/0') || has('two/gives/1') || has('two/gives/2'), 20));
  assert.ok(t.until(() => t.act() === 'last', 100), t.act());
  assert.ok(t.p.health > 0);
});

test('the archive: with nobody left at the windlass nothing is pulled', built, async () => {
  const t = await later('saws', spot(2, -1.4, 3)), { has, g } = t, a = g.s.army;
  t.wait(2);
  const code = a.groups.indexOf('windlass'), two = [...a.group].flatMap((q, i) => (q === code && a.hp[i] > 0 ? [i] : []));
  assert.equal(two.length, 2);
  for (const i of two) assert.ok(floorOf({ position: [a.view.x[i], a.view.y[i], a.view.z[i]] } as unknown as PlayerState) === 2, 'they stand on the canopy');
  t.wait(0.5, () => ({ buttons: Button.fire }));
  assert.ok(two.every((i) => a.view.pose[i] === 4), 'and have their backs to the house');
  for (const i of two) a.hp[i] = 0;
  assert.ok(t.until(() => has('two/leans'), 5));
  t.wait(20);
  assert.ok(!t.heard.some((h) => h.startsWith('two/gives')));
});

test('the last man: over the bridge between lowered crossbows, or not', built, async () => {
  for (const shoots of [false, true]) {
    // Whoever has him on his back has no hand free. It is the friend who raises his gun.
    const t = await later('last', spot(3, -1.2, 2), shoots ? 2 : 1), { g, has } = t;
    assert.ok(t.until(() => has('ward/empty'), 3));
    const h = g.s.people.find((q) => q.id === 'last')!, [x, y] = inTower(h.position[0], h.position[2]);
    t.hold(spot(3, x, y - 0.7), 2.4);
    assert.equal(h.mode, 'carry');
    t.put(t.p, spot(3, 18, -1));
    t.wait(1);
    assert.ok(has('bridge/lowers'));
    if (shoots) {
      t.wait(0.6, (_, i) => ({ buttons: i ? Button.fire : 0 }));
      assert.ok(t.until(() => has('pact/broken') || t.act() === 'out', 4));
      assert.ok(t.until(() => t.act() === 'out', 5), t.act());
      continue;
    }
    t.put(t.p, [areas.litter.center[0] + 1, areas.litter.center[1] + 0.2, areas.litter.center[2]]);
    assert.ok(t.until(() => has('last/home'), 3));
    assert.ok(t.until(() => t.act() === 'drive', 4), t.act());
  }
});

test('the drive: he looks in, they make room, and they are home; whoever gets out is driven after', built, async () => {
  const { person } = await import('../../tools/lab/person.ts'), { led } = await import('../../src/lab/adapter.ts');
  for (const leaves of [false, true]) {
    const t = await later('last', spot(3, 20, -1)), { g, has, n } = t;
    t.wait(0.5);
    n['last/home'] = g.s.time;
    const h = g.s.people.find((q) => q.id === 'last')!;
    h.position = [...areas.litter.center];
    t.put(t.p, [areas.van.center[0] + 3, areas.van.center[1], areas.van.center[2]]);
    const bot = person(g, 5, 0);
    let snap = g.tick().snapshot, worst = 100;
    for (let k = 0; k < 30 * 170 && !has('drive/home'); k++) {
      const out = leaves && has('drive/pass');
      // Out of it, and never in again. He goes along beside it.
      const v = g.s.vehicles.find((q) => q.kind === 'suburban')!;
      if (out && t.p.vehicle !== null) { v.occupants.splice(0); t.p.vehicle = null; }
      if (out && k % 20 === 0) t.put(t.p, [v.position[0] + 5, g.world.groundHeight(v.position[0] + 5, v.position[2], v.position[1] + 1), v.position[2]]);
      g.input(1, out ? { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 } : { ...bot.play(led(g, snap)), seq: g.s.time + 1 });
      const r = g.tick();
      snap = r.snapshot;
      for (const e of r.events) if (e.type === 'mission' && e.phase) t.heard.push(String((e as { signal?: string }).signal ?? e.phase));
      worst = Math.min(worst, t.p.health);
    }
    const drive = t.heard.filter((q) => q.startsWith('drive')).join();
    for (const id of ['drive/halt', 'drive/stood', 'drive/looks', 'drive/pass', 'drive/home']) assert.ok(has(id), id + ' of ' + drive);
    assert.equal(has('drive/lena'), leaves, drive);
    if (!leaves) for (const id of ['drive/throw', 'drive/kin', 'drive/found', 'drive/through']) assert.ok(has(id), id + ' of ' + drive);
    assert.ok(worst > 60, 'nobody shoots at them: ' + worst);
    assert.ok(t.until(() => t.act() === 'look', 8), t.act());
  }
});
