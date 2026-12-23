// Probe the narrow walk-in thresholds when a venue export changes.
import { areas } from '../../content/missions/15-first-day/places.ts';
import { Game } from '../../src/sim/index.ts';
import { loadHeight } from '../../src/shared/height.ts';
import { loadCityTile } from '../../src/shared/city-load.ts';
import { readFileSync } from 'node:fs';
import { Button, type Vec3 } from '../../src/shared/types.ts';
const file = (p: string) => readFileSync('assets/built/city/' + p).buffer;
const ground = loadHeight(file('ground/height.bin')),
  buildings = loadCityTile(file('buildings/tiles/-1_-1.bin')).buildings;
const g = new Game(
  { mission: 'test', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] },
  { ground, buildings },
);
for (const west of [true, false]) {
  const yaw = west ? -1.438 : 0.133;
  const [x, , z] = (west ? areas.westDoor : areas.southDoors).center;
  for (const jump of [-1, 3, 6, 9, 12, 15, 18, 20]) {
    const start: Vec3 = [x + Math.sin(yaw) * 3.7, 0, z + Math.cos(yaw) * 3.7];
    const p = g.s.players[0];
    p.position = start;
    p.velocity = [0, 0, 0];
    p.position[1] = g.world.groundHeight(start[0], start[2], 0.5);
    for (let i = 0; i < 49; i++) {
      g.input(0, { seq: i, moveX: 0, moveY: 1, buttons: i === jump ? Button.jump : 0, yaw, pitch: 0, weaponSlot: 0 });
      g.tick();
    }
    if (process.argv.includes('--strict') && (west ? p.position[0] < x + 1 : p.position[2] > z - 1))
      process.exitCode = 1;
    console.log(
      west ? 'west' : 'south',
      jump,
      p.position.map((n) => +n.toFixed(2)),
    );
  }
}
