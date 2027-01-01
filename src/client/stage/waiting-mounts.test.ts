import test from 'node:test';
import assert from 'node:assert/strict';
import { Herd } from './herd.ts';
import { COUNT, stall } from '../../../content/missions/15-open-gym/herd.ts';
import { LOOSE_ONES, runs, stands } from '../../../content/missions/15-open-gym/ride.ts';
import { stagedHorses } from '../characters/army/mounts.ts';
import type { ClientContext } from '../core/context.ts';
import type { Frame } from './score.ts';

test('the same loose herd is drawn through the stable acts without doubles for the four real mounts', () => {
  const [x, y, z] = stands[0].at;
  const ctx = { camera: { position: { x, y, z } }, scene: {}, tier: 'high', alpha: 0 } as unknown as ClientContext;
  const herd = new Herd();
  for (const act of ['stable', 'ready', 'stampede']) {
    const f = { cues: new Map(), t: 0, s: { tick: 1, players: [] }, is: (...acts: string[]) => acts.includes(act), has: () => false } as unknown as Frame;
    herd.update(f, ctx, 1 / 60);
    // Of the stalls the nearest 36. Since 30 December the five that run before the riders wait in the hall as well, and are always drawn.
    assert.equal(stagedHorses(ctx), 36 + LOOSE_ONES.length, act);
  }
  // Nobody is drawn twice: each of them, and each of the four real mounts, has a place of its own, at least a horse's breadth from the next.
  const places = [...Array.from({ length: COUNT }, (_, k) => stall(k).at), ...LOOSE_ONES.map((_, k) => runs(k, -1)!.at), ...stands.map((s) => s.at)];
  for (const [i, a] of places.entries()) for (const b of places.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.9 || Math.abs(a[1] - b[1]) > 2, `two horses at ${a}`);
});
