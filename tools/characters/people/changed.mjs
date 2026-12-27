// Which clips differ between two folders with motion.json and motion.bin:  node changed.mjs <old> <new> [the only clips that may differ...]   Ends with 1 if another one does, or one is missing.
import { readFileSync } from 'node:fs';
const [old, next, ...may] = process.argv.slice(2), load = (d) => { const { clips } = JSON.parse(readFileSync(`${d}/motion.json`, 'utf8')), bin = readFileSync(`${d}/motion.bin`), frames = clips.reduce((n, c) => n + c.count, 0), row = bin.length / frames; return new Map(clips.map((c) => [c.name, { ...c, data: bin.subarray(c.start * row, (c.start + c.count) * row) }])); };
const a = load(old), b = load(next), other = [...new Set([...a.keys(), ...b.keys()])].filter((k) => !a.has(k) || !b.has(k) || a.get(k).count !== b.get(k).count || !a.get(k).data.equals(b.get(k).data));
console.log(`${b.size} clips, different: ${other.join(' ') || 'none'}`);
if (other.some((k) => !b.has(k) || (may.length && !may.includes(k)))) process.exit(1);
