// node tools/zz-way.ts <mission> <act> <sees x,y,z of a lamp>...: the way from the start of an act to its goal, a corner every few metres, and which lamps of the stage one sees from there.
const R = '../'; const [mission, act] = [process.argv[2], process.argv[3]]; const from = process.argv[4]?.split(',').map(Number), goal = process.argv[5]?.split(',').map(Number);
await import(R + 'tools/lab/gait.ts');
const { levelFor } = await import(R + 'tools/lab/level.ts'); const { Session } = await import(R + 'src/lab/session.ts'); const { Senses } = await import(R + 'tools/lab/stranger.ts'); const { led } = await import(R + 'src/lab/adapter.ts'); const { loadScore } = await import(R + 'src/client/stage/missions.ts'); const { route } = await import(R + 'tools/lab/route.ts'); const { Body } = await import(R + 'tools/lab/players.ts');
const s: any = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act } as any, (await levelFor(mission))()), g = s.game, senses = new Senses(g, await loadScore(mission)), body = new Body(g.world, 1);
s.do({ do: 'god', on: true }); let snapshot: any, list: any[] = [];
for (let i = 0; i < 40; i++) { const r = s.step([{ seq: 0, moveX: 0, moveY: 0, yaw: g.s.players[0].yaw, pitch: 0, buttons: 0, weaponSlot: 0 }]); snapshot = r.snapshot; senses.hear(r.events); list = senses.look(snapshot); }
const to = goal ?? led(g, snapshot).objective.target, p = from ?? snapshot.players[0].position, way = route(g.world, p, to, 1.5, 90000);
console.log('broken', senses.broken, 'goal', to.map((x: number) => x.toFixed(0)).join(), 'reached', way.reached, 'corners', way.points.length);
let run = 99, last = p; let sum = 0;
for (const q of way.points) { const d = Math.hypot(q[0] - last[0], q[2] - last[2]); run += d; sum += d; last = q; if (run < 7) continue; run = 0;
  const dist = (x: any) => Math.hypot(x.at[0] - q[0], x.at[1] - q[1], x.at[2] - q[2]);
  console.log(`${sum.toFixed(0)} m ${q.map((x: number) => x.toFixed(1)).join()} | ` + list.filter((d) => d.kind !== 'noise' && dist(d) < 70 && body.sees(q, d.at[0], d.at[1] + 0.2, d.at[2])).map((d) => [d, d.pull * (1.15 - dist(d) / 70)] as any).sort((a: any, b: any) => b[1] - a[1]).slice(0, 6).map(([d, w]: any) => `${d.kind[0]}:${d.name} ${dist(d).toFixed(0)}m ${w.toFixed(1)}`).join(', ')); }
process.stdout.write('', () => process.exit(0));
