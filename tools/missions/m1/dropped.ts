// dropped.ts [--live]   Writes what lies on the way of mission 1 (THINGS in content/missions/01-quiet-hours/dropped.ts) as a
// place of its own for the prop kit of Arba, with the height of the real ground. Without --live only a draft, which nothing loads.
import { readFileSync, writeFileSync } from 'node:fs';
import mission from '../../../content/missions/01-quiet-hours/index.ts';
import { GROUND, THINGS } from '../../../content/missions/01-quiet-hours/dropped.ts';
import { World } from '../../../src/sim/world.ts';
import { level } from '../../../tests/missions/m1/level.ts';

const M = mission as never, l = level(M), w = new World(l.buildings, l.ground, []);
const library = JSON.parse(readFileSync(new URL('../../city/heroes/arba-props/library.json', import.meta.url), 'utf8')) as { models: Record<string, unknown> };
const missing = THINGS.filter((t) => !library.models[t.name]).map((t) => t.name);
if (missing.length) throw Error('Not in the kit: ' + missing.join(', '));
const round = (v: number) => Math.round(v * 1000) / 1000;
const props = THINGS.map((t) => [t.name, round(t.at[0]), round(t.y ?? w.groundHeight(t.at[0], t.at[1], GROUND + 1.5) + (t.up ?? 0)), round(t.at[1]), t.turn, t.lie ?? 0, 0, t.size ?? 1, 0, null, 'way ' + Math.floor(t.at[1] / 16), t.depth, 'run']);
// In pieces of sixteen metres, so that what lies behind somebody need not be drawn. A place without a building: no panels, no origin, no rooms. It waits for the signal.
const site = { slug: 'arba-run', shows: { run: 'run/dressed' }, props };
const file = new URL(`../../city/heroes/arba-run/${process.argv.includes('--live') ? 'props.live.json' : 'draft.json'}`, import.meta.url);
writeFileSync(file, JSON.stringify(site) + '\n');
console.log(`${props.length} things, y ${Math.min(...props.map((p) => p[2] as number))} to ${Math.max(...props.map((p) => p[2] as number))}`);
