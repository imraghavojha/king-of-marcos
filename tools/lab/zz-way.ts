// Scratch of mission 11, read only: times of the ride, and whether the truck fits everywhere on it.
const { levelFor } = await import('./level.ts'); const { Game } = await import('../../src/sim/index.ts');
const { RIDE, at, big, garage } = await import('../../content/missions/11-last-mile/garage.ts'); const { Course } = await import('../../src/shared/course.ts');
console.log(Object.entries(at).map(([k, t]) => `${k} ${(t as number).toFixed(1)}`).join(', ')); console.log(big.steps.map((s) => `${s.id} ${s.after ?? ''}`).join(', '));
const g: any = new Game({ mission: '11-last-mile', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor('11-last-mile'))() as any), w = g.world, c = new Course({ pieces: [garage.pieces![0]] });
c.state.starts[0] = 1; let last: number[] = [], bad = 0, most = 0;
for (let t = 2; t < at.stands * 30; t++) { c.now = t; const { p, r } = c.pose(0, t), said: string[] = [];
  const v = last.length ? Math.hypot(...p.map((n, k) => n - last[k])) * 30 : 0; most = Math.max(most, v); last = [...p];
  for (const f of [-2, 0, 2]) { const x = p[0] + r[6] * f, y = p[1] + r[7] * f, z = p[2] + r[8] * f, h = w.groundHeight(x, z, y + 1); if (w.blocked(x, y + 0.5, z, 1.05, 1.9)) said.push(`blocked at ${f}`); if (Math.abs(h - y) > 0.35 && !(t / 30 > at.lip - 0.2 && t / 30 < at.lands + 0.5)) said.push(`ground ${(h - y).toFixed(2)} at ${f}`); }
  if (said.length && bad++ < 40) console.log((t / 30).toFixed(1), p.map((n) => n.toFixed(1)).join(), said.join(', ')); }
console.log('bad ticks', bad, 'fastest', most.toFixed(1));
const game = new Game({ mission: '11-last-mile', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] } as any, { ...(await levelFor('11-last-mile'))() as any, mission: { ...(await levelFor('11-last-mile'))().mission, course: garage } } as any) as any;
garage.pieces!.forEach((p, i) => p.from && console.log(p.id, 'takes', game.world.course.taken[i].length, 'panels'));
console.log('pillars', w.boxes.filter((b: any) => b.b === 51 && b.panel.kind === 'column' && b.panel.center[1] > 19 && b.panel.center[1] < 20).map((b: any) => { const [x, , z] = b.panel.center, dx = x + 614.23, dz = z + 25.24; return [-0.7037 * dx - 0.7105 * dz, 0.7105 * dx - 0.7037 * dz]; }).filter(([u, v]: number[]) => u > -14 && u < 48 && Math.abs(v) < 14).map((q: number[]) => q.map((n) => n.toFixed(1)).join('/')).join(' '));
