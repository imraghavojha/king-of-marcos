// node --experimental-strip-types tests/missions/opening-runs.ts 10 [mission number] [city] [trace]
import { readFileSync } from 'node:fs';
import { loadMission, CAMPAIGN } from '../../content/missions/index.ts';
import { loadHeight, GROUND_PATH } from '../../src/shared/height.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Game, type Mission } from '../../src/sim/index.ts';
import { INDEX_PATH, loadCityTile, tilePath, tilesNear } from '../../src/shared/city-load.ts';
import type { CompiledBuilding } from '../../src/shared/city.ts';
import { pilot } from './opening-pilot.ts';

const ground = loadHeight(readFileSync('assets/built/' + GROUND_PATH).buffer as ArrayBuffer);
let buildings: CompiledBuilding[] = [];
function city(m: Mission) {
  const index = JSON.parse(readFileSync('assets/built/' + INDEX_PATH,'utf8'));
  const names = new Set(tilesNear(index,m.start[0],m.start[2],160));
  for (const a of Object.values(m.areas)) for (const name of tilesNear(index,a.center[0],a.center[2],a.radius+120)) names.add(name);
  return [...names].sort().flatMap(name => {
    const data = readFileSync('assets/built/' + tilePath(name));
    return loadCityTile(data.buffer.slice(data.byteOffset,data.byteOffset+data.length) as ArrayBuffer).buildings;
  });
}
const runs = Number(process.argv[2] ?? 10), trace = process.argv.includes('trace');
const only = process.argv.slice(3).find(s => /^\d+$/.test(s));
if (!Number.isInteger(runs) || runs < 1 || (only && !/^[1-5]$/.test(only))) throw Error('Expected a run count and optional mission 1 to 5');
function run(mission: Mission, skill: number, n: number, seed: number) {
  const players = CHARACTERS.slice(0, n).map((character,id) => ({ character, id, name: character }));
  const g = new Game({ mission: mission.id, seed, players }, { mission, ground, buildings, capacity: 3000 });
  const drive = pilot(mission, skill, seed, g.world);
  let ticks = 1, shots = 0, downs = 0, retries = 0, jams = 0, quiet = 0, gap = 0, dry = 0;
  let {snapshot: s} = g.tick();
  let name = '', duration = 0;
  for (; ticks < 30 * 1200 && s.objective && retries < 2; ticks++) {
    if (s.objective.id !== name) {
      name = s.objective.id;
      duration = 0;
      if (trace) console.log(ticks / 30, name, s.players[0].position.map(Math.round), s.players[0].health, g.runtime.remaining());
    }
    if (++duration > 30 * (name === 'Hold the courtyard' ? 240 : 125)) break;
    for (let i = 0; i < n; i++) g.input(i, drive(s, i));
    if (trace && duration % 900 === 0) console.log('  at',s.players[0].position.map(x=>+x.toFixed(2)),s.players[0].health,g.s.used);
    const step = g.tick();
    s = step.snapshot;
    gap++;
    for (const e of step.events) {
      if (e.type === 'shot') { if (e.weapon !== 'knife') shots++; gap = 0; }
      if (e.type === 'playerHurt') gap = 0;
      if (e.type === 'playerDowned') downs++;
      if (e.type === 'mission' && e.phase === 'restore') retries++;
    }
    quiet = Math.max(gap, quiet);
    if (ticks % 30 === 0) {
      for (let j = 0; j < s.soldiers.count; j++) if (g.s.army.hp[j] && g.s.army.jam[j] >= 90) jams++;
      for (let i = 0; i < n; i++) {
        const p = s.players[i], kit = g.s.kit[i];
        if (p.health && kit.guns.every((w,j) => w === 'knife' || (j === kit.slot ? !p.ammo && !p.reserve :
          kit.clips[j] < 0 || !kit.clips[j] && !kit.spare[j]))) dry++;
      }
    }
  }
  if (trace) console.log({end:s.objective?.id, pos:s.players[0].position, used:g.s.used, car:s.vehicles[0]?.position, shots, downs, retries});
  return { fail: s.objective?.id, ticks, shots, downs, retries, quiet, jams, dry };
}

for (const [id, key] of CAMPAIGN.slice(0, 5).entries()) {
  if (only && id + 1 !== Number(only)) continue;
  const m = await loadMission(key);
  if (process.argv.includes('city')) buildings = city(m);
  for (const n of [1,4]) for (const skill of [0,1,2]) {
    if (trace && (skill !== 1 || n !== 1)) continue;
    const then = performance.now();
    const results = Array.from({ length: runs }, (_,i) => run(m,skill,n,i+1));
    const done = results.filter(r => !r.fail);
    const avg = (a: number[]) => +(a.reduce((u,b) => u+b,0) / a.length).toFixed(1);
    console.log(key,n,skill, 'clear', done.length, 'of', runs, 's',done.length ? avg(done.map(r=>r.ticks/30)) : 'none',
      'shots',avg(results.map(r=>r.shots)), 'downs',avg(results.map(r=>r.downs)), 'retries',avg(results.map(r=>r.retries)),
      'quiet',avg(results.map(r=>r.quiet/30)), 'jam',avg(results.map(r=>r.jams)), 'dry',avg(results.map(r=>r.dry)),
      'ms', Math.round((performance.now()-then)/runs), [...new Set(results.map(r=>r.fail).filter(Boolean))]);
  }
}
