import test from 'node:test';
import assert from 'node:assert/strict';
import { Herd } from './herd.ts';
import { stands } from '../../../content/missions/15-open-gym/ride.ts';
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
    assert.equal(stagedHorses(ctx), 36, act);
  }
});
