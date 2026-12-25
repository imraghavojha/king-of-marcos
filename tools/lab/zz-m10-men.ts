// who stands within 45 m of where the mast strikes, when it goes over
import { Game } from '../../src/sim/index.ts';
import { levelFor } from './level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { WAIT } from '../../content/missions/10-epiphany/moment.ts';
const g: any = new Game({ seed: 3, mission: '10-epiphany', players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor('10-epiphany'))()), c = g.runtime; startAt(g, 'star');
for (let n = 0; n < 3000 && !((g.s.time - (c.counters['mo/go'] ?? 1e9)) / 30 > 5); n++) { const p = g.s.players[0]; p.position = [WAIT[0], g.world.groundHeight(WAIT[0], WAIT[2], WAIT[1] + .6), WAIT[2]]; p.velocity = [0, 0, 0]; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0.4, weaponSlot: 0, buttons: 0 }); g.tick(); }
const a = g.s.army, v = a.view; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0) { const d = Math.hypot(v.x[i] + 180, v.z[i] - 695); if (d < 45) console.log(a.groups[a.group[i]], d.toFixed(0), v.x[i].toFixed(1), v.y[i].toFixed(1), v.z[i].toFixed(1), 'pose', v.pose[i], 'unit', v.unit[i]); }
for (let z = 672; z < 709; z += 3) console.log(z, [-192, -188, -184, -180, -176, -172, -168].map((x) => g.world.groundHeight(x, z, -20).toFixed(1) + (g.world.blocked(x, g.world.groundHeight(x, z, -20), z, .3, 1.7) ? 'X' : '')).join(' '));
process.stdout.write('', () => process.exit(0));
