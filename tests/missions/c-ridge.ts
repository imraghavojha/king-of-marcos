// Exercise the shell pack's alternate ascent, truce and handoff at real
// heights. Use only when Old Main's shell is installed without rooms.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { GROUND_PATH } from '../../src/shared/height.ts';
import { tilePath } from '../../src/shared/city-load.ts';
import { Button } from '../../src/shared/types.ts';
import main from '../../content/missions/16-first-day/index.ts';

function bytes(path: string) {
  const b = readFileSync('assets/built/' + path);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
}
const g = new Game(
  { mission: main.id, seed: 11, players: [{ id: 0, name: '', character: 'raghav' }] },
  {
    mission: main,
    ground: bytes(GROUND_PATH),
    tiles: [bytes(tilePath('-1_-1'))],
  },
);
const [x, y, z] = g.point('upper');
if (g.world.groundHeight(x, z, y + 0.5) >= y - 2) {
  console.log('Upper floor present. Shell fallback is retired.');
} else {
  g.runtime.begin(main.objectives.findIndex((o) => o.id === 'Find the split stair'));
  const p = g.s.players[0];
  p.position = [...g.point('ladder')];
  const reached = new Set<string>();
  for (let i = 0; i < 2400; i++) {
    const id = g.runtime.id,
      target = g.s.objective?.target ?? p.position;
    if (!reached.has(id)) {
      console.log(id, p.position.map((n) => n.toFixed(1)).join(','));
      reached.add(id);
    }
    if (id === 'Go back downstairs') break;
    const [dx, dz] = [p.position[0] - target[0], p.position[2] - target[2]];
    const climb = p.position[1] < 23 && i < 244;
    g.input(0, {
      moveX: 0,
      moveY: climb || Math.hypot(dx, dz) > 0.55 ? 1 : 0,
      seq: i + 1,
      buttons: id === 'Hold the rope' ? Button.use : 0,
      yaw: climb ? 1.7 : Math.atan2(dx, dz),
      pitch: 0,
      weaponSlot: 0,
    });
    g.tick();
  }
  assert.ok(reached.has('Scale the household ladder'));
  assert.ok(reached.has('Go back downstairs'));
}
