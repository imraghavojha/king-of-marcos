// what stands in front of a bus at x,z with yaw: SPOTS='x,y,z,yaw;..'
import { levelFor } from './lab/level.ts'; import { Session } from '../src/lab/session.ts';
const s: any = new Session({ mission: '13-bus-loop', seed: 1, act: process.env.ACT ?? 'out', players: [{ id: 0, character: 'raghav', name: '' }] } as any, (await levelFor('13-bus-loop'))()), g = s.game, w = g.world;
for (const v of g.s.vehicles) console.log('vehicle', v.id, v.kind, v.position.map((c: number) => c.toFixed(1)).join(), 'yaw', v.yaw?.toFixed(2), 'hp', v.health);
for (const q of (process.env.SPOTS ?? '').split(';').filter(Boolean)) {
  const [x, y, z, yaw] = q.split(',').map(Number), dx = -Math.sin(yaw), dz = -Math.cos(yaw), rx = -dz, rz = dx, seen = new Map<string, string>();
  console.log('--', q, 'forward', dx.toFixed(2), dz.toFixed(2));
  for (let a = 0; a <= 12; a += 1) { let row = ''; for (let b = -3; b <= 3; b += 0.5) { const px = x + dx * a + rx * b, pz = z + dz * a + rz * b, gy = w.groundHeight(px, pz, y + 1.2); row += (w.blocked(px, Math.max(gy, y - 0.4) + 0.5, pz, 0.25, 1.6) ? '#' : Math.abs(gy - y) > 0.4 ? (gy > y ? '^' : 'v') : '.');
    for (const j of w.around(px, pz, 0.4)) { const { panel, owner, b: house } = w.boxes[j]; if (owner !== j || !(w.hp[j] > 0)) continue; const c = panel.center, top = c[1] + panel.half[1], low = c[1] - panel.half[1]; if (top > y + 0.35 && low < y + 2.5 && panel.kind !== 'floor') seen.set(c.map((v: number) => v.toFixed(1)).join() + ' ' + panel.kind + ' ' + panel.surface + ' half ' + panel.half.map((v: number) => v.toFixed(1)) + ' of ' + (w.buildings?.[house]?.slug ?? w.buildings?.[house]?.id ?? house), a + '/' + b); } }
    console.log(String(a).padStart(3), row, 'ground', w.groundHeight(x + dx * a, z + dz * a, y + 1.2).toFixed(2)); }
  for (const [k, v] of [...seen].slice(0, 14)) console.log('   ', v, k);
}
process.exit(0);
