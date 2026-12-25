// node tools/zz-whole.ts <mission> <players> <seed> [minutes]: a whole game by people from person.ts, act by act. One GAME line, one line for each act.
const R = '../'; const [mission, N, q, most] = [process.argv[2], +process.argv[3], +process.argv[4], +(process.argv[5] ?? 35)];
const { levelFor } = await import(R + 'tools/lab/level.ts'); const { Session } = await import(R + 'src/lab/session.ts'); const { person } = await import(R + 'tools/lab/person.ts'); const { led, isComplete, actOf } = await import(R + 'src/lab/adapter.ts');
const s: any = new Session({ mission, seed: q, players: [0, 1, 2, 3].slice(0, N).map((id) => ({ id, character: ['raghav', 'aadin', 'dhruv', 'mohit'][id], name: '' })) } as any, (await levelFor(mission))()), g = s.game;
const ws = g.s.players.map((_: any, i: number) => person(g, q + i * 31, i));
let snap: any = { tick: 0, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups }, last = g.s.players.map((p: any) => p.health), state = g.s, restarts = 0, over = '', act = '', quiet = 0;
interface Row { id: string; ticks: number; near: number; free: number; hits: number; lost: number; downs: number; long: number; at: string; where: string }
const rows: Row[] = [], t0 = Date.now(); let r!: Row;
for (let i = 0; i < 1800 * most && !over; i++) {
  if (Date.now() - t0 > 20 * 60_000) { over = 'machine too slow'; break; }
  let o: any; try { const l = led(g, snap); o = s.step(ws.map((w: any) => w.play(l)), ...ws.map((w: any) => w.look)); } catch (e) { over = 'stopped: ' + String(e).slice(0, 200); break; }
  snap = o.snapshot;
  if (g.s !== state) { state = g.s; restarts++; last = g.s.players.map((p: any) => p.health); }
  const now = actOf(snap) || g.s.objective?.id || '?';
  if (now !== act || !r) { act = now; quiet = 0; rows.push(r = { id: act, ticks: 0, near: 0, free: 0, hits: 0, lost: 0, downs: 0, long: 0, at: '', where: '' }); }
  const a = g.s.army, v = a.view; r.ticks++;
  g.s.players.forEach((p: any, n: number) => {
    let near = false, free = false, hit = false;
    for (let k = 0; k < v.count; k++) { if (!(a.hp[k] > 0) || /^life/.test(a.groups[a.group[k]] ?? '') || v.anim[k] === 28) continue; if (Math.hypot(v.x[k] - p.position[0], v.y[k] - p.position[1], v.z[k] - p.position[2]) > 25) continue; near = true; if (!v.pose[k]) free = true; if (a.wind[k]) hit = true; }
    if (near) r.near++; if (free) r.free++; if (hit) r.hits++;
    if (p.health < last[n]) r.lost += last[n] - p.health; if (p.health <= 0 && last[n] > 0) r.downs++; last[n] = p.health;
    if (n === 0) { quiet = near || snap.weaponsLowered ? 0 : quiet + 1; if (quiet > r.long) { r.long = quiet; r.at = (r.ticks / 30).toFixed(0); r.where = p.position.map((x: number) => x.toFixed(0)).join(); } }
  });
  if (isComplete(o.events)) over = 'finished';
  // LOG=<act>: every ten seconds of it who is where, and what puts them down. Ends after twelve minutes of it.
  if (process.env.LOG === act) {
    for (const e of o.events) if (e.type === 'playerHurt' && g.s.players.find((p: any) => p.id === e.player)?.health <= 0) console.log(`   down ${e.player} at ${(r.ticks / 30).toFixed(0)} s: ${JSON.stringify(e).slice(0, 200)}`);
    if (r.ticks % 300 === 1) { const by: Record<string, number> = {}; for (let k = 0; k < v.count; k++) if (a.hp[k] > 0) { const id = a.groups[a.group[k]] ?? '?'; if (Math.hypot(v.x[k] - g.s.players[0].position[0], v.z[k] - g.s.players[0].position[2]) < 40) by[id] = (by[id] ?? 0) + 1; } console.log(`   ${(r.ticks / 30).toFixed(0)} s big ${g.runtime.big || '-'} restarts ${restarts} | ${g.s.players.map((p: any) => p.position.map((x: number) => x.toFixed(0)).join() + ' ' + Math.round(p.health) + ' ' + p.stance).join(' | ')} | ${Object.entries(by).map(([k, n]) => k + ' ' + n).join(', ')}`); }
    if (r.ticks > 1800 * 12) over = 'logged long enough';
  }
}
const all = rows.reduce((n, x) => n + x.ticks, 0) / 1800, pc = (n: number, x: Row) => Math.round((n / x.ticks / N) * 100) + ' %';
console.log(`GAME ${mission} x${N} seed ${q}: ${over || 'NOT finished'} after ${all.toFixed(1)} min in ${act}, downs ${rows.reduce((n, x) => n + x.downs, 0)}, restarts ${restarts}`);
for (const x of rows) console.log(`  ${x.id} ${(x.ticks / 30).toFixed(0)} s, near ${pc(x.near, x)} (free ${pc(x.free, x)}), attacks ${pc(x.hits, x)}, nobody near for ${(x.long / 30).toFixed(0)} s (until ${x.at} s, ${x.where}), lost ${(x.lost / (x.ticks / 1800) / N).toFixed(0)}/min each, downs ${x.downs}`);
