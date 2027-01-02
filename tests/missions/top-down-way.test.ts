import test from 'node:test';
import assert from 'node:assert/strict';
import { areas, building, clearance, CLINGS, DOOR, floorOf, inTower, JAM, levels, SHAFT, spot, storey, WINDOWS } from '../../content/missions/09-top-down/places.ts';
import { hang } from '../../content/missions/09-top-down/cloth.ts';
import { HIT, LOADING } from '../../content/missions/09-top-down/shaft.ts';
import { spawn } from '../../src/sim/army.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { Button } from '../../src/shared/types.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';
import { built, flat, M, tower, toward, type Tower } from './tower.ts';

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
  if (after('lift')) (n['cloth/times'] = 3), (n['cloth/done'] = g.s.time);
  g.runtime.act({ goto: act } as never);
  g.s.players.forEach((p, i) => t.put(p, [at[0] + 0.7 * i, at[1], at[2]]));
  t.step();
  const p = g.s.players[0], hold = (q: Vec3, seconds: number, buttons: number = Button.use) => { t.put(p, q); t.wait(0.3); t.wait(seconds, (_, i) => (i ? {} : { buttons })); };
  const quiet = () => g.s.army.hp.fill(0), until = (what: () => boolean, seconds: number, drive?: Parameters<Tower['step']>[0]) => { for (let k = 0; k < seconds * 30 && !what(); k++) t.step(drive); return what(); };
  const has = (id: string) => t.heard.includes(id);
  return { ...t, n, p, hold, quiet, until, has };
}

test('the aerial slips in the middle of her sentence, and the next corner waits until somebody has held it', built, async () => {
  const t = await tower(1), { g } = t, p = g.s.players[0], n = g.s.counters, radio = spot(12, 3.6, 3.9), foot = spot(12, 1.1, -4.2);
  // In front of the radio. It used to be 1.3 m further east, where the duct of the plant box is drawn, and that is solid now.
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
  const t = await later('knocking', spot(9, -5.4, -8.7)), { g, has } = t;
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
  const seen = ['guard/pane', 'guard/book'], from = g.s.time;
  assert.equal(g.s.objective!.goal, 'Walk his last round');
  assert.ok(t.until(() => seen.every(has), 80), t.heard.filter((h) => h.startsWith('guard')).join());
  assert.ok(t.until(() => t.n['guard/follows'] !== undefined, 12));
  assert.ok(g.s.time - from < 30 * 55, 'he does not stand at the glass until he gives up: ' + (g.s.time - from) / 30);
  t.wait(0.1);
  assert.equal(g.s.objective!.goal, 'Reach the red floor');
});

test('his last round: two do it for him, at two places, and he is ready much sooner', built, async () => {
  const soon: number[] = [];
  for (const help of [false, true]) {
    const t = await later('door', spot(9, -5.2, -11.4), help ? 4 : 1), { has, n, g } = t;
    n['door/heard'] = n['bar/taken'] = g.s.time;
    delete n['guard/found'];
    t.g.runtime.act({ setProp: 'round/pane', active: false });
    g.s.used.push('door');
    assert.ok(t.until(() => n['guard/found'] !== undefined, 8), 'found');
    assert.ok(has('door/open'), 'the rescue has opened his door');
    assert.equal(g.world.hp[g.world.panelBase(DOOR)!], 0, 'he can walk through the doorway');
    assert.ok(t.until(() => n['guard/signs'] !== undefined, 12), 'and he has something to do');
    const from = g.s.time;
    if (help) for (const k of ['pane', 'book']) {
      const at = g.s.props.find((q) => q.id === 'round/' + k)!;
      assert.ok(at.active, k + ' can be done for him');
      t.hold([at.position[0], at.position[1] - 0.9, at.position[2]], 3.4);
      assert.ok(has('guard/' + k), k);
    }
    assert.ok(t.until(() => n['guard/follows'] !== undefined, 90), 'he comes along');
    for (const k of ['pane', 'book']) assert.ok(has('guard/' + k), k);
    soon.push((g.s.time - from) / 30);
    assert.ok(!g.s.props.some((q) => q.id.startsWith('round/') && q.active), 'and nothing is left to be done');
  }
  assert.ok(soon[1] < 20 && soon[0] > 20 && soon[0] < 55, soon.map(Math.round).join(' and '));
});

test('under the crack: whoever carries gets it on his head, unless somebody holds it up or has wedged it', built, async () => {
  for (const how of ['nobody', 'held', 'wedged'] as const) {
    const t = await later('ward', spot(3, 0, 5), how === 'held' ? 2 : 1), { n, g } = t, [p, q] = g.s.players, post = g.s.props.find((o) => o.id === 'post')!;
    n['ward/asked'] = n['ward/hit'] = n['ward/lit'] = g.s.time - 150;
    g.s.used.push('lamp');
    assert.ok(t.until(() => post.active, 3), 'it stands there');
    if (how === 'wedged') { t.hold(spot(3, -0.6, 6.8), 13); assert.ok(g.s.used.includes('post')); }
    let hit = 0;
    p.carrying = 'bed0';
    g.s.people.find((h) => h.id === 'bed0')!.mode = 'carry';
    for (let k = 0; k < 30 * 16; k++) {
      t.put(p, spot(3, -5, 8.6));
      if (how === 'held') t.put(q, spot(3, -0.6, 6.8));
      t.step((_, i) => (i === 1 && how === 'held' ? { buttons: Button.use } : {}), false);
      if (p.floored) hit++;
    }
    assert.equal(hit > 0, how === 'nobody', how + ': ' + hit);
    assert.ok(p.health > 0);
  }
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

test('the split starts in the room or gives way to a party that chose the stairs', built, async () => {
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
    for (; k < 30 * 75 && n['lean/go'] === undefined && n['lean/skip'] === undefined; k++) {
      const to = moves(k);
      if (to) (p.position = [...to]), (p.velocity = [0, 0, 0]), delete n['air/' + p.id];
      session.step([still as never], [0, 0] as never);
      acts.add(M.acts![g.s.step]?.id ?? 'end');
      // The house holds its breath: nobody new comes at him down the stairs, or up them.
      const { army: a } = g.s, v = a.view;
      if (k > 30 * 3) for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && Math.abs(v.y[i] - p.position[1]) < 2 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 12 && clearance(v.x[i], v.z[i]) <= 0) close++;
    }
    if (n['lean/skip'] !== undefined) {
      assert.ok(['falls out', 'runs down', 'goes back up'].includes(who));
      assert.equal(acts.has('cloth') || g.s.next === 'cloth', true);
      continue;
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

test('falling away from the split never snaps a player back through the window', built, async () => {
  const t = await later('lean', spot(8, 3, 3)), { p, n } = t;
  delete n['lean/skip'];
  assert.ok(t.until(() => n['lean/ready'] !== undefined, 10));
  t.put(p, [93, spot(8, 0, 0)[1], 28]);
  for (let k = 0; k < 24; k++) {
    const events = t.step(undefined, false);
    assert.ok(!events.some(e => e.type === 'brought'));
    assert.ok(Math.abs(p.position[0] - 93) < 2);
  }
  assert.ok(p.position[1] < levels[7] - 1);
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
  // On the ramp in front of the tower as well, on its stone: what lies half a metre under that was their place while nothing carried them there.
  const stone = (x: number, z: number) => g.world.groundHeight(x, z, -32);
  for (const [k, i] of two.entries()) { const x = 131.894 + 0.033 * k, z = 86.672 + 0.034 * k; [v.x[i], v.y[i], v.z[i]] = [x, stone(x, z), z]; }
  t.wait(3);
  for (const i of two) assert.ok(Math.abs(v.y[i] - stone(v.x[i], v.z[i])) < 0.05, `he stands ${(stone(v.x[i], v.z[i]) - v.y[i]).toFixed(2)} m deep in the ramp`);
  assert.ok(gap() > 0.4, 'on the ramp they are ' + gap().toFixed(2) + ' m apart');
  // Both run away from somebody into the same corner of the stairs. Until 30 December nothing kept them apart there but that one gave up. Now neither gets into the other.
  t.put(t.p, [132.14, -18.37, 62.12]);
  for (const [k, i] of two.entries()) [v.x[i], v.y[i], v.z[i]] = [153.556 + 0.03 * k, -16.54, 58.715];
  g.runtime.act({ group: 'pairs', pose: 'flee' } as never);
  t.wait(1);
  let least = Infinity;
  for (let k = 0; k < 30 * 4; k++) { t.step(); least = Math.min(least, gap()); }
  assert.ok(least > 0.3, `in the corner they come as near as ${least.toFixed(2)} m`);
  assert.ok(gap() > 0.3, 'in the corner they are ' + gap().toFixed(2) + ' m apart');
});

test('whoever is across and does not look round has the way on within half a minute', built, async () => {
  const t = await later('lean', spot(8, 3, 3)), { p, n } = t, hill = spot(8, 30, 3.7);
  delete n['lean/skip'];
  // Up the slope with everybody, and then he stands with his back to it.
  assert.ok(t.until(() => n['lean/back'] !== undefined, 60, () => (t.g.s.time % 15 || t.quiet(), {})), 'he is across');
  t.put(p, spot(8, 3.8, 3.7));
  const from = t.g.s.time;
  assert.ok(t.until(() => t.act() === 'cloth', 29, () => ({ yaw: toward(p, hill) })), 'it is still hanging');
  assert.ok(t.g.s.time - from > 30 * 12, 'he looked at it: ' + (t.g.s.time - from) / 30);
});

test('the man behind the door does not wait for ever', built, async () => {
  const t = await later('knocking', spot(9, -5.4, -8.7)), { has } = t;
  assert.ok(t.until(() => has('door/heard'), 5), 'somebody hears him');
  t.put(t.p, spot(9, 4, 9));
  assert.ok(t.until(() => has('door/open'), 125, () => (t.g.s.time % 15 || t.quiet(), {})), 'he puts his shoulder to it');
  assert.ok(t.until(() => t.n['guard/found'] !== undefined, 5) || t.act() === 'door');
});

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
        // One hand on it, and only then backwards.
        t.step((p) => ({ yaw: Math.atan2(shaft[0] - p.position[0], shaft[2] - p.position[2]), walk: p.dragging === undefined ? 0 : -1, buttons: Button.use }));
      }
      assert.ok(g.s.used.includes(bale.id), `${crew}: ${bale.id} is at ${inTower(bale.position[0], bale.position[2]).map(Math.round)}`);
    } else assert.ok(t.until(() => (g.s.time % 15 || quiet(), ready()), 45), 'the house lets them slide');
    took.push((g.s.time - from) / 30);
    assert.ok(ready());
  }
  assert.ok(took[1] < took[0] * 0.8 && took[2] > took[0] * 1.6 && took[2] < 36, 'seconds: ' + took.map((v) => v.toFixed(1)));
});

/** Down on the roof of the lift, with everybody on it. */
async function ride(crew: number) {
  const t = await later('lift', spot(5, -3, -3), crew);
  const { g } = t;
  // Nobody gets here in the first minute, and before that its clock cannot jump the whole way: see the games that begin with it.
  t.until(() => g.s.time > 30 * CLINGS, CLINGS);
  // Those three things are only on once the stairs are gone, so everything as it is after the third stone.
  assert.ok(t.until(() => t.n['stairs/gone'] !== undefined, 8), 'the stairs go');
  for (const id of ['load0', 'load1']) if (!g.s.used.includes(id)) g.s.used.push(id);
  g.s.players.forEach((p, i) => t.put(p, spot(5, -3.6 + 0.45 * i, -3 + 0.2 * (i % 2), 0.06)));
  t.wait(0.5);
  g.s.used.push('brake');
  assert.ok(t.until(() => t.n['lift/go'] !== undefined, 12), 'it goes');
  return t;
}
/** One step, as soon as one hears it coming. */
const aside = (t: { g: Tower['g']; heard: string[]; put: Tower['put'] }) => {
  const side = [0, 1].find((k) => t.heard.includes('lift/pebbles/' + k));
  if (side === undefined || t.heard.includes('lift/stone')) return;
  t.g.s.players.forEach((p, i) => { const [x, y] = inTower(p.position[0], p.position[2]); if ((x > SHAFT.x) === (side === 1)) t.put(p, [...[spot(5, SHAFT.x + (side ? -1 : 1) * (0.5 + 0.25 * i), y)].map(([X, , Z]) => [X, p.position[1], Z])[0]] as Vec3); });
};
for (const [crew, helps] of [[1, true], [4, false]] as const)
  test(`the lift with ${crew}: it stops, it hangs, it goes on${helps ? ' as soon as somebody pushes' : ' by itself after a while'}, and nobody is hurt`, built, async () => {
    const t = await ride(crew), { g, has } = t;
    let worst = 100;
    // Whoever had followed them onto the roof rode down among them, standing about.
    const rides = () => { const a = g.s.army, v = a.view, top = g.world.course!.pose(g.world.course!.piece('car')).p[1], out: string[] = []; for (let i = 0; i < v.count; i++) { const [x, y] = inTower(v.x[i], v.z[i]); if (a.hp[i] > 0 && Math.abs(v.y[i] - top) < 0.4 && Math.abs(x - SHAFT.x) < SHAFT.half && y < SHAFT.front && y > SHAFT.middle) out.push(a.groups[a.group[i]]); } return out; };
    assert.deepEqual(rides(), [], 'on the roof with them when it goes');
    const safe = (seconds: number, what: () => boolean) => { for (let k = 0; k < seconds * 30 && !what(); k++) { aside(t); t.step(undefined, false); if (!has('lift/down')) assert.deepEqual(rides(), [], 'on the roof with them'); worst = Math.min(worst, ...g.s.players.map((p) => p.health)); } return what(); };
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

// Pushing it off lets the clock of the lift jump. In a game that begins in this act that can be before the first tick, and a start of 0 means it has not begun.
for (const [when, tick] of [['at once', 0], ['exactly when its start would be 0', Math.round((JAM + CLINGS - 0.4) * 30)]] as const)
  test(`the lift, in a game that begins with it: pushed off ${when}, it goes on down`, built, async () => {
    const t = await tower(1, 3), { g, has } = { ...t, has: (id: string) => t.heard.includes(id) }, n = g.s.counters, c = g.world.course!, p = g.s.players[0], pieces = ['car', 'stones'].map((id) => c.piece(id)), high = () => c.pose(pieces[0]).p[1];
    const until = (what: () => boolean, seconds: number) => { for (let k = 0; k < seconds * 30 && !what(); k++) { g.s.army.hp.fill(0); t.step(); } return what(); };
    startAt(g, 'lift');
    assert.equal(floorOf(p), 5, 'a fresh lift start belongs on the red floor');
    // The leaning is behind them. Without this it calls everybody back to the act after it.
    n['lean/skip'] = g.s.time;
    t.wait(1);
    for (const id of ['load0', 'load1']) if (!g.s.used.includes(id)) g.s.used.push(id);
    t.put(p, spot(5, -3.6, -3, 0.06));
    t.step();
    g.s.used.push('brake');
    assert.ok(until(() => has('lift/jam'), 60));
    assert.ok(until(() => g.s.time >= tick - 1, 30));
    const hangs = high();
    g.s.used.push('hook');
    t.step();
    assert.ok(has('lift/free') && (!tick || g.s.time === tick), 'pushed off at ' + g.s.time);
    for (const i of pieces) assert.ok(c.state.starts[i] > 0, 'for the picture too it has begun: ' + c.state.starts[i]);
    t.step();
    assert.ok(high() < hangs + 0.1, `it does not jump back up, ${hangs.toFixed(2)} to ${high().toFixed(2)}`);
    assert.ok(until(() => has('lift/down'), 45), 'and it arrives');
    assert.equal(floorOf(p), 3);
  });

test('a game that begins with the lift offers the rolls within seconds', built, async () => {
  const t = await tower(1, 3), { g } = t;
  startAt(g, 'lift');
  for (let k = 0; k < 10 * 30 && g.s.counters['stairs/gone'] === undefined; k++) { g.s.army.hp.fill(0); t.step(); }
  assert.ok(g.s.counters['stairs/gone'] !== undefined, 'the stairs still stand, and the rolls wait for them');
  assert.equal(floorOf(g.s.players[0]), 5, 'and he stands where they are');
});

test('the third hit takes the stairs, or some time without a third; never while somebody comes up the last steps', built, async () => {
  for (const how of ['third', 'nobody', 'on the steps'] as const) {
    const t = await later('cloth', spot(5, 6, 3, 0.05)), { g, n, quiet } = t, gone = () => n['stairs/gone'] !== undefined;
    n['cloth/times'] = how === 'on the steps' ? 3 : 2;
    n['cloth/done'] = g.s.time;
    if (how === 'on the steps') {
      n['cloth/done'] = g.s.time - 90;
      t.put(t.p, spot(5, 2.1, -2.6, -0.3));
      for (let k = 0; k < 150; k++) {
        const to = spot(5, 2.1, 3);
        quiet();
        t.step(() => (k < 60 ? { yaw: toward(t.p, to), walk: 0.6 } : {}));
        assert.equal(floorOf(t.p), 5, 'he is not pushed back into the hole');
      }
      assert.ok(gone());
      continue;
    }
    // Alone, the night guard would hang the third.
    if (how === 'nobody') n['guard/hangs'] = g.s.time - 9999;
    const wait = (seconds: number) => { for (let k = 0; k < seconds * 30; k++) { quiet(); t.step(); } };
    wait(15);
    assert.ok(!gone(), 'there is time for another one');
    if (how === 'third') {
      const i = WINDOWS.findIndex((w) => w.level === 5 && w.side === 'front');
      hang(g.runtime, i);
      wait(6);
      assert.ok(!gone(), 'nor while one hangs there');
    }
    assert.ok(t.until(gone, 12), how);
    assert.equal(n['cloth/times'], how === 'third' ? 3 : 2);
  }
});

test('the ride: a stone is heard long before it lands, and hits whoever stays where he is; it kills nobody', built, async () => {
  const t = await ride(2), { g, has } = t, [stays, steps] = g.s.players;
  assert.ok(t.until(() => has('lift/pebbles/0') || has('lift/pebbles/1'), 40));
  const side = has('lift/pebbles/1') ? 1 : 0, from = g.s.time, at = (s: number): Vec3 => [spot(5, SHAFT.x + s * HIT.x, HIT.y)[0], stays.position[1], spot(5, SHAFT.x + s * HIT.x, HIT.y)[2]];
  t.put(stays, at(side ? 1 : -1));
  t.put(steps, at(side ? -1 : 1));
  stays.health = 20;
  for (let k = 0; k < 30 * 5 && !has('lift/stone'); k++) t.step(undefined, false);
  assert.ok(has('lift/stone') && g.s.time - from > 30 * 2.2, 'heard for ' + (g.s.time - from) / 30);
  assert.ok(stays.health > 0 && stays.health < 20 && steps.health === 100, `${stays.health} ${steps.health}`);
  assert.ok(!has('lift/heard'));
});

for (const shoots of [false, true])
  test(`the ride: eye to eye with one of them, who ${shoots ? 'shouts after all when somebody shoots' : 'says nothing, and does not say anything later'}`, built, async () => {
    const t = await ride(1), { g, has } = t;
    assert.ok(t.until(() => (aside(t), has('lift/face')), 45));
    assert.ok(has('lift/stone') && !has('lift/jam'));
    if (shoots) {
      t.wait(0.4, () => ({ buttons: Button.fire }));
      assert.ok(has('lift/heard'));
      return;
    }
    assert.ok(t.until(() => has('lift/lamp'), 20));
    t.wait(5);
    g.s.used.push('hook');
    assert.ok(t.until(() => has('lift/hands'), 20));
    const from = g.s.time;
    assert.ok(t.until(() => has('lift/down'), 20));
    assert.ok(g.s.time - from > 30 * 4, 'the hands are in the doors for ' + (g.s.time - from) / 30);
    assert.ok(!has('lift/heard'));
    assert.ok(t.until(() => t.act() === 'ward', 16));
    t.wait(12);
    assert.ok(g.s.players[0].health === 100 && !has('ward/shot'), 'the hands were bandaged');
  });

for (const crew of [1, 4])
  test(`the lift with ${crew}: whoever has seen where the stone went comes down from six, however many are awake on floors with no way here`, built, async () => {
    const t = await later('lift', spot(5, 3, 3, 0.05), crew), { g, has } = t, five = (group: string) => { const a = g.s.army, v = a.view, code = a.groups.indexOf(group); let k = 0; for (let i = 0; i < v.count; i++) if (code >= 0 && a.group[i] === code && a.hp[i] > 0 && Math.abs(v.y[i] - levels[4]) < 1) k++; return k; };
    for (let k = 0; k < 9; k++) spawn(g, { unit: 'levy', at: spot(k % 2 ? 4 : 8, 4 + (k % 3), 3 + Math.floor(k / 3)), group: 'elsewhere', fixed: true, pose: 'work', yaw: 0 });
    g.runtime.act({ group: 'elsewhere', pose: 'join' } as never);
    // Three or four are over at the bales already, so the first lot comes down on that side.
    const [first, second] = crew > 2 ? [1, 0] : [0, 1];
    assert.ok(t.until(() => has('five/after/' + first), 12));
    assert.ok(!has('five/after/' + second));
    const from = g.s.time;
    assert.ok(t.until(() => five('after') >= 2, 14), 'they are on five');
    assert.ok(g.s.time - from > 30 * 1.5, 'and have been heard on the stairs before that');
    assert.ok(t.until(() => has('five/after/' + second), 20), 'and more from the other side');
  });

test('whoever is further down when the stairs go hears nothing about a lift', built, async () => {
  const t = await later('lift', spot(3, 3, 6, 0.05)), says = (key: string) => t.n['said/' + key] !== undefined;
  t.wait(14);
  assert.ok(!says('stairs') && !says('lift') && !says('heavy'));
});

test('the lift: a shot over their heads, and they let go of the brake', built, async () => {
  const t = await ride(1), { g, has } = t;
  assert.ok(t.until(() => has('lift/chest'), 30));
  t.wait(0.4, () => ({ buttons: Button.fire }));
  assert.ok(has('lift/heard'));
  assert.ok(t.until(() => has('lift/down'), 12));
  assert.ok(g.s.players[0].health > 0 && floorOf(g.s.players[0]) === 3);
});

for (const [crew, men] of [[1, 2], [3, 3]] as const)
  test(`the hospital with ${crew}: a lamp, ${men} men, and nobody lifts them twice; what went astray before does not count`, built, async () => {
    const t = await later('lift', spot(5, -9, 3), crew), { g, has, n } = t, a = g.s.army;
    // One has fallen past everything and stands there long before the others.
    g.s.players.forEach((p, i) => t.put(p, spot(3, 2.4 - i, 2)));
    t.wait(1);
    assert.equal(n['ward/asked'], undefined, 'he does not begin to wait yet');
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
    assert.equal(g.s.people.filter((q) => q.id.startsWith('bed')).length, men);
    for (let k = 0; k < men; k++) {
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
  for (const how of ['stays in', 'walks beside it', 'walks ahead', 'goes back', 'is far away']) {
    const leaves = how !== 'stays in';
    const t = await later('last', spot(3, 20, -1)), { g, has, n } = t;
    t.wait(0.5);
    n['last/home'] = g.s.time;
    const h = g.s.people.find((q) => q.id === 'last')!;
    h.position = [...areas.litter.center];
    // The shortcut skips the walk across the bridge. Bring the guard
    // to the pickup too when the scene calls for him to get out later.
    if (!leaves) {
      const guard = g.runtime.person('guard')!, van = g.runtime.vehicle('van')!;
      guard.position = [van.position[0] - 1.75 * Math.cos(van.yaw), van.position[1], van.position[2] + 1.75 * Math.sin(van.yaw)];
    }
    t.put(t.p, [areas.van.center[0] + 3, areas.van.center[1], areas.van.center[2]]);
    const bot = person(g, 5, 0), there = ([x, z]: [number, number]): Vec3 => [x, g.world.groundHeight(x, z, -15), z];
    let snap = g.tick().snapshot, worst = 100;
    for (let k = 0; k < 30 * 170 && !has('drive/home'); k++) {
      const out = leaves && has('drive/pass');
      // Out of it, and never in again. He goes along beside it.
      const v = g.s.vehicles.find((q) => q.kind === 'suburban')!;
      if (out && t.p.vehicle !== null) { v.occupants.splice(0); t.p.vehicle = null; }
      if (out && k % 20 === 0) how !== 'walks beside it' ? t.put(t.p, there(how === 'walks ahead' ? [104, 134] : how === 'goes back' ? [100, 24] : [40, 190])) : t.put(t.p, [v.position[0] + 5, g.world.groundHeight(v.position[0] + 5, v.position[2], v.position[1] + 1), v.position[2]]);
      g.input(1, out ? { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 } : { ...bot.play(led(g, snap)), seq: g.s.time + 1 });
      const r = g.tick();
      snap = r.snapshot;
      for (const e of r.events) if (e.type === 'mission' && e.phase) t.heard.push(String((e as { signal?: string }).signal ?? e.phase));
      worst = Math.min(worst, t.p.health);
    }
    const drive = t.heard.filter((q) => q.startsWith('drive')).join();
    for (const id of ['drive/halt', 'drive/stood', 'drive/looks', 'drive/pass', 'drive/home']) assert.ok(has(id), how + ': ' + id + ' of ' + drive);
    assert.equal(has('drive/lena'), leaves, drive);
    if (!leaves) {
      for (const id of ['drive/throw', 'drive/kin', 'drive/found', 'drive/touched', 'drive/through']) assert.ok(has(id), id + ' of ' + drive);
      // Nobody has got out, so the night guard did, and he sits in it again.
      const him = g.s.people.find((q) => q.id === 'guard')!, v = g.s.vehicles.find((q) => q.kind === 'suburban')!;
      assert.ok(n['drive/out'] !== undefined && flat(him.position, v.position) < 1.4, 'he is not left behind: ' + flat(him.position, v.position).toFixed(1));
    }
    assert.equal(n['said/home'], undefined, 'not before they are there');
    assert.ok(worst > 60, 'nobody shoots at them: ' + worst);
    assert.ok(t.until(() => t.act() === 'look', 8), t.act());
    assert.ok(n['said/home'] !== undefined, 'thank you, among his own people');
  }
});

test('outside, and nobody ever looks round: it falls all the same, and no empty van goes round and round', built, async () => {
  const t = await later('drive', [93, -23.3, 22.4]), { g } = t, v = g.s.vehicles.find((q) => q.kind === 'suburban')!;
  // A shot has fallen, and then they walk off, a long way from the tower and from the van.
  t.n['drive/broken'] = t.n['drive/pass'] = g.s.time;
  v.route = [[...v.position]];
  const far: Vec3 = [104, g.world.groundHeight(104, 150, -30), 150], away = () => ({ yaw: toward(t.p, spot(9, 0, 0)) + Math.PI });
  for (let k = 0; k < 30 * 75 && t.act() !== 'look'; k++) {
    if (k % 15 === 0) t.put(t.p, far), t.quiet();
    t.step(away);
  }
  assert.equal(t.act(), 'look');
  assert.equal(v.route, undefined, 'nobody drives it any more');
});

test('the van reaches the carts with a fourth player still inside: keep the exit open until everyone is safe', built, async () => {
  const t = await later('drive', [104, -35.4, 150], 4), { g, n } = t;
  const last = g.s.players[3];
  n['drive/pass'] = n['drive/home'] = g.s.time;
  t.put(last, spot(3, -1.2, 2));
  t.calm(8);
  assert.equal(t.act(), 'out', 'the fourth player still needs a way out');
  assert.ok(!t.has('film/down') && n['fell/6'] === undefined);
  t.put(last, [...areas.van.center]);
  assert.ok(t.until(() => t.act() === 'look', 3), t.act());
  t.calm(21);
  assert.ok(n['fell/6'] !== undefined, 'the tower comes down after the last player clears it');
  assert.ok(t.has('complete'), 'the mission ends');
});

test('the night guard follows the litter out of the ward even when three friends wait behind him', built, async () => {
  const t = await later('last', spot(3, -5.5, 2.4), 4), { g } = t;
  assert.ok(t.until(() => t.has('ward/empty'), 3));
  const guard = g.s.people.find((h) => h.id === 'guard')!, carrier = g.s.players[3];
  guard.position = spot(3, -4.8, 2.4);
  g.runtime.act({ person: 'guard', mode: 'follow' });
  t.put(carrier, spot(3, -1.2, 2.4));
  g.runtime.act({ person: 'last', mode: 'carry', player: carrier.id });
  assert.equal(carrier.carrying, 'last');
  for (let i = 0; i < 135; i++) {
    const before = [...guard.position] as Vec3;
    t.put(carrier, spot(3, -1.2 + 0.06 * i, 2.4));
    t.step();
    assert.ok(flat(before, guard.position) < 0.16, 'he must walk, even when the crew separates');
  }
  assert.ok(flat(carrier.position, guard.position) < 2.5, 'the guard stayed in the ward');
});
