// Writes a walk through an Explore area in the form live.mjs plays: it sprints, looks around and shoots now and then.
// node tools/perf/walk.mjs --areas arba,hill --hour 10 --weather clear --out refs/perf/inputs
import { mkdirSync, writeFileSync } from 'node:fs';
import { arguments_ } from '../bench/page.mjs';
const args = arguments_(), out = args.out ?? 'refs/perf/inputs'; mkdirSync(out, { recursive: true });
for (const area of args.areas.split(',')) {
  const inputs = Array.from({ length: 1500 }, (_, i) => [0, 1, Number(args.yaw ?? 0) + i * 0.0021 * Math.PI + 0.5 * Math.sin(i / 47), -0.04 + 0.06 * Math.sin(i / 90), 8 | (i % 240 > 200 ? 1 : 0), 0].map((v) => +v.toFixed(4)));
  writeFileSync(`${out}/explore-${area}.json`, JSON.stringify({ id: `explore:${area},${args.hour ?? 10},${args.weather ?? 'clear'}`, seed: 1, steps: [[0, 'explore']], inputs }));
}
