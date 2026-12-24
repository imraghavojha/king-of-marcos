// Mrs. Ybarra of mission 11 inside of a wreck on the Square: 64 positions, he stands ten metres away and does nothing. Does she get out within 30 s?
//   ROOT=<checkout> node --experimental-strip-types --no-warnings tools/lab/m11-wreck.ts <name> <part> <parts>        for example  new 0 2  and  new 1 2
import { pathToFileURL } from 'node:url';
const R = (process.env.ROOT ?? new URL('../../', import.meta.url).pathname).replace(/\/$/, ''), from = (p: string) => import(pathToFileURL(`${R}/${p}`).href);
const { levelFor } = await from('tools/lab/level.ts'), { Session } = await from('src/lab/session.ts');
const make = await levelFor('11-last-mile'), flat = (a: any, b: any) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const sum: any = {};
const HER = [-135.38, -26.77, 669.42], spare = false, [part, parts] = process.argv.slice(3).map(Number); let n = 0;
for (const far of [1.3, 1.8]) for (let k = 0; k < 4; k++) for (let m = 0; m < 8; m++) {
  if (n++ % parts !== part) continue;
  const x = HER[0] + Math.cos(2.4) * far, z = HER[2] - Math.sin(2.4) * far;
  const session = new Session({ mission: '11-last-mile', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, make()), g = session.game, s = g.s, p = s.players[0], w = g.world;
  s.next = 'run';
  const tick = () => { const v = s.army.view; for (let i = 0; i < v.count; i++) s.army.hp[i] = 0; s.director.enabled = false; p.health = 100; s.counters['pack/next'] = 1e9; session.step([{ seq: s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }], [0, 0]); };
  for (let t = 0; t < 6; t++) tick();
  const truck = s.vehicles.find((c: any) => c.tag === 'truck')!, yaw = k * Math.PI / 4, y = w.groundHeight(x, z, -24);
  truck.throttleLocked = false; delete truck.held; truck.position = [x, y, z]; truck.yaw = yaw; truck.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; truck.speed = 0; truck.velocity = [0, 0, 0]; truck.occupants = [];
  Object.assign(s.counters, { stolen: 0, lid: 0, her: 1, 'her/car': truck.id }); delete s.counters['her/by'];
  // Every other car out of the way, one of them ten metres off if asked for.
  let other: any; for (const c of s.vehicles) if (c !== truck && flat(c.position, truck.position) < 45) { if (!other && c.kind !== 'horse' && c.health > 60) other = c; else c.position = [c.position[0] + 300, c.position[1], c.position[2]]; }
  p.vehicle = null; const at = (r: number, a: number) => [x + Math.cos(a) * r, 0, z + Math.sin(a) * r];
  // The first free place ten metres away, for him and for the car.
  const free = (a0: number, wide: number) => { for (let n = 0; n < 12; n++) { const q = at(10, a0 + n * 0.52); q[1] = w.groundHeight(q[0], q[2], y + 1); if (Math.abs(q[1] - y) < 1.5 && !w.blocked(q[0], q[1] + 0.3, q[2], wide, 1.6)) return q; } return null; };
  const him = free(m * Math.PI / 4, 0.5), there = free(4.2, 1.6); if (!him) continue; p.position = him; p.velocity = [0, 0, 0];
  if (other) { if (spare && there) { other.position = there; other.speed = 0; other.velocity = [0, 0, 0]; delete other.held; other.occupants = []; } else other.position = [other.position[0] + 300, other.position[1], other.position[2]]; }
  tick(); truck.health = 0;
  for (let t = 0; t < 8; t++) tick();
  { const h = s.people.find((q: any) => q.id === 'ybarra'); if (h) h.position = [...HER]; }
  let out = -1, blocked = 0, inCar = -1, reached = -1, start: any, moved = 0;
  for (let t = 0; t < 30 * 30; t++) {
    tick(); const h = s.people.find((q: any) => q.id === 'ybarra');
    if (s.counters.her === 1 && out >= 0) { inCar = (t - out) / 30; break; }
    if (s.counters.her !== 3 || !h) continue;
    if (out < 0) { out = t; start = [...h.position]; }
    moved = Math.max(moved, flat(h.position, start)); if (w.blocked(h.position[0], h.position[1] + 0.1, h.position[2], 0.35, 1.6)) blocked++;
    if (reached < 0 && flat(h.position, p.position) < 5) reached = (t - out) / 30;
  }
  const how = out < 0 ? 'never got out' : inCar >= 0 ? 'in the other car' : reached >= 0 ? 'came to him' : moved < 1.5 ? 'STUCK' : 'moved, did not arrive', key = spare ? 'a car beside' : 'no car'; ((sum[key] ??= {})[how] ??= 0); sum[key][how]++;
  if (how === 'STUCK') console.log(process.argv[2], 'wreck', far, 'yaw', k * 45, 'he at', m * 45, how, 'moved', moved.toFixed(1), 'blocked s', (blocked / 30).toFixed(1), 'came', reached.toFixed(1));
}
console.log(process.argv[2], JSON.stringify(sum));
