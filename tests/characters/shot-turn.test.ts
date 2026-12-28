// The host's shot waits up to 0.08 s for the arms that are drawn. By then the barrel is on the target, however far he had to turn round for it.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Animator } from '../../src/client/characters/players/animator.ts';
import { grips } from '../../src/client/characters/players/data.ts';
import { Rig } from '../../src/client/characters/players/skeleton.ts';
import { Database } from '../../src/client/characters/mover/database.ts';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from '../sim/arenas.ts';
const root = 'assets/built/characters/players/';

test('the first picture of the flash has the barrel within eight degrees of the shot', { skip: !existsSync(root + 'motion.json') }, () => {
  const f = readFileSync('src/client/characters/mover/poses.bin'), db = new Database(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength)), m = JSON.parse(readFileSync(root + 'motion.json', 'utf8')), bin = readFileSync(root + 'motion.bin');
  const rig = new Rig({ parent: m.parents, rest: Float32Array.from(m.rest.flat()), tips: m.tips, frames: new Int16Array(bin.buffer, bin.byteOffset, bin.length / 2), clean: db, clips: Object.fromEntries(m.clips.map((c: { name: string }) => [c.name, c])) } as never, grips(JSON.parse(readFileSync(root + 'grips.json', 'utf8'))));
  const g = new Game(config(), { mission: arena() }), w = g.world, late: string[] = [];
  for (const weapon of ['pumpShotgun', 'carbine', 'pistol'] as const) for (const goes of [0, 1]) for (const turn of [0.6, 1.2, 2, 3, -2.8]) for (const pitch of [0, -0.35]) {
    const a = new Animator(rig); let p = { ...structuredClone(g.s.players[0]), position: [0, 0, 0] as [number, number, number], motion: newMotion(), yaw: 0, weapon } as unknown as (typeof g.s.players)[0];
    const s = { state: p, position: p.position, yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Parameters<Animator['update']>[1];
    const line = a.mover!.line, d: [number, number, number] = [-Math.sin(turn) * Math.cos(pitch), Math.sin(pitch), -Math.cos(turn) * Math.cos(pitch)];
    const gun = { position: new Float32Array(3), quaternion: Float32Array.of(0, 0, 0, 1) }; let off = 0;
    for (let t = 1; t <= 43; t++) {
      const shoots = t > 40, last = [...p.position];
      p = structuredClone(stepMovement(p, { seq: t, moveX: 0, moveY: goes, yaw: shoots ? turn : 0, pitch: shoots ? pitch : 0, weaponSlot: 0, buttons: shoots ? 1 : 0 }, w)) as typeof p;
      for (const k of [0.5, 1]) {
        if (t === 43 && k === 1) break; // 5 pictures of a sixtieth: 0.083 s
        s.state = p; s.yaw = p.yaw; s.pitch = p.pitch; s.position = last.map((v, j) => v + (p.position[j] - v) * k) as typeof p.position;
        if (shoots) line.target = d;
        a.update(1 / 60, s, w as never, gun as never);
      }
    }
    off = Math.acos(Math.min(1, line.direction[0] * d[0] + line.direction[1] * d[1] + line.direction[2] * d[2])) * 57.3;
    if (!(off < 8)) late.push(`${weapon} ${goes ? 'walking' : 'standing'} turned ${turn}, ${pitch}: ${off.toFixed(0)} degrees`);
  }
  assert.deepEqual(late, []);
});
