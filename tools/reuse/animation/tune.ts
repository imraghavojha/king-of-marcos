// Every setting of the two solvers that was tried in the eight driver's seats: the worst seat of each. KOM_DRIVERS=1 node ... tune.ts ccd|chain
import { TUNE, type Way } from '../../../src/client/characters/reuse/limbs.ts';
import { run } from './seats.ts';
const way = process.argv[2] as Way, first = { ...TUNE }, tries: Partial<typeof TUNE>[] = way === 'ccd'
  ? [{}, { arm: 40 }, { arm: 120 }, { back: 12, step: 0.03, arm: 40 }, { rounds: 8, back: 3, step: 0.03, arm: 40 }, { rounds: 4, ours: true }, { rounds: 8, back: 3, step: 0.03, ours: true }]
  : [{}, { shoulder: false }, { shoulder: false, rest: 0.03 }, { rest: 0.03 }, { rest: 0.03, damping: 0.1, iterations: 20 }, { rest: 0.3 }, { rest: 0.03, elbow: 0.9, least: 0.6 }, { rest: 0.01, damping: 0.001, iterations: 5 }, { rest: 0.03, damping: 0.001, iterations: 30 }];
console.log(`${way}: palm 99% / most cm | elbow least-most | step of a joint cm | back degrees | ms`);
for (const t of tries) { Object.assign(TUNE, first, t); const r = run(60, way).filter((x) => x.hand.length), all = r.flatMap((x) => x.hand).sort((a, b) => a - b), e = r.flatMap((x) => x.elbow); console.log(`${JSON.stringify(t)}: ${(all[Math.floor(all.length * 0.99)] * 100).toFixed(1)} / ${(all.at(-1)! * 100).toFixed(1)} | ${Math.min(...e).toFixed(0)}-${Math.max(...e).toFixed(0)} | ${(Math.max(...r.map((x) => x.jump)) * 100).toFixed(1)} | ${Math.max(...r.map((x) => x.lean)).toFixed(0)} | ${(r.reduce((a, x) => a + x.ms, 0) / r.length).toFixed(3)}`); }
