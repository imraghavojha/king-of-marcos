// Two missions keep ways outside the saved state: 10-epiphany/crowd.ts by Game, 12-quiet-floor/ears.ts and life.ts by Land.
// Can somebody see it? One game goes to the checkpoint and on. The other first plays the same stretch with walls broken, goes back to the same
// checkpoint, and on. Both have to do the same. A third one goes back as well, but nothing broke in it: that shows that the comparison is fair.
//   node --experimental-strip-types --no-warnings tests/needs/speed/kept.ts [10|12]
import { Game } from '../../../src/sim/index.ts';
import { enterAct } from '../../../src/sim/acts.ts';
import { DOCK } from '../../../content/missions/10-epiphany/places.ts';
import { stop } from '../../../content/missions/10-epiphany/trial.ts';
import { levelFor } from '../../../tools/lab/level.ts';

const CASES = [
  // The trial is ended after a second, as the players would end it, and the crowd runs.
  { mission: '10-epiphany', act: 'shot', seconds: 30, first: (g: Game) => stop(g.runtime, 3, DOCK) },
  { mission: '12-quiet-floor', act: 'dark', seconds: 60 },
  { mission: '12-quiet-floor', act: 'quiet', seconds: 60 },
].filter((c) => !process.argv[2] || c.mission.startsWith(process.argv[2]));
let bad = 0;
for (const { mission, act, seconds, first } of CASES) {
  const level = await levelFor(mission), fresh = () => {
    const l = level(), g = new Game({ mission, seed: 3, players: [{ id: 0, character: 'raghav', name: '' }, { id: 1, character: 'aadin', name: '' }] }, l), k = l.mission.acts!.findIndex((a) => a.id === act);
    if (k < 0) throw new Error(`${mission} has no act ${act}`);
    g.tick(); if (k) enterAct(g, k);
    for (let t = 0; t < 10; t++) g.tick();
    return g;
  };
  const play = (g: Game) => { const out: number[][] = [], n = g.s.army.view.count; for (let t = 0; t < seconds * 30; t++) { if (t === 30) first?.(g); for (const p of g.s.players) if (p.health > 0) p.health = 100; g.tick(); const v = g.s.army.view; out.push(Array.from({ length: n }, (_, i) => [v.x[i], v.y[i], v.z[i]]).flat()); } return out; };
  /** Every wall and window near a man. `same`: only those of which no new ground comes. Then the number of squares stays as it was, and only the ways change. */
  const breakUp = (g: Game, same: boolean) => {
    const { world: w, land } = g, v = g.s.army.view, links = land.links.slice(0, land.count * 8), { count } = land, some: number[] = [];
    const set = (list: number[], hp?: number) => { for (const i of list) { w.hp[i] = hp ?? 0; w.markStale(i); } w.revision++; };
    for (let i = 0; i < w.boxes.length; i++) {
      const { panel: p, owner } = w.boxes[i];
      if (owner !== i || !(w.hp[i] > 0) || !/wall|partition|door|window|fence|rail|furniture/.test(p.kind)) continue;
      let near = false;
      for (let k = 0; k < v.count && !near; k++) near = Math.hypot(v.x[k] - p.center[0], v.z[k] - p.center[2]) < 45 && Math.abs(v.y[k] + 1 - p.center[1]) < 3;
      if (!near) continue;
      if (same) {
        const hp = w.hp[i];
        set([i]); land.refresh(w.stale); land.settle();
        const other = land.count === count && links.some((l, k) => l !== land.links[k]);
        w.hp[i] = hp; w.revision++; w.stale.length = 0; land.reset();
        if (!other) continue;
      }
      some.push(i);
    }
    set(some);
    return some.length;
  };
  const run = (mode: 'straight' | 'back' | 'broken' | 'same ground') => {
    const g = fresh(), save = g.save();
    let gone = 0;
    if (mode !== 'straight') { g.restore(structuredClone(save)); if (mode !== 'back') gone = breakUp(g, mode === 'same ground'); play(g); }
    g.restore(structuredClone(save));
    return { out: play(g), gone, runs: g.s.counters['crowd/runs'] };
  };
  const a = run('straight'), names = (x: number[][], y: number[][]) => { const first = x.findIndex((row, t) => row.some((n, i) => n !== y[t][i])); if (first < 0) return 'the same'; const men = new Set<number>(); let far = 0; x.forEach((row, t) => row.forEach((n, i) => { const d = Math.abs(n - y[t][i]); if (d > 0.5) men.add(Math.floor(i / 3)); far = Math.max(far, d); })); return `APART from step ${first}, ${men.size} men more than half a metre, at most ${far.toFixed(1)} m`; };
  const b = run('back'), c = run('broken'), d = run('same ground'), [one, two, three] = [b, c, d].map((o) => names(a.out, o.out));
  console.log(`${mission} ${act}${a.runs === undefined ? '' : ', the crowd runs'}\n  gone back, nothing broken: ${one}\n  ${c.gone} panels broken before going back: ${two}\n  only the ${d.gone} of them that make no new ground: ${three}`);
  if ([one, two, three].some((o) => o !== 'the same')) bad++;
}
process.exitCode = bad ? 1 : 0;
