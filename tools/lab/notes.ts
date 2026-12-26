// Starts every act of a mission directly and watches its notes: any that is no number is a value read before it was first written. Usage: node tools/lab/notes.ts <mission> [seconds]; prints one line per act and note.
import { acts } from '../../src/lab/adapter.ts'; import { Session } from '../../src/lab/session.ts'; import { levelFor } from './level.ts'; import { writeFileSync } from 'node:fs';
const [mission, long = '40', only] = process.argv.slice(2), make = await levelFor(mission), list = acts((make() as any).mission).map((a: any) => a.id).filter((a: string) => !only || a === only);
for (const act of list) for (const n of [1, 4]) {
  const s = new Session({ mission, act, seed: 1, players: Array.from({ length: n }, (_, id) => ({ id, character: 'raghav', name: '' })) } as never, make() as never), bad = new Map<string, number>(); let t = 0, note = '';
  const orders = () => Array.from({ length: n }, (_, i) => ({ seq: t, moveX: 0, moveZ: t > 300 ? 1 : 0, yaw: i * 1.6 + Math.floor(t / 90) * 0.7, pitch: 0, buttons: 0 }));
  try { for (; t < Number(long) * 30; t++) { writeFileSync(`${process.env.OUT_DIR ?? '/tmp'}/at-${mission}`, `${mission} ${act} ${n} players, step ${t}`); s.step(orders() as never); const g = s.game as any, c = g.s.counters ?? g.counters ?? g.s.run?.counters; if (!c) { note = 'NO COUNTERS FOUND'; break; }
    for (const k in c) if (typeof c[k] === 'number' && Number.isNaN(c[k]) && !bad.has(k)) bad.set(k, t); s.game.s.players.forEach((p: any) => { if (p.position.some(Number.isNaN) && !bad.has('PLAYER')) bad.set('PLAYER', t); }); const v = g.s.army?.view; if (v) for (let i = 0; i < v.count; i++) if (Number.isNaN(v.x[i] + v.y[i] + v.z[i]) && !bad.has('SOLDIER')) bad.set('SOLDIER unit ' + v.unit[i], t); }
  } catch (e) { note = 'THREW at ' + t + ': ' + String((e as Error).stack).split('\n').slice(0, 3).join(' '); }
  console.log(`${mission} ${act} ${n}: ${note || `${t} steps`}${bad.size ? ' BAD ' + [...bad].map(([k, v]) => `${k}@${v}`).join(', ') : ''}`);
}
