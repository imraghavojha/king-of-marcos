// Floors that change their speed at once: every piece of a mission that can carry somebody, tick by tick through its keys, and where its speed jumps by more than a man
// stands (src/shared/bodies.ts, jerked). From 1.5 m/s he stumbles, from 3.5 he is thrown down. A jump that nobody meant is a kink between two keys, not a blow.
// One line a piece: seconds after its start and the jump in m/s to the side; DOWN: it throws him down.
//   node --experimental-strip-types tools/characters/physical/jerks.ts [mission, part of its id]
import { readdirSync } from 'node:fs';
import { Course, toWorld, type Pose } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
const here = new URL('../../../content/missions/', import.meta.url), all: { id: string; course?: ConstructorParameters<typeof Course>[0] }[] = [];
for (const d of readdirSync(here).filter((n) => /^\d\d-/.test(n)).sort()) all.push((await import(new URL(`${d}/index.ts`, here).href)).default);
for (const m of all) {
  if (!m?.course || (process.argv[2] && !m.id.includes(process.argv[2]))) continue;
  const c = new Course(m.course), rows: string[] = [];
  m.course.pieces?.forEach((p, i) => {
    if (!p.blocks.length) return;
    const flat = p.blocks.filter((b) => Math.min(b.half[0], b.half[2]) > 0.25); if (!flat.length) return; // nothing one can stand on
    const b = flat.reduce((x, y) => (y.half[0] * y.half[2] > x.half[0] * x.half[2] ? y : x));
    for (const which of ['keys', 'then'] as const) {
      const keys = which === 'keys' ? p.keys : p.then?.keys; if (!keys?.length) continue;
      const end = keys.at(-1)!.t, first = p.keys.at(-1)?.t ?? 0, S = 1, T = S + Math.round(first * 30) + 5;
      c.state.starts[i] = S; (c.state.thens as (number | undefined)[])[i] = which === 'then' ? T : undefined;
      const from = which === 'then' ? T : S, spot: Vec3 = [b.at[0] + 0.7 * b.half[0], b.at[1] + b.half[1], b.at[2] + 0.7 * b.half[2]], at = (q: Pose) => toWorld(q, spot);
      let last = at(c.path(i, from)), v = [0, 0, 0]; const said: string[] = [];
      for (let t = from + 1; t <= from + Math.ceil(end * 30) + 2; t++) {
        const now = at(c.path(i, t)), w = now.map((q, k) => (q - last[k]) * 30), side = Math.hypot(w[0] - v[0], w[2] - v[2]), up = w[1] - v[1];
        if (c.path(i, t).r[4] < 0.77) { last = now; v = w; continue; } // steeper than 40 degrees nobody stands on it
        if (side > 1.5) said.push(`${((t - from) / 30).toFixed(2)} s ${side.toFixed(1)}${side > 3.5 ? ' DOWN' : ''}`);
        else if (up > 4) said.push(`${((t - from) / 30).toFixed(2)} s ${up.toFixed(1)} upwards`);
        last = now; v = w;
      }
      if (said.length) rows.push(`${p.id} ${which}: ${said.join(', ')}`);
      c.state.starts[i] = 0;
    }
  });
  console.log(`${m.id}: ${rows.length}`); for (const r of rows) console.log('  ' + r);
}
