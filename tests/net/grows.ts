// What grows while one mission is played? Every list, map and set the simulation can reach is counted once a minute of play, and those that never stop are named.
//   node --experimental-strip-types --no-warnings tests/net/grows.ts 01-quiet-hours [minutes] [crew]
import { serialize } from 'node:v8';
import { Evening, LINES } from './friends.ts';

const [mission = '01-quiet-hours', minutes = '12', crew = '2'] = process.argv.slice(2), e = new Evening(LINES[80], 1);
e.pace = () => ({ next: 1000 / 30, busy: 0 });
await e.arrive(mission);
for (let i = 1; i < +crew; i++) await e.arrive();
for (const f of e.friends) f.wins = true;

function sizes(): Map<string, number> {
  const out = new Map<string, number>(), seen = new Set<object>();
  const walk = (o: unknown, path: string, depth: number) => {
    if (typeof o !== 'object' || o === null || ArrayBuffer.isView(o) || seen.has(o) || depth > 7) return;
    seen.add(o);
    const list = o instanceof Map || o instanceof Set || Array.isArray(o), n = o instanceof Map || o instanceof Set ? o.size : Array.isArray(o) ? o.length : Object.keys(o).length;
    out.set(path, Math.max(out.get(path) ?? 0, n));
    if (n > 3000) return;
    if (o instanceof Map) for (const v of o.values()) walk(v, path + '[]', depth + 1);
    else if (o instanceof Set) for (const v of o) walk(v, path + '[]', depth + 1);
    else if (list) for (const v of o as unknown[]) walk(v, path + '[]', depth + 1);
    else for (const [k, v] of Object.entries(o)) walk(v, n > 60 ? path + '.*' : `${path}.${k}`, depth + 1);
  };
  walk(e.game, 'game', 0);
  walk(e.room, 'room', 0);
  return out;
}
const rows: Map<string, number>[] = [], began = Date.now();
let over = false;
for (let m = 0; m < +minutes && !over && Date.now() - began < 50 * 60_000; m++) {
  await e.run(60);
  rows.push(sizes());
  over = !e.game.s.objective;
  console.log(`${mission} minute ${m + 1}: act ${e.game.s.objective?.id ?? 'over'} state ${Math.round(serialize(e.game.s).length / 1024)} kB, ${Math.round((Date.now() - began) / 1000)} s`);
}
const late = rows.slice(1), grown = [...(late.at(-1) ?? new Map<string, number>())].map(([path, n]) => ({ path, all: late.map((r) => r.get(path) ?? 0), n }))
  .filter(({ all, n }) => n >= 40 && n > 1.5 * all[0] && all.every((v, i) => !i || v >= all[i - 1])).sort((a, b) => b.n - a.n);
console.log(`GROWS ${mission} ${JSON.stringify(grown.slice(0, 15).map(({ path, all }) => [path, ...all]))}`);
process.exit(0);
