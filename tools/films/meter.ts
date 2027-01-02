// tools/heavy.sh node --experimental-strip-types --no-warnings tools/films/meter.ts 08 [film ...] [--out reports/films/now] [--every 2] [--trace]
// Every film of a mission, judged picture by picture without the graphics chip: who, when, how many centimetres. See README.md.
import './page.ts';
import { mkdirSync, writeFileSync } from 'node:fs';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { FILMS, LOOKED } from './list.ts';
import type { Fault } from './judge.ts';
const { render } = await import('../../src/client/render/api.ts');
const { open } = await import('./stage.ts'), { Judge } = await import('./judge.ts'), { SCENES, ENDS } = await import('../../src/client/stage/film/index.ts');
const args = process.argv.slice(2), option = (n: string, or: string) => { const i = args.indexOf('--' + n); return i < 0 ? or : args.splice(i, 2)[1]; }, flag = (n: string) => { const i = args.indexOf('--' + n); if (i >= 0) args.splice(i, 1); return i >= 0; };
const out = option('out', 'reports/films/now'), every = Number(option('every', '2')), limit = Number(option('limit', '9999')), trace = flag('trace'), [number, ...wanted] = args, mission = CAMPAIGN.find((m) => m.startsWith(number.padStart(2, '0') + '-'))!;
mkdirSync(out, { recursive: true });
interface Span extends Fault { from: number; to: number; pictures: number; /** How often it came back. */ spells: number; when: number }
for (const e of FILMS[mission]) {
  if (wanted.length && !wanted.includes(e.film)) continue;
  const begun = performance.now(), s = await open(mission, e.act, e.prepare), judge = new Judge(s), scene = e.end ? ENDS[mission] : SCENES[e.film], list: Span[] = [], open_ = new Map<string, Span>();
  let asked = 'by the mission', from = -1, last = -1, n = 0, cuts = 0, spent = 0, over = 0, shot = 0, jumps = render.cuts;
  const running = () => s.reel.active && s.reel.scene === scene;
  for (let i = 0; i < 30 * 110; i++) {
    if (performance.now() / 1000 > limit) { console.log('stopped after', limit, 's'); break; }
    await s.step();
    if (from < 0) {
      if (running()) from = s.now;
      else if (!e.end && asked === 'by the mission' && s.now > (e.wait ?? 3)) { s.reel.stop(s.ctx); s.film(e.film); asked = 'by hand'; }
      else if (e.end && asked === 'by the mission' && s.now > 45) { (s.game.s as unknown as { next: string }).next = 'complete'; asked = 'by hand'; }
      if (from < 0) { if (s.now > (e.end ? 60 : (e.wait ?? 3) + 8)) break; continue; }
    }
    const t = s.reel.time, k = s.reel.shot, turn = k !== shot || n === 0, cut = turn || render.cuts !== jumps; if (turn) cuts++; shot = k; jumps = render.cuts;
    if (!running()) { if (++over > 30) break; }
    const at = running() ? t : last + 1 / 30; last = at; n++;
    if ((n - 1) % every && !cut) continue;
    const t0 = performance.now(), faults = judge.picture(at, cut || over === 1).filter((f) => !(f.kind === 'flight' && !running() && scene.black !== undefined)).filter((f) => f.kind !== 'black' || at < Math.min(scene.control, scene.black ?? Infinity) && at > 0.8); spent += performance.now() - t0;
    for (const f of faults) {
      const key = `${f.kind}|${f.who}|${f.note.replace(/\d+/g, '#')}`; let span = open_.get(key);
      if (!span) { span = { ...f, from: at, to: at, pictures: 0, spells: 0, when: at }; list.push(span); open_.set(key, span); }
      if (!span.spells || at - span.to > 0.35) span.spells++;
      span.to = at; span.pictures++; if (Math.abs(f.cm) > Math.abs(span.cm)) { span.cm = f.cm; span.when = at; span.note = f.note; }
      if (trace) console.log(at.toFixed(2), f.kind, f.who, f.cm.toFixed(1), f.note);
    }
  }
  const twice = s.said.filter((l, i) => s.said.some((o, j) => j < i && l.at - o.at < Math.max(3, o.seconds) && o.text === l.text && o.from !== l.from));
  for (const l of twice) list.push({ kind: 'twice', who: l.who, cm: 0, note: l.text, from: l.at - from, to: l.at - from, pictures: 9, spells: 1, when: l.at - from });
  // One picture is enough for the lens. A body may brush past.
  const why = (f: Span) => LOOKED.find((l) => l.film === e.film && l.kind === f.kind && l.what.test(f.who))?.why;
  const found = list.filter((f) => ['lens', 'flight', 'black', 'twice'].includes(f.kind) || f.pictures >= 3); const kept = found.filter((f) => !why(f)), looked = found.filter(why);
  const result = { mission, film: e.film, act: e.act, asked: from < 0 ? 'never' : asked, seconds: +(last).toFixed(1), pictures: n, people: judge.people, moving: judge.moving, warnings: [...s.warnings], looked: looked.map((f) => `${f.kind} ${f.who}: ${why(f)}`), faults: kept.map((f) => ({ ...f, cm: +f.cm.toFixed(1), from: +f.from.toFixed(2), to: +f.to.toFixed(2), when: +f.when.toFixed(2) })) };
  writeFileSync(`${out}/${number.padStart(2, '0')}-${e.film}.json`, JSON.stringify(result, null, 1));
  console.log(`\n${number} ${e.film}: ${result.asked}, ${result.seconds} s, ${n} pictures, ${cuts} takes, ${judge.people} people, ${((performance.now() - begun) / 1000).toFixed(0)} s in all, ${(spent / 1000).toFixed(0)} s judging${result.warnings.length ? `, ${result.warnings.length} warnings: ${result.warnings[0].slice(0, 160)}` : ''}`);
  for (const f of result.faults) console.log(`  ${f.kind.padEnd(7)} ${f.from.toFixed(2)}–${f.to.toFixed(2)}  ${String(f.cm).padStart(5)} cm at ${f.when.toFixed(2)}  ${f.who}: ${f.note}${f.spells > 1 ? ` (${f.spells} times)` : ''}`);
  for (const f of looked) console.log(`  looked at ${f.from.toFixed(2)}–${f.to.toFixed(2)}  ${f.kind} ${f.who}: ${why(f)}`);
  console.log(`  game second ${s.now.toFixed(1)}, process ${(performance.now() / 1000).toFixed(0)} s`);
  s.close();
}
process.exit(0);
