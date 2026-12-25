import { Game } from '../../src/sim/index.ts';
import { carMeets } from '../../src/sim/vehicles.ts';
import { handling } from '../../src/shared/vehicle.ts';
import { arena, config } from '../../tests/sim/arenas.ts';
const kmh = +process.argv[2], x = +(process.argv[3] ?? 0), g = new Game(config(3, 2), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 0] }] } as never) }), [d, p] = g.s.players, v = g.s.vehicles[0];
d.vehicle = 0; d.stance = 'driving'; v.occupants = [d.id]; p.position = [x, 0, -20]; v.position[2] = -20 + handling.pickup.length + 1.2; v.speed = v.driveSpeed = kmh / 3.6;
for (let t = 1; t < 45; t++) { for (const q of g.s.players) g.input(q.id, { seq: t, moveX: 0, moveY: q === d && v.speed * 3.6 < kmh ? 1 : 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick(); const m = carMeets(g)[0], h = handling.pickup;
  console.log(t, 'car', v.speed.toFixed(2), 'front', (h.length + 0.31 - (v.position[2] - p.position[2])).toFixed(3), 'he', p.position.map((n) => n.toFixed(2)).join(), 'v', p.velocity[2].toFixed(2), 'swept', p.swept?.join(), 'thrown', p.motion?.thrown, m ? `MEETS ${m.speed.toFixed(2)} ${m.side} first ${m.first}` : ''); }
