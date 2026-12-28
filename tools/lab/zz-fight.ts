// zz-fight.ts <recording.json> <from s> <to s> [every s]: who is near him, second by second, when a recording is played on these files.
import { readFileSync } from 'node:fs';
import { Player } from '../../src/lab/session.ts'; import { levelFor } from './level.ts'; import { UNITS } from '../../src/shared/constants.ts';
const [file, from, to, every] = process.argv.slice(2), rec = JSON.parse(readFileSync(file, 'utf8'));
const pl = new Player(rec, (await levelFor(rec.recipe.mission))() as any), g = pl.session.game as any; let ev: any[] = [];
while (pl.session.tick < Math.min(+to * 30, rec.ticks)) {
  const { events } = pl.next(); ev.push(...events); const t = pl.session.tick / 30; if (t < +from) { ev = []; continue; }
  if (pl.session.tick % (30 * +(every ?? 2))) continue;
  const s = g.s, p = s.players[0], a = s.army, v = a.view, near = [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && !v.engine[i]).map((i) => [Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]), i]).sort((x, y) => x[0] - y[0]), awake = near.filter(([, i]) => !v.pose[i]);
  console.log(`${t.toFixed(0)} ${s.objective?.id}|${s.objective?.goal ?? ''} at ${p.position.map((n: number) => n.toFixed(0))} hp${p.health | 0} ${p.weapon} ${p.ammo}/${p.reserve} awake<15:${awake.filter(([d]) => d < 15).length} <40:${awake.filter(([d]) => d < 40).length} | ${awake.slice(0, 6).map(([d, i]) => `${a.groups[a.group[i]]}/${UNITS[v.unit[i]]}@${d.toFixed(0)} o${a.orders[i]}${a.panic[i] ? ' panic' : ''}`).join(', ')} | ${[...new Set(ev.filter((e) => e.type === 'line' || e.type === 'mission' || e.type === 'playerHurt').map((e) => e.phase ?? e.id ?? 'HURT'))].join(' ; ').slice(0, 260)}`); ev = [];
}
console.log('apart', pl.apart);
