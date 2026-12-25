import { Mover, Moves } from '../../../src/client/characters/motion/moves.ts';
import { FIGHT, shots } from './leaps.ts'; import { CRITIC } from './course.ts';
const P = Mover.prototype as any, old = P.jump; let T = 0, L = ''; const [a, b] = process.argv.slice(3).map(Number);
P.jump = function (f: number, m: boolean, s: any, dt: number) { const mv = this.moves, t = (globalThis as any).__takes; if (T >= a && T <= b) { const pace = mv.pace[f]; let k = 0; for (const x of t) if (f >= x.start && f < x.start + x.count) k = x; console.log(T.toFixed(2), L, (k as any).name, f - (k as any).start, m ? 'mirrored' : '', 'pace', pace.toFixed(2), 'aside', this.aside, 'since', this.since.toFixed(2)); } return old.call(this, f, m, s, dt); };
import { sides } from '../../../src/client/characters/motion/laid.ts'; import { readFileSync } from 'node:fs';
const info = JSON.parse(readFileSync(new URL('../../../assets/built/characters/players/moves.json', import.meta.url), 'utf8')); const n = info.takes.reduce((s: number, t: any) => s + t.count, 0); (globalThis as any).__takes = [...info.takes, ...sides(n, info.width).takes];
shots(process.argv[2] === 'fight' ? FIGHT : CRITIC, undefined as any, (_a: any, t: number, leg: string) => { T = t; L = leg; }); void Moves;
