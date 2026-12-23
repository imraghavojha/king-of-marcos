import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { PARKED_PATH } from '../../src/shared/parked.ts';
import { loadCityTile, cutGround, tilePath, INDEX_PATH } from '../../src/shared/city-load.ts';
import { Game } from '../../src/sim/index.ts';
import { CHARACTERS, UNITS } from '../../src/shared/constants.ts';
import { navigator } from './c-path.ts';
import { missionFor, record } from '../../content/missions/campaign.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { pilot } from './c-pilot.ts';
import { readFileSync } from 'node:fs';
import { loadHeight, GROUND_PATH } from '../../src/shared/height.ts';
import type { CompiledBuilding } from '../../src/shared/city.ts';

const raw = readFileSync('assets/built/' + GROUND_PATH);
const ground = loadHeight(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const index = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8'));
cutGround(ground, index.cuts ?? []);
const parked = JSON.parse(readFileSync('assets/built/' + PARKED_PATH, 'utf8'));
const trials = Number(process.argv[2] ?? 1);
const trace = process.argv.includes('trace');
for (const id of CAMPAIGN.slice(10)) {
  if (process.argv[3] && !process.argv[3].includes(id.slice(0, 2))) continue;
  const mission = await missionFor(id, (process.env.HOMECOMING ?? '').split(',').reduce(record, {}));
  const buildings: CompiledBuilding[] = [];
  {
    const names = missionTiles(index, mission);
    for (const key of names) {
      const b = readFileSync('assets/built/' + tilePath(key));
      buildings.push(...loadCityTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).buildings);
    }
  }
  for (const size of process.argv[5] ? [Number(process.argv[5])] : [1, 4])
    for (const skill of process.argv[6] ? [Number(process.argv[6])] : [0, 1, 2]) {
      const times: number[] = [],
        shots: number[] = [],
        quiet: number[] = [],
        failed: string[] = [];
      const start = performance.now();
      const supplies: Record<string, number> = {};
      let downs = 0,
        restores = 0,
        dry = 0,
        jams = 0;
      const blocked = new Set<string>();
      for (let seed = +(process.env.FIRST ?? 1); seed < +(process.env.FIRST ?? 1) + trials; seed++) {
        const g = new Game(
          {
            seed,
            mission: id,
            players: CHARACTERS.slice(0, size).map((character, id) => ({ character, id, name: character })),
          },
          { mission, capacity: 3000, ground, parked, buildings: [...buildings] },
        );
        const startAt = process.env.CHAPTER;
        if (startAt) {
          g.runtime.begin(mission.objectives.findIndex((o) => o.id === startAt));
          g.s.players[0].position = [...g.point(process.env.AT!)];
        }
        const bot = pilot(mission, skill, seed, true, g.world, navigator(g.world));
        let s = g.tick().snapshot,
          retry = 0,
          fire = 0,
          lull = 0,
          longest = 0,
          empty = false;
        let previous = '',
          ticks = 0,
          jammed = false,
          idle = 0,
          last = s.players.map((p) => p.position.slice());
        // Sample the forward view on the road, independent of gunfire.
        // Count mounted threats inside a 76-degree horizontal arc, with
        // a clear building ray. This is a visibility estimate, not pixels.
        let visible = 0,
          longestRoad = 0,
          blind = 0,
          drivingTicks = 0;
        const seenRiders = new Set<string>();
        while (s.objective && ++ticks <= 30 * 1650 && retry < 2) {
          if (ticks % 30 === 0) {
            const moving = s.players.some(
              ({ position: p, health }, j) =>
                health && Math.hypot(p[0] - last[j][0], p[1] - last[j][1], p[2] - last[j][2]) > 0.1,
            );
            idle = moving ? 0 : idle + 1;
            last = s.players.map((p) => p.position.slice());
            if (idle > 85) break;
          }
          if (trace && id.startsWith('11') && ticks % 6 === 0 && s.players[0].vehicle !== null) {
            const car = s.vehicles[s.players[0].vehicle],
              v = s.soldiers;
            const [x, y, z] = car.position,
              yaw = 2 * Math.atan2(car.rotation[1], car.rotation[3]);
            let seen = false;
            for (let j = 0; j < v.count; j++) {
              if (!(v.flags[j] & 8) || !g.s.army.hp[j]) continue;
              const dx = v.x[j] - x,
                dz = v.z[j] - z,
                d = Math.hypot(dx, dz);
              if (
                d > 95 ||
                -dx * Math.sin(yaw) - dz * Math.cos(yaw) < 0.788 * d ||
                g.world.covered(x, y + 2.2, z, v.x[j], v.y[j] + 1.45, v.z[j])
              )
                continue;
              const key = g.s.army.groups[g.s.army.group[j]] || 'regular';
              if (!seenRiders.has(key)) console.log('mounted', key, Math.round(ticks / 30), Math.round(d));
              seenRiders.add(key);
              seen = true;
            }
            if (s.objective.id === 'Drive to the kitchens') {
              drivingTicks++;
              if (seen) {
                visible++;
                blind = 0;
              } else longestRoad = Math.max(longestRoad, ++blind);
            }
          }
          if (previous !== s.objective.id) {
            previous = s.objective.id;
            if (trace) console.log(Math.round(ticks / 30), previous, s.players[0].position.map(Math.round).join(','));
          }
          if (trace && s.objective.id === 'Bring the standard east' && ticks % 450 === 0)
            console.log('sail', g.s.counters.tack, s.players[0].position, s.players[0].stance);
          for (let i = 0; i < size; i++) g.input(i, bot.input(s, i));
          const result = g.tick();
          s = result.snapshot;
          lull++;
          for (const e of result.events) {
            if (e.type === 'mission') {
              if (trace && e.phase.includes('/')) console.log(e.phase);
              bot.signal(e.phase);
              if (e.phase === 'restore') {
                retry++;
                restores++;
              }
            }
            if (e.type === 'playerDowned') {
              downs++;
              if (trace)
                console.log(
                  'down',
                  Math.round(ticks / 30),
                  s.players[0].position.map(Math.round),
                  s.players[0].weapon,
                  s.players[0].reserve,
                  g.s.counters,
                );
            }
            if (e.type === 'supply') {
              const k = previous + '/' + e.reward;
              supplies[k] = (supplies[k] ?? 0) + 1;
            }
            if (e.type === 'shot') fire++;
            if (e.type === 'shot' || e.type === 'playerHurt' || e.type === 'explosion') lull = 0;
          }
          longest = Math.max(longest, lull);
          if (s.players.every((p) => !p.ammo && !p.reserve)) empty = true;
          if (ticks % 30 === 0)
            for (let j = 0; j < s.soldiers.count; j++) {
              if (g.s.army.hp[j] && !g.s.army.passive[j] && g.s.army.jam[j] >= 180 && !(s.soldiers.flags[j] & 16)) {
                jammed = true;
                if (trace && !blocked.has(UNITS[s.soldiers.unit[j]]))
                  console.log(
                    'jam',
                    UNITS[s.soldiers.unit[j]],
                    g.s.army.groups[g.s.army.group[j]],
                    Math.round(s.soldiers.x[j]),
                    Math.round(s.soldiers.y[j]),
                    Math.round(s.soldiers.z[j]),
                    s.players[0].position.map(Math.round),
                  );
                blocked.add(UNITS[s.soldiers.unit[j]]);
              }
            }
        }
        if (drivingTicks)
          console.log('first road seconds', visible / 5, drivingTicks / 5, 'longest gap', longestRoad / 5);
        if (empty) dry++;
        if (jammed) jams++;
        if (s.objective) {
          failed.push(s.objective.id);
          if (trace) {
            console.log(
              'party',
              s.players.map((p) => [p.position.map(Math.round), p.health, p.vehicle]),
            );
            console.log(
              'FAIL',
              s.players[0].position,
              g.s.counters,
              s.vehicles.map((v) => v.health),
            );
            for (let j = 0; j < s.soldiers.count; j++)
              if (s.soldiers.engine?.[j])
                console.log('engine', j, s.soldiers.x[j], s.soldiers.z[j], g.s.army.hp[j], s.soldiers.flags[j]);
          }
        } else {
          times.push(Math.round(ticks / 30));
          shots.push(fire);
          quiet.push(Math.round(longest / 30));
        }
      }
      console.log('supplies', id, JSON.stringify(supplies));
      const mean = (ns: number[]) => (ns.length ? Math.round(ns.reduce((a, b) => a + b, 0) / ns.length) : null);
      console.log(
        id,
        size,
        skill,
        JSON.stringify({
          wins: times.length,
          seconds: mean(times),
          shots: mean(shots),
          quiet: mean(quiet),
          downs,
          restores,
          dry,
          jams,
          blocked: [...blocked],
          failed,
          ms: Math.round(performance.now() - start),
        }),
      );
    }
}
