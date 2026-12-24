import { FACE } from './data.ts';
import { clamp, ease } from './maths.ts';

// Lips from the written line. English spelling is a poor guide to sound, but a good one to what lips do: they close for m, b and p,
// touch the teeth for f and v, round for o and w, spread for e and i, and drop for a. Each shape starts a little early, as mouths do.
type Shape = [jaw: number, stretch: number, round: number, press: number, part: number, weight: number];
const SHAPES: [RegExp, Shape][] = [
  [/^(oo|ou|ow|oa)/, [0.42, 0, 0.8, 0, 0, 2]], [/^(ee|ea|ie|ey|ei)/, [0.18, 0.75, 0, 0, 0.35, 1.9]], [/^(ai|ay|igh)/, [0.55, 0.45, 0, 0, 0.2, 2]], [/^(au|aw)/, [0.65, 0, 0.35, 0, 0, 2]],
  [/^(sh|ch|j)/, [0.12, 0, 0.55, 0, 0.6, 1.1]], [/^(th)/, [0.2, 0.1, 0, 0, 0.6, 0.9]], [/^(ph)/, [0.06, 0.15, 0, 0.5, 0.45, 1]], [/^(wh|w|qu)/, [0.12, 0, 0.95, 0, 0, 0.9]],
  [/^[mbp]/, [0, 0.05, 0, 1, 0, 1]], [/^[fv]/, [0.06, 0.15, 0, 0.5, 0.45, 1]], [/^a/, [0.8, 0.15, 0, 0, 0, 1.7]], [/^o/, [0.55, 0, 0.6, 0, 0, 1.7]], [/^u/, [0.38, 0, 0.35, 0, 0.1, 1.4]],
  [/^[ei]/, [0.32, 0.5, 0, 0, 0.3, 1.4]], [/^y/, [0.2, 0.6, 0, 0, 0.3, 1]], [/^[sz]/, [0.05, 0.4, 0, 0, 0.75, 1]], [/^[ltdn]/, [0.2, 0.15, 0, 0, 0.6, 0.8]], [/^r/, [0.18, 0, 0.45, 0, 0.35, 0.9]], [/^[kgcxh]/, [0.28, 0.1, 0, 0, 0.45, 0.8]],
];
const REST: Shape = [0.02, 0, 0, 0.1, 0.05, 1.1], KEYS = [FACE.jaw, FACE.stretch, FACE.round, FACE.press, FACE.part];

export class Speech {
  private readonly shapes: Shape[] = []; private readonly ends: number[] = []; private readonly stress: number[] = [];
  private t = 0; private at = 0; private readonly seconds: number; private readonly now = new Float32Array(5); private brow = 0; private readonly mood: number;
  constructor(text: string, seconds: number) {
    this.seconds = Math.max(0.3, seconds); this.mood = /\?\s*$/.test(text) ? 1 : /!/.test(text) ? -1 : 0; let s = text.toLowerCase().replace(/[’']/g, ''), total = 0, word = 0, last = '';
    const add = (shape: Shape, stressed: number) => { total += shape[5]; this.shapes.push(shape); this.ends.push(total); this.stress.push(stressed); };
    while (s) {
      const found = SHAPES.find(([r]) => r.test(s));
      if (found) { const n = found[0].exec(s)![0].length, letter = s.slice(0, n); if (letter !== last) add(found[1], word === 0 ? 1 : 0); last = letter; word++; s = s.slice(n); }
      // A silent e at the end of a word is not spoken. Gaps between words are hardly pauses; commas and stops are.
      else { const c = s[0]; if (/[a-z]/.test(last) && last === 'e' && word > 3) { total -= this.shapes.pop()![5]; this.ends.pop(); this.stress.pop(); } if (/[.,;:!?—–…]/.test(c)) add([...REST.slice(0, 5), 3.2] as unknown as Shape, 0); last = ''; word = 0; s = s.slice(1); }
    }
    if (!total) add(REST, 0); for (let i = 0; i < this.ends.length; i++) this.ends[i] *= this.seconds / total;
  }
  /** Moves the mouth on. Returns false when the line is over and the lips are back at rest. */
  update(dt: number, face: Float32Array): boolean {
    this.t += dt; const ahead = this.t + 0.045; while (this.at < this.ends.length && this.ends[this.at] < ahead) this.at++;
    const speaking = this.at < this.shapes.length, shape = speaking ? this.shapes[this.at] : REST;
    for (let i = 0; i < 5; i++) { const want = speaking ? shape[i] * (i === 0 ? 0.40 : i === 2 ? 0.62 : 0.8) : 0; this.now[i] = ease(this.now[i], want, i === 3 && want > this.now[i] ? 42 : 24, dt); const k = KEYS[i]; face[k] = clamp(Math.max(face[k], this.now[i])); }
    // Brows go up with the words that matter, and stay up at the end of a question.
    const lift = speaking ? this.stress[this.at] * 0.32 + (this.mood > 0 ? (this.t / this.seconds) ** 3 * 0.6 : 0) : 0; this.brow = ease(this.brow, lift, 9, dt); const b = this.mood < 0 ? FACE.browsDown : FACE.browsUp; face[b] = clamp(face[b] + this.brow);
    return this.t < this.seconds + 0.5;
  }
}
