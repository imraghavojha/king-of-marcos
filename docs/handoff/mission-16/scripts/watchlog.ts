// watchlog.ts <seed> <step> <habit...>: the very game of the moments test, with a line every 0.4 s of this step: where he is and how far he looks past what matters
import { Game } from '../../src/sim/index.ts';
import { watch } from '../lab/moments.ts';
import { levelFor } from '../lab/level.ts';
import { guideOf } from '../../src/lab/adapter.ts';
import { ANIMS } from '../../src/shared/constants.ts';
const [seed, step, ...habit] = process.argv.slice(2); let t = 0;
const tick = (Game.prototype as any).tick;
(Game.prototype as any).tick = function (this: any) {
  const out = tick.call(this), { s } = this, b = s.acts?.big, act = this.mission.acts?.find((x: any) => x.id === 'breach');
  if (s.objective?.id !== 'breach' || act.big.steps[b?.step]?.id !== step) return out;
  for (const e of out.events ?? []) if (['brought', 'playerHurt', 'playerDowned'].includes(e.type)) console.log('   ', e.type, e.player);
  if (t++ % 12) return out;
  const a = s.army, v = a.view, gd = guideOf(this)?.at ?? [0, 0, 0];
  console.log((t / 30).toFixed(1), ...s.players.map((m: any) => { const to = Math.atan2(m.position[0] - gd[0], m.position[2] - gd[2]), off = Math.atan2(Math.sin(m.yaw - to), Math.cos(m.yaw - to)) * 57.3; return `me ${m.position.map((n: number) => n.toFixed(1))} hp${Math.round(m.health)} ${m.stance} off ${off.toFixed(0)}${m.aiming ? ' AIMS' : ''}${m.stunt ? ' ' + m.stunt.kind : ''}`; }),
    Array.from({ length: v.count }, (_, i) => i).filter((i) => a.hp[i] > 0).map((i): [number, number] => [Math.hypot(v.x[i] - s.players[0].position[0], v.z[i] - s.players[0].position[2]), i]).sort((x, y) => x[0] - y[0]).slice(0, 4).map(([d, i]) => `${a.groups[a.group[i]] ?? '-'} ${d.toFixed(0)}m ${ANIMS[v.anim[i]]}`).join(' | '));
  return out;
};
const level = await levelFor("16-first-day"), w = watch("16-first-day", level as never, "x", habit.join(" ") as never, +seed);
for (const m of w.misses) console.log('MISS', m.what);
