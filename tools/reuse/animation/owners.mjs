// Who moves a hand? `Animator.arms()` mixes one wish after the other into the same target. This puts a probe behind each of them while the file is loaded (nothing is
// written into it) and counts, for every hand in every picture, how many wishes were in the mix. Runs along with any test or tool that moves the animator:
//   KOM_OWNERS=/tmp/owners node --test --import ./tests/fixtures/legacy-speed.mjs --import ./tools/reuse/animation/owners.mjs --experimental-strip-types --no-warnings tests/characters/ladder-body.test.ts
//   node tools/reuse/animation/owners.mjs /tmp/owners                       the sum
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
const to = process.env.KOM_OWNERS, PROBES = [
  ['main', '      const own = (S ===', '1'], ['animation', '      if (own > 0.001) {', 'own'], ['dazzled or carrying', '      if (spare > 0.01) {', 'spare'], ['strap or cap', '      if (fetch > 0.001) {', 'fetch'],
  ['seat', "      if (s.seat && s.seat.pose !== 'stand' && taken > 0.5) {", "s.seat && s.seat.pose !== 'stand' && taken > 0.5 ? 1 : 0"], ['guards his face', '      if (guard > 0.001) {', 'guard'], ['holds on to the bed', '      if (clutch > 0.001) {', 'clutch'],
  ['covers, balances, rail', '      if (cover > 0.001 &&', 'cover'], ['wards off', '      if (wards > 0.001) {', 'wards'], ['thing in hand, throw', '      if (S === spareS && (this.bring > 0.01', 'S === spareS && (this.bring > 0.01 || this.fling < 1) ? Math.max(this.bring * (lefty ? 0 : 1), this.fling < 1 ? 1 - smooth(0.62, 1, this.fling) : 0) : 0'],
  ['stunt, vault, collar', '      const wall = this.wall, laid', 'on'], ['on a wall', '      if (laid) {', 'laid'], ['from hold to hold', '      if (this.vaults.on) y +=', "this.handFade < (S === 'R' && mode === 'held' ? 2 : 1) && !(main > 0.5 && this.overs > 0 && this.bare < 0.02) ? 1 - smooth(0, 1, this.handFade / (S === 'R' && mode === 'held' ? 2 : 1)) : 0"], ['ladder rails', '      if (this.rails > 0.01) {', 'this.rails'],
];
if (to) {
  const all = { pictures: 0, some: {}, writers: {}, mixes: {}, pairs: {}, between: 0, over: 0 }; let now = {};
  globalThis.__owner = (S, name, w) => { if (name === 'main') { const l = now[S]; if (l) close(l); now[S] = []; } else if (w > 0.02) now[S].push([name, Math.min(1, w)]); };
  // Shares of the last target: each wish takes its part and leaves the rest to those before it.
  const close = (l) => { all.pictures++; all.writers[l.length] = (all.writers[l.length] ?? 0) + 1; let rest = 1; const shares = []; for (let i = l.length - 1; i >= 0; i--) { shares.push([l[i][0], rest * l[i][1]]); rest *= 1 - l[i][1]; } shares.push(['the gun or a free arm', rest]); for (const [n, w] of shares) if (w > 0.02) all.some[n] = (all.some[n] ?? 0) + 1;
    const real = shares.filter(([, w]) => w > 0.1); all.mixes[real.length] = (all.mixes[real.length] ?? 0) + 1; if (real.length > 1) { all.between++; const k = real.map(([n]) => n).sort().join(' + '); all.pairs[k] = (all.pairs[k] ?? 0) + 1; } if (l.slice(0, -1).some(([, w], i) => w > 0.9 && l.slice(i + 1).some(([, v]) => v > 0.9))) all.over++; };
  registerHooks({ load(url, context, next) { const r = next(url, context); if (!url.endsWith('/players/animator.ts')) return r; let s = String(r.source); for (const [name, at, w] of PROBES) { if (s.split(at).length !== 2) throw new Error(`${name}: its line is there ${s.split(at).length - 1} times`); s = s.replace(at, () => `      globalThis.__owner?.(S, ${JSON.stringify(name)}, ${w});\n${at}`); } return { ...r, source: s }; } });
  process.on('exit', () => { if (all.pictures) { mkdirSync(to, { recursive: true }); writeFileSync(`${to}/${process.pid}.json`, JSON.stringify(all)); } });
} else {
  const sum = {}; const add = (a, b) => { for (const k in b) typeof b[k] === 'object' ? add(a[k] ??= {}, b[k]) : (a[k] = (a[k] ?? 0) + b[k]); }; for (const f of readdirSync(process.argv[2])) add(sum, JSON.parse(readFileSync(`${process.argv[2]}/${f}`, 'utf8')));
  const share = (n) => `${(n / sum.pictures * 100).toFixed(1)} %`, list = (o, n = 99) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `  ${share(v).padStart(7)}  ${k}`).join('\n');
  console.log(`${sum.pictures} hands in pictures\nwishes besides the gun that were in it:\n${list(sum.writers)}\nwishes with more than a tenth of the place of the hand:\n${list(sum.mixes)}\nbetween two or more places: ${share(sum.between)}; one that had the hand wholly, painted over by the next: ${share(sum.over)}\nwho has it:\n${list(sum.some)}\nwho mixes with whom:\n${list(sum.pairs, 14)}`);
}
