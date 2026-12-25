// Who stands where while too few are near, act by act, and a sum over the whole game that shows whether two commits play the same one.
//   node --experimental-strip-types --no-warnings tools/lab/zz-near.ts <mission id> <crew> <seed> [folder of another checkout]
// `same`: every man and every player, ten times a second, to the last number. With one or two players it has to be the same as before.
// By act: seconds, seconds of danger (a free man within 25 m of somebody on his feet, no truce), the share of them with five free men within
// 10 m and within 25 m, blows begun and landed, downs. Then the groups, free / posed, by metres to the nearest player, on average in that danger.
const [mission, crew, seed, R = process.cwd()] = [process.argv[2], +process.argv[3], +(process.argv[4] ?? 1), process.argv[5]];
const { play } = await import(R + '/tools/lab/curve.ts'), { levelFor } = await import(R + '/tools/lab/level.ts');
const { UNITS } = await import(R + '/src/shared/constants.ts'), RANGED = new Set(['crossbowman', 'longbowman', 'firePot', 'siphoneer', 'netter', 'pavise', 'lantern', 'hookman', 'falconer', 'censer'].map((n) => UNITS.indexOf(n)));
const GOAL = [0, 2, 3, 4, 5], BANDS = [10, 25, 45, 80];
let sum = 0x811c9dc5, f = new Float64Array(1), u = new Uint32Array(f.buffer);
const mix = (x: number) => { f[0] = x; sum = Math.imul(sum ^ u[0], 16777619); sum = Math.imul(sum ^ u[1], 16777619); };
type Row = { s: number; danger: number; five10: number; five25: number; blows: number; hits: number; harm: number; downs: number; by: Record<string, number>; groups: Record<string, number[]>; marks: string[] };
const rows = new Map<string, Row>(), wind = new Map<number, number>();
// ACT=officers AT=-1250,22,20 MOST=200: only from that act on, from that place, so many seconds. TRACE=3: a line every so many seconds.
const { ACT, AT, MOST = '200', TRACE } = process.env;
const watch = (g: any, events: any[]) => {
  const { s } = g, a = s.army, v = a.view, id = g.mission.acts?.[s.step]?.id ?? 'end';
  let r = rows.get(id);
  if (!r) rows.set(id, (r = { s: 0, danger: 0, five10: 0, five25: 0, blows: 0, hits: 0, harm: 0, downs: 0, by: {}, groups: {}, marks: [] }));
  for (const e of events) {
    if (e.type === 'playerHurt') {
      r.hits++; r.harm += e.amount;
      let w = 'nobody near'; for (let i = 0; i < v.count; i++) if (Math.hypot(v.x[i] - e.from[0], v.z[i] - e.from[2]) < 1.5 && !v.engine[i]) { w = a.boss[i] ? 'head' : RANGED.has(v.unit[i]) ? 'shooter' : 'blade'; break; }
      r.by['hit by ' + w] = (r.by['hit by ' + w] ?? 0) + 1;
    }
    if (e.type === 'soldierDeath') r.by.dead = (r.by.dead ?? 0) + 1;
    if (e.type === 'playerDowned') { r.downs++; r.marks.push('down ' + Math.round(s.time / 30)); }
    if (e.type === 'mission' && /^near\//.test(e.phase)) r.marks.push(e.phase + ' ' + Math.round(s.time / 30));
  }
  for (let i = 0; i < v.count; i++) { const w = a.hp[i] > 0 && a.wind[i] > 0 ? 1 : 0; if (w && !wind.get(v.id[i])) { r.blows++; const k = RANGED.has(v.unit[i]) ? 'shots' : 'blade blows'; r.by[k] = (r.by[k] ?? 0) + 1; } wind.set(v.id[i], w); }
  if (s.time % 3 === 0) {
    for (const p of s.players) { mix(p.position[0]); mix(p.position[1]); mix(p.position[2]); mix(p.health); }
    mix(v.count); for (let i = 0; i < v.count; i++) { mix(v.x[i]); mix(v.y[i]); mix(v.z[i]); mix(a.hp[i]); mix(v.pose[i]); }
  }
  if (TRACE && s.time % (30 * +TRACE) === 0) {
    const near: Record<string, string[]> = {};
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || v.engine[i]) continue;
      let d = Infinity; for (const p of s.players) if (p.health > 0) d = Math.min(d, Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]));
      if (d < 60) (near[a.groups[a.group[i]] || '-'] ??= []).push(`${v.pose[i] ? 'p' : ''}${d.toFixed(0)}${Math.abs(v.y[i] - s.players[0].position[1]) > 3 ? '^' : ''}${a.cast[i] ? '!' : ''}${a.wind[i] ? '*' : ''}`);
    }
    console.log(`${(s.time / 30).toFixed(0).padStart(4)} ${id} | ${s.players.map((p: any) => `${p.position.map((x: number) => x.toFixed(0)).join(',')} h${p.health.toFixed(0)}${p.vehicle !== null ? 'V' : ''}`).join(' | ')}\n       ${Object.entries(near).filter(([k]) => !/^life|mounts/.test(k)).map(([k, l]) => k + ' ' + l.join(' ')).join(' ; ')}`);
  }
  if (s.time % 6) return;
  r.s += 0.2;
  const up = s.players.filter((p: any) => p.health > 0);
  if (!up.length || s.weaponsLowered) return;
  const seen: [string, number][] = []; let ten = 0, far = 0;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.engine[i]) continue;
    let d = Infinity;
    for (const p of up) d = Math.min(d, Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) + (Math.abs(v.y[i] - p.position[1]) > 3 ? 12 : 0));
    const free = !v.pose[i] && !a.passive[i] && !a.panic[i];
    if (free && d < 10) ten++; if (free && d < 25) far++;
    const b = BANDS.findIndex((x) => d < x);
    seen.push([a.groups[a.group[i]] || '-', (free ? 0 : 5) + (b < 0 ? 4 : b)]);
  }
  if (!far) return;
  const goal = GOAL[up.length];
  r.danger += 0.2; if (ten >= goal) r.five10 += 0.2; if (far >= goal) r.five25 += 0.2;
  for (const [k, b] of seen) (r.groups[k] ??= Array(10).fill(0))[b] += 0.2;
};
const level = await levelFor(mission);
const c = ACT ? await part() : play({ mission, crew, seed, minutes: 25 } as any, level, 3000, watch);
async function part() {
  const { Session } = await import(R + '/src/lab/session.ts'), { led, place, isComplete, isRestore } = await import(R + '/src/lab/adapter.ts'), { person } = await import(R + '/tools/lab/person.ts'), { CHARACTERS } = await import(R + '/src/shared/constants.ts');
  const who = CHARACTERS.slice(0, crew).map((character: string, id: number) => ({ id, character, name: '' })), session = new Session({ mission, seed, act: ACT, players: who } as any, level()), g = session.game, people = who.map((_: any, i: number) => person(g, seed + i * 31, i)), f = g.s;
  if (AT) { const [x, y, z] = AT.split(',').map(Number); who.forEach((_: any, i: number) => place(g, i, [x + (i % 2) * 3, y, z + (i >> 1) * 3])); }
  let s: any = { tick: 0, players: f.players, soldiers: f.army.view, vehicles: f.vehicles, objective: f.objective, props: f.props, people: f.people, pickups: f.pickups }, events: any[] = [];
  const out = { seconds: 0, finished: false, helped: [], restarts: [] as number[], fell: who.map(() => 0) }, first = f.step;
  while (session.tick < +MOST * 30 && !out.finished && f.step >= first && (f.step === first || !process.env.ONLY)) {
    const to = led(g, s), frames = people.map((p: any) => p.play(to));
    ({ snapshot: s, events } = session.step(frames, ...people.map((p: any) => p.look)));
    watch(g, events);
    for (const e of events) { if (e.type === 'brought') people[s.players.findIndex((p: any) => p.id === e.player)]?.brought(e.yaw); if (e.type === 'playerDowned') out.fell[e.player]++; }
    if (isRestore(events)) out.restarts.push(session.tick / 30);
    if (isComplete(events) || !s.objective) out.finished = true;
  }
  out.seconds = Math.round(session.tick / 30);
  return out;
}
const pc = (x: number, y: number) => (y ? Math.round((100 * x) / y) : 0) + ' %';
console.log(`${mission} crew ${crew} seed ${seed}: ${c.seconds} s, finished ${c.finished}, helped ${c.helped.length}, restarts ${c.restarts.length}, fell ${c.fell.join(' ')}, downs of one player in ten minutes ${((c.fell.reduce((x: number, y: number) => x + y, 0) / crew) / (c.seconds / 600)).toFixed(2)}, same ${(sum >>> 0).toString(16)}`);
for (const [id, r] of rows) {
  console.log(`\n${id}: ${r.s.toFixed(0)} s, danger ${r.danger.toFixed(0)} s, enough within 10 m ${pc(r.five10, r.danger)}, within 25 m ${pc(r.five25, r.danger)}, blows ${r.blows}, wounds ${r.hits} (${r.harm.toFixed(0)}), downs ${r.downs} ${Object.entries(r.by).map(([k, n]) => k + ' ' + n).join(', ')}${r.marks.length ? '   ' + r.marks.join(', ') : ''}`);
  for (const [k, b] of Object.entries(r.groups).filter(([, b]) => b.slice(0, 8).some((x) => x / r.danger > 0.05)).sort((x, y) => y[1].reduce((p, q) => p + q) - x[1].reduce((p, q) => p + q)).slice(0, 14)) {
    const n = b.map((x) => (x / r.danger).toFixed(1).replace('0.0', '.')); console.log('  ' + k.padEnd(22) + ' free <10 <25 <45 <80 more: ' + n.slice(0, 5).join(' ').padEnd(26) + ' posed: ' + n.slice(5).join(' '));
  }
}
