// zz-why.ts <repo> <A|B|C>: what a neighbour shut in a patch finds round him, and what stops him.
const [repo, which] = process.argv.slice(2);
const { levelFor } = await import(repo + '/tools/lab/level.ts'), { Game } = await import(repo + '/src/sim/index.ts');
const mission = '12-quiet-floor', C = ({ A: [-473, 58.6], B: [-462.4, 66.8], C: [-476.5, 73.5] } as any)[which], g: any = new Game({ seed: 1, mission, players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor(mission))()), w = g.world, p = g.s.players[0];
for (let i = 0; i < 8; i++) g.tick();
const base = structuredClone(g.s.people[0]), low = (x: number, z: number) => w.groundHeight(x, z, -2);
console.log(which, 'floor', low(C[0], C[1]).toFixed(2));
for (let n = 0; n < 12; n++) {
  const dx = Math.cos((n * Math.PI) / 6), dz = Math.sin((n * Math.PI) / 6), y0 = low(C[0], C[1]);
  const profile = []; for (let r = 0; r <= 4.4; r += 0.2) profile.push((w.groundHeight(C[0] + dx * r, C[1] + dz * r, 60) - y0).toFixed(1));
  let r = 0; while (w.groundHeight(C[0] + dx * r, C[1] + dz * r, 60) - low(C[0] + dx * r, C[1] + dz * r) < 0.25 && r < 6) r += 0.05; while (w.groundHeight(C[0] + dx * r, C[1] + dz * r, 60) - low(C[0] + dx * r, C[1] + dz * r) > 0.25 && r < 12) r += 0.05;
  g.s.people.length = 0; const h = { ...structuredClone(base), id: 'probe' + n, mode: 'follow', player: 0, health: 100, position: [C[0], y0, C[1]] }; delete h.hideAt; delete h.hang; g.s.people.push(h);
  const X = C[0] + dx * (r + 6), Z = C[1] + dz * (r + 6);
  let climbs = 0; for (let k = 0; k < 450; k++) { p.position = [X, low(X, Z), Z]; p.velocity = [0, 0, 0]; const had = g.s.climbs.has(h.id); g.tick(); if (!had && g.s.climbs.has(h.id)) climbs++; }
  const q = h.position, f = g.crowd.flows[0]; f.update(w, ...p.position); const j = f.next(q[0], q[2], w, q[1]);
  console.log(n, 'end', Math.hypot(q[0] - C[0], q[2] - C[1]).toFixed(1) + ' m', 'up ' + (q[1] - y0).toFixed(2), 'to him ' + Math.hypot(q[0] - X, q[2] - Z).toFixed(1), 'climbs', climbs, 'flow', j >= 0 ? `${(f.tx(j) - q[0]).toFixed(1)},${(f.tz(j) - q[2]).toFixed(1)}` : 'none', '|', profile.join(' '));
}
