// What the key lifts away goes with the hands, from where it lay to where it stays: no picture shows it somewhere else, it does not vanish, and on its way it goes through nobody
// and through no wall. The real game with the key held from a few steps away, and the stage as the page draws it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { common } from '../../src/client/stage/common.ts';
import { Timeline, type Note } from '../../src/client/stage/score.ts';
import { placed, uses } from '../../src/client/core/uses.ts';
import { bowl } from '../../content/missions/04-new-year/places.ts';
import { SET_ID } from '../../src/shared/stage-set.ts';
import { Button, type Snapshot, type Vec3 } from '../../src/shared/types.ts';

interface Bar {
  mission: string; act: string; prop: string; key: string; /** What of the story is over by then, as counters. */ over?: string[];
  /** Its two ends, in its own space, and how thick it is. */ ends: [Vec3, Vec3]; thick: number;
  /** From where he comes: metres from the prop. */ from: [number, number];
  /** What goes at the same moment, or is the thing itself, and is no wall for it. */ gone: string[];
  /** So far from the middle of the doorway it is out of everybody's way and out of the picture of whoever walks through, metres. */ clear?: number;
}
const plank = (prop: string, from: [number, number]): Bar => ({ mission: '15-open-gym', act: 'ready', prop, key: prop + 'Bar', ends: [[0, 0, -1.39], [0, 0, 1.39]], thick: 0.05, from, gone: ['door', 'partition'], clear: 2.1 });
/** Along the axes of the stadium of 4. */ const bowlWay = (x: number, z: number): [number, number] => { const [a, b] = [bowl(0, 0), bowl(x, z)]; return [b[0] - a[0], b[2] - a[2]]; };
const BARS: Bar[] = [
  { mission: '02-toll-road', act: 'strip', prop: 'bar', key: 'barAcross', ends: [[-0.94, 0.95, 0], [0.94, 0.95, 0]], thick: 0.05, from: [0.7, 1.35], gone: ['partition'] },
  { mission: '02-toll-road', act: 'strip', prop: 'bar', key: 'barAbove', ends: [[-0.94, 0.95, 0], [0.94, 0.95, 0]], thick: 0.05, from: [0.7, 1.35], gone: ['partition'] },
  plank('gateFront', [-1.05, 1.07]), plank('gateCourt', [-1.06, 1.06]), plank('gateEast', [-1.22, -0.86]),
  { mission: '16-first-day', act: 'quad', prop: 'bar', key: 'gateBar', ends: [[-0.86, 0, 0], [0.86, 0, 0]], thick: 0.05, from: [-1.5, 0], gone: ['wall', 'partition'] },
  { mission: '10-epiphany', act: 'court', prop: 'waiting', over: ['mo', 'mo/go', 'mo/done'], key: 'bar', ends: [[-0.86, 0, -0.055], [0.86, 0, -0.055]], thick: 0.04, from: [-1.35, -0.1], gone: ['door'], clear: 0.9 },
  // Its lowest rail: the rest goes up into the ceiling of the tunnel.
  { mission: '04-new-year', act: 'The bowl', prop: 'grilleA', key: 'grilleA', ends: [[-1.4, 0.12, 0], [1.4, 0.12, 0]], thick: 0.04, from: bowlWay(-1.3, 0.3), gone: ['rail'] },
  { mission: '04-new-year', act: 'The bowl', prop: 'grilleB', key: 'grilleB', ends: [[-1.4, 0.12, 0], [1.4, 0.12, 0]], thick: 0.04, from: bowlWay(-1.3, 0.3), gone: ['rail'] },
  { mission: '04-new-year', act: 'The bowl', prop: 'grilleS', key: 'grilleS', ends: [[-3, 0.12, 0], [3, 0.12, 0]], thick: 0.04, from: bowlWay(0.3, -1.3), gone: ['rail'] },
];
const d3 = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), LONG = 120_000;
for (const bar of BARS) test(`${bar.mission.slice(0, 2)} ${bar.key}: it goes with his hands and stays where they leave it`, { timeout: LONG }, async () => {
  const { mission, ...level } = (await levelFor(bar.mission))(), g = new Game({ mission: bar.mission, seed: 4, players: [{ id: 0, character: 'raghav', name: '' }] }, { ...level, mission });
  startAt(g, bar.act); g.runtime.act({ director: false });
  const score = (await loadScore(bar.mission))!, time = new Timeline(), w = g.world, prop = g.runtime.prop(bar.prop)!; uses.reset();
  for (const k of bar.over ?? []) g.s.counters[k] = 1;
  if (!prop.active) g.runtime.act({ setProp: bar.prop, active: true });
  const p = g.s.players[0], at = prop.position, [X, Z] = [at[0] + bar.from[0], at[2] + bar.from[1]]; p.position = [X, w.groundHeight(X, Z, at[1]), Z]; p.velocity = [0, 0, 0]; p.vehicle = null;
  const yaw = Math.atan2(-(at[0] - X), -(at[2] - Z));
  // Where it stays it has a body of its own, and that is there as soon as it goes: no wall for itself.
  const own = (w.panelBase(SET_ID) ?? NaN) + (g.mission.set?.things ?? []).findIndex((thing) => thing.key === bar.key);
  let was: Note | undefined, bright = -1, goes = -1, held = 0, seq = g.s.time;
  const points = (n: Note, count: number) => Array.from({ length: count }, (_, i) => { const t = i / (count - 1); return placed(n, [0, 1, 2].map((k) => bar.ends[0][k] + (bar.ends[1][k] - bar.ends[0][k]) * t) as Vec3); });
  for (let t = 0; t < 30 * 7; t++) {
    p.health = 100;
    const open = goes >= 0 && !prop.active; g.input(0, { seq: ++seq, moveX: 0, moveY: 0, yaw, pitch: 0, weaponSlot: 0, buttons: t > 5 && !open ? Button.use : 0 });
    const { snapshot, events } = g.tick() as { snapshot: Snapshot; events: never[] }, f = time.read(g.mission, snapshot, events);
    f.eye = [...p.position]; common(f, null, 1, w.course ?? null); score(f); uses.step(1 / 30, snapshot);
    const n = f.notes.find((q) => q.key === bar.key); assert.ok(n, `gone after ${(t / 30).toFixed(1)} s`);
    if (was) {
      const a = points(was, 2), b = points(n, 2), far = Math.max(d3(a[0], b[0]), d3(a[1], b[1])); assert.ok(far < 0.32, `${far.toFixed(2)} m further in the next picture`);
      if (far > 0.002) {
        if (goes < 0) { goes = t; for (const j of w.around(at[0], at[2], 4)) if (bar.gone.includes(w.boxes[j].panel.kind)) w.hp[j] = 0; }
        // What he holds may touch his hands, not his body, and he stands still.
        for (const [x, y, z] of points(n, 15)) {
          const up = y - p.position[1]; assert.ok(!(up > 0.12 && up < 1.75 && Math.hypot(x - p.position[0], z - p.position[2]) < 0.2), `through him, ${up.toFixed(2)} m up`);
          assert.ok(!w.blocked(x, y - bar.thick, z, bar.thick, bar.thick * 2) || w.boxes[w.stopped]?.owner === own, `in a wall at ${[x - at[0], y - at[1], z - at[2]].map((v) => v.toFixed(2))} after ${((t - goes) / 30).toFixed(1)} s`);
        }
      }
    }
    // Whatever lights the place while he works is still there while the thing moves: in 16 it went dark in the picture in which the bar came free.
    const lamp = f.notes.filter((q) => q.model === 'light' && Math.hypot(q.position[0] - at[0], q.position[2] - at[2]) < 2.5).length; if (t > 20 && goes < 0) bright = lamp; if (goes >= 0 && t - goes < 24) assert.ok(lamp >= bright, `${bright} lamps before, ${lamp} while it moves`);
    const u = uses.of(0); if (u && u.at.every((q) => Math.hypot(q[0] - p.position[0], q[2] - p.position[2]) < 0.85 && q[1] < p.position[1] + 1.9)) held++;
    was = n;
  }
  if (bar.clear) { const near = Math.min(...points(was!, 15).map(([x, , z]) => Math.hypot(x - at[0], z - at[2]))); assert.ok(near > bar.clear, `it stays in the doorway, ${near.toFixed(2)} m from its middle`); }
  assert.ok(goes > 0, 'it has not moved'); assert.ok(!prop.active, 'it is done');
  assert.ok(bar.key === 'barAbove' || held >= 12, `his hands were within reach of it for ${held} ticks`);
});
