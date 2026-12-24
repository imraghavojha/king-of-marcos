// Why somebody does not see a step of a big moment, half second by half second. For the author of a moment; prints, writes nothing.
//   node --experimental-strip-types --no-warnings tools/lab/zz-lean.ts 09-top-down lean 2 "stays behind"
//   With the new walk: node --import 'data:text/javascript,globalThis.name="?gait=2"' ...
// G seen. s: beside the picture. o: not in the picture at all. v: too high or low. b: something in front of it. z: a speck.
import { inTower, storey } from '../../content/missions/09-top-down/places.ts';
import { gait } from '../../src/shared/gait.ts';
import { levelFor, simBuild } from './level.ts';
import { watch, type Habit } from './moments.ts';
import { Audience, missed, sight } from './view.ts';
const [, , mission, act, seed, habit] = process.argv, lines = new Map<string, { marks: string; notes: string[]; last: string }>();
const after = Audience.prototype.after;
Audience.prototype.after = function (tick, s, events, looks, matters, guide) {
  after.call(this, tick, s, events, looks, matters, guide);
  for (const m of matters) s.players.forEach((p, i) => {
    const key = `${m.step} ${i}`, line = lines.get(key) ?? { marks: '', notes: [], last: '' }, v = sight((this as unknown as { world: Parameters<typeof sight>[0] }).world, this.eyes[i], p, m);
    lines.set(key, line);
    if (tick % 15) return;
    const mark = v.good ? 'G' : !v.middle ? 'o' : Math.abs(v.middle[0]) > 0.7 ? 's' : Math.abs(v.middle[1]) > 0.7 ? 'v' : v.reached < 0.6 ? 'b' : 'z';
    line.marks += mark;
    if (mark !== 'G' && mark !== line.last) { const [x, y] = inTower(p.position[0], p.position[2]); line.notes.push(`${mark}@${(tick / 30).toFixed(1)} (${x.toFixed(1)},${y.toFixed(1)}) floor ${storey(p.position[1] + 0.3)} ${p.stunt?.kind ?? p.stance}${p.aiming ? ' aims' : ''} mid ${v.middle?.map((n) => n.toFixed(1)) ?? '-'} rays ${Math.round(v.reached * 100)}%`); }
    line.last = mark;
  });
};
const r = watch(mission, await levelFor(mission), simBuild(), habit as Habit, Number(seed), act);
console.log(`== ${habit}, seed ${seed}, ${gait.on ? 'new' : 'old'} walk: ${r.misses.length ? 'MISSED ' + r.misses.map((m) => m.step).join(', ') : 'saw it'}`);
for (const x of r.seen.filter((x) => x.ticks > 5)) console.log(`   ${x.step} (${x.player + 1}) ${Math.round((x.good / x.ticks) * 100)}% of ${(x.ticks / 30).toFixed(1)} s${missed(x) ? ' !' : ''}`);
for (const [key, l] of lines) if (/[^G]/.test(l.marks)) console.log(`   ${key}: ${l.marks}\n      ${l.notes.slice(0, 7).join('\n      ')}`);
