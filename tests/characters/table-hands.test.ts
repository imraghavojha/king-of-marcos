// Before a table: no hand goes through its top or its front, neither on the way to the edge in a vault nor when his knees give after a landing.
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

test('over a table and down right before it his hands stay out of it', { skip: !existsSync(root + 'motion.json') }, () => {
  const f = readFileSync('src/client/characters/mover/poses.bin'), db = new Database(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength)), m = JSON.parse(readFileSync(root + 'motion.json', 'utf8')), bin = readFileSync(root + 'motion.bin');
  const rig = new Rig({ parent: m.parents, rest: Float32Array.from(m.rest.flat()), tips: m.tips, frames: new Int16Array(bin.buffer, bin.byteOffset, bin.length / 2), clean: db, clips: Object.fromEntries(m.clips.map((c: { name: string }) => [c.name, c])) } as never, grips(JSON.parse(readFileSync(root + 'grips.json', 'utf8'))));
  let vaults = 0, landings = 0;
  for (const weapon of ['carbine', 'pistol']) for (const jump of [20, 25, 30, 35, 40]) {
    const g = new Game(config(), { mission: arena(), buildings: [building(wall([0, 0.45, -3.5], [1.2, 0.45, 0.5]))] }), w = g.world, a = new Animator(rig);
    let p = { ...structuredClone(g.s.players[0]), position: [0, 0, 0] as [number, number, number], motion: newMotion(), yaw: 0, weapon } as typeof g.s.players[0], hand = 0, elbow = 0, at = '';
    const s = { state: p, position: p.position, yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Parameters<Animator['update']>[1];
    for (let t = 1; t < 75; t++) {
      const from = [...p.position], go = t > 8 && t < 66, air = p.stance === 'air';
      p = structuredClone(stepMovement(p, { seq: t, moveX: 0, moveY: go ? 1 : 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: (go ? Button.sprint : 0) | (t >= jump && t < jump + 2 ? Button.jump : 0) }, w)) as typeof p;
      if (p.motion?.action === 'vault') vaults++; if (air && p.stance === 'stand' && p.position[2] > -3.4 && p.position[2] < -2.4) landings++;
      for (const k of [0.5, 1]) {
        s.state = p; s.position = from.map((v, j) => v + (p.position[j] - v) * k) as typeof p.position; a.update(1 / 60, s, w as never, null as never);
        const c = Math.cos(a.yaw), n = Math.sin(a.yaw), P = a.pose.p;
        for (const bone of ['handL', 'handR', 'forearmL', 'forearmR'] as const) {
          const j = B[bone] * 3, x = s.position[0] + P[j] * c + P[j + 2] * n, y = s.position[1] + P[j + 1], z = s.position[2] - P[j] * n + P[j + 2] * c;
          const deep = Math.abs(x) < 1.2 && z > -4 ? Math.min(-3 - z, 0.9 - y) : 0;
          if (bone.startsWith('hand')) { if (deep > hand) { hand = deep; at = `tick ${t} ${p.stance} ${bone}`; } } else elbow = Math.max(elbow, deep);
        }
      }
    }
    assert.ok(hand < 0.08, `${weapon}, jump at ${jump}: ${(hand * 100).toFixed(0)} cm in the table, ${at}`);
    assert.ok(elbow < 0.08, `${weapon}, jump at ${jump}: an elbow ${(elbow * 100).toFixed(0)} cm in the table`);
  }
  assert.ok(vaults > 10 && landings > 0, `${vaults} ${landings}`);
});
