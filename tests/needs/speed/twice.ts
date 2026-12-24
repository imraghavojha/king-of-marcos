// Does a checkpoint go on in the same way however often it is loaded, and whatever happened before?
//   node --experimental-strip-types --no-warnings tests/needs/speed/twice.ts <folder> <prefix> [--seconds 20] [--backwards]
// <folder>: recordings of evening.ts. Every checkpoint the game takes in them by itself is kept, and all of them are loaded into one game,
// by the way of the game itself (everybody dead, `retry`). The next seconds are played with the inputs of the recording. Then half a minute of
// something else: walls broken round the players, everything used that can be used, other inputs. Then the same checkpoint again.
// With --backwards the last checkpoint comes first, in a process of its own: then the variables of the modules have seen something else too.
// --anyway takes recordings of another build too: its checkpoints and inputs are good enough to ask the question.
// It prints one line for each checkpoint. The last number is the same in both directions if nothing is left of what came before.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { fingerprint, Player, type Recording } from '../../../src/lab/session.ts';
import { Game, type Checkpoint } from '../../../src/sim/index.ts';
import type { InputFrame } from '../../../src/shared/types.ts';
import { levelFor } from '../../../tools/lab/level.ts';

const args = process.argv.slice(2), [folder, prefix = ''] = args, at = args.indexOf('--seconds'), LONG = 30 * (at < 0 ? 20 : +args[at + 1]), back = args.includes('--backwards'), MESS = 900;
/** What the game keeps of its own accord. A second one of the same act within ten seconds is left out. */
type Kept = { tick: number; act: string; save: Checkpoint };
const PARTS = ['players', 'army', 'walls and cars', 'the rest'];
let all = 0, apart = 0;
for (const f of readdirSync(folder).filter((n) => n.startsWith(prefix) && n.endsWith('.rec.gz')).sort()) {
  const rec = JSON.parse(gunzipSync(readFileSync(join(folder, f))).toString()) as Recording, level = await levelFor(f.split('.')[0]), kept: Kept[] = [], { save } = Game.prototype;
  let now = 0;
  Game.prototype.save = function () { const s = save.call(this); kept.push({ tick: now, act: this.runtime?.id ?? '', save: s }); return s; };
  const p = new Player(rec, level());
  while (!p.done) { p.next(); now = p.session.tick; }
  Game.prototype.save = save;
  if (p.apart !== null && !args.includes('--anyway')) { console.log(`${f}: this recording belongs to another build, apart since ${p.apart}`); process.exitCode = 1; continue; }
  const list = kept.filter((k, i) => !i || k.act !== kept[i - 1].act || k.tick - kept[i - 1].tick > 300);
  const q = new Player(rec, level()), g = q.session.game, tape = (q as unknown as { tape: { frame(t: number, i: number): InputFrame } }).tape, frames = (t: number) => rec.recipe.players.map((_, i) => tape.frame(Math.min(t, rec.ticks - 1), i));
  const alive = () => { for (const w of g.s.players) if (w.health > 0) w.health = 100; };
  /** One step with the inputs of step `t` of the recording. */
  const step = (t: number, seq = t) => { alive(); q.session.tick = seq; return q.session.step(frames(t)); };
  // The lab numbers the inputs of a game one after the other, and the number is part of the state. Here the same step has the same number both times.
  q.session.every = Infinity;
  step(0);
  const load = (k: Kept) => {
    // A copy each time: mission 15 writes into the checkpoint what has been said, on purpose (words.ts, remember).
    (g as unknown as { checkpoint: Checkpoint }).checkpoint = structuredClone(k.save);
    // How often they have died is kept on purpose, and what the four have said. Here it is always the first time.
    g.s.director.recovering = g.s.acts.retries = 0; g.s.acts.said = structuredClone(k.save.state.acts.said); g.s.retry = true;
    const out: string[] = [], walls: string[] = [];
    let heard = 0x811c9dc5;
    for (let t = 0; t < LONG; t++) {
      const { events } = step(k.tick + t), text = JSON.stringify(events.filter((e) => e.type !== 'walls'));
      for (const e of events) if (e.type === 'walls') { e.gone.forEach((n) => walls.push(`${e.building} ${n} gone`)); e.back.forEach((n) => walls.push(`${e.building} ${n} back`)); }
      for (let i = 0; i < text.length; i++) heard = Math.imul(heard ^ text.charCodeAt(i), 0x01000193);
      out.push(`${fingerprint(g)}-${heard >>> 0}`);
    }
    // Which eighth of the walls is looked at in a step goes on over a restart (Walls.turn). So what the machines are told about walls may come seven steps sooner or later.
    // It has to be the same in the end.
    out.push(walls.sort().join());
    return out;
  };
  for (const k of back ? list.reverse() : list) {
    // The first time it comes out of a town in which nothing is broken, the second time out of one full of holes.
    g.restore(kept[0].save); step(0, k.tick);
    const one = load(k), broken = () => g.s.hp.reduce((n, v) => n + (v <= 0 ? 1 : 0), 0), was = broken();
    for (let t = 0; t < MESS; t++) {
      if (t % 60 === 0) for (const w of g.s.players) g.runtime.act({ blast: [w.position[0] + ((t / 60) % 5) * 3 - 6, w.position[1] + 1, w.position[2] + ((t / 60) % 7) * 2 - 6], radius: 6, kind: 'dynamite', damage: 400 });
      if (t === 300) g.s.props.forEach((o, i) => { if (o.active) g.runtime.activate(i); });
      step(k.tick + 3000 + t, k.tick + LONG + t);
      if (!g.s.objective) break;
    }
    const more = broken() - was, two = load(k), first = one.findIndex((h, t) => h !== two[t]);
    all++;
    if (first >= 0) apart++;
    const parts = first < 0 ? '' : first === LONG ? 'which walls the machines are told of' : one[first].split('-').map((h, i) => (h !== two[first].split('-')[i] ? PARTS[i] ?? 'what is heard' : '')).filter(Boolean).join(', ');
    let sum = 0x811c9dc5;
    for (const h of one.slice(0, LONG)) for (let i = 0; i < h.length; i++) sum = Math.imul(sum ^ h.charCodeAt(i), 0x01000193);
    console.log(`${f.slice(0, -7).padEnd(24)} ${String(k.tick).padStart(6)} ${k.act.padEnd(14)} ${String(more).padStart(5)} more panels gone in between  ${first < 0 ? 'the same' : `APART from step ${first}: ${parts}`}  ${(sum >>> 0).toString(16)}`);
  }
}
console.log(`${all} checkpoints, ${apart} go on differently the second time${back ? ', backwards' : ''}`);
if (!all || apart) process.exitCode = 1;
