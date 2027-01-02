import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gait } from '../../src/shared/gait.ts';
import { Game } from '../../src/sim/index.ts';
import { Button as B, type InputFrame, type SimEvent } from '../../src/shared/types.ts';
import { tossArc } from '../../src/shared/toss.ts';
import type { Spawn } from '../../src/sim/mission.ts';
import { polygon } from '../../src/sim/region.ts';
import { arena, building, config, wall } from './arenas.ts';
import { wired } from './wire.ts';

const frame: InputFrame = { seq: 1, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 };
const levy = (x: number, z: number, more: Partial<Spawn> = {}): Spawn => ({ unit: 'levy', at: [x, 0, z], yaw: Math.PI, count: 1, fixed: true, pose: 'guard', group: 'watch', ...more });

function range(what: 'bottle' | 'brick', men: Spawn[], level = {}) {
  const g = new Game(config(4), { ...level, mission: arena({ weapons: ['pistol', 'knife'] }) });
  g.runtime.act({ reward: what, at: [0, 0, 0] });
  for (const spawn of men) g.runtime.act({ spawn });
  // By day they would see him standing there.
  g.s.hour = 2;
  g.tick();
  return g;
}
let seq = 1;
function run(g: Game, ticks: number, f: Partial<InputFrame> = {}, log: SimEvent[] = []) {
  for (let t = 0; t < ticks; t++) {
    g.input(0, { ...frame, seq: ++seq, ...f });
    g.tick();
    log.push(...structuredClone(g.events));
  }
  return log;
}
/** Picks it up, draws back his arm and lets go. */
function toss(g: Game, f: Partial<InputFrame> = {}) {
  const log = run(g, 1, { ...f, buttons: B.use });
  run(g, 6, { ...f, buttons: B.throwItem }, log);
  assert.ok(g.s.players[0].arming);
  return run(g, 1, f, log);
}

test('use takes it, the key throws it when it is let go, and grenades wait their turn', () => {
  const g = range('bottle', []),
    p = g.s.players[0];
  assert.equal(p.use, 'take');
  const log = run(g, 1, { buttons: B.use });
  assert.equal(p.holding, 'bottle');
  assert.equal(p.use, null);
  assert.equal(g.s.pickups.length, 0);
  assert.ok(log.some((e) => e.type === 'pocket' && e.what === 'bottle'));
  run(g, 10, { buttons: B.throwItem });
  assert.equal(p.holding, 'bottle');
  assert.equal(g.s.kit[0].grenades, 3);
  assert.equal(g.s.missiles.length, 0);
  run(g, 1);
  assert.equal(p.holding, undefined);
  assert.equal(p.arming, undefined);
  assert.equal(g.s.missiles[0].kind, 'bottle');
  assert.equal(g.s.kit[0].grenades, 3);
  run(g, 60);
  // His arm goes back for six ticks before a grenade leaves it: since 1 January 2027, see tests/sim/throw.test.ts. Before, it flew in the tick of the key and no hand had moved.
  run(g, 1, { buttons: B.throwItem });
  assert.equal(g.s.kit[0].grenades, 3);
  run(g, 6);
  assert.equal(g.s.kit[0].grenades, 2);
});
// Mission 1 begins without a weapon. Two blind players pressed G there, the screen said "Throw", and the bottle stayed in his hand.
test('whoever has no weapon throws it all the same, and shoves with it in his hand', () => {
  const g = new Game(config(4), { mission: arena({ weapons: [], areas: { yard: { center: [0, 0, 0], radius: 40, height: 3 } }, acts: [{ id: 'yard', region: ['yard'], beacon: 'yard', quiet: true, done: () => false }] }) }), p = g.s.players[0];
  g.runtime.act({ reward: 'bottle', at: [0, 0, 0] });
  g.tick();
  assert.ok(g.s.kit[0].slot < 0, 'he has bare hands');
  toss(g);
  assert.equal(p.holding, undefined);
  assert.equal(g.s.missiles[0]?.kind, 'bottle');
  run(g, 30);
  g.runtime.act({ spawn: levy(0, -1.3) });
  g.tick();
  const log = run(g, 1, { buttons: B.melee });
  assert.ok(log.some((e) => e.type === 'body' && e.what === 'stagger' && !e.player));
});
test('there is room for one: the other stays where the new one lay', () => {
  const g = range('bottle', []);
  run(g, 1, { buttons: B.use });
  g.runtime.act({ reward: 'brick', at: [0, 0, 0.6] });
  run(g, 2);
  assert.equal(g.s.players[0].use, 'take');
  run(g, 1, { buttons: B.use });
  assert.equal(g.s.players[0].holding, 'brick');
  assert.deepEqual(g.s.pickups.map((q) => q.reward), ['bottle']);
});
test('it lands where the arc said', () => {
  const g = range('bottle', []),
    out = new Float32Array(600),
    p = g.s.players[0];
  p.pitch = 0.2;
  const n = tossArc(p, out, (_x, y) => y <= 0, 1 / 60),
    at = toss(g, { pitch: 0.2 }).concat(run(g, 90, { pitch: 0.2 })).find((e) => e.type === 'clatter');
  assert.ok(at?.type === 'clatter');
  assert.ok(Math.abs(at.position[2] - out[n * 3 - 1]) < 0.9, `${at.position[2]} ${out[n * 3 - 1]}`);
  assert.ok(at.position[2] < -20 && at.position[2] > -30);
});
test('men who suspect nothing turn, two of five go and look, and all are back in their places without waking', () => {
  const g = range('bottle', [levy(6, -20), levy(7.5, -20), levy(9, -20), levy(10.5, -20), levy(12, -21)]),
    a = g.s.army,
    b = a.view,
    home = Array.from(b.x.slice(0, 5)).map((x, i) => [x, b.z[i], b.yaw[i], b.pose[i]]);
  const log = toss(g);
  let landed = -1,
    turned = -1,
    close = 0,
    away = 0;
  for (let t = 0; t < 1500; t++) {
    const now = run(g, 1);
    log.push(...now);
    if (landed < 0 && now.some((e) => e.type === 'clatter')) landed = t;
    if (landed >= 0 && turned < 0 && Math.abs(b.yaw[0] - home[0][2]) > 0.2) turned = t;
    const near = [0, 1, 2, 3, 4].filter((i) => Math.hypot(b.x[i], b.z[i] + 20) < 3).length;
    close = Math.max(close, near);
    away = Math.max(away, [0, 1, 2, 3, 4].filter((i) => Math.hypot(b.x[i] - home[i][0], b.z[i] - home[i][1]) > 1).length);
    assert.ok([0, 1, 2, 3, 4].every((i) => b.pose[i] > 0 && a.passive[i]), 'nobody wakes');
  }
  assert.ok(turned - landed >= 9 && turned - landed <= 30, String(turned - landed));
  assert.equal(away, 2);
  assert.equal(close, 2);
  assert.equal(log.filter((e) => e.type === 'heard').length, 5);
  assert.equal(g.s.lures.length, 0);
  for (let i = 0; i < 5; i++) {
    assert.ok(Math.hypot(b.x[i] - home[i][0], b.z[i] - home[i][1]) < 0.3, String(i));
    assert.ok(Math.abs(b.yaw[i] - home[i][2]) < 0.01);
    assert.equal(b.pose[i], home[i][3]);
  }
  assert.equal(g.s.counters['lure/there'], 2);
});
test('a brick is not as loud as a bottle', () => {
  for (const [what, n] of [['bottle', 1], ['brick', 0]] as const) {
    const g = range(what, [levy(11, -20)]);
    toss(g);
    run(g, 60);
    assert.equal(g.s.lures.length, n, what);
  }
});
test('men already fighting do not care, and a shot ends the walk at once', () => {
  const g = range('bottle', [levy(6, -20), levy(8, -24)]);
  g.runtime.act({ group: 'watch', pose: 'join' });
  toss(g);
  run(g, 60);
  assert.equal(g.s.lures.length, 0);
  const h = range('bottle', [levy(6, -20)]);
  toss(h);
  run(h, 110);
  assert.equal(h.s.lures[0].stage, 'go');
  run(h, 30, { buttons: B.fire });
  assert.equal(h.s.lures[0]?.stage ?? 'back', 'back');
  h.runtime.act({ group: 'watch', pose: 'join' });
  run(h, 1);
  assert.equal(h.s.lures.length, 0);
});
test('a noise keeps him as much longer as somebody who creeps is slower now: he looks round twice, and once more on his way home', () => {
  const was = gait.on, away: number[] = [];
  try {
    for (const on of [false, true]) {
      gait.on = on;
      const g = range('bottle', [levy(6, -20)]), b = g.s.army.view, home = [b.x[0], b.z[0], b.yaw[0], b.pose[0]], stops: string[] = [];
      toss(g);
      let gone = 0, rounds = 0, side = 0;
      for (let t = 0; t < 1200; t++) {
        const l = g.s.lures[0], stage = l?.stage;
        run(g, 1);
        assert.ok(b.pose[0] > 0, 'nobody wakes');
        if (stage && stage !== stops.at(-1)) stops.push(stage);
        if (stage) gone++;
        // Left and right of the pieces, as far as he turns his head at his first stop.
        if (stage === 'look' && stops.length === 4) {
          const d = b.yaw[0] - Math.atan2(b.x[0] - l.to[0], b.z[0] - l.to[2]), off = Math.atan2(Math.sin(d), Math.cos(d)), now = Math.abs(off) > 0.6 ? Math.sign(off) : side;
          if (now !== side) { rounds += 0.5; side = now; }
        }
      }
      assert.deepEqual(stops, on ? ['hear', 'stare', 'go', 'look', 'back', 'look', 'back'] : ['hear', 'stare', 'go', 'look', 'back']);
      assert.equal(rounds, on ? 2 : 1);
      assert.ok(Math.hypot(b.x[0] - home[0], b.z[0] - home[1]) < 0.3 && Math.abs(b.yaw[0] - home[2]) < 0.01 && b.pose[0] === home[3], 'he is back in his place');
      assert.equal(g.s.lures.length, 0);
      away.push(gone);
    }
  } finally { gait.on = was; }
  // 2.65 m/s against 1.5. Much longer than that and he would look stupid.
  assert.ok(away[1] / away[0] > 1.6 && away[1] / away[0] < 2.2, away.join(' and '));
});
test('he walks round a wall to get there', () => {
  const g = range('bottle', [levy(6, -20)], { buildings: [building(wall([3, 1.5, -20], [0.15, 1.5, 4], { health: 9999 }))] });
  toss(g);
  run(g, 700);
  assert.equal(g.s.counters['lure/there'], 1);
});
test('it hits a man: he sees stars for a second, a brick for longer and costs the shield, a helmet halves it, and one blow ends it', () => {
  for (const [what, helmet, ticks] of [['bottle', 0, 30], ['brick', 0, 45], ['bottle', 2, 15]] as const) {
    const g = range(what, [levy(0, -6)]),
      a = g.s.army,
      b = a.view;
    b.flags[0] = 1 | helmet;
    b.shield[0] = 1;
    // Flat, so that it meets him on the way.
    toss(g, { pitch: -0.25 });
    let stars = 0;
    for (let t = 0; t < 90; t++) {
      run(g, 1, { pitch: -0.25 });
      if (a.dazed[0]) {
        stars++;
        assert.equal(a.wind[0], 0);
      }
    }
    assert.ok(Math.abs(stars - ticks) <= 1, `${what} ${helmet} ${stars}`);
    assert.equal(b.shield[0], what === 'brick' ? 0 : 1);
  }
  for (const stars of [true, false]) {
    const g = range('brick', [levy(0, -1.3)]),
      a = g.s.army;
    a.hp[0] = a.max[0] = 100;
    g.runtime.act({ group: 'watch', pose: 'join' });
    if (stars) a.dazed[0] = a.dazedFor[0] = 40;
    run(g, 2, { buttons: B.melee });
    assert.equal(a.hp[0] <= 0, stars);
  }
});
test('a brick goes through a window', () => {
  const g = range('brick', [], { buildings: [building(wall([0, 2, -8], [2, 2, 0.05], { kind: 'window', surface: 'glass', health: 20 }))] });
  const log = toss(g).concat(run(g, 60));
  assert.ok(log.some((e) => e.type === 'panelBreak'));
});
test('a game saved in the middle goes on the same way, and friends see all of it', () => {
  const g = range('bottle', [levy(6, -20), levy(8, -20)]);
  toss(g);
  run(g, 130);
  assert.ok(g.s.lures.length);
  const kept = g.save();
  run(g, 300);
  const first = Array.from(g.s.army.view.x.slice(0, 2));
  g.restore(kept);
  run(g, 300);
  assert.deepEqual(Array.from(g.s.army.view.x.slice(0, 2)), first);
  const h = range('brick', [levy(6, -20)]),
    wire = wired(h);
  assert.equal(wire().world.pickups![0].reward, 'brick');
  h.input(0, { ...frame, seq: ++seq, buttons: B.use });
  assert.equal(wire().players[0].holding, 'brick');
  h.input(0, { ...frame, seq: ++seq, buttons: B.throwItem });
  assert.equal(wire().players[0].arming, true);
  h.input(0, { ...frame, seq: ++seq });
  const out = wire(),
    shot = out.events.find((e) => e.type === 'projectile');
  assert.equal(shot?.type === 'projectile' && shot.kind, 'brick');
  assert.equal(out.players[0].holding, undefined);
  let heard = false;
  for (let t = 0; t < 60; t++) for (const e of wire().events) if (e.type === 'heard') heard = e.goes;
  assert.ok(heard);
});
test('with bare hands as well: in mission 1 he has a bottle long before he has a gun', () => {
  const g = new Game(config(4), { mission: arena({ weapons: [], areas: { yard: polygon([[-40, -60], [40, -60], [40, 40], [-40, 40]], 1.5, 3) }, acts: [{ id: 'yard', region: ['yard'], beacon: null, population: [], quiet: true, done: () => false }] }) }), p = g.s.players[0];
  g.runtime.act({ reward: 'bottle', at: [0, 0, 0] });
  g.tick();
  assert.equal(g.s.kit[0].slot, -1);
  const log = toss(g);
  assert.equal(p.holding, undefined, 'it is still in his hand');
  assert.equal(p.arming, undefined);
  assert.ok(g.s.missiles.some((m) => m.kind === 'bottle') || log.some((e) => e.type === 'clatter'));
  // And his hands are free again: the next press is a shove, not a second throw.
  run(g, 30);
  run(g, 1, { buttons: B.melee });
  assert.equal(g.s.kit[0].meleeTick, g.s.time);
});
