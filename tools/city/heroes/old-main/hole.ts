// The fourth way into the attic, played with the game's own movement and guns: up the drummers' risers, three loose boards shot away, and through.
//   node --experimental-strip-types --no-warnings tools/city/heroes/old-main/hole.ts     (needs a staged game in assets/built)
import { readFileSync } from 'node:fs';
import { cutGround, INDEX_PATH, loadCityTile, tilePath, tilesNear } from '../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import { Button, type Vec3 } from '../../../../src/shared/types.ts';
import { Game } from '../../../../src/sim/index.ts';

const bytes = (path: string) => { const b = readFileSync(`assets/built/${path}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`assets/built/${INDEX_PATH}`, 'utf8')), ground = loadHeight(bytes(GROUND_PATH)); cutGround(ground, index.cuts ?? []);
const o = [-4.04, -0.48, -10.575], yaw = -3.0085963111451988, C = Math.cos(yaw), S = Math.sin(yaw), F1 = 5.45, F2 = 11.2;
const world = ([x, y, z]: Vec3): Vec3 => [o[0] + x * C - y * S, o[1] + z, o[2] - x * S - y * C];
const g = new Game({ mission: 'test', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { ground, buildings: tilesNear(index, o[0], o[2], 60).flatMap((t) => loadCityTile(bytes(tilePath(t))).buildings) });
const p = g.s.players[0]; let seq = 0;
const at = (): Vec3 => { const x = p.position[0] - o[0], z = p.position[2] - o[2]; return [x * C - z * S, -(x * S + z * C), p.position[1] - o[1]].map((n) => +n.toFixed(2)) as Vec3; };
const put = (q: Vec3) => { p.position = world(q); p.velocity = [0, 0, 0]; };
/** Face a point and hold these buttons for some ticks. */
const go = (to: Vec3, ticks: number, buttons = 0, ahead = 1, pitch = 0) => {
  for (let i = 0; i < ticks; i++) { const t = world(to), dx = t[0] - p.position[0], dz = t[2] - p.position[2], far = Math.hypot(dx, dz) > 0.2; g.input(0, { seq: seq++, moveX: 0, moveY: far ? ahead : 0, buttons: typeof buttons === 'number' && i % 8 < 4 ? buttons : 0, yaw: Math.atan2(-dx, -dz), pitch, weaponSlot: 0 }); g.tick(); p.health = 100; }
};
let bad = 0; const want = (what: string, ok: boolean) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, at().join(' ')); };

put([-4.42, 2.0, F1]); go([-4.42, 2.0, F1], 10);
go([-4.42, 3.0, 0], 24, Button.jump); go([-4.42, 3.0, 0], 30); want('on the first riser, 1.2 m', Math.abs(at()[2] - F1 - 1.2) < 0.1);
go([-4.42, 3.8, 0], 24, Button.jump); go([-4.42, 3.8, 0], 30); want('on the second, 2.4 m', Math.abs(at()[2] - F1 - 2.4) < 0.1);
go([-3.8, 4.7, 0], 50, Button.jump); want('on the gallery, 3.55 m', Math.abs(at()[2] - F1 - 3.55) < 0.1);
go([-3.95, 5.55, 0], 30); go([-3.95, 5.0, 0], 60, Button.jump); want('no way up while the boards are whole', at()[2] < F2 - 1);
go([-3.95, 5.5, 0], 40); const hole = world([-4.05, 6.35, F2]), boards = () => Math.abs(g.world.groundHeight(hole[0], hole[2], hole[1] + 0.3) - hole[1]) < 0.1, before = p.ammo;
want('the boards are there', boards()); let ticks = 0; while (boards() && ticks < 300) { go([-4.05, 6.35, 0], 8, Button.fire, 0, 1.0); ticks += 8; }
want(`the boards are gone after ${before - p.ammo} pistol rounds from the gallery`, !boards());
go([-4.1, 6.3, 0], 24, Button.jump); go([-4.1, 6.3, 0], 30); want('on the drum box', Math.abs(at()[2] - F1 - 3.97) < 0.1);
go([-4.1, 4.4, 0], 60, Button.jump); go([-4.1, 4.4, 0], 60); want('through the hole, in the attic', Math.abs(at()[2] - F2) < 0.15);
go([-4.05, 6.4, 0], 80); want('and back down on foot', at()[2] < F2 - 1);
process.exitCode = bad ? 1 : 0;
