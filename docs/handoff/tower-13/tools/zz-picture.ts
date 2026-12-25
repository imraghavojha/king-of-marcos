// tools/lab/zz-picture.ts <crew> <seed>: replays a counted game of 13 to 8:12 (written by tester-q). Added: each second, does what a screen was told of the garage (list at a restore, then the events) agree with the simulation, and has the stair changed anywhere
import { play } from './curve.ts';
import { levelFor } from './level.ts';
import { led } from '../../src/lab/adapter.ts';
import { route } from './route.ts';
const crew = +process.argv[2], seed = +process.argv[3];
const f = (p: any) => p ? p.map((n: number) => n.toFixed(1)).join(',') : '-';
let n = 0; const mirror = new Set<number>(); let set = false, worst = 0, checks = 0; const GX = -608.5, GZ = -5.5; let mine: number[] = [];
const stairs = (g: any) => { const w = g.world; let r = ''; for (let z = -8; z <= -2; z += 0.5) for (let i = 0; i < 13; i++) { const x = -611 + i * 0.5; for (const y0 of [14.8, 18.3, 21.9, 25.2]) { const y = w.groundHeight(x, z, y0); r += y.toFixed(1) + (w.blocked(x, y, z, 0.31, 1.75) ? '#' : ' '); } } return r; }; let first = '';
const c = play({ mission: '13-bus-loop', seed, crew, minutes: 8.2 } as any, await levelFor('13-bus-loop'), 1500, (g: any, events) => {
  const w = g.world; if (!set || events.some((e: any) => e.type === 'mission' && e.phase === 'restore')) { mirror.clear(); for (let i = 0; i < w.boxes.length; i++) if (w.broken(i)) mirror.add(i); set = true; mine = []; for (let i = 0; i < w.boxes.length; i++) { const c = w.boxes[i].panel.center; if (c[0] > -665 && c[0] < -575 && c[2] > -90 && c[2] < 20 && c[1] > 12 && c[1] < 29) mine.push(i); } }
  else for (const e of events as any[]) { const base = w.panelBase(e.building); if (base === undefined) continue; if (e.type === 'panelBreak') mirror.add(base + e.panel); else if (e.type === 'collapse') for (const p of e.panels) mirror.add(base + p); else if (e.type === 'walls') { for (const p of e.gone) mirror.add(base + p); for (const p of e.back) mirror.delete(base + p); } }
  if (n % 30 === 0) { const bad = mine.filter((i) => mirror.has(i) !== w.broken(i) && w.hp[i] >= 0 && w.boxes[i].owner === i && w.boxes[i].panel.health > 0); checks++; if (bad.length) { worst = Math.max(worst, bad.length); console.log('PICTURE', n / 30, bad.length, JSON.stringify(bad.slice(0, 3).map((i) => [i, w.boxes[i].panel.kind, w.hp[i], mirror.has(i), w.boxes[i].panel.center]))); } const now = stairs(g); if (!first) first = now; else if (now !== first) { console.log('STAIR CHANGED', n / 30); first = now; } }
  const s = g.s, t = ++n, goalNow = () => led(g, { objective: s.objective, players: s.players } as any).objective?.target;
  for (const e of events as any[]) if (['playerDowned', 'playerRevived', 'brought', 'line'].includes(e.type) || (e.type === 'mission' && !/^(director|habits)/.test(e.phase))) console.log(`E ${(t / 30).toFixed(1)} G${(s.time / 30).toFixed(0)} ${e.type} ${e.phase ?? e.id ?? ''} ${e.player ?? ''}`);
  if (t % 150 && !(t % 30 === 0)) return;
  if (t % 30) return;
  const goal: any = goalNow();
  const v = s.army.view, a = s.army;
  const ps = s.players.map((p: any, i: number) => {
    let near = 0, close = 99;
    for (let k = 0; k < v.count; k++) if (a.hp[k] > 0) { const d = Math.hypot(v.x[k] - p.position[0], v.z[k] - p.position[2]); if (d < 15 && Math.abs(v.y[k] - p.position[1]) < 4) near++; if (d < close) close = d; }
    const dist = goal ? Math.hypot(p.position[0] - goal[0], p.position[2] - goal[2]) : -1;
    return `p${i}[${f(p.position)} hp${p.health.toFixed(0)} ${p.stance}${p.vehicle !== null ? ' car' : ''}${p.dragging !== undefined ? ' drags' : ''}${p.carrying ? ' carries' : ''} goal ${dist.toFixed(1)}m men<15m ${near}]`;
  });
  let way = '';
  if (goal && t % 450 === 0) way = s.players.map((p: any) => { const r = route(g.world, p.position, goal, 1.5, 60000, 1.6, true); const end = r.points.at(-1); return `route:${r.reached ? 'yes' : r.exhausted ? 'NONE' : 'gave up'} ${r.points.length}pts end ${f(end)} next ${f(r.points[2])}; line ${g.world.covered(p.position[0], p.position[1] + 1.4, p.position[2], goal[0], goal[1] + 1.4, goal[2]) ? 'blocked' : 'free'}`; }).join(' | ');
  console.log(`S ${t / 30} G${(s.time / 30).toFixed(0)} ${g.mission.acts[s.step]?.id} goal ${f(goal)} ${ps.join(' ')} ${way}`);
});
console.log('mirror: seconds compared', checks, 'panels', mine.length, 'worst difference', worst);
console.log('helped', c.helped, 'seconds', c.seconds, 'finished', c.finished);
