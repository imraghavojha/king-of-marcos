// On a ladder he faces the rungs wherever he looks: only his head goes round, and nothing of him goes through them.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';
import { Animator } from '../../src/client/characters/players/animator.ts';
import { B, grips } from '../../src/client/characters/players/data.ts';
import { Rig } from '../../src/client/characters/players/skeleton.ts';
import { Database } from '../../src/client/characters/mover/database.ts';
import { World } from '../../src/sim/world.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from '../sim/arenas.ts';
import { Button } from '../../src/shared/types.ts';
const root = 'assets/built/characters/players/';

test('who looks round on a ladder keeps his front to the rungs', { skip: !existsSync(root + 'motion.json') }, () => {
  const f = readFileSync('src/client/characters/mover/poses.bin'), db = new Database(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength)), m = JSON.parse(readFileSync(root + 'motion.json', 'utf8')), bin = readFileSync(root + 'motion.bin');
  const rig = new Rig({ parent: m.parents, rest: Float32Array.from(m.rest.flat()), tips: m.tips, frames: new Int16Array(bin.buffer, bin.byteOffset, bin.length / 2), clean: db, clips: Object.fromEntries(m.clips.map((c: { name: string }) => [c.name, c])) } as never, grips(JSON.parse(readFileSync(root + 'grips.json', 'utf8'))));
  const face = 0.7, foot = [0, 0, 0] as [number, number, number], height = 7, ahead = [-Math.sin(face), -Math.cos(face)];
  for (const round of [0, 1.6, 3.1, -2.4]) for (const from of [0.5, -0.3]) {
    const g = new Game(config(), { mission: { ...arena(), ladders: [{ foot, height, face }] } }), w = g.world, a = new Animator(rig);
    let p = { ...structuredClone(g.s.players[0]), position: [-ahead[0] * from, 0, -ahead[1] * from] as [number, number, number], motion: newMotion(), yaw: face, weapon: 'carbine' } as typeof g.s.players[0], on = 0, most = 0, turned = 0, looked = 0, at = '', reach = [9, -9];
    const s = { state: p, position: p.position, yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Parameters<Animator['update']>[1];
    for (let t = 1; t < 62; t++) {
      const last = [...p.position], yaw = face + (from < 0 && !on ? Math.PI : 0) + round * Math.min(1, Math.max(0, (t - 20) / 14));
      p = structuredClone(stepMovement(p, { seq: t, moveX: 0, moveY: 1, yaw, pitch: 0, weaponSlot: 0, buttons: 0 }, w)) as typeof p;
      if (p.motion?.action === 'ladder') on++;
      for (const k of [0.5, 1]) {
        s.state = p; s.yaw = yaw; s.position = last.map((v, j) => v + (p.position[j] - v) * k) as typeof p.position; a.update(1 / 60, s, w as never, null as never);
        if (on < 14) continue;
        const c = Math.cos(a.yaw), n = Math.sin(a.yaw), P = a.pose.p;
        // Metres in front of the foot of the ladder; the rungs are at .32.
        const front = (bone: keyof typeof B) => { const j = B[bone] * 3; return (s.position[0] + P[j] * c + P[j + 2] * n) * ahead[0] + (s.position[2] - P[j] * n + P[j + 2] * c) * ahead[1]; };
        for (const bone of ['pelvis', 'chest', 'neck', 'head'] as const) if (front(bone) > most) { most = front(bone); at = `tick ${t} ${bone}`; }
        for (const bone of ['handL', 'handR'] as const) reach = [Math.min(reach[0], front(bone)), Math.max(reach[1], front(bone))];
        turned = Math.max(turned, Math.abs(Math.atan2(Math.sin(a.yaw - face), Math.cos(a.yaw - face))));
        const q = a.pose.q, h = B.head * 4; looked = Math.atan2(2 * (q[h] * q[h + 2] + q[h + 3] * q[h + 1]), 1 - 2 * (q[h] ** 2 + q[h + 1] ** 2));
      }
    }
    assert.ok(on > 40, `${on} ticks on it`);
    assert.ok(turned < 0.2, `looking ${round} rad round turns him ${turned.toFixed(2)} rad on the rungs`);
    assert.ok(most < 0.2, `${(most * 100).toFixed(0)} cm in front of the foot of the ladder, ${at}`);
    assert.ok(reach[0] > 0.05 && reach[1] < 0.4, `his hands are ${reach.map((v) => v.toFixed(2)).join(' to ')} m in front of its foot, the rungs at .32`);
    assert.ok(Math.abs(round) < 1 ? Math.abs(looked) < 0.2 : Math.sign(looked) === Math.sign(Math.sin(round)) && Math.abs(looked) > 0.8, `his head is turned ${looked.toFixed(2)} for ${round}`);
  }
});

test('sliding down he holds a rail in each hand and his arms do not climb', { skip: !existsSync(root + 'motion.json') }, () => {
  const f = readFileSync('src/client/characters/mover/poses.bin'), db = new Database(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength)), m = JSON.parse(readFileSync(root + 'motion.json', 'utf8')), bin = readFileSync(root + 'motion.bin');
  const rig = new Rig({ parent: m.parents, rest: Float32Array.from(m.rest.flat()), tips: m.tips, frames: new Int16Array(bin.buffer, bin.byteOffset, bin.length / 2), clean: db, clips: Object.fromEntries(m.clips.map((c: { name: string }) => [c.name, c])) } as never, grips(JSON.parse(readFileSync(root + 'grips.json', 'utf8'))));
  const g = new Game(config(), { mission: { ...arena(), ladders: [{ foot: [0, 0, 0], height: 14, face: 0 }] } }), w = g.world, a = new Animator(rig);
  let p = { ...structuredClone(g.s.players[0]), position: [0, 0, 0.5] as [number, number, number], motion: newMotion(), yaw: 0, weapon: 'carbine' } as typeof g.s.players[0], before: number[] = [], most = 0, wide = 9, seen = 0;
  const s = { state: p, position: p.position, yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Parameters<Animator['update']>[1];
  for (let t = 1; t < 130; t++) {
    const last = [...p.position], down = t > 90;
    p = structuredClone(stepMovement(p, { seq: t, moveX: 0, moveY: down ? -1 : 1, yaw: 0, pitch: 0, weaponSlot: 0, buttons: down ? 8 : 0 }, w)) as typeof p;
    for (const k of [0.5, 1]) {
      s.state = p; s.position = last.map((v, j) => v + (p.position[j] - v) * k) as typeof p.position; a.update(1 / 60, s, w as never, null as never);
      const at = (['handL', 'handR', 'footL', 'footR'] as const).flatMap((b) => [0, 1, 2].map((j) => a.pose.p[B[b] * 3 + j]));
      if (t > 102 && t < 122) { seen++; wide = Math.min(wide, -at[0], at[3], -at[6], at[9]); most = Math.max(most, ...at.map((v, j) => Math.abs(v - before[j]))); }
      before = at;
    }
  }
  assert.ok(seen > 30 && p.position[1] > 1, `${p.position[1]}`);
  assert.ok(most < 0.01, `a hand or foot goes ${(most * 100).toFixed(1)} cm in one picture`);
  assert.ok(wide > 0.28 && wide < 0.38, `${wide.toFixed(2)} m from the middle, the rails are at .34`);
});
