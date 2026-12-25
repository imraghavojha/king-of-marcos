// tools/zz-stairmen.ts <crew> <seed> <until> : every 4 s of `tower`: men alive on the stair and within 25 m of it, by group and by pose, ammunition of the crew, downs, seconds since `nearer`
import { levelFor } from './lab/level.ts'; import { play } from './lab/curve.ts';
const [crew, seed, until] = process.argv.slice(2).map(Number), m = '13-bus-loop';
const level = await levelFor(m); let n = 0, downs = 0;
const c = play({ mission: m, seed, crew, minutes: until / 60 }, level, 1500, (g: any, events: any[]) => {
  const { s } = g, act = g.mission.acts?.[s.step]?.id, a = s.army, v = a.view;
  for (const e of events) if (e.type === 'playerDowned') { downs++; console.log(`  DOWN p${e.player + 1} ${(n / 30).toFixed(0)}s at ${s.players[e.player].position.map((x: number) => x.toFixed(0))}`); }
  if ((act === 'tower' || act === 'queue' && n % 600 === 0) && n % 120 === 0) {
    const on: any = {}, near: any = {}; let k = 0, q = 0, all = 0;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i]) {
      all++; const x = v.x[i] + 608.5, z = v.z[i] + 5.5, d = Math.hypot(x, z), id = (a.groups[a.group[i]] || '-') + (a.passive[i] ? '*' : '');
      if (d < 5.5 && v.y[i] > 13) { on[id] = (on[id] ?? 0) + 1; k++; } else if (d < 25) { near[id] = (near[id] ?? 0) + 1; q++; }
    }
    console.log(`${n / 30}s ${act} all ${all} STAIR ${k} ${JSON.stringify(on)} NEAR ${q} ${JSON.stringify(near)} | crew y ${s.players.map((p: any) => `${p.position[1].toFixed(0)}/${Math.round(p.health)}/${p.ammo + p.reserve + s.kit[s.players.indexOf(p)].spare.reduce((x: number, y: number) => x + y, 0)}`).join(' ')} rest ${JSON.stringify(s.pickups.filter((q: any) => Math.hypot(q.position[0] + 608, q.position[2] + 6) < 50).map((q: any) => [q.kind ?? q.type, ...q.position.map(Math.round)].join(' ')))}`);
  }
  n++;
});
console.log(JSON.stringify({ seconds: c.seconds, finished: c.finished, helped: c.helped, restarts: c.restarts, downs: c.downs }));
process.exit(0);
