// A ladder is pushed off a wall with two hands: he walks up to it by himself, they are on it, its head goes out with them, and only then it falls. Nothing moves before they are
// there, and no picture shows it jump. The real game with the key held from a few steps away, and the stage as the page draws it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { Timeline, type Frame } from '../../src/client/stage/score.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { leaning } from '../../src/client/stage/siege/leaning.ts';
import { uses, type Pose } from '../../src/client/core/uses.ts';
import { CLIMBS } from '../../content/missions/16-first-day/places.ts';
import { raise } from '../../content/missions/16-first-day/ladders.ts';
import { edge, LADDERS } from '../../content/missions/13-bus-loop/bridge.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';

interface Ladder { mission: string; act: string; prop: string; /** Behind the wall, two steps from it. */ from: Vec3; long: number; stands(g: Game): void; drawn(f: Frame, draw: (f: Frame) => void): Pose | undefined }
const ALL: Ladder[] = [
  ...[0, 1, 2, 3].map((k): Ladder => ({ mission: '16-first-day', act: 'wall', prop: 'ladder' + k, from: CLIMBS[k].land, long: 5,
    stands: (g) => raise(g.runtime as never, k),
    drawn(f, draw) { draw(f); const n = f.notes.find((q) => q.key === 'siegeLadder' + k); return n && { position: n.position, yaw: n.yaw, pitch: n.pitch }; } })),
  ...LADDERS.map(({ id, a }, i): Ladder => ({ mission: '13-bus-loop', act: 'tower', prop: id, from: edge(a, -1.3), long: 12.9,
    stands(g) { for (const s of ['ladders/both', 'ladders/up']) { g.s.counters[s] = g.s.time; g.runtime.act({ signal: s }); } g.runtime.act({ setProp: id, active: true }); },
    drawn: (f) => leaning(f, i) })),
];
for (const l of ALL) for (const near of [true, false]) test(`${l.mission.slice(0, 2)} ${l.prop} ${near ? 'from where he stands' : 'from two steps away'}: both hands push it, and then it falls`, { timeout: 120_000 }, async () => {
  const level = (await levelFor(l.mission))(), g = new Game({ mission: l.mission, seed: 4, players: [{ id: 0, character: 'raghav', name: '' }] }, level);
  startAt(g, l.act); g.runtime.act({ director: false }); g.s.counters.lamps = g.s.time - 18 * 30; uses.reset();
  const score = (await loadScore(l.mission))!, time = new Timeline(), w = g.world, prop = g.runtime.prop(l.prop)!, at = prop.position, far0 = Math.hypot(l.from[0] - at[0], l.from[2] - at[2]), u = near ? 0.64 / far0 : 1;
  const from: Vec3 = [at[0] + (l.from[0] - at[0]) * u, 0, at[2] + (l.from[2] - at[2]) * u]; from[1] = w.groundHeight(from[0], from[2], l.from[1] + 0.6);
  let seq = g.s.time, was: number | undefined, rest = NaN, done = -1, held = 0, far = 0, out = 0, last = 0;
  for (let t = 0; t < 30 * 7; t++) {
    const p = g.s.players[0]; p.health = 100; if (t < 75) { p.position = [...from]; p.velocity = [0, 0, 0]; delete p.stunt; }
    if (t === 10) l.stands(g);
    const key = t > 90 && done < 0, { snapshot, events } = ((): { snapshot: Snapshot; events: SimEvent[] } => {
      g.input(0, { seq: ++seq, moveX: 0, moveY: 0, yaw: Math.atan2(-(at[0] - p.position[0]), -(at[2] - p.position[2])), pitch: 0, weaponSlot: 0, buttons: key ? Button.use : 0 }); return g.tick() as never; })();
    if (done < 0 && events.some((e) => e.type === 'mission' && e.phase === l.prop)) done = t;
    const f = time.read(g.mission, snapshot, events as never[]); f.eye = [...p.position];
    const pose = l.drawn(f, score); uses.step(1 / 30, snapshot); if (t < 80) continue;
    assert.ok(pose, `gone after ${t} ticks`); const pitch = pose.pitch!, hands = uses.of(0); if (t === 90) rest = pitch;
    if (was !== undefined) {
      if (t > 90 && done < 0 && Math.abs(pitch - was) > 1e-4) assert.ok(hands, `it moves without his hands, tick ${t}`);
      if (hands) { held++; assert.equal(hands.at.length, 2); for (const q of hands.at) { if (done > 0 || near) far = Math.max(far, Math.hypot(q[0] - p.position[0], q[2] - p.position[2])); const up = q[1] - p.position[1]; if (done < 0) assert.ok(up > 0.9 && up < 1.65, `hands ${up.toFixed(2)} m over the floor`); } }
      if (done < 0 && t > 90) out = (pitch - rest) * l.long;
    }
    was = pitch; if (done > 0 && t === done + 42) last = pitch;
  }
  assert.ok(done > 0, `it still stands, he is ${Math.hypot(...[0, 2].map((i) => g.s.players[0].position[i] - at[i])).toFixed(2)} m from it`);
  if (near) assert.ok(out > 0.06 && out < 0.2, `its head went out ${out.toFixed(2)} m in his hands`);
  assert.ok(held > 8, `hands on it for ${held} ticks`); assert.ok(far < 1.15, `${far.toFixed(2)} m from him`); assert.ok(last - rest > 0.9, `it falls: ${(last - rest).toFixed(2)}`);
});
