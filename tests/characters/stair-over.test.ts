// Under the slope of a stair he fits upright, and still bows his back and lowers his head. In the open he does not.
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

test('whoever walks under the slope of a stair bows his back and lowers his head, and stands straight again behind it', { skip: !existsSync(root + 'motion.json') }, () => {
  const f = readFileSync('src/client/characters/mover/poses.bin'), db = new Database(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength)), m = JSON.parse(readFileSync(root + 'motion.json', 'utf8')), bin = readFileSync(root + 'motion.bin');
  const rig = new Rig({ parent: m.parents, rest: Float32Array.from(m.rest.flat()), tips: m.tips, frames: new Int16Array(bin.buffer, bin.byteOffset, bin.length / 2), clean: db, clips: Object.fromEntries(m.clips.map((c: { name: string }) => [c.name, c])) } as never, grips(JSON.parse(readFileSync(root + 'grips.json', 'utf8'))));
  const g = new Game(config(), { mission: arena() }), w = g.world, open = w.blocked.bind(w);
  // The underside of a flight 1.9 m over the floor, from 3 to 7 m ahead of him.
  let over = true;
  (w as { blocked: unknown }).blocked = (x: number, y: number, z: number, r: number, h: number, ...more: []) => open(x, y, z, r, h, ...more) || (over && z < -3 && z > -7 && y + h > 1.9 && y < 2.1);
  const ray = w.ray.bind(w);
  (w as { ray: unknown }).ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number) => {
    if (over && dy === 1 && z < -3 && z > -7 && y < 1.9 && y + limit > 1.9) { w.distance = 1.9 - y; return 0; }
    return ray(x, y, z, dx, dy, dz, limit);
  };
  const head = (slope: boolean) => {
    over = slope;
    const a = new Animator(rig); let p = { ...structuredClone(g.s.players[0]), position: [0, 0, 0] as [number, number, number], motion: newMotion(), yaw: 0, weapon: 'carbine' } as (typeof g.s.players)[0];
    const s = { state: p, position: p.position, yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Parameters<Animator['update']>[1], under: number[] = [], after: number[] = [];
    for (let t = 1; t < 150; t++) {
      const last = [...p.position];
      p = structuredClone(stepMovement(p, { seq: t, moveX: 0, moveY: 1, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }, w)) as typeof p;
      for (const k of [0.5, 1]) { s.state = p; s.position = last.map((v, j) => v + (p.position[j] - v) * k) as typeof p.position; a.update(1 / 60, s, w as never, null as never); const z = s.position[2], h = a.pose.p[B.head * 3 + 1]; if (z < -4 && z > -6.4) under.push(h); if (z < -8.5) after.push(h); }
    }
    assert.ok(under.length > 20 && after.length > 20);
    return [under, after].map((l) => l.reduce((x, y) => x + y) / l.length);
  };
  const [bowed, straight] = head(true), [free] = head(false);
  assert.ok(free - bowed > 0.1, `his head is ${((free - bowed) * 100).toFixed(0)} cm lower under it`);
  assert.ok(Math.abs(straight - free) < 0.03, `and ${((free - straight) * 100).toFixed(0)} cm behind it`);
});
