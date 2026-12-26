import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// docs/CONTACT.md, rule 1: nobody goes through anything. A mission that writes x and z of somebody itself asks nobody what stands there.
// For people on foot there is tread() (src/sim/tread.ts), for riders lead() (src/sim/mover.ts). What is older than these two is counted in
// moved-by-hand.json, file by file, and the numbers only go down. Whoever is really put somewhere, unseen or on something that carries him,
// gets a comment on the same line or the one above it: "placed: why nobody sees it".
// After moving a place over to them: UPDATE=1 node --test --experimental-strip-types tests/missions/moved-by-hand.test.ts
const root = join(import.meta.dirname, '../../content/missions'), table = join(import.meta.dirname, 'moved-by-hand.json');
const BY_HAND = /(?:\b(?:v|b|view)\.[xz]\[[^\]]*\]\s*(?:[+-]?=)(?!=))|(?:\[\s*(?:\w+\.)*(?:v|b|view)\.x\[[^\]]*\][^=]*\]\s*=(?!=))|(?:\.position(?:\[[02]\])?\s*(?:[+-]?=)(?!=))/g;
/** The places in a text, as line numbers. */
export function byHand(text: string) {
  const out: number[] = [], lines = text.split('\n');
  lines.forEach((line, k) => {
    const code = line.replace(/\/\/.*$/, '');
    if (/\bplaced:/.test(line) || /^\s*\/\/.*\bplaced:/.test(lines[k - 1] ?? '')) return;
    // What the shared movers answer is no place of its own.
    for (const m of code.matchAll(BY_HAND)) if (!/^\s*=?\s*(?:tread|lead)\(/.test(code.slice(m.index + m[0].length))) out.push(k + 1);
  });
  return out;
}
test('it finds what it is to find', () => {
  assert.deepEqual(byHand('v.x[i] += dx;\nif (v.x[i] === 3) p.position = to; // so\nconst a = v.x[i];\n[v.x[i], v.z[i]] = tread(g, w, to, 1);\n[v.x[i], v.y[i], v.z[i]] = at;\n// placed: behind the door\nv.x[i] = 4;\np.position[0] -= 1;'), [1, 2, 5, 8]);
});
test('no mission moves anybody by hand in a new place', () => {
  const now: Record<string, number[]> = {};
  for (const file of (readdirSync(root, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).sort()) {
    const found = byHand(readFileSync(join(root, file), 'utf8'));
    if (found.length) now[file.replaceAll('\\', '/')] = found;
  }
  if (process.env.UPDATE) writeFileSync(table, JSON.stringify(Object.fromEntries(Object.entries(now).map(([f, n]) => [f, n.length])), null, 1) + '\n');
  const was = JSON.parse(readFileSync(table, 'utf8')) as Record<string, number>,
    more = Object.entries(now).filter(([f, n]) => n.length > (was[f] ?? 0)).map(([f, n]) => `${f}: ${was[f] ?? 0} before, now ${n.length}, on lines ${n.join(', ')}`);
  assert.deepEqual(more, [], 'use tread() or lead(), or say why on the line: "placed: ..."');
});
