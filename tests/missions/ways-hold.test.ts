import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Whatever the key opens has to be shut before. Somebody runs at it, walks at it and jumps at it from both sides without the key and does not get through.
// Then it is used, and he walks through. In every mission where the key opens a way. ONLY=02,16 looks at some missions.
interface Way {
  act: string;
  prop: string;
  /** The middle of the opening and which way its wall faces, radians: a panel that stands in it ([building, number]), or the place itself. */
  at: [building: number, panel: number] | [x: number, y: number, z: number, yaw: number];
  /** Half as wide as the opening. */
  half: number;
  /** Seconds after the press until it is open. null: pressing alone does not open it, only what comes later in the act. */
  opens: number | null;
  /** Used before it, so that it opens at once. */
  first?: string;
  /** A beam at the height of his belt: it stops who walks, and who jumps gets over it, as it looks. */
  low?: true;
  /** Only from this side: on the other one somebody is inside already, and the door stands open for him. */
  from?: 1 | -1;
}
const WAYS: Record<string, Way[]> = {
  '02-toll-road': [{ act: 'strip', prop: 'bar', at: [2387.06, -28.1, -359.18, 0.48], half: 1, opens: 1 }, { act: 'gate', prop: 'windlass', at: [20001, 0], half: 1, opens: 8 }],
  '04-new-year': [
    { act: 'Below', prop: 'back', at: [30042, 0], half: 1.4, opens: 1 }, { act: 'Below', prop: 'farBars', at: [30043, 0], half: 1.4, opens: 1 }, { act: 'Below', prop: 'grilleA', at: [30046, 0], half: 1.4, opens: 3 },
    { act: 'Below', prop: 'mouth', at: [30045, 0], half: 1.4, opens: null },
  ],
  '05-still-water': [0, 1].map((k) => ({ act: 'shore', prop: 'knock', at: [30006, k] as [number, number], half: 1, opens: 10, from: 1 as const })),
  '06-home-court': [
    { act: 'pens', prop: 'cell/NW', at: [596.15, -36, 74.7, Math.PI / 2], half: 1, opens: 2 }, { act: 'pens', prop: 'cell/SW', at: [596.6, -36, 88, Math.PI / 2], half: 1, opens: 2 },
    { act: 'pens', prop: 'cell/NE', at: [600.75, -36, 72.5, Math.PI / 2], half: 1, opens: 2 }, { act: 'pens', prop: 'cell/SE', at: [601.35, -36, 89.9, Math.PI / 2], half: 1, opens: 2 },
    { act: 'out', prop: 'bar', at: [30017, 0], half: 1.6, opens: 3, low: true },
  ],
  '09-top-down': [{ act: 'door', prop: 'door', at: [90041, 0], half: 0.75, opens: 2, from: 1 }],
  '10-epiphany': [{ act: 'place', prop: 'waiting', at: [130012, 0], half: 0.55, opens: 2, from: 1 }],
  '12-quiet-floor': [{ act: 'candles', prop: 'exit', at: [120001, 0], half: 0.9, opens: 3, first: 'cable' }, { act: 'candles', prop: 'breakIn', at: [120001, 0], half: 0.9, opens: 3, first: 'cable' }],
  '15-open-gym': [{ act: 'ready', prop: 'gateFront', at: [-1109.8, 21.1, 43.5, -0.777], half: 1, opens: 1, low: true }, { act: 'ready', prop: 'gateCourt', at: [3, 79], half: 1.1, opens: 1 }, { act: 'ready', prop: 'gateEast', at: [3, 580], half: 1, opens: 1 }],
  '16-first-day': [{ act: 'quad', prop: 'bar', at: [160003, 1], half: 1.4, opens: 2, from: -1 }],
};
const skip = existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh', only = process.env.ONLY?.split(',');
for (const [id, ways] of Object.entries(WAYS)) if (!only || only.some((o) => id.startsWith(o)))
  test(`${id}: what the key opens is shut until then, and open after it`, { skip }, async () => {
    const level = await levelFor(id), wrong: string[] = [];
    // Every side on a fresh game: in 9 a man inside puts his shoulder to the door after a while, and in 5 they look who it is.
    for (const way of ways) for (const side of way.from ? [way.from] : [1, -1]) {
      const g = new Game({ mission: id, seed: 4, players: [{ id: 0, character: 'raghav', name: '' }] }, level());
      startAt(g, way.act);
      for (let t = 0; t < 5; t++) g.tick();
      const p = g.s.players[0], i = g.s.props.findIndex((q) => q.id === way.prop), prop = g.s.props[i], w = g.world;
      prop.active = true;
      const box = way.at.length === 2 ? w.boxes[w.panelBase(way.at[0])! + way.at[1]].panel : null, [x, y, z] = box ? box.center : (way.at as number[]), yaw = box ? box.yaw ?? 0 : (way.at as number[])[3];
      // Across the opening, and along its wall.
      const N = [Math.sin(yaw), Math.cos(yaw)], A = [Math.cos(yaw), -Math.sin(yaw)];
      let seq = 1;
      const through = (side: number, how: 'walks' | 'runs' | 'jumps', along = 0, shut = true) => {
        const from: Vec3 = [x + N[0] * 1.9 * side + A[0] * along, 0, z + N[1] * 1.9 * side + A[1] * along];
        from[1] = w.groundHeight(from[0], from[2], y + 0.2);
        Object.assign(p, { position: from, velocity: [0, 0, 0], stance: 'stand', vehicle: null }); delete p.stunt; delete p.floored;
        for (let t = 0; t < 66; t++) {
          p.health = 100;
          if (shut) prop.active = true;
          g.input(0, { seq: seq++, moveX: 0, moveY: 1, yaw: Math.atan2(N[0] * side, N[1] * side), pitch: 0, weaponSlot: 0, buttons: (how === 'walks' ? 0 : Button.sprint) | (how === 'jumps' && t % 20 === 8 ? Button.jump : 0) });
          g.tick();
          const dx = p.position[0] - x, dz = p.position[2] - z;
          if (-(dx * N[0] + dz * N[1]) * side > 0.7) return Math.abs(dx * A[0] + dz * A[1]) < way.half + 0.6;
        }
        return false;
      };
      for (const [how, along] of [['walks', 0], ['runs', way.half * 0.6], ['jumps', -way.half * 0.6]] as const) if (how !== 'jumps' || !way.low)
        if (through(side, how, along)) wrong.push(`${way.prop}: shut, and he ${how} through from side ${side}, ${along.toFixed(1)} m beside the middle`);
      if (way.opens === null || (side < 0 && !way.from)) continue;
      if (way.first) { const k = g.s.props.findIndex((q) => q.id === way.first); g.s.props[k].active = true; g.runtime.activate(k); }
      prop.active = true;
      assert.ok(g.runtime.activate(i), `${way.prop} can be used`);
      for (let t = 0; t < way.opens * 30; t++) { p.health = 100; g.tick(); }
      if (![1, -1].some((from) => [0, way.half * 0.6, -way.half * 0.6].some((along) => through(from, 'walks', along, false)))) wrong.push(`${way.prop}: used, and nobody gets through`);
    }
    assert.deepEqual(wrong, []);
  });
