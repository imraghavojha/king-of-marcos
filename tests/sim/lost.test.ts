import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B, type InputFrame, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { SEARCH } from '../../src/sim/lost.ts';
import { arena, building, config, wall } from './arenas.ts';

// A pool of 24 m with a broad bank all round it, a hand above the water. Eight men stand on the north side.
const LEVEL = 10, TOP = LEVEL + 0.3;
const bank = [building(...([[0, -17, 22, 5], [0, 17, 22, 5], [-17, 0, 5, 12], [17, 0, 5, 12]] as const).map(([x, z, a, b]) => wall([x, TOP - 0.5, z], [a, 0.5, b], { kind: 'slab' as never })))];
const post = (at: Vec3, count: number) => ({ spawn: { unit: 'levy' as const, at, count, group: 'post' } });
const pool = (more: object = {}, players = 1) => new Game(config(5, players), { mission: arena({
  start: [0, LEVEL - 1.24, -4], under: [{ center: [0, 5, 0], radius: 50 }], pockets: [{ id: 'lake', at: [0, 7, 0], half: [60, 9, 60], level: LEVEL }], breath: 600, setup: [post([0, TOP, -16], 8)], ...more,
} as never), buildings: bank });
const keys = (seq: number, more: Partial<InputFrame> = {}): InputFrame => ({ seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...more });
const told = (g: Game, what: string) => g.events.filter((e) => e.type === 'mission' && e.phase === 'under/' + what) as { at: Vec3 }[];
const men = (g: Game) => { const b = g.s.army.view; return Array.from({ length: b.count }, (_, i) => i).filter((i) => g.s.army.hp[i] > 0).map((i) => ({ i, x: b.x[i], y: b.y[i], z: b.z[i], yaw: b.yaw[i], anim: b.anim[i] })); };

test('no soldier knows where he is: whichever way he swims down there, every one of them does the same', () => {
  const run = (yaw: number) => {
    const g = pool(), track: string[] = [];
    let end: Vec3 = [0, 0, 0];
    for (let t = 1; t < 900; t++) {
      g.input(0, t < 40 ? keys(t, { buttons: B.crouch }) : keys(t, { yaw, moveY: t < 260 ? 1 : 0, buttons: t < 260 ? 0 : B.crouch }));
      g.tick();
      if (t % 10 === 0) track.push(JSON.stringify(men(g)));
      end = [...g.s.players[0].position];
      assert.ok(t < 5 || g.s.players[0].under, `at ${t} he is up`);
      assert.equal(g.s.players[0].health, 100);
    }
    return { track, end };
  };
  const east = run(-Math.PI / 2), west = run(Math.PI / 2);
  assert.ok(east.end[0] - west.end[0] > 15, `${east.end} ${west.end}`);
  assert.deepEqual(east.track, west.track);
});

test('they look, throw stones where he went down, go along the bank, wait, and give up; and they stay men who fight', () => {
  const g = pool(), left = g.runtime.remaining();
  let lost = 0, stones = 0, given = 0, wide = 0, wet = 0;
  const anims = new Set<number>(), home = men(g);
  for (let t = 1; t < (SEARCH + 45) * 30; t++) {
    g.input(0, keys(t, { buttons: B.crouch }));
    g.tick();
    lost += told(g, 'lost').length;
    given += told(g, 'given').length;
    for (const { at } of told(g, 'stone')) { stones++; assert.ok(Math.hypot(at[0], at[2] + 4) < 5, `a stone at ${at}`); }
    for (const m of men(g)) { wide = Math.max(wide, Math.abs(m.x), m.z); if (m.y < LEVEL - 0.3) wet++; anims.add(m.anim); }
    assert.equal(g.runtime.remaining(), left, 'whoever dives has beaten them');
  }
  assert.deepEqual([lost, given, wet], [1, 1, 0]);
  assert.ok(stones >= 3 && stones <= 12, `${stones} stones`);
  assert.ok(wide > 11, `nobody went along the bank: ${wide}`);
  assert.ok(anims.size >= 6, `${[...anims]}`);
  for (const m of men(g)) { const h = home.find((q) => q.i === m.i)!; assert.ok(Math.hypot(m.x - h.x, m.z - h.z) < 6, `he did not go back: ${m.x} ${m.z}, from ${h.x} ${h.z}`); }
});

test('who comes up before their eyes is seen at once, who comes up behind something stays lost for a while', () => {
  const up = (from: Vec3, hide: boolean) => {
    const g = new Game(config(5), { mission: pool().mission, buildings: hide ? [...bank, building(...[[0, 6.5, 12, 0.2] as const].map(([x, z, a, b]) => wall([x, LEVEL + 1, z], [a, 2, b])))] : bank });
    for (let t = 1; t < 200; t++) { g.input(0, keys(t, { buttons: B.crouch })); g.tick(); }
    const p = g.s.players[0];
    p.position = [...from];
    let when = Infinity, came = 0;
    for (let t = 200; t < 1000; t++) {
      g.input(0, keys(t, { buttons: B.jump }));
      g.tick();
      if (!p.under) came ||= t;
      if (told(g, 'found').length) when = Math.min(when, (t - came) / 30);
    }
    return when;
  };
  const open = up([0, 7, -6], false), behind = up([0, 7, 9], true);
  assert.ok(open < 2.5, `seen after ${open} s`);
  assert.ok(behind > open + 3, `behind a wall after ${behind} s`);
});

test('those who are far from his friend search, and leave it as soon as they can go for the friend', () => {
  const g = pool({ setup: [post([0, TOP, -16], 6)] }, 2), [a, b] = g.s.players;
  b.position = [0, 0, 60];
  let blows = 0, came = Infinity, lost = 0;
  for (let t = 1; t < 800; t++) {
    g.input(0, keys(t, { buttons: B.crouch }));
    g.input(1, keys(t));
    if (t === 250) b.position = [14, TOP, -2];
    g.tick();
    if (t < 250) lost += told(g, 'lost').length;
    if (t > 250) came = Math.min(came, ...men(g).map((m) => Math.hypot(m.x - b.position[0], m.z - b.position[2])));
    blows += g.events.filter((e) => e.type === 'playerHurt' && e.player === a.id).length;
  }
  assert.deepEqual([blows, lost], [0, 1]);
  assert.ok(came < 5, `nobody went for his friend: ${came.toFixed(1)} m`);
});

test('torches only in the dark, and nothing of all this without a place to go under', () => {
  const lit = (hour: number) => { const g = pool({ setup: [{ weather: 'clear', hour }, post([0, TOP, -16], 8)] }); let most = 0; for (let t = 1; t < 300; t++) { g.input(0, keys(t, { buttons: B.crouch })); most = Math.max(most, ((g.tick().snapshot as Snapshot & { torches?: number[] }).torches ?? []).length); } return most; };
  assert.equal(lit(12), 0);
  assert.ok(lit(22) >= 2);
  const g = new Game(config(5), { mission: arena({ start: [0, 0, 0], setup: [post([0, 0, -10], 4)] }) });
  for (let t = 1; t < 30; t++) { g.input(0, keys(t)); g.tick(); }
  assert.ok(!('searches' in g.s) && !('torches' in g.tick().snapshot));
});
