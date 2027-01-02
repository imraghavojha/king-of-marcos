// What does one see of a key that was pressed? Each use is pressed once in a fresh game, and the same game is played beside it without the press. What the stage
// draws, the man himself and what is announced are compared. "NOTHING" is a word that is not true, or true and invisible. Drawn is not yet well drawn: that is for the eye.
// GONE=1: only what vanishes beside it or is somewhere else at once, and how far from the place he uses: his hand takes it along (src/client/stage/takes.ts).
// ONLY=phones|roof: only these.
//   KOM_QUICK=1 PART=0/3 tools/heavy.sh node --experimental-strip-types --no-warnings tools/lab/uses-seen.ts 08 [act]     (a third of its uses: a minute is not enough for all)
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { Session } from '../../src/lab/session.ts';
import type { Note } from '../../src/client/stage/score.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from './level.ts';
import { Stage } from './witness.ts';

const [which, wanted] = process.argv.slice(2), id = (CAMPAIGN as readonly string[]).find((m) => m.startsWith(which))!;
const level = await levelFor(id), score = (await loadScore(id))!, AT = process.env.GONE ? [5] : [10, 40], NEAR = 9, FAR = 45;
interface Shot { notes: Map<string, Note>; me: string; rest: Map<string, string> }
const round = (v: unknown): unknown => typeof v === 'number' ? Math.round(v * 20) / 20 : Array.isArray(v) ? v.map(round) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, round(x)])) : v;
const LOOKS = ['model', 'pose', 'size', 'height', 'color', 'role', 'carrier'] as const;
function changed(a: Note, b: Note) {
  const out = LOOKS.filter((k) => JSON.stringify(round(a[k])) !== JSON.stringify(round(b[k]))) as string[];
  if (Math.hypot(...a.position.map((v, i) => v - b.position[i])) > 0.04) out.push('moves');
  if (Math.abs(Math.sin((a.yaw - b.yaw) / 2)) > 0.04 || Math.abs((a.pitch ?? 0) - (b.pitch ?? 0)) > 0.06 || Math.abs((a.roll ?? 0) - (b.roll ?? 0)) > 0.06) out.push('turns');
  return out;
}
// Building the city takes seven seconds, so there is one game, and every run begins from the same saved moment.
const s = new Session({ mission: id, seed: 4, players: [{ id: 0, character: 'raghav', name: '' }] }, level()), g = s.game, fresh = g.save();
function play(from: ReturnType<typeof g.save>, index: number, press: boolean) {
  g.restore(from);
  const p = g.s.players[0], stage = new Stage(score);
  let last: { snapshot: Snapshot; events: readonly SimEvent[] };
  const shots: Shot[] = [], news: string[] = [], keep = (at?: Vec3) => { p.health = 60; if (at && p.vehicle === null) { p.position = [...at]; p.velocity = [0, 0, 0]; } };
  // Who sits in a car at the start of the act gets out, or the stage round the thing is not drawn.
  const go = (at?: Vec3) => { if (at && p.vehicle !== null) Object.assign(p, { vehicle: null, stance: 'stand' }); keep(at); last = s.step([]); return stage.read(g, last.snapshot, [...last.events]); };
  go();
  const prop = g.s.props[index], forced = !prop.active, spot: Vec3 = [prop.position[0] + 0.9, 0, prop.position[2]];
  spot[1] = g.world.groundHeight(spot[0], spot[2], prop.position[1] + 0.3); go(spot);
  const was = g.runtime.id;
  prop.active = true;
  // In the middle of the step, as the key does: what answers to the event of this step would not hear it otherwise.
  let done = true, waits = press;
  const host = g as unknown as { safe: (name: string, run: (g: unknown) => void) => void }, safe = host.safe.bind(g);
  host.safe = (name, run) => { if (waits && name === 'actTick') { waits = false; done = g.runtime.activate(index); } safe(name, run); };
  for (let t = 1; t <= AT.at(-1)!; t++) {
    const f = go(t < 12 ? spot : undefined);
    for (const e of last.events) news.push(e.type);
    if (!AT.includes(t)) continue;
    const q = last.snapshot.players[0];
    shots.push({ notes: new Map(f.notes.filter((n) => Math.hypot(n.position[0] - prop.position[0], n.position[2] - prop.position[2]) < (n.model === 'actor' ? NEAR : FAR)).map((n) => [n.key, structuredClone(n)])), me: JSON.stringify(round({ weapon: q.weapon, ammo: q.ammo, reserve: q.reserve, vehicle: q.vehicle, look: (q as { look?: unknown }).look, stunt: q.stunt, holds: (q as { holds?: unknown }).holds })),
      rest: new Map(Object.entries(last.snapshot).filter(([k]) => !['tick', 'time', 'players', 'props', 'seq', 'acks'].includes(k)).map(([k, v]) => [k, JSON.stringify(round(v))])) });
  }
  host.safe = safe;
  return { shots, news, forced, done, act: was, next: g.runtime.id };
}
const tried = new Set<string>(), [part, parts] = (process.env.PART ?? '0/1').split('/').map(Number);
// Half of the stage is built act by act: what shows nothing is asked again in every act in which it can be used.
const mine = new Map<string, boolean>(), again = new Map<string, number>();
let nth = 0;
for (const act of (level().mission.acts ?? level().mission.objectives).map((a) => a.id)) {
  if (wanted && act !== wanted) continue;
  g.restore(fresh); startAt(g, act);
  for (let t = 0; t < 8; t++) s.step([]);
  const from = g.save();
  for (const [i, prop] of from.state.props.entries()) {
    const def = g.mission.props![i];
    if (def.via !== 'use' || !prop.active || tried.has(prop.id) || process.env.ONLY && !new RegExp(process.env.ONLY).test(prop.id)) continue;
    tried.add(prop.id);
    if (!mine.has(prop.id)) mine.set(prop.id, nth++ % parts === part);
    if (!mine.get(prop.id)) continue;
    try {
      const a = play(from, i, false), b = play(from, i, true), things = new Set<string>(), people = new Set<string>(), other = new Set<string>();
      if (process.env.GONE) {
        const [X, Y, Z] = prop.position, out: string[] = [];
        for (const [key, m] of a.shots[0].notes) { const n = b.shots[0].notes.get(key), [x, y, z] = m.position, off = Math.hypot(x - X, z - Z); if (off < 2 && !['actor', 'light'].includes(m.model) && m.carrier === undefined && (!n || n.carrier !== undefined || Math.hypot(...m.position.map((v, j) => v - n.position[j])) > 0.5)) out.push(`${key}=${m.model} ${off.toFixed(2)}/${(y - Y).toFixed(2)}${off < 0.6 && Math.abs(y - Y) < 0.8 ? '' : ' FAR'}`); }
        console.log(`GONE ${id.slice(0, 2)} ${act} ${prop.id} "${def.says}"${def.work ? ' held' : ''} | ${out.join(' ; ')}`); continue;
      }
      a.shots.forEach((x, k) => {
        const y = b.shots[k];
        for (const key of new Set([...x.notes.keys(), ...y.notes.keys()])) {
          const m = x.notes.get(key), n = y.notes.get(key), how = !m ? ['new'] : !n ? ['gone'] : changed(m, n);
          if (how.length) ((m ?? n)!.model === 'actor' ? people : things).add(`${key}:${how.join('+')}`);
        }
        if (x.me !== y.me) { const was = JSON.parse(x.me) as Record<string, unknown>; for (const [n, v] of Object.entries(JSON.parse(y.me) as Record<string, unknown>)) if (JSON.stringify(v) !== JSON.stringify(was[n])) other.add(`HE ${n}:${JSON.stringify(was[n])}>${JSON.stringify(v)}`.slice(0, 60)); }
        for (const key of y.rest.keys()) if (x.rest.get(key) !== y.rest.get(key)) other.add(key);
      });
      const more = [...new Set(b.news)].filter((e) => b.news.filter((n) => n === e).length > a.news.filter((n) => n === e).length);
      const verdict = things.size ? 'THING' : people.size ? 'PEOPLE' : [...other].some((o) => o.startsWith('HE')) ? 'HE' : more.length || other.size ? 'ONLY' : 'NOTHING';
      const n = (again.get(prop.id) ?? 0) + 1; again.set(prop.id, n);
      if ((verdict === 'ONLY' || verdict === 'NOTHING') && n < 9) tried.delete(prop.id);
      console.log(`${verdict.padEnd(8)}${id.slice(0, 2)} ${act} ${prop.id} "${def.says}"${def.heavy ? ' heavy' : def.hold ? ' hold' : ''}${b.done ? '' : ' REFUSED'}${b.next !== b.act ? ' ->' + b.next : ''} | ${[...things].slice(0, 5).join(' ')} | ${[...people].slice(0, 3).join(' ')} | ${[...other].slice(0, 6).join(' ').slice(0, 160)} | ${more.slice(0, 6).join(' ')}`);
    } catch (error) { console.log(`ERROR   ${act} ${prop.id} ${String(error).slice(0, 120)}`); }
  }
}
const all = level().mission.props!.filter((d) => d.via === 'use'), never = all.filter((d) => !tried.has(d.id));
console.log(`${id}: ${tried.size} of ${all.length} are there at the start of an act${wanted ? '' : `; the others: ${never.map((d) => `${d.id} "${d.says}"`).join(', ')}`}`);
