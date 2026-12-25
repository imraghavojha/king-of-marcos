// Scratch, not for the patch: in one game, who hurts him in each act, how many rounds he has, how far the shooters stand.
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { actOf, isRestore } from '../../src/lab/adapter.ts';
import { rounds } from './balance.ts';
import { play, type Turn } from './curve.ts';
import { levelFor } from './level.ts';
import { pool, worker } from './pool.ts';

worker<Turn, string>(import.meta.url, async (t) => {
  interface A { from: number; to: number; downs: number; restarts: number; hurt: Map<string, [number, number, number]>; first: number; last: number; shots: number; kills: number; gun: Set<string> }
  const acts = new Map<string, A>();
  play(t, await levelFor(t.mission), 1500, (g, events) => {
    const id = g.mission.acts?.[g.s.step]?.id ?? 'end', v = g.s.army.view, p = g.s.players[0], [have] = rounds(g, 0);
    let a = acts.get(id);
    if (!a) acts.set(id, (a = { from: g.s.time / 30, to: 0, downs: 0, restarts: 0, hurt: new Map(), first: have, last: have, shots: 0, kills: 0, gun: new Set() }));
    a.to = g.s.time / 30; a.last = have; a.gun.add(p.weapon);
    if (isRestore(events)) a.restarts++;
    for (const e of events) {
      if (e.type === 'playerDowned') a.downs++;
      if (e.type === 'shot') a.shots++;
      if (e.type === 'soldierDeath') a.kills++;
      if (e.type === 'playerHurt') {
        let best = 3, name = 'other';
        for (let i = 0; i < v.count; i++) { const d = Math.hypot(v.x[i] - e.from[0], v.z[i] - e.from[2]); if (d < best) { best = d; name = (g.s.army.boss[i] ? 'boss ' : '') + UNITS[v.unit[i]]; } }
        const h = a.hurt.get(name) ?? [0, 0, 0]; h[0] += e.amount; h[1]++; h[2] += Math.hypot(e.from[0] - p.position[0], e.from[2] - p.position[2]); a.hurt.set(name, h);
      }
    }
  });
  return [`\n== ${t.mission} seed ${t.seed}`, ...[...acts].map(([id, a]) => `${id}: ${Math.round(a.from)}-${Math.round(a.to)} s, downs ${a.downs}, restarts ${a.restarts}, rounds ${a.first}->${a.last}, shots ${a.shots}, kills ${a.kills}, guns ${[...a.gun].join('/')}; hurt by ${[...a.hurt].sort((x, y) => y[1][0] - x[1][0]).slice(0, 4).map(([n, [d, c, far]]) => `${n} ${Math.round(d)} (${c}x at ${Math.round(far / c)} m)`).join(', ') || '-'}`)].join('\n');
});
if (!process.send) {
  const turns = process.argv.slice(2).map((x) => { const [m, s] = x.split(':'); return { mission: CAMPAIGN.find((id) => id.startsWith(m))!, seed: Number(s), crew: 1, minutes: 25, who: 'ordinary' as const }; });
  await pool<Turn, string>(fileURLToPath(import.meta.url), turns, '', (_, out) => console.log(out), false, 4);
}
