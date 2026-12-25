// The lab's own stranger game, replayed exactly, told second by second: tools/zz-lost.ts <mission> <seed> <act,act> : second, act, place, goal, how far, what draws most, men near
import { levelFor } from './lab/level.ts'; import { stray, Senses } from './lab/stranger.ts'; import { Session } from '../src/lab/session.ts'; import { actOf, led } from '../src/lab/adapter.ts';
const [mission, q, want] = [process.argv[2], +process.argv[3], (process.argv[4] ?? '').split(',')], step = Session.prototype.step, look = Senses.prototype.look; let list: any[] = [], done = false;
Senses.prototype.look = function (s: any) { return (list = look.call(this, s)); };
const last = want[want.length - 1];
Session.prototype.step = function (this: any, ...a: any[]) {
  const r = (step as any).apply(this, a), s = r.snapshot, act = actOf(s), p = s.players[0]; for (const e of r.events) if (e.type === 'mission' && want.includes(act)) console.log(`   ${(s.tick / 30).toFixed(0)} ${e.phase}`);
  if (s.tick % 30 === 0 && want.includes(act)) { const g = led(this.game, s).objective, at = p.position, to = g?.target, v = s.soldiers; let near = 0; for (let j = 0; j < v.count; j++) if (v.health?.[j] !== 0 && Math.hypot(v.x[j] - at[0], v.z[j] - at[2]) < 30 && Math.abs(v.y[j] - at[1]) < 6) near++;
    const far = (d: any) => Math.hypot(d.at[0] - at[0], d.at[1] - at[1], d.at[2] - at[2]), f = a[0]?.[0];
    console.log(`${s.tick / 30} ${act} ${at.map((x: number) => x.toFixed(1))} yaw ${(f?.yaw ?? 0).toFixed(1)} goal ${to?.map((x: number) => x.toFixed(0))} ${to ? Math.hypot(to[0] - at[0], to[2] - at[2]).toFixed(0) : '-'} men ${near} | ${list.filter((d) => far(d) < 30).sort((x, y) => far(x) - far(y)).slice(0, 5).map((d) => `${d.name}@${d.at.map((x: number) => x.toFixed(0))}`).join(' ')}`); }
  if (want.includes(act)) done = true; else if (done && s.tick % 30 === 0 && !want.includes(act)) { process.exitCode = 0; process.stdout.write('', () => process.exit(0)); }
  return r;
};
const r = await stray({ mission, seed: q, players: [{ id: 0, character: 'raghav', name: '' }] } as any, (await levelFor(mission))(), q, 25 * 1800, () => false);
console.log(JSON.stringify(r.stray.acts)); process.stdout.write('', () => process.exit(0));
