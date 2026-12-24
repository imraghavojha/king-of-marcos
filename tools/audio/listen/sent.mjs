// What the code of the missions really sends, read out of it: SIGNALS.md is written by hand, and the two differ now and then.
// node --experimental-strip-types --no-warnings tools/audio/listen/sent.mjs [ROOT] prints every signal that no table, no rule and no reason knows.
import fs from 'node:fs';
import { answer } from './known.mjs';
const root = new URL('../../../', import.meta.url).pathname;
/** { mission: Map(name, file:line) }. A part that is only known when it runs is `<n>`. */
export function sent(from = root) {
  const out = {};
  for (const dir of fs.readdirSync(from + 'content/missions').filter((d) => /^\d\d-/.test(d))) {
    const names = (out[dir.slice(0, 2)] = new Map());
    for (const file of fs.readdirSync(`${from}content/missions/${dir}`).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))) {
      const lines = fs.readFileSync(`${from}content/missions/${dir}/${file}`, 'utf8').split('\n');
      // Two authors have a `once` that only counts, and one a `cue` that puts `life/<id>/` in front.
      const own = lines.find((l) => /const once = /.test(l)), counts = own && !/signal/.test(own), front = lines.some((l) => /const cue = \(c: C, id: Id/.test(l)) ? 'life/<n>/' : '';
      // In mission 1 `tell` does it.
      const told = lines.some((l) => /const tell = .*phase: 'life\/' \+ signal/.test(l)) ? 'life/' : '';
      // `signal: 'a'`, `signal: x ? 'a' : 'b'`, and the small helpers that every author has: tell(c, 'a'), cue(c, 'a', 3), once(c, id, n, t, 4, 'a').
      lines.forEach((line, k) => { const text = front ? line.replace(/\bcue\(c, '(\w+)', '/g, "signal: 'life/$1/").replace(/\bkey\(id, '/g, "'life/<n>/") : line; for (const m of text.matchAll(/(?:\bsignal: |\b(tell|cue|once)\(c, )((?:'[^']*'|`[^`]*`|[^,;{}'`)]|, )*)/g)) if (m[1] !== 'once' || !counts) for (const [, plain, filled, more] of m[2].matchAll(/(?<!\[)(?:'([^']*)'|`([^`]*)`)( \+)?/g)) {
        const name = (m[1] === 'cue' ? front : m[1] === 'tell' ? told : '') + (plain ?? filled).replace(/\$\{[^}]*\}/g, '<n>') + (more ? '<n>' : ''); if (/^[a-z][\w-]*(\/[\w<>-]+)+$/i.test(name) && !/^<|\/\/|^\/|^life\/<n>\/life/.test(name)) names.set(name, `${dir}/${file}:${k + 1}`);
      } });
    }
  }
  return out;
}
/** Those among them that nobody has thought about. */
export const unheard = (from) => Object.entries(sent(from)).flatMap(([m, names]) => [...names].filter(([n]) => !/^film\//.test(n) && answer(m, n) === null).map(([n, at]) => [m, n, at]));
if (import.meta.url === `file://${process.argv[1]}`) { const all = sent(process.argv[2]); for (const [m, n, at] of unheard(process.argv[2])) console.log(m, n.padEnd(30), at); console.log(Object.entries(all).map(([m, s]) => `${m}: ${s.size}`).join(', ')); }
