// tools/zz-block.ts <crew> <seed> <second,second..> : solid things around the flight of the garage's stair at those seconds: panels, bodies, props; and what differs from the first
import { levelFor } from './lab/level.ts'; import { play } from './lab/curve.ts';
const [crew, seed] = process.argv.slice(2).map(Number), when = process.argv[4].split(',').map(Number), m = '13-bus-loop';
const level = await levelFor(m); let n = 0; const seen = new Map<string, string>();
const P = [-607.5, 17, -5.2], f = (v: any) => [...v].map((c: number) => Math.round(c * 100) / 100).join(',');
play({ mission: m, seed, crew, minutes: (Math.max(...when) + 1) / 60 }, level, 1500, (g: any) => {
  const { s } = g, w = g.world, t = n / 30; n++;
  if (!when.includes(t)) return;
  console.log(`== ${t}s players ${s.players.map((p: any) => f(p.position) + ' ' + p.stance)}`);
  const now = new Map<string, string>();
  for (const j of w.around(P[0], P[2], 3.6)) { const { panel, owner } = w.boxes[j]; if (Math.abs(panel.center[1] - P[1]) > 2.6) continue; now.set('' + j, `${panel.kind}/${panel.build}/${panel.surface} at ${f(panel.center)} half ${f(panel.half)} yaw ${f([panel.yaw])} pitch ${f([panel.pitch])} hp ${Math.round(w.hp[j])}${owner !== j ? ' part of ' + owner : ''}`); }
  for (const [k, x] of now) if (seen.get(k) !== x) console.log((seen.size ? '  CHANGED ' : '  ') + k, x, seen.size ? '| was ' + seen.get(k) : '');
  for (const k of seen.keys()) if (!now.has(k)) console.log('  GONE', k, seen.get(k));
  seen.clear(); for (const [k, x] of now) seen.set(k, x);
  for (const [name, list] of Object.entries(s)) if (Array.isArray(list) && name !== 'players') for (const o of list as any[]) { const at = o?.position ?? o?.at; if (at?.length === 3 && Math.hypot(at[0] - P[0], at[2] - P[2]) < 3 && Math.abs(at[1] - P[1]) < 2.5) console.log('  OBJECT', name, JSON.stringify(o).slice(0, 220)); }
  const grid = []; for (let z = -8; z <= -2.5; z += 0.5) grid.push([z.toFixed(1), ...Array.from({ length: 13 }, (_, i) => { const x = -611 + i * 0.5, y = w.groundHeight(x, z, 18.3); return (w.blocked(x, y, z, 0.31, 1.75) ? '#' : ' ') + y.toFixed(1); })].join(' ')); console.log(grid.join('\n'));
});
process.exit(0);
