import test from 'node:test';
import assert from 'node:assert/strict';
import { CAKE, CANDLES, CHAIR, COPIER, MESS, PANE, PHONE, PLUMB, SWEEPS, plays, sweeps, things } from '../../content/missions/09-top-down/life.ts';
import { inTower, levels, spot, storey, TO } from '../../content/missions/09-top-down/places.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { Button } from '../../src/shared/types.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { built, tower } from './tower.ts';

// ---- Ten small things that go on whether anybody comes or not (docs/LIFE.md)
const doorstep: Record<string, [number, number, number]> = { boots: [11, 7, 2], cleaner: [8, -8, -10], copier: [5, 7, 2], listener: [3, 7, 2], bowl: [2, 7, 2] };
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

test('life on ten: when the half goes he goes with it, and does not try on boots where his floor was', built, async () => {
  const t = await above('boots'), { g, p, n, v } = t, i = (t.stay(6), t.slot());
  assert.ok(i >= 0 && inTower(v.x[i], v.z[i])[0] < -1.1, 'he is on the half that breaks off');
  g.runtime.act({ goto: 'lean' });
  let air = 0, most = 0, rest = 0;
  for (let k = 0; k < 30 * 70 && rest < 90; k++) {
    // His player stands on the half that stays, and looks across.
    if (k % 20 === 0) t.put(p, spot(8, 5, 5));
    t.step(() => ({ yaw: Math.PI / 2 + TO.hill }));
    if (n['lean/rest'] !== undefined) rest++;
    const j = t.slot();
    if (j < 0) continue;
    air = v.y[j] - g.world.groundHeight(v.x[j], v.z[j], v.y[j] + 0.4) > 1 && !g.s.army.vy[j] && !g.s.army.thrown[j] ? air + 1 : 0;
    most = Math.max(most, air);
  }
  assert.ok(rest >= 90, 'the half never came to rest: ' + t.act());
  assert.ok(most < 15, `alive, and ${(most / 30).toFixed(1)} s without a floor under him`);
});

test('life on eight: whoever cuts the line has something heavy to throw', built, async () => {
  const t = await above('boots');
  t.use(spot(8, PLUMB[0], PLUMB[1] - 1));
  assert.ok(t.heard.includes('plumb/cut'));
  assert.ok(t.g.s.pickups.some((q) => Math.hypot(q.position[0] - spot(8, ...PLUMB)[0], q.position[2] - spot(8, ...PLUMB)[2]) < 1) || JSON.stringify(t.g.s.kit[0]).includes('brick'), 'the lead');
});

test('life on nine: it rings while he does his round; answered or shot, it is quiet', built, async () => {
  for (const how of ['use', 'shot'] as const) {
    const t = await tower(1, 5), { g } = t, n = g.s.counters, p = g.s.players[0], on = (id: string) => g.s.props.find((q) => q.id === id)!.active, rings = () => t.heard.filter((s) => s === 'phone/rings').length;
    t.put(p, spot(9, -6.6, 7));
    t.wait(8);
    assert.equal(rings(), 0, 'nobody is there who could tell them whom it is for');
    assert.ok(!on('phone') && !on('phoneShot'));
    n['guard/found'] = n['guard/signs'] = g.s.time;
    t.wait(5);
    assert.equal(rings(), 1);
    assert.ok(on('phone') && on('phoneShot'));
    if (how === 'use') { t.put(p, spot(9, PHONE[0], PHONE[1] - 1)); t.wait(0.3); t.wait(1.4, () => ({ buttons: Button.use })); }
    else g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'phoneShot'));
    t.wait(0.5);
    assert.ok(g.s.used.includes(how === 'use' ? 'phone' : 'phoneShot'));
    const before = rings();
    t.wait(15);
    assert.equal(rings(), before, how);
    assert.ok(!on('phone') && !on('phoneShot'));
  }
});

test('life outside six: he passes in his lunch, or lets go when it gets loud, and is at the van in the end', built, async () => {
  for (const loud of [false, true]) {
    const t = await above('cleaner'), him = () => t.g.s.people.find((q) => q.id === 'cleaner')!;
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
  const { g } = await tower(), [X, Y, Z] = spot(12, CHAIR.at[0] + 0.7, CHAIR.at[1], CHAIR.up);
  // Beside the chair, where the rifle lies: the chair itself is solid now, and its seat is no floor.
  assert.ok(Math.abs(g.world.groundHeight(X, Z, Y + 0.6) - Y) < 0.05);
  assert.ok(g.s.pickups.some((q) => Math.hypot(q.position[0] - X, q.position[2] - Z) < 1.2 && Math.abs(q.position[1] - Y) < 1), 'a rifle beside it');
});
