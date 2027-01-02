// tools/heavy.sh node --experimental-strip-types --no-warnings tools/films/play.ts 08 [act ...] [--seconds 60] [--every 3] [--out reports/films/play]
// The sequences during play, judged like the films: somebody who plays like a person goes through an act, and the people and things of the stage are looked at picture by picture through his camera. See README.md.
// The lens is not judged here: the camera in play has its own meter (src/client/core).
import './page.ts';
import { mkdirSync, writeFileSync } from 'node:fs';
import { CAMPAIGN } from '../../content/missions/index.ts';
import type { Fault, Kind } from './judge.ts';
const { open } = await import('./stage.ts'), { Judge } = await import('./judge.ts'), { person } = await import('../lab/person.ts'), { contender } = await import('../lab/plays.ts'), { led, bigStep, actOf } = await import('../../src/lab/adapter.ts');
const args = process.argv.slice(2), option = (n: string, or: string) => { const i = args.indexOf('--' + n); return i < 0 ? or : args.splice(i, 2)[1]; };
const out = option('out', 'reports/films/play'), every = Number(option('every', '3')), seconds = Number(option('seconds', '60')), seed = Number(option('seed', '1')), limit = Number(option('limit', '9999')), [number, ...acts] = args, mission = CAMPAIGN.find((m) => m.startsWith(number.padStart(2, '0') + '-'))!;
const KINDS = new Set<Kind>(['seat', 'sole', 'air', 'alone', 'hangs', 'grip', 'pierced']);
interface Span extends Fault { from: number; to: number; pictures: number; when: number; step: string; at: number[] }
mkdirSync(out, { recursive: true });
for (const act of acts.length ? acts : [undefined]) {
  const begun = performance.now(), s = await open(mission, act), judge = new Judge(s), { game, session } = s, who = person(game, seed), wins = contender(game, 0), spans = new Map<string, Span>(), steps: string[] = [];
  session.do({ do: 'god', on: true }); session.do({ do: 'ammo', on: true });
  let n = 0, broken = '';
  for (let i = 0; i < seconds * 30; i++) {
    if ((performance.now() / 1000) > limit) { broken = `stopped after ${limit} s`; break; }
    // The film before it is not the question here.
    if (s.reel.active) s.reel.stop(s.ctx);
    who.gaze = null;
    const frame = wins(who.play(led(game, s.snapshot)), (yaw) => { who.gaze = [yaw, 0]; });
    for (const e of await s.step(undefined, { frame, look: [...who.look] as [number, number] })) if (e.type === 'brought') who.brought(e.yaw);
    const step = `${actOf(s.snapshot)}/${bigStep(game) ?? ''}`; if (step !== steps.at(-1)) steps.push(step);
    if (i % every) continue;
    n++;
    for (const f of judge.picture(s.now, false)) {
      if (!KINDS.has(f.kind) || /^player/.test(f.who)) continue;
      const key = `${f.kind}|${f.who}|${f.note.replace(/\d+/g, '#')}`; let span = spans.get(key);
      if (!span) spans.set(key, (span = { ...f, from: s.now, to: s.now, pictures: 0, when: s.now, step, at: s.snapshot.players[0].position.map((v) => +v.toFixed(1)) }));
      span.to = s.now; span.pictures++; if (Math.abs(f.cm) > Math.abs(span.cm)) Object.assign(span, { cm: f.cm, when: s.now, note: f.note, step });
    }
  }
  const faults = [...spans.values()].filter((f) => f.pictures >= 3);
  writeFileSync(`${out}/${number.padStart(2, '0')}-${act ?? 'start'}.json`, JSON.stringify({ mission, act, seconds: s.now, pictures: n, steps, people: judge.people, moving: judge.moving, warnings: [...s.warnings], faults }, null, 1));
  console.log(`\n${number} ${act ?? 'start'}: ${s.now.toFixed(0)} s of play, ${n} pictures, ${judge.people} people, ${((performance.now() - begun) / 1000).toFixed(0)} s${broken && `, ${broken}`}${s.warnings.size ? `, ${s.warnings.size} warnings: ${[...s.warnings][0].slice(0, 160)}` : ''}\n  ${steps.join(' > ')}`);
  for (const f of faults.sort((a, b) => a.from - b.from)) console.log(`  ${f.kind.padEnd(7)} ${f.from.toFixed(1)}–${f.to.toFixed(1)} (${f.pictures})  ${f.cm.toFixed(1).padStart(5)} cm at ${f.when.toFixed(1)} in ${f.step}  ${f.who}: ${f.note}  from ${f.at.join(' ')}`);
  s.close();
}
process.exit(0);
