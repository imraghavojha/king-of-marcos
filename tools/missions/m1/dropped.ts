// dropped.ts [--live]   Writes what lies on the way of mission 1 (THINGS in content/missions/01-quiet-hours/dropped.ts) as a
// place of its own for the prop kit of Arba, with the height of the real ground. Without --live only a draft, which nothing loads.
import { readFileSync, writeFileSync } from 'node:fs';
import mission from '../../../content/missions/01-quiet-hours/index.ts';
import { GROUND, THINGS } from '../../../content/missions/01-quiet-hours/dropped.ts';
import { World } from '../../../src/sim/world.ts';
import { level } from '../../../tests/missions/m1/level.ts';

const M = mission as never, l = level(M), w = new World(l.buildings, l.ground, []);
const kit = new URL('../../city/heroes/arba-props/', import.meta.url);
const library = JSON.parse(readFileSync(new URL('library.json', kit), 'utf8')) as { models: Record<string, { lods: number[][] }> };
const bin = readFileSync(new URL('library.bin', kit)), at = new Float32Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + (bin.byteLength & ~3)));
/** Until the kit has them. Without an entry here a missing piece is an error. */
const INSTEAD: Record<string, string> = { suitcase_burst: 'vintage_suitcase', suitcase_modern: 'vintage_suitcase', duvet_ground: 'duvet_thrown', pizza_box_shut: '', leaves_patch: 'leaves', glass_car: 'glass_few', rubble_shingles: '', rubble_timber: '', rubble_joist: '', rubble_drywall: '', rubble_insulation: '', pipe_burst: '' };
const waiting = new Set<string>(), round = (v: number) => Math.round(v * 1000) / 1000;
/** How far its lowest point lies under its own origin, once it is turned. */
function lowest(name: string, lie: number, side: number, size: number) {
  const [from, count] = library.models[name].lods[0];
  let low = Infinity;
  // The same order as in the kit's client: first onto its side, then onto its back.
  for (let v = from; v < from + count; v++) {
    const x = at[v * 8], y = at[v * 8 + 1], z = at[v * 8 + 2], up = y * Math.cos(side) - x * Math.sin(side);
    low = Math.min(low, (up * Math.cos(lie) - z * Math.sin(lie)) * size);
  }
  return low;
}
/** A colour as the kit wants it: factors on the square root of the light. */
const tone = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => round(Math.sqrt(v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92)));
const props = THINGS.flatMap((t) => {
  let name = t.name;
  if (!library.models[name]) {
    if (!(name in INSTEAD)) throw Error('Not in the kit: ' + name);
    waiting.add(name);
    name = INSTEAD[name];
    if (!name) return [];
  }
  const y = t.y ?? w.groundHeight(t.at[0], t.at[1], GROUND + 1.5) - lowest(name, t.lie ?? 0, t.side ?? 0, t.size ?? 1) + 0.005 + (t.up ?? 0);
  return [[name, round(t.at[0]), round(y), round(t.at[1]), t.turn, t.lie ?? 0, t.side ?? 0, t.size ?? 1, t.tint ? tone(t.tint) : 0, null, 'way ' + Math.floor(t.at[1] / 16), t.depth, 'run']];
});
// In pieces of sixteen metres, so that what lies behind somebody need not be drawn. A place without a building: no panels, no origin, no rooms. It waits for the signal.
const site = { slug: 'arba-run', shows: { run: 'run/dressed' }, props };
const file = new URL(`../../city/heroes/arba-run/${process.argv.includes('--live') ? 'props.live.json' : 'draft.json'}`, import.meta.url);
writeFileSync(file, JSON.stringify(site) + '\n');
if (waiting.size) console.log('Not in the kit yet, run this again when they are: ' + [...waiting].join(', '));
console.log(`${props.length} things, y ${Math.min(...props.map((p) => p[2] as number))} to ${Math.max(...props.map((p) => p[2] as number))}`);
