// Mission 9: he came down from the stair house beside its wall, slid upright down in the wall and folded backwards into a seat with nothing under him. Knees first, then hands, then a step.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Animator } from '../../src/client/characters/players/animator.ts';
import { B, grips } from '../../src/client/characters/players/data.ts';
import { Rig } from '../../src/client/characters/players/skeleton.ts';
import { Database } from '../../src/client/characters/mover/database.ts';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from '../sim/arenas.ts';
const root = 'assets/built/characters/players/';

test('whoever drops six metres straight down beside a wall goes onto his knees, then his hands, clear of the wall, and gets up', { skip: !existsSync(root + 'motion.json') }, () => {
  const f = readFileSync('src/client/characters/mover/poses.bin'), db = new Database(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength)), m = JSON.parse(readFileSync(root + 'motion.json', 'utf8')), bin = readFileSync(root + 'motion.bin');
  const rig = new Rig({ parent: m.parents, rest: Float32Array.from(m.rest.flat()), tips: m.tips, frames: new Int16Array(bin.buffer, bin.byteOffset, bin.length / 2), clean: db, clips: Object.fromEntries(m.clips.map((c: { name: string }) => [c.name, c])) } as never, grips(JSON.parse(readFileSync(root + 'grips.json', 'utf8'))));
  const g = new Game(config(), { mission: arena() }), w = g.world, open = w.blocked.bind(w), out: string[] = [];
  // The wall stands 0.4 m from him on the side of angle `to`: before him, beside him, behind him.
  let to = 0;
  const depth = (x: number, z: number) => -Math.sin(to) * x - Math.cos(to) * z - 0.4;
  (w as { blocked: unknown }).blocked = (x: number, y: number, z: number, r: number, h: number, ...more: []) => open(x, y, z, r, h, ...more) || depth(x, z) > -r;
  for (to of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
    const a = new Animator(rig); let p = { ...structuredClone(g.s.players[0]), position: [0, 6, 0] as [number, number, number], motion: newMotion(), yaw: 0, weapon: 'carbine' } as (typeof g.s.players)[0];
    p.stance = 'air';
    const s = { state: p, position: p.position, yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Parameters<Animator['update']>[1];
    let floored = 0, knees = 0, hands = 0, sits = 0, deep = 0;
    for (let t = 1; t < 150; t++) {
      const last = [...p.position];
      p = structuredClone(stepMovement(p, { seq: t, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }, w)) as typeof p;
      for (const k of [0.5, 1]) {
        s.state = p; s.position = last.map((v, j) => v + (p.position[j] - v) * k) as typeof p.position;
        a.update(1 / 60, s, w as never, null as never);
        if (!p.floored) continue;
        floored++;
        const q = a.pose.p, c = Math.cos(a.yaw), n = Math.sin(a.yaw), at = (j: number) => [c * q[j * 3] + n * q[j * 3 + 2], q[j * 3 + 1], c * q[j * 3 + 2] - n * q[j * 3]];
        const hip = q[1], head = at(B.head), ahead = -(q[B.head * 3 + 2] - q[2]);
        if (Math.min(q[B.calfL * 3 + 1], q[B.calfR * 3 + 1]) < 0.2) knees ||= floored;
        if (Math.min(q[B.handL * 3 + 1], q[B.handR * 3 + 1]) < 0.2) hands ||= floored;
        if (hip < 0.45 && ahead < 0.05) sits++;
        // The first pictures belong to the flight.
        if (floored > 12) deep = Math.max(deep, depth(head[0], head[2]));
      }
    }
    if (!floored || !knees || !hands || hands < knees || sits > 2 || deep > 0.05) out.push(`wall ${to.toFixed(1)}: floored ${floored}, knees ${knees}, hands ${hands}, sits ${sits}, in the wall ${deep.toFixed(2)}`);
    assert.equal(p.stance, 'stand');
  }
  assert.deepEqual(out, []);
});
