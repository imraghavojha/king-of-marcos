// tools/heavy.sh node --experimental-strip-types tests/sim/theatre.ts [skill]
// Same input pilots and game-time failure limits as b-runs. An overloaded
// machine can take longer than 30 wall seconds to simulate a complete run.
import { Game } from '../../src/sim/index.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { city, ground, parked } from '../missions/b-places.ts';
import { pilot } from '../missions/b-pilot.ts';
import { plans } from '../missions/b-plans.ts';
import { config } from './arenas.ts';
const m = await loadMission(CAMPAIGN[7]);
const buildings = city([m.start, ...Object.values(m.areas).map((a) => a.center)], 90);
const cars = parked(),
  land = ground();
for (const skill of process.argv[2] ? [Number(process.argv[2])] : [0, 1, 2]) {
  for (let seed = 1; seed <= 8; seed++) {
    const g = new Game(
      { ...config(seed, 4), mission: m.id },
      { mission: m, buildings, ground: land, parked: cars, capacity: 3000 },
    );
    const drive = pilot(m, plans[8], skill, seed, g.world);
    let s = g.tick().snapshot,
      name = '',
      since = 0,
      retries = 0,
      t = 1,
      climbs = 0;
    const began = performance.now();
    for (; s.objective && t < 45000 && retries < 4; t++) {
      if (name !== s.objective.id) {
        name = s.objective.id;
        since = t;
      }
      if (t - since > 6000) break;
      for (let i = 0; i < 4; i++) g.input(i, drive(s, i));
      const step = g.tick();
      s = step.snapshot;
      for (const p of s.players) if (p.motion?.action === 'climb' && p.motion.ticks === 15) climbs++;
      for (const event of step.events) if (event.type === 'mission' && event.phase === 'restore') retries++;
    }
    console.log({
      skill,
      seed,
      seconds: Math.round(t / 30),
      climbs,
      retries,
      stopped: s.objective?.id ?? null,
      ms: Math.round(performance.now() - began),
    });
    if (s.objective) process.exitCode = 1;
  }
}
