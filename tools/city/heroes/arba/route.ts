// Walks the first mission's route with the game's own movement, steered by the soldiers' path field, then fires the opening stone.
//   GAME_ROOT=/tmp/king-of-marcos-arba node --experimental-strip-types tools/city/heroes/arba/route.ts
import { readFileSync, writeFileSync } from 'node:fs';
import type { CityIndex } from '../../../../src/shared/city.ts';
import { heroId, loadCityTile } from '../../../../src/shared/city-load.ts';
import { loadHeight } from '../../../../src/shared/height.ts';
import { stepMovement } from '../../../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../../../src/shared/types.ts';
import { Flow } from '../../../../src/sim/navigation.ts';
import { World } from '../../../../src/sim/world.ts';
const root = process.env.GAME_ROOT ?? '.', load = (p: string) => { const b = readFileSync(`${root}/assets/built/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`${root}/assets/built/city/buildings/index.json`, 'utf8')) as CityIndex;
const near = index.buildings.map((b, i) => [b, i] as const).filter(([b]) => b.panels && b.min[0] < 3640 && b.max[0] > 3395 && b.min[2] < -205 && b.max[2] > -430);
const ids = new Set(near.map(([, i]) => i)), ground = loadHeight(load('city/ground/height.bin'));
const buildings = [...new Set(near.map(([b]) => b.tile))].flatMap((t) => loadCityTile(load(`city/buildings/tiles/${t}.bin`)).buildings).filter((b) => ids.has(b.id));
const marks = new Map<string, Vec3>();
for (const s of ['arba', 'arba-club']) for (const [group, name, at] of JSON.parse(readFileSync(new URL(`../${s}/marks.json`, import.meta.url), 'utf8'))) marks.set(`${group}/${name}`, at);
const at = (n: string) => marks.get(n) ?? (() => { throw new Error(`no mark ${n}`); })();
const legs: [string, string[]][] = [
  ['mission route', ['Home/Player start', 'Home/Living room', 'Home/Hall', 'Home/Bedroom 1', 'Home/Bedroom 2', 'Home/Bedroom 3', 'Home/Bedroom 4', 'Home/Kitchen', 'Home/Front door', 'Corridor/north corridor, floor 3', "Neighbour/Neighbour's door", "Neighbour/Neighbour's living room", 'Neighbour/Bedroom', "Neighbour/Neighbour's door",
    'Corridor/north corridor at the stairs, floor 3', 'Stairs/north gallery, floor 3', 'Stairs/north stair, floor 3 landing', 'Stairs/north stair, turn above floor 2', 'Stairs/north stair, floor 2 landing', 'Stairs/north gallery, floor 2', 'Stairs/north passage, floor 2', 'Stairs/north stair, floor 2 landing', 'Stairs/north stair, turn above floor 1', 'Stairs/north stair, floor 1 landing', 'Outside/North passage mouth, ground',
    'Outside/Carport 1 of building 2, middle', 'Courtyard/Path between the courts, parking end', 'Courtyard/Path between the courts, pool end', 'Courtyard/Deck, middle of the west side', 'Clubhouse/Pool doors', 'Clubhouse/Lounge', 'Clubhouse/Bar and hall', 'Clubhouse/Games room', 'Clubhouse/Games room door to the pool', 'Courtyard/Fire pit']],
  ['second way down', ['Corridor/north corridor, floor 3', 'Corridor/west cross corridor, floor 3', 'Corridor/south corridor, floor 3', 'Stairs/south passage, floor 3', 'Stairs/south stair, floor 3 landing', 'Stairs/south stair, turn above floor 2', 'Stairs/south stair, floor 2 landing', 'Stairs/south stair, turn above floor 1', 'Stairs/south stair, floor 1 landing', 'Outside/South passage mouth, ground']],
  ['laundry and back', ['Stairs/north stair, floor 1 landing', 'Corridor/north corridor, floor 1', 'Mission/Laundry: before the running dryer', 'Corridor/north corridor, floor 1', 'Stairs/north passage, floor 1', 'Outside/North passage mouth, ground']],
  ['bedroom closet and balcony', ['Home/Player start', 'Home/Bedroom 4', 'Mission/Closet with the rifle case', 'Home/Hall', 'Home/Living room', 'Home/Balcony', 'Home/Kitchen']],
  ['up to the top floor', ['Stairs/north stair, floor 1 landing', 'Stairs/north stair, turn above floor 1', 'Stairs/north stair, floor 2 landing', 'Stairs/north stair, turn above floor 2', 'Stairs/north stair, floor 3 landing', 'Stairs/north stair, turn above floor 3', 'Stairs/north stair, floor 4 landing', 'Corridor/north corridor, floor 4']],
];
const player = (p: Vec3) => ({ id: 0, position: [...p], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', vehicle: null, health: 100, alive: true } as unknown as PlayerState);
// Two shorter walks for walk.js, which follows them in the running game
legs.push(['inside', ['Home/Player start', 'Home/Living room', 'Home/Hall', 'Home/Front door', 'Corridor/north corridor, floor 3', 'Corridor/north corridor at the stairs, floor 3', 'Stairs/north stair, floor 3 landing', 'Stairs/north stair, turn above floor 2', 'Stairs/north stair, floor 2 landing', 'Stairs/north gallery, floor 2', 'Stairs/north stair, floor 2 landing', 'Stairs/north stair, turn above floor 1', 'Stairs/north stair, floor 1 landing', 'Outside/North passage mouth, ground']],
  ['outside', ['Outside/North passage mouth, ground', 'Outside/Carport 1 of building 2, middle', 'Courtyard/Path between the courts, parking end', 'Courtyard/Path between the courts, pool end', 'Courtyard/Deck, middle of the west side', 'Clubhouse/Pool doors', 'Clubhouse/Lounge', 'Clubhouse/Bar and hall']]);
const paths: Record<string, number[][]> = {};
let bad = 0;
for (const [title, names] of legs) {
  const path: number[][] = (paths[title] = [names.length ? [...at(names[0])] : []]);
  const world = new World(buildings, ground), flow = new Flow();
  let p = player(at(names[0])), slow: string[] = [], total = 0;
  p.position[1] += 0.1;
  for (const name of names.slice(1)) {
    const goal = at(name), from = [...p.position] as Vec3;
    flow.update(world, goal[0], goal[1], goal[2]);
    if (flow.distance(p.position[0], p.position[1], p.position[2]) < 0 && flow.next(p.position[0], p.position[2], world, p.position[1]) < 0) { bad++; console.log(`  NO SOLDIER PATH to ${name} from ${from.map((v) => v.toFixed(1))}`); p = player(goal); p.position[1] += 0.1; continue; }
    let ticks = 0, best = Infinity, stuck = 0;
    for (; ticks < 1500; ticks++) {
      const [x, y, z] = p.position, d = Math.hypot(goal[0] - x, goal[2] - z);
      if (d < 0.9 && Math.abs(goal[1] - y) < 1.1) break;
      const j = flow.next(x, z, world, y), near2 = d < 1.6 && Math.abs(goal[1] - y) < 0.6;
      const tx = j >= 0 && !near2 ? flow.tx(j) : goal[0], tz = j >= 0 && !near2 ? flow.tz(j) : goal[2], yaw = Math.atan2(x - tx, z - tz) + (stuck > 10 ? [0.9, -0.9, 0, 2, -2, 0][((ticks / 9) | 0) % 6] : 0);
      p = stepMovement(p, { seq: ticks, moveX: 0, moveY: 1, yaw, pitch: 0, buttons: 0, weaponSlot: 0 }, world);
      if (ticks % 5 === 0) path.push(p.position.map((v) => +v.toFixed(2)));
      const cost = flow.distance(p.position[0], p.position[1], p.position[2]);
      if (cost >= 0 && cost < best) { best = cost; stuck = 0; } else if (++stuck > 120) break;
    }
    total += ticks;
    const left = Math.hypot(goal[0] - p.position[0], goal[2] - p.position[2]);
    if (left > 1.7) { bad++; console.log(`  STUCK before ${name}: at ${p.position.map((v) => v.toFixed(2))}, ${left.toFixed(1)} m short`); p = player(goal); p.position[1] += 0.1; }
  }
  console.log(`${title}: ${names.length} stops, ${(total / 30).toFixed(0)} s of walking`);
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ inside: paths.inside, outside: paths.outside }));
// Both ladders, climbed by holding forward
for (const [name, foot, height, floor] of [['first gallery', 'Outside/Ladder foot, first gallery', 4.2, 'Stairs/north gallery, floor 2'], ['home balcony', 'Outside/Ladder foot, home balcony', 7.6, 'Home/Balcony']] as const) {
  const f = at(foot), up = at(floor), world = new World(buildings, ground, [{ foot: f, height }]);
  world.ladderState = [0];
  let p = player(f), t = 0; const trail: string[] = [];
  for (; t < 300; t++) {
    p = stepMovement(p, { seq: t, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] - up[0], p.position[2] - up[2]), pitch: 0, buttons: 0, weaponSlot: 0 }, world);
    if (t % 5 === 0) trail.push(`   ${t} ${p.position.map((v) => v.toFixed(2)).join(' ')} ${p.stance}`);
    if (Math.abs(p.position[1] - up[1]) < 0.1 && p.stance === 'stand' && t > 20) break;
  }
  const ok = Math.abs(p.position[1] - up[1]) < 0.15;
  if (!ok) bad++;
  if (!ok) console.log(trail.slice(-12).join('\n'));
  console.log(`ladder to the ${name}: ${ok ? `on the floor after ${(t / 30).toFixed(1)} s` : `NOT UP, at ${p.position.map((v) => v.toFixed(2))}, floor ${up[1]}`}`);
}
{
  const world = new World(buildings, ground), id = heroId(index, 'arba'), names = Object.keys(JSON.parse(readFileSync(new URL('./names.json', import.meta.url), 'utf8')));
  const base = world.boxes.find((b) => b.b === id)!.base, party = names.flatMap((n, i) => (/^p2\.-1\.-56\./.test(n) ? [Math.round(world.hp[base + i])] : []));
  console.log(`wall between the flats: ${party.join(', ')} hit points a panel`);
}
// The opening stone, exactly as sim/combat.ts explode() resolves it
{
  const world = new World(buildings, ground), id = heroId(index, 'arba'), [x, y, z] = at('Home/Wall: blast here'), r = 3.7, fallen: number[] = [], events: { type: string; panel?: number; panels?: number[] }[] = [];
  const fx = { events, random: () => 0.5, crush() {} } as never, d = (c: Vec3) => Math.hypot(c[0] - x, c[1] - y, c[2] - z);
  const hits = [...world.around(x, z, r)].filter((i) => world.hp[i] > 0 && d(world.boxes[i].panel.center) < r && !world.covered(x, y, z, ...world.boxes[i].panel.center, i));
  for (const i of hits) world.damage(fx, i, 420 * (1 - d(world.boxes[i].panel.center) / r), [0, 4, 0], world.boxes[i].panel.center);
  const names = Object.keys(JSON.parse(readFileSync(new URL('./names.json', import.meta.url), 'utf8')));
  for (const e of events) if (e.type === 'collapse') fallen.push(...e.panels!);
  const broke = events.filter((e) => e.type === 'panelBreak').map((e) => names[e.panel!]);
  console.log(`stone: breaks ${broke.length}: ${broke.join(', ')}`);
  console.log(`       brings down ${fallen.length} more: ${fallen.map((i) => names[i]).join(', ')}`);
  void id;
}
process.exit(bad ? 1 : 0);
