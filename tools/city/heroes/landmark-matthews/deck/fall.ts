// Shoots columns away and watches which decks come down, in the game's own world and ticks.
//   cd /tmp/stage && node --experimental-strip-types tools/city/heroes/landmark-matthews/deck/fall.ts <slug> [--only word]
// `falls.json`: { name: { columns: [[level, x, y], ...], apart: seconds between them, least: floors that must fall, most: floors that may } }
import { readFileSync } from 'node:fs';
import { cutGround, INDEX_PATH, loadCityTile, tilePath, tilesNear } from '../../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../../src/shared/height.ts';
import { Game } from '../../../../../src/sim/index.ts';
const args = process.argv.slice(2), slug = args[0], only = args.includes('--only') ? args[args.indexOf('--only') + 1] : '', bytes = (path: string) => { const b = readFileSync(`assets/built/${path}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`assets/built/${INDEX_PATH}`, 'utf8')), ground = loadHeight(bytes(GROUND_PATH)); cutGround(ground, index.cuts ?? []);
const here = `tools/city/heroes/${slug}`, { origin: o, yaw } = JSON.parse(readFileSync(`${here}/hero.json`, 'utf8')), Z = JSON.parse(readFileSync(`/tmp/${slug}-levels.json`, 'utf8')) as number[], c = Math.cos(yaw), s = Math.sin(yaw);
const buildings = tilesNear(index, o[0], o[2], 90).flatMap((t) => loadCityTile(bytes(tilePath(t))).buildings);
const cases = JSON.parse(readFileSync(`${here}/falls.json`, 'utf8')) as Record<string, { columns: number[][]; apart?: number; least: number; most: number }>;
let runs = 0, bad = 0;
for (const [name, { columns, apart = 0, least, most }] of Object.entries(cases)) {
  if (!name.includes(only)) continue;
  runs++; const g = new Game({ mission: 'test', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { ground, buildings }), W = g.world, start = Float64Array.from(W.hp); g.s.players[0].health = 100;
  const at = (i: number) => { const p = W.boxes[i].panel.center, a = p[0] - o[0], b = p[2] - o[2]; return [a * c - b * s, -(a * s + b * c), p[1] - o[1]]; };
  const mine = W.boxes.findIndex((b, i) => b.panel.kind === 'column' && Math.hypot(at(i)[0] - columns[0][1], at(i)[1] - columns[0][2]) < 1), building = W.boxes[mine].b, all = W.boxes.map((b, i) => (b.b === building ? i : -1)).filter((i) => i >= 0), waves: number[] = []; let missed = 0;
  const floors = () => all.filter((i) => start[i] > 0 && W.hp[i] <= 0 && W.boxes[i].panel.kind === 'floor');
  for (const [k, x, y] of columns) {
    const i = all.find((j) => { const q = at(j), p = W.boxes[j].panel; return p.kind === 'column' && Math.hypot(q[0] - x, q[1] - y) < 0.7 && q[2] - p.half[1] < Z[k] + 1 && q[2] + p.half[1] > Z[k] + 1; });
    if (i === undefined) { missed++; continue; }
    W.damage(g, i, Infinity, [0, -10, 0], W.boxes[i].panel.center); for (let t = 0; t < Math.max(1, apart * 30); t++) g.tick(); waves.push(floors().length);
  }
  for (let t = 0; t < 120; t++) g.tick();
  const down = floors(), per = Z.map((z, k) => down.filter((i) => at(i)[2] > z - 0.6 && at(i)[2] < (Z[k + 1] ?? 99) - 0.6).length), total = all.filter((i) => W.boxes[i].panel.kind === 'floor').length;
  // What hangs in the air: a floor that still stands though nothing under it does.
  const air = all.filter((i) => { const b = W.boxes[i], l = b.panel.supports ?? []; return W.hp[i] > 0 && l.length > 0 && l.every((j: number) => W.hp[b.base + j] <= 0); }).length;
  const ok = !missed && !air && down.length >= least && down.length <= most; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${columns.length} columns, ${down.length} of ${total} floors down, by level ${per.join(' ')}, after each shot ${waves.join(' ')}, all panels ${all.filter((i) => start[i] > 0 && W.hp[i] <= 0).length}${missed ? `, ${missed} COLUMNS NOT FOUND` : ''}${air ? `, ${air} HANG IN THE AIR` : ''}`);
}
console.log(`${runs} runs, ${bad} failed`); if (bad || !runs) process.exitCode = 1;
