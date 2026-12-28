import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { OPEN, TEND } from '../../src/shared/pockets.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import { arena, config } from './arenas.ts';

function camp(n = 1) {
  const g = new Game(config(4, n), { mission: arena({
    id: '02-field', supplies: 'army', weapons: ['pistol'], starts: [[0, 0, 0],[1.1, 0, 0],[4, 0, 0],[9, 0, 0]],
  }), capacity: 64 });
  g.runtime.act({ director: false });
  const run = (ticks: number, keys: number[] = [], moveX = 0) => {
    for (let t = 0; t < ticks; t++) {
      for (const p of g.s.players) g.input(p.id, { seq: g.s.time+1, moveX, moveY: 0, yaw: 0, pitch: 0, buttons: keys[p.id] ?? 0, weaponSlot: 0 });
      g.tick();
    }
  };
  const tap = (b: number[]) => { run(1, b); run(1); };
  run(2);
  return { g, run, tap, open: () => { run(1, [B.bag]); run(OPEN); } };
}

test('kneel in real time, keep three loops, never exceed the reserve across all of them', () => {
  const { g, run, tap } = camp(), p = g.s.players[0];
  run(1, [B.bag]);
  assert.equal(p.stance, 'crouch');
  const t = g.s.time;
  run(OPEN - 1, [B.fire]);
  assert.equal(p.ammo, 15);
  assert.equal(p.reserve, 15);
  assert.equal(g.s.time, t + OPEN - 1);
  run(1);
  tap([B.fire]);
  tap([B.nextPocket]);
  tap([B.jump]);
  assert.deepEqual(p.pack?.loops, ['pistol', 'pistol', null]);
  assert.equal(p.reserve, 11);
  tap([B.bag]);
  for (let i=0; i<2; i++) g.runtime.act({ reward: 'ammo', at: [1,0,0] });
  run(2);
  assert.equal(p.reserve, 26);
  assert.equal(g.s.pickups.length, 1);
  run(1, [B.bag]); run(OPEN);
  tap([B.reload]);
  assert.equal(p.pack?.opened, undefined);
  assert.equal(p.reserve, 28);
});

test('a brick fills two loops and a held button never throws, jumps or shoots on closing', () => {
  const { g, open, run, tap } = camp(), p = g.s.players[0];
  p.holding = 'brick';
  open(); tap([B.fire]);
  assert.equal(p.holding, undefined);
  tap([B.nextPocket]);
  assert.equal(p.pack?.slot, 2);
  tap([B.prevPocket]);
  assert.equal(p.pack?.slot, 0);
  run(1, [B.aim]);
  assert.equal(p.holding, 'brick');
  run(10, [B.aim]);
  assert.equal(p.aiming, false);
  run(1); run(2, [B.aim]);
  assert.equal(p.aiming, true);
  run(1); open(); run(2, [B.bag | B.fire | B.jump | B.throwItem]);
  run(5, [B.fire | B.jump | B.throwItem]);
  assert.equal(p.ammo, 15);
  assert.equal(p.holding, 'brick');
  assert.notEqual(p.stance, 'air');
});

test('a bandage takes two seconds, a hit interrupts it and consumes nothing', () => {
  const { g, run, open, tap } = camp(), p = g.s.players[0];
  g.runtime.act({ reward: 'heal', at: [0.9,0,0] });
  open(); tap([B.jump]);
  assert.equal(p.pack?.loops[0], 'dressing');
  p.health = 30;
  run(1); open(); run(1, [B.reload]); run(TEND-2);
  assert.equal(p.health, 30);
  p.health -= 1; run(1);
  assert.equal(p.pack?.opened, undefined);
  assert.equal(p.pack?.loops[0], 'dressing');
  open(); run(1, [B.reload]); run(TEND);
  assert.equal(p.health, 59);
  assert.equal(p.pack, undefined);
});

test('four separate packs, one offer across a clear reach, no transfer after walking away', () => {
  const { g, open, tap, run } = camp(4), [a,b,c,d]=g.s.players;
  a.holding='phone';
  open(); tap([B.fire]); run(5,[B.use]);
  assert.equal(a.pack?.offering,b.id);
  b.position=[3,0,0]; run(1,[B.use, B.use]);
  assert.equal(a.pack?.loops[0],'phone');
  b.position=[1.1,0,0]; run(1,[B.use]); run(3,[B.use, B.use, B.use, B.use]);
  assert.equal(b.pack?.loops[0],'phone');
  assert.equal(a.pack?.loops[0],null);
  assert.equal(c.pack,undefined);
  assert.equal(d.pack,undefined);
  run(2,[],1);
  assert.equal(a.pack?.opened,undefined);
});

test('a late viewer and a checkpoint keep the selected loop and its contents', () => {
  const { g, open, tap }=camp(4);
  open(); tap([B.nextPocket]); tap([B.fire]);
  const frame=new WorldFrame(), encoder=new SnapshotEncoder(1), decoder=new SnapshotDecoder(1);
  frame.update(g.tick().snapshot);
  const got=decoder.decode(encoder.encode(frame,{tolerance:new Uint8Array(64), budget:1e5,events:[],ref:[0,0,0] as Vec3,stamp:0,echo:null} as never));
  assert.deepEqual(got!.players[0].pack,g.s.players[0].pack);
  const saved=g.save();
  tap([B.reload]);
  g.resumeFrom(saved);
  assert.equal(g.s.players[0].pack?.loops[1],'pistol');
  assert.equal(g.s.players[0].pack?.slot,1);
});

test('an offer cannot cross a wall or override a rescue, and never takes from the giver on refusal', () => {
  const {g,run,open,tap}=camp(2);
  const [a,b]=g.s.players;
  a.holding='phone';
  open(); tap([B.fire]);
  g.world.covered = () => true;
  run(3, [B.use, B.use]);
  assert.equal(b.pack,undefined);
  assert.equal(a.pack?.loops[0],'phone');
  g.world.covered = () => false;
  run(1);
  b.stance='downed';
  b.health=0;
  g.s.kit[1].bleed=300;
  run(2);
  run(46,[B.use]);
  assert.ok(b.health>0);
  assert.equal(a.pack?.opened, undefined);
  assert.equal(a.pack?.loops[0],'phone');
});
