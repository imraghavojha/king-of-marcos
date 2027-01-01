// What one pulls, turns or throws over goes with the hand: it is there before and after it, it waits for the hand, no picture shows it somewhere else, and his palm can reach it all the
// way. The real game with the key pressed, or held, from a few steps away, and the stage as the page draws it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { common } from '../../src/client/stage/common.ts';
import { Timeline, type Note } from '../../src/client/stage/score.ts';
import { placed, uses } from '../../src/client/core/uses.ts';
import { spot } from '../../content/missions/09-top-down/places.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';

interface Lever { mission: string; act: string; prop: string; key: string; /** Where one takes it, in its own space. */ grip: Vec3; /** From where he comes, metres from the prop. */ from: [number, number]; /** Radians it turns at least. */ turns: number; /** What has happened before, for a tower that would fall otherwise. */ past?: string[]; /** And used. */ used?: string[] }
/** On the car of the lift, a step before its brake. */ const [up, by] = [spot(5, -3, -2.1), spot(5, -3, -3.15)], aboard: [number, number] = [up[0] - by[0], up[2] - by[2]];
const LEVERS: Lever[] = [
  { mission: '04-new-year', act: 'stand', prop: 'breaker', key: 'breakerLever', grip: [0, 0, -0.235], from: [0.2, 1.3], turns: 1.7 },
  { mission: '05-still-water', act: 'ride', prop: 'lever', key: 'skyLeverArm', grip: [0, 0.46, 0], from: [0, 0], turns: 0.9 },
  { mission: '08-command-performance', act: 'herald', prop: 'lever', key: 'lever', grip: [0, 0, 0.2], from: [0.1, 1.3], turns: 1.2 },
  { mission: '08-command-performance', act: 'herald', prop: 'rig/deck', key: 'rig/deck', grip: [0, 0.205, -0.04], from: [0, 0], turns: 1.8 },
  { mission: '06-home-court', act: 'dark', prop: 'breaker', key: 'breakerLever', grip: [0, 0, -0.235], from: [0, 0], turns: 1.7 },
  { mission: '08-command-performance', act: 'storm', prop: 'rig/swing', key: 'rig/swing-pin', grip: [0, 0.35, 0], from: [0, 0], turns: 0.24 },
  { mission: '08-command-performance', act: 'storm', prop: 'rig/weight', key: 'rig/weight-pin', grip: [0, 0.35, 0], from: [0, 0], turns: 0.24 },
  { mission: '09-top-down', act: 'lift', prop: 'brake', key: 'ways/brakeLever', grip: [0, 0, 0.32], from: aboard, turns: 1.2, past: ['throw/0', 'fell/0', 'fell/1', 'guard/found', 'guard/follows', 'fell/2', 'fell/3', 'lean/skip', 'said/broken', 'cloth/done', 'stairs/gone'], used: ['load0', 'load1'] },
  { mission: '12-quiet-floor', act: 'door', prop: 'switch', key: 'switchHandle', grip: [0, 0, -0.235], from: [0.2, -1.3], turns: 1.7 },
  { mission: '04-new-year', act: 'stand', prop: 'valveA', key: 'wheela', grip: [0.17, 0.06, 0], from: [0, 0], turns: 1.8 },
  { mission: '14-office-hours', act: 'store', prop: 'tap', key: 'tapWheel', grip: [0.17, 0.06, 0], from: [0, 0], turns: 3.5 },
  { mission: '15-open-gym', act: 'ready', prop: 'winch', key: 'rampCrank', grip: [0.078, 0.235, 0], from: [0, 0], turns: 10 },
];
/** As it is seen: a whole turn more is the same place. */ const round = (v: number) => v - 2 * Math.PI * Math.round(v / (2 * Math.PI));
const LONG = 120_000, turn = (n: Note) => [n.pitch ?? 0, n.roll ?? 0];
for (const l of LEVERS) test(`${l.mission.slice(0, 2)} ${l.key}: it goes with his hand and stays where the hand leaves it`, { timeout: LONG }, async () => {
  const { mission, ...level } = (await levelFor(l.mission))(), g = new Game({ mission: l.mission, seed: 4, players: [{ id: 0, character: 'raghav', name: '' }] }, { ...level, mission });
  if (l.past) { g.input(0, { seq: 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); for (const id of l.past) g.s.counters[id] = g.s.time; g.s.used.push(...(l.used ?? [])); g.runtime.act({ goto: l.act }); for (let i = 0; i < 90 && g.s.objective?.id !== l.act; i++) { g.input(0, { seq: 2 + i, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); } } else startAt(g, l.act);
  g.runtime.act({ director: false });
  const score = (await loadScore(l.mission))!, time = new Timeline(), w = g.world, prop = g.runtime.prop(l.prop)!, def = mission.props!.find((p) => p.id === l.prop)!; uses.reset();
  let p = g.s.players[0]; const at = prop.position; p.vehicle = null; p.velocity = [0, 0, 0];
  // Where nobody has said from where: the first free place with the same floor, a good step off.
  let [X, Z] = [at[0] + l.from[0], at[2] + l.from[1]];
  if (!l.from[0] && !l.from[1]) { const free: [number, number, number][] = []; for (let a = 0; a < 16; a++) { const x = at[0] + Math.sin(a * 0.3927) * 1.1, z = at[2] + Math.cos(a * 0.3927) * 1.1, y = w.groundHeight(x, z, at[1]); if (at[1] - y < 1.5 && !w.blocked(x, y, z, 0.3, 1.7) && !w.covered(x, y + 1, z, at[0], at[1], at[2])) free.push([a, x, z]); } assert.ok(free.length, 'nowhere to stand'); [, X, Z] = free[free.length >> 1]; }
  const from: Vec3 = [X, w.groundHeight(X, Z, at[1]), Z]; p.position = [...from];
  let seq = g.s.time, was: Note | undefined, first: Note | undefined, pressed = -1, done = -1, moved = -1, least = Infinity, wide = 0, most = 0, had = 0, turned = 0;
  for (let t = 0; t < 30 * 8; t++) {
    // A mission that has just begun an act may put him somewhere else at once, with a new body.
    p = g.s.players[0]; if (t < 20) { p.position = [...from]; p.velocity = [0, 0, 0]; delete p.stunt; delete g.s.counters['air/' + p.id]; }
    p.health = 100; if (done < 0 && !prop.active && !g.runtime.used(l.prop)) g.runtime.act({ setProp: l.prop, active: true });
    const yaw = Math.atan2(-(at[0] - p.position[0]), -(at[2] - p.position[2])), held = !!def.work;
    const key = t > 24 && done < 0 && (held || t < 28); if (key && pressed < 0) pressed = t;
    g.input(0, { seq: ++seq, moveX: 0, moveY: 0, yaw, pitch: 0, weaponSlot: 0, buttons: key ? Button.use : 0 });
    const { snapshot, events } = g.tick() as { snapshot: Snapshot; events: SimEvent[] }, f = time.read(g.mission, snapshot, events as never[]);
    for (const e of events) if (e.type === 'touch') { uses.touch(e.player, e.at, mission.props![e.prop].id); done = t; }
    if (done < 0 && g.runtime.used(l.prop)) done = t;
    f.eye = [...p.position]; common(f, null, 1, w.course ?? null); score(f); uses.step(1 / 30, snapshot);
    const n = f.notes.find((q) => q.key === l.key); if (!n && t < 20) continue; assert.ok(n, `gone after ${((t - pressed) / 30).toFixed(1)} s, he is at ${p.position.map((v, i) => (v - at[i]).toFixed(2))}, ${snapshot.objective?.id}, ${[...f.cues.keys()].filter((k) => /^(kellam|lift)/.test(k))}`); if (t < 25) { first = n; was = undefined; }
    if (was) {
      const a = turn(was), b = turn(n), far = Math.hypot(round(b[0] - a[0]), round(b[1] - a[1])); most = Math.max(most, far);
      if (far > 0.004 && moved < 0) moved = t;
      if (done < 0 || t - done < 12) { const q = placed(n, l.grip), body = Math.hypot(q[0] - p.position[0], q[2] - p.position[2]); if (far > 0.004) { least = Math.min(least, body); wide = Math.max(wide, body); assert.ok(had > 0 || uses.of(0), `it moves without his hand, ${t - moved} ticks after it began`); } }
    }
    const [a, b] = [turn(first!), turn(n)]; if (done >= 0 && t <= done + 40) turned = Math.max(turned, Math.hypot(b[0] - a[0], b[1] - a[1]));
    was = n; had = uses.of(0) ? 2 : had - 1;
  }
  assert.ok(pressed > 0 && done > 0, `it is done: ${JSON.stringify([p.on, p.no, prop.active, p.position.map((v, i) => v - at[i])])}`); assert.ok(moved >= pressed, 'before he has pressed');
  assert.ok(turned > l.turns, `it has turned by ${turned.toFixed(2)}`); assert.ok(most < 0.7, `${most.toFixed(2)} radians in one picture`); assert.ok(wide < 0.9, `${wide.toFixed(2)} m from him`); assert.ok(least > 0.1, `in him, ${least.toFixed(2)} m`);
});
