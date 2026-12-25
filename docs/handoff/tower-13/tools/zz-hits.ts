// tools/lab/zz-hits.ts <crew> <seed> <until>: who breaks the garage's columns and floors in a counted game of 13. Reads only.
import { play } from './curve.ts'; import { levelFor } from './level.ts';
const [crew, seed, until] = process.argv.slice(2).map(Number); let n = 0, wrapped = false; const sum = new Map<number, Record<string, number>>();
const say = () => { for (const [i, by] of sum) if (W.boxes[i].panel.kind === 'column') console.log('COL', i, W.boxes[i].id, W.boxes[i].panel.center.map((x: number) => x.toFixed(1)).join(), 'left', Math.round(W.hp[i]), 'of', W.boxes[i].panel.health, JSON.stringify(by)); }; let W: any;
await play({ mission: '13-bus-loop', seed, crew, minutes: 25 } as any, await levelFor('13-bus-loop'), 1500, (g: any) => {
  n++; const w = (W = g.world);
  if (!wrapped) { wrapped = true; const old = w.damage.bind(w);
    w.damage = (fx: any, i: number, amount: number, imp: any, point: any) => { const c = w.boxes[i].panel.center, mine = c[0] > -665 && c[0] < -575 && c[2] > -90 && c[2] < 10 && c[1] > 12 && ['column', 'floor', 'stair', 'beam'].includes(w.boxes[i].panel.kind), before = w.hp[i];
      if (mine) { const who = (new Error().stack ?? '').split('\n').slice(2, 5).map((l) => (l.match(/at (\S+).*?([\w-]+\.ts:\d+)/) ?? []).slice(1).join(' ')).join(' < '), by = sum.get(i) ?? {}; sum.set(i, by); const key = who.split(' < ')[0]; by[key] = Math.round((by[key] ?? 0) + amount); 
        const r = old(fx, i, amount, imp, point); if (before > 0 && !(w.hp[i] > 0)) console.log(`DEAD ${(n / 30).toFixed(1)} act ${g.s.step} ${w.boxes[i].panel.kind} ${w.boxes[i].id} at ${c.map((x: number) => x.toFixed(1))} last hit ${Math.round(amount)} had ${Math.round(before)} of ${w.boxes[i].panel.health} by ${who}`); return r; }
      return old(fx, i, amount, imp, point); }; }
  if (n / 30 >= until) { say(); process.stdout.write('', () => process.exit(0)); throw new Error('enough'); }
});
