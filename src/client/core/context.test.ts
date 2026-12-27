import test from 'node:test';
import assert from 'node:assert/strict';
import { receiveSnapshot } from './context.ts';
import { Playout } from './net-playout.ts';
import type { StatePacket } from '../../shared/codec.ts';
import { newMotion } from '../../shared/movement.ts';
import type { Snapshot } from '../../shared/types.ts';

test('the first frame after a welcome shows the teammate at the checkpoint, even halfway through a tick', () => {
  const net = new Playout(0);
  const packet: StatePacket = {
    tick: 90, epoch: 0, seq: 90, stamp: 0, echo: null, objective: null,
    players: [{
      id: 1, character: 'dhruv', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand',
      health: 100, weapon: 'pistol', ammo: 15, reserve: 30, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(),
    }],
    vehicles: [], world: {}, events: [], channels: [], ids: [], rows: new Int32Array(),
  };
  net.push(packet, 0);
  const [{ snapshot }] = net.advance(0), alpha = net.blend(0);
  assert.ok(alpha > 0 && alpha < 1);
  const before: Snapshot = { ...snapshot, players: [{ ...snapshot.players[0], position: [20, 0, 0] }] };
  const ctx = { previous: before, snapshot: before };
  receiveSnapshot(ctx, snapshot, true);
  const a = ctx.previous.players[0].position[0], b = ctx.snapshot.players[0].position[0];
  assert.equal(a + (b - a) * alpha, 0);
  receiveSnapshot(ctx, before, false);
  assert.equal(ctx.previous, snapshot);
  assert.equal(ctx.snapshot, before);
});
