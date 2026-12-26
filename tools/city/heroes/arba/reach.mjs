// What the props cost from a spot, without a browser: node tools/city/heroes/arba/reach.mjs [high|low] [live]
// Uses the game's own rule (arba-props/see.mjs). `live` takes the published lists. Fails if a spot goes over its budget.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { locate, reachOf, seen } from '../arba-props/see.mjs';
const tier = process.argv[2] ?? 'high', live = process.argv.includes('live'), home = new URL('..', import.meta.url), read = (p) => JSON.parse(readFileSync(new URL(p, home), 'utf8'));
const library = read('arba-props/library.json').models, sites = {}, cells = new Map(), reach = reachOf(tier), lod = tier === 'low' ? 1 : 0;
for (const dir of readdirSync(home).filter((n) => /^arba/.test(n))) for (const f of live ? ['props.live.json'] : ['props.json', 'props.live.json']) if (existsSync(new URL(`${dir}/${f}`, home)) && !sites[dir]) sites[dir] = read(`${dir}/${f}`);
for (const site of Object.values(sites)) for (const [name, x, y, z, , , , scale, , , cell, depth, set] of site.props) {
  const m = library[name]; if (!m || !reach[depth] || (set && !process.argv.includes('hurt'))) continue;
  const key = `${site.slug}/${cell}/${depth}`, r = Math.max(...m.high.map(Math.abs), ...m.low.map(Math.abs)) * scale, pick = m.lods[lod && m.lods[0][3] < 2700 ? 0 : lod];
  const c = cells.get(key) ?? cells.set(key, { key, slug: site.slug, depth, room: site.rooms?.[cell], n: 0, low: [1e9, 1e9, 1e9], high: [-1e9, -1e9, -1e9] }).get(key);
  c.n += pick[3] / 3; [x, y, z].forEach((v, i) => { c.low[i] = Math.min(c.low[i], v - r); c.high[i] = Math.max(c.high[i], v + r); });
}
const at = (slug, x, y, z) => { const { origin: [ox, oy, oz], yaw } = sites[slug], c = Math.cos(yaw), q = Math.sin(yaw); return { x: ox + x * c - y * q, y: oy + z, z: oz - x * q - y * c }; };
const spots = { 'home, bed': ['arba', -8.4, -13.2, 8.1, 420], 'home, living room': ['arba', -15.5, -18, 8.1, 600], 'home corridor, at our door': ['arba', -16.4, -9.7, 8.1, 350], 'home corridor, middle': ['arba', -3.6, -9.2, 8.1, 350], 'home corridor, at the stairs': ['arba', 6, -9.7, 8.1, 350], 'west corridor': ['arba', -10.7, -2, 8.1, 350], 'stairs, 3rd floor': ['arba', 4.6, -13, 8.1, 350], 'stairs, half way down': ['arba', 8, -16, 6.4, 350], 'yard before building 3': ['arba-three', -4, 34, 1.6, 420], 'car park, from our balcony': ['arba', -15.9, -22.3, 8.1, 700], 'laundry': ['arba', -1, -12.4, 1.6, 350], 'building 3, west corridor': ['arba-three', -10.8, -4, 1.6, 350], 'building 3, court': ['arba-three', 0, 0, 1.6, 420], 'building 4, passage': ['arba-four', 4.6, -14, 1.6, 350], 'lounge': ['arba-club', 5.4, 0.6, 1.6, 560] };
let over = 0;
for (const [title, [slug, x, y, z, budget]] of Object.entries(spots)) {
  const eye = at(slug, x, y, z), where = locate(sites, eye), list = [...cells.values()].filter((c) => { const d = Math.hypot(...[eye.x, eye.y, eye.z].map((v, i) => Math.max(c.low[i] - v, 0, v - c.high[i]))); return seen(c, d, eye.y, where, reach); });
  // Every spot must see its own room, or the rule hides too much
  const own = list.filter((c) => c.slug === slug).reduce((n, c) => n + c.n, 0) / 1000;
  if (own < 25) { over++; console.log(`EMPTY  only ${Math.round(own)}k of its own at: ${title}`); }
  const sum = list.reduce((n, c) => n + c.n, 0) / 1000, bad = tier === 'high' && sum > budget; over += bad;
  console.log(`${bad ? 'OVER ' : '     '}${String(Math.round(sum)).padStart(4)}k in ${String(list.length).padStart(3)} groups  ${title} (${where[slug].flat ?? where[slug].way ?? (where[slug].court ? 'court' : '?')})  ${list.sort((a, b) => b.n - a.n).slice(0, 4).map((c) => `${c.key.replace(`${slug}/`, '')} ${Math.round(c.n / 1000)}k`).join(', ')}`);
}
process.exit(over ? 1 : 0);
