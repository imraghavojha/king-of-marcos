// Two who should hold each other really stand together. For a while two pairs in mission 6 embraced the air, metres apart, and no test knew.
import { LENA, VAN } from '../../content/missions/09-top-down/places.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { Frame, type Note, type Score } from '../../src/client/stage/score.ts';
import { along, forget } from '../../src/client/stage/meet.ts';
import { homeCourt } from '../../src/client/stage/missions/06.ts';
import { performance } from '../../src/client/stage/missions/08.ts';
import { topDown } from '../../src/client/stage/missions/09.ts';
import { tollRoad } from '../../src/client/stage/missions/02.ts';
import home from '../../content/missions/06-home-court/index.ts';
import show from '../../content/missions/08-command-performance/index.ts';
import tower from '../../content/missions/09-top-down/index.ts';
import toll from '../../content/missions/02-toll-road/index.ts';
import { areas as court } from '../../content/missions/06-home-court/places.ts';
import { PAIR } from '../../content/missions/06-home-court/life.ts';

type People = Record<string, Vec3>;
const flat = (a: Note, b: Note) => Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]);
const none = { count: 0, x: [], y: [], z: [], yaw: [], id: [], unit: [], anim: [], pose: [], phase: [] };
/** One picture: these people where the simulation has them, and then the score of the mission. */
function draw(m: Mission, score: Score, act: string, t: number, start: number, cues: Record<string, number>, people: People, vehicles: unknown[] = [], holdDoor?: Frame['holdDoor']) {
  const s = { tick: Math.round(t * 30), players: [{ id: 0, position: Object.values(people)[0], health: 100 }], soldiers: none, vehicles, props: [], pickups: [], people: Object.entries(people).map(([id, position]) => ({ id, position, mode: 'wait', kind: 'neighbour' })) };
  const f = new Frame(m, s as never, new Map(Object.entries(cues).filter(([, at]) => at <= t).map(([k, at]) => [k, Math.round(at * 30)])), act, t - start);
  for (const [id, position] of Object.entries(people)) f.actor('person:' + id, 'neighbour', position, 'wait', 0);
  f.holdDoor = holdDoor;
  forget(f.t);
  score(f);
  return (id: string) => f.notes.find((n) => n.key === 'person:' + id || n.key === id)!;
}
/** Plays `seconds` at thirty pictures a second and complains when somebody is suddenly elsewhere. */
function play(seconds: number, from: number, who: string[], at: (t: number) => (id: string) => Note, see: (t: number, n: Note[]) => void, jump = 0.2) {
  let last: Note[] | null = null;
  // A new run: the clock starts again.
  forget(0);
  for (let t = from; t < from + seconds; t += 1 / 30) {
    const get = at(t), now = who.map(get);
    now.forEach((n, i) => { assert.ok(n && Number.isFinite(n.position[0]), who[i]); if (last) assert.ok(flat(n, last[i]) < jump, `${who[i]} jumps ${flat(n, last[i]).toFixed(2)} m at ${t.toFixed(2)} s`); });
    see(t, now);
    last = now;
  }
}
const [sx, sy, sz] = court.star.center as Vec3;

test('mission 6: father and daughter, and the two with the ring, really hold each other', () => {
  const people: People = { father: [sx + 1.6, sy, sz + 2.4], student: [sx - 1.5, sy, sz - 0.8], [PAIR[0]]: [sx - 3, sy, sz + 3], [PAIR[1]]: [sx + 3.5, sy, sz - 3] }, cues = { 'father/meets': 100, 'ring/asks': 103, 'ring/yes': 107 };
  let kneels = 0;
  play(14, 100, Object.keys(people), (t) => draw(home as Mission, homeCourt, 'star', t, 90, cues, people), (t, [father, student, asks, says]) => {
    if (t > 102.5) { assert.equal(father.pose, 'hug'); assert.equal(student.pose, 'hug'); assert.ok(flat(father, student) < 0.5); }
    if (asks.pose === 'tend') { kneels++; assert.equal(says.pose, 'mouth'); assert.ok(flat(asks, says) < 1); }
    if (t > 107.5) { assert.equal(asks.pose, 'hug'); assert.equal(says.pose, 'hug'); assert.ok(flat(asks, says) < 1); }
  });
  assert.ok(kneels > 30, 'one kneels for more than a second');
});

test('mission 8: one trembles in the bus and the neighbour holds them, beside each other', () => {
  const bus = { id: 1, kind: 'bus', health: 100, position: [142, -36, 324], rotation: [0, 0.717, 0, 0.697], occupants: [] }, people: People = { cast0: [142, -36, 324], cast1: [142, -36, 324], cast2: [142, -36, 324], cast3: [142, -36, 324] };
  // Each passenger walks to the door and down the aisle after their own cue.
  const boarded = { 'bus/in/0': 45, 'bus/in/1': 45, 'bus/in/2': 45, 'bus/in/3': 45 };
  const before = draw(show as Mission, performance, 'bridge', 45, 45, {}, people, [bus]);
  assert.equal(before('cast2').pose, 'wait');
  assert.equal(before('cast3').pose, 'wait');
  // From where these four are put that is round the bus, up the step and to the second row: they are still on their feet after a second.
  const walks = draw(show as Mission, performance, 'bridge', 46, 45, boarded, people, [bus]);
  for (const id of ['cast2', 'cast3']) assert.ok(['run', 'walk'].includes(walks(id).pose ?? ''), id + ' does not jump into the seat');
  for (const act of ['bridge', 'page']) {
    const get = draw(show as Mission, performance, act, 56, 45, boarded, people, [bus]), a = get('cast2'), b = get('cast3');
    assert.equal(a.pose, 'sitShake'); assert.equal(b.pose, 'sitHold');
    assert.ok(Math.abs(flat(a, b) - 0.46) < 0.02);
    assert.equal(get('cast1').pose, 'sit');
  }
});

const van = { id: 1, kind: 'suburban', health: 100, position: [93, -23.28, 22.4], rotation: [0, Math.sin(VAN.yaw / 2), 0, Math.cos(VAN.yaw / 2)], occupants: [] };
test('mission 9: Lena and her brother embrace before both of them get into the van', () => {
  const before: People = { sister: LENA, guard: [97.5, -23.4, 30.5] }, inside: People = { sister: [93, -23.6, 22.4], guard: [93.2, -23.6, 22.1] };
  let held = 0;
  play(20, 199, ['sister', 'guard'], (t) => (t < 200 ? draw(tower as Mission, topDown, 'last', t, 150, {}, before, [van]) : draw(tower as Mission, topDown, 'drive', t, 200, { 'last/home': 200, 'drive/off': 216 }, inside, [van])), (t, [she, he]) => {
    if (she.pose === 'hug' && he.pose === 'hug') { held++; assert.ok(flat(she, he) < 1.2); }
    if (t > 212) { assert.equal(she.pose, 'sit'); assert.equal(he.pose, 'sit'); assert.ok(flat(she, he) > 0.8); }
  }, 1.7);
  assert.ok(held > 45, `held for ${(held / 30).toFixed(1)} s`);
});
test('mission 9: from the litter both take their own door, without cutting through the van or jumping onto a seat', () => {
  const yaw = VAN.yaw, car = van;
  const before: People = { sister: LENA, guard: [98, -23.98, 26] }, inside: People = { sister: [93, -23.6, 22.4], guard: [93.2, -23.6, 22.1] };
  const doors = new Set<string>();
  let last: Vec3[] = [];
  play(15, 199, ['sister', 'guard'], (t) => {
    doors.clear();
    return t < 200 ? draw(tower as Mission, topDown, 'last', t, 150, {}, before, [car])
      : draw(tower as Mission, topDown, 'drive', t, 200, { 'drive/off': 212 }, inside, [car], (id, door) => { if (id === car.id) doors.add(door); });
  }, (t, pair) => {
    pair.forEach(({ position: p, pose }, i) => {
      if (last[i]) assert.ok(Math.hypot(...p.map((x, k) => x - last[i][k])) < 0.15, 'jump at ' + t);
      const dx = p[0] - car.position[0], dz = p[2] - car.position[2];
      const x = dx * Math.cos(yaw) - dz * Math.sin(yaw), z = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      if (Math.abs(x) < 1.08 && Math.abs(z) < 2.8 && pose !== 'sit') {
        assert.ok(doors.has(i ? 'doorRL' : 'doorFR'), 'closed door at ' + t);
        assert.ok(Math.abs(z - (i ? 0.86 : -0.08)) < 0.1);
      }
      // She waits at the driver's side now, and walks round the bonnet to her own door.
      if (t > 211.5) assert.equal(pose, 'sit');
    });
    last = pair.map((n) => n.position);
  });
});
test('mission 9: without him she looks after their man and then gets in, and who joins late sees them sitting', () => {
  play(12, 300, ['sister'], (t) => draw(tower as Mission, topDown, 'drive', t, 300, { 'last/home': 300 }, { sister: [93, -23.6, 22.4] }, [van]), (t, [she]) => { if (t < 302) assert.equal(she.pose, 'mouth'); if (t > 311) assert.equal(she.pose, 'sit'); }, 1.7);
  // The clock goes back: a new run, joined in the middle.
  const get = draw(tower as Mission, topDown, 'drive', 40, 20, { 'last/home': 20 }, { sister: [93, -23.6, 22.4], guard: [93.2, -23.6, 22.1] }, [van]);
  assert.equal(get('sister').pose, 'sit'); assert.equal(get('guard').pose, 'sit');
});

test('mission 2: Rosa runs to meet Ines, holds her, and both go to the table', () => {
  const table: Vec3 = [2375.8, -28.1, -361.2], road: Vec3[] = [[2388.4, -28.1, -359.2], [2384, -28.1, -360.6], [2378.4, -28.1, -361.8], table], rosa: Vec3 = [2374.4, -28.1, -363];
  let held = 0;
  play(29, 400, ['rosa', 'ines'], (t) => draw(toll as Mission, tollRoad, t < 401.5 ? 'ines' : 'batteries', t, 380, { 'ines/home': 400 }, { rosa, ines: along(road, 1.4 * (t - 400)).at, walt: [2378.6, -28.1, -362.4], teo: [2380.6, -28.1, -365.2] }), (t, [r, i]) => {
    if (r.pose === 'hug' && i.pose === 'hug') { held++; assert.ok(flat(r, i) < 1.2); }
    if (t > 428) { assert.ok(Math.hypot(i.position[0] - table[0], i.position[2] - table[2]) < 0.05); assert.ok(Math.hypot(r.position[0] - rosa[0], r.position[2] - rosa[2]) < 0.05); }
  });
  assert.ok(held > 150, `held for ${(held / 30).toFixed(1)} s`);
});
test('mission 2: if a car has brought her to the table, Rosa takes the two steps', () => {
  let held = 0;
  play(20, 20, ['rosa', 'ines'], (t) => draw(toll as Mission, tollRoad, 'batteries', t, 10, { 'ines/home': 20 }, { rosa: [2374.4, -28.1, -363], ines: [2375.8, -28.1, -361.2] }), (_, [r, i]) => { if (r.pose === 'hug') { held++; assert.ok(flat(r, i) < 1.1); } });
  assert.ok(held > 150);
});

test('mission 8: waiting at a blocked stair does not put any of the four in a bus across the bridge', () => {
  const bus = { id: 1, kind: 'bus', health: 100, position: [140, -35, 325], rotation: [0, 0, 0, 1], occupants: [] };
  const people: People = { cast0: [145, -34, 274], cast1: [146, -34, 275], cast2: [146, -34, 277], cast3: [147, -34, 278] };
  const get = draw(show as Mission, performance, 'bridge', 55, 30, {}, people, [bus]);
  for (const [id, at] of Object.entries(people)) {
    assert.deepEqual(get(id).position, at);
    assert.ok(!get(id).pose?.startsWith('sit'));
  }
});
