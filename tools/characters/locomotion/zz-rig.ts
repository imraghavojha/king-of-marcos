import { B, grips } from '../../../src/client/characters/players/data.ts';
import { readFileSync } from 'node:fs'; import { Rig } from '../../../src/client/characters/players/skeleton.ts';
const dir = new URL('../../../assets/built/characters/players/', import.meta.url);
  const read = (n: string) => readFileSync(new URL(n, dir)), ints = (n: string) => { const b = read(n); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, json = (n: string) => JSON.parse(read(n).toString()), info = json('motion.json');
  export const rig = new Rig({ moves: { info: json('moves.json'), bin: ints('moves.bin') }, frames: ints('motion.bin'), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(json('grips.json')));
