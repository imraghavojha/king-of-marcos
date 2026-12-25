// tools/zz-still.ts <mission> <crew> <seed> <until second> : where players stand, once a second, for the last LAST seconds (120) before the end or before each help
import { levelFor } from './lab/level.ts'; import { UNITS, ANIMS } from '../src/shared/constants.ts'; import { play } from './lab/curve.ts';
const [m, crew, seed, until] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5]];
const level = await levelFor(m), rows: string[] = []; let n = 0, last = ''; const sig: string[] = [];
const r1 = (v: any) => v?.map((c: number) => Math.round(c * 10) / 10).join(',');
let g0: any;
const foes = (s: any) => { const a = s.army, v = a.view; let k = 0; const near: [number, string][] = []; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !a.passive[i] && !v.pose[i]) { const d = Math.min(...s.players.map((p: any) => Math.hypot(v.x[i] - p.position[0], v.y[i] - p.position[1], v.z[i] - p.position[2]))); if (d < 40) { k++; near.push([d, `${UNITS[v.unit[i]]}/${ANIMS[v.anim[i]]}@${Math.round(v.x[i])},${Math.round(v.y[i])},${Math.round(v.z[i])}=${d.toFixed(1)}`]); } } return k + '( ' + near.sort((a, b) => a[0] - b[0]).slice(0, +(process.env.NEAR ?? 2)).map((x) => x[1]).join(' ') + ' )'; };
const FROM = +(process.env.FROM ?? 0);
const c = play({ mission: m, seed, crew, minutes: until / 60 }, level, 1500, (g: any, events: any[]) => {
  g0 = g; const { s } = g, act = g.mission.acts?.[s.step]?.id;
  for (const e of events) if (e.type === 'mission' && !/^(director|habits|encounter)/.test(e.phase)) sig.push(e.phase); else if (e.type === 'playerDowned') sig.push('DOWN');
  if (process.env.KIT && n / 30 >= FROM && n % 90 === 0) console.log(n / 30, 'KIT', JSON.stringify(s.kit[0]), 'weapon', s.players[0].weapon, 'reloading', s.players[0].reloading, 'aiming', s.players[0].aiming, 'look', JSON.stringify(s.players[0].look ?? null));
  if (n % 30 === 0) {
    if (act !== last) { console.log(`== ${n / 30}s act ${act}`); last = act; }
    if (n / 30 >= FROM) console.log(n / 30, act, s.players.map((p: any) => `${r1(p.position)} v${r1(p.velocity)} y${p.yaw?.toFixed(1)} ${p.stance}${p.vehicle ? ' in ' + p.vehicle : ''}${p.climb ? ' climb' : ''} hp${Math.round(p.health)} am${p.ammo}/${p.reserve}+${g.s.kit[s.players.indexOf(p)].spare.reduce((a: number, b: number) => a + b, 0)} use:${p.use ?? ''} d${s.objective?.target ? Math.round(Math.hypot(...p.position.map((c: number, j: number) => c - s.objective.target[j])) * 10) / 10 : '-'}`).join(' | '), '->', r1(s.objective?.target), JSON.stringify(s.objective?.text ?? s.objective?.label ?? ''), 'foes', foes(s), sig.splice(0).join(' '));
  }
  n++;
});
console.log(JSON.stringify({ seconds: c.seconds, finished: c.finished, helped: c.helped, restarts: c.restarts, downs: c.downs }));
process.exit(0);
