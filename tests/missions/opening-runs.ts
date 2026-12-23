// node --experimental-strip-types tests/missions/opening-runs.ts 10 [mission number] [city] [trace]
import { readFileSync } from 'node:fs';
import { loadMission, CAMPAIGN } from '../../content/missions/index.ts';
import { loadHeight, GROUND_PATH } from '../../src/shared/height.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Game, type Mission } from '../../src/sim/index.ts';
import { INDEX_PATH, loadCityTile, tilePath, cutGround } from '../../src/shared/city-load.ts';
import type { CompiledBuilding } from '../../src/shared/city.ts';
import { pilot } from './opening-pilot.ts';

import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { PARKED_PATH, type ParkedFile } from '../../src/shared/parked.ts';
const parked: ParkedFile | undefined = process.argv.includes('city')
  ? JSON.parse(readFileSync('assets/built/' + PARKED_PATH, 'utf8'))
  : undefined;
const cityIndex = parked ? JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8')) : undefined;
const ground = loadHeight(Uint8Array.from(readFileSync('assets/built/' + GROUND_PATH)).buffer);
if (cityIndex) cutGround(ground, cityIndex.cuts ?? []);
let buildings: CompiledBuilding[] = [];
function city(m: Mission) {
  return missionTiles(cityIndex, m).flatMap((name) => {
    const data = readFileSync('assets/built/' + tilePath(name));
    return loadCityTile(data.buffer.slice(data.byteOffset, data.byteOffset + data.length) as ArrayBuffer).buildings;
  });
}
const runs = Number(process.argv[2] ?? 10),
  trace = process.argv.includes('trace');
const only = process.argv.slice(3).find((s) => /^\d+$/.test(s));
if (!Number.isInteger(runs) || runs < 1 || (only && !/^[1-5]$/.test(only)))
  throw Error('Expected a run count and optional mission 1 to 5');
// A ceasefire can still contain danger. Keep both measures, so staged
// incidents never hide the length of an uninterrupted no-shooting route.
const incidents = new Set([
  'stone/window',
  'car/alarm',
  'gate/burst',
  'host/crossing',
  'bolts/bonnet',
  'bolts/brace',
  'toll/broken',
  'camp/inspection',
  'camp/tray',
  'camp/awl',
  'camp/shadow',
  'guard/open',
  'guard/bolt',
  'cooler/bang',
  'lane/crash',
  'shadow/patrol',
  'relay/arc',
  'stadium/panic',
  'tilt/one',
  'tether/snap',
  'wire/snag',
  'lamp/turn',
  'glass/print',
  'lamp/sweep',
  'diver/knock',
  'patrol/oars',
  'patrol/beam',
  'diver/line',
  'patrol/horn',
  'patrol/wash',
  'vent/rush',
  'glass/sky',
  'motor/dead',
  'rope/cut',
  'diver/hand',
  'motor/start',
  'net/float',
  'net/knife',
  'lamp/pair',
  'chain/taut',
  'chain/slack',
  'lamp/steps',
]);
function run(mission: Mission, skill: number, n: number, seed: number) {
  const players = CHARACTERS.slice(0, n).map((character, id) => ({ character, id, name: character }));
  const g = new Game(
    { mission: mission.id, seed, players },
    { mission, ground, buildings, parked, cityIndex, capacity: 3000 },
  );
  const drive = pilot(mission, skill, seed, g.world);
  let ticks = 1,
    shots = 0,
    downs = 0,
    retries = 0,
    jams = 0,
    quiet = 0,
    gap = 0,
    dry = 0;
  let calm = 0,
    longestCalm = 0,
    maxArmy = 0,
    lastThreat = -900,
    peaks = 0;
  let { snapshot: s } = g.tick();
  let name = '',
    duration = 0;
  for (; ticks < 30 * 1200 && s.objective && retries < 4; ticks++) {
    if (s.objective.id !== name) {
      name = s.objective.id;
      duration = 0;
      if (trace)
        console.log(
          ticks / 30,
          name,
          s.players[0].position.map(Math.round),
          s.players[0].health,
          g.runtime.remaining(),
        );
    }
    if (++duration > 30 * (name === 'Get them across' ? 240 : 125)) break;
    for (let i = 0; i < n; i++) g.input(i, drive(s, i));
    if (trace && duration % 900 === 0)
      console.log(
        '  at',
        s.players[0].position.map((x) => +x.toFixed(2)),
        s.players[0].health,
        g.s.used,
      );
    const step = g.tick();
    s = step.snapshot;
    gap++;
    calm++;
    maxArmy = Math.max(maxArmy, s.soldiers.count);
    for (const e of step.events) {
      if (e.type === 'shot') {
        if (e.weapon !== 'knife') shots++;
        gap = 0;
      }
      if (e.type === 'playerHurt') gap = 0;
      if (
        (e.type === 'mission' && incidents.has(e.phase)) ||
        e.type === 'projectile' ||
        e.type === 'explosion' ||
        e.type === 'playerHurt' ||
        e.type === 'shot'
      ) {
        if (ticks - lastThreat >= 15 * 30) peaks++;
        lastThreat = ticks;
        calm = 0;
      }
      if (e.type === 'playerDowned') downs++;
      if (e.type === 'mission' && e.phase === 'restore') retries++;
    }
    longestCalm = Math.max(calm, longestCalm);
    quiet = Math.max(gap, quiet);
    if (ticks % 30 === 0) {
      for (let j = 0; j < s.soldiers.count; j++)
        if (g.s.army.hp[j] && !s.soldiers.pose?.[j] && g.s.army.jam[j] >= 90) {
          jams++;
          if (trace && ticks % 900 === 0)
            console.log(
              'jam',
              j,
              s.soldiers.unit[j],
              Math.round(s.soldiers.x[j]),
              Math.round(s.soldiers.z[j]),
              g.s.army.jam[j],
            );
        }
      for (let i = 0; i < n; i++) {
        const p = s.players[i],
          kit = g.s.kit[i];
        if (
          p.health &&
          kit.guns.every(
            (w, j) =>
              w === 'knife' ||
              (j === kit.slot ? !p.ammo && !p.reserve : kit.clips[j] < 0 || (!kit.clips[j] && !kit.spare[j])),
          )
        )
          dry++;
      }
    }
  }
  if (trace)
    console.log({
      end: s.objective?.id,
      pos: s.players[0].position,
      used: g.s.used,
      car: s.vehicles[0]?.position,
      shots,
      downs,
      retries,
    });
  return { fail: s.objective?.id, ticks, shots, downs, retries, quiet, jams, dry, longestCalm, peaks, maxArmy };
}

for (const [id, key] of CAMPAIGN.slice(0, 5).entries()) {
  if (only && id + 1 !== Number(only)) continue;
  const m = await loadMission(key);
  if (process.argv.includes('city')) buildings = city(m);
  for (const n of [1, 4])
    for (const skill of [0, 1, 2]) {
      if (trace && (skill !== Number(process.env.SKILL ?? 1) || n !== Number(process.env.TEAM ?? 1))) continue;
      const then = performance.now();
      const results = Array.from({ length: runs }, (_, i) => run(m, skill, n, i + Number(process.env.FIRST ?? 1)));
      const done = results.filter((r) => !r.fail);
      const avg = (a: number[]) => +(a.reduce((u, b) => u + b, 0) / a.length).toFixed(1);
      console.log(
        key,
        n,
        skill,
        'clear',
        done.length,
        'of',
        runs,
        's',
        done.length ? avg(done.map((r) => r.ticks / 30)) : 'none',
        'shots',
        avg(results.map((r) => r.shots)),
        'downs',
        avg(results.map((r) => r.downs)),
        'retries',
        avg(results.map((r) => r.retries)),
        'quiet',
        avg(results.map((r) => r.longestCalm / 30)),
        'noFire',
        avg(results.map((r) => r.quiet / 30)),
        'peaks',
        avg(results.map((r) => r.peaks)),
        'army',
        Math.max(...results.map((r) => r.maxArmy)),
        'jam',
        avg(results.map((r) => r.jams)),
        'dry',
        avg(results.map((r) => r.dry)),
        'ms',
        Math.round((performance.now() - then) / runs),
        [...new Set(results.map((r) => r.fail).filter(Boolean))],
      );
    }
}
