// zz-out.ts: a neighbour stands in a closed-in patch of mission 12, and the player outside; then the other way round.
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../lab/level.ts';
const level = await levelFor('12-quiet-floor');
const make = () => new Game({ mission: '12-quiet-floor', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] } as any, level() as any) as any;
let out = 0, inn = 0, all = 0;
for (const at of [[-473.0, 4.8, 58.6], [-462.4, 4.2, 66.8], [-476.5, 4.6, 73.5]]) for (let k = 0; k < 12; k++) for (const back of [false, true]) {
  const g = make(), p = g.s.players[0], a = k * Math.PI / 6;
  let X = 0, Y = 0, Z = 0, ok = false;
  for (let r = 5; r < 12 && !ok; r += 0.5) { X = at[0] + Math.cos(a) * r; Z = at[2] + Math.sin(a) * r; Y = g.world.groundHeight(X, Z, at[1] + 1.5); ok = Math.abs(Y - at[1]) < 1.6 && !g.world.blocked(X, Y, Z, 0.35, 1.75); }
  if (!ok) continue;
  const inside = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.5), at[2]], outside = [X, Y, Z];
  p.position = back ? [...inside] : [...outside];
  g.s.people.length = 0;
  g.s.people.push({ id: 'zz', kind: 'neighbour', position: back ? [...outside] : [...inside], mode: 'follow', player: 0 });
  let near = 999, t = 0;
  for (; t < 600 && near > 1.8; t++) { g.tick(); p.health = 100; p.position = back ? [...inside] : [...outside]; p.velocity = [0, 0, 0]; const h = g.s.people.find((q: any) => q.id === 'zz').position; near = Math.hypot(h[0] - p.position[0], h[2] - p.position[2]); }
  if (!back) all++;
  if (near <= 1.8) back ? inn++ : out++; else console.log(back ? 'in' : 'out', at.join('/'), 'from', outside.map((n) => n.toFixed(1)).join('/'), 'stays', near.toFixed(1), 'm away at', g.s.people.find((q: any) => q.id === 'zz').position.map((n: number) => n.toFixed(1)).join('/'));
}
console.log(`out ${out} of ${all}, in ${inn} of ${all}`);
{ // What the ground looks like there, to all sides: height above the middle each half metre, X where nobody fits.
  const g = make(), w = g.world;
  for (const at of [[-473.0, 4.8, 58.6], [-462.4, 4.2, 66.8], [-476.5, 4.6, 73.5]]) { console.log(at.join('/'), 'floor', w.groundHeight(at[0], at[2], at[1] + 0.5).toFixed(2)); for (let k = 0; k < 8; k++) { let l = '', y0 = w.groundHeight(at[0], at[2], at[1] + 0.5), y = y0; for (let r = 0.5; r <= 6; r += 0.5) { const x = at[0] + Math.cos(k * Math.PI / 4) * r, z = at[2] + Math.sin(k * Math.PI / 4) * r, Y = w.groundHeight(x, z, y + 1.2); l += ' ' + (Y - y0).toFixed(1) + (w.blocked(x, Y, z, 0.25, 1.6) ? 'X' : ''); if (Math.abs(Y - y) < 1.2) y = Y; } console.log('  ' + k * 45 + '°' + l); } }
}
