// Retakes the art review's cameras, for tools/bench/shot.mjs.
//   node --experimental-strip-types tools/city/buildings/critic.ts /tmp/list.json --ids R55,R57 --tag after [--held redBoar] [--hour 21.5]
//   node tools/bench/shot.mjs --query "only=render,terrain,buildings,vegetation&tier=high&hour=14&weather=clear&day=5" --size 1600x900 --shots /tmp/list.json
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../../../', import.meta.url), flag = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const cameras = JSON.parse(await readFile(new URL('refs/review/art/CAMERAS.json', root), 'utf8')) as Record<string, { id: string; title: string; from: number[]; to: number[] }>;
const folder = fileURLToPath(new URL('refs/shots/buildings/critic/', root)), tag = flag('--tag') ?? 'after', held = flag('--held');
await mkdir(folder, { recursive: true });
const shots = (flag('--ids') ?? 'R55,R56,R57,R64,R65,R66,R67,R69,R70,R71,R72,R53').split(',').map((id) => {
  const c = cameras[id];
  if (!c) throw new Error(`The review has no camera ${id}`);
  return {
    out: `${folder}${id}-${tag}.png`, wait: 900,
    eval: `const c = game.ctx.camera; c.fov = 60; c.position.set(${c.from}); c.lookAt(${c.to}); c.updateProjectionMatrix(); c.updateMatrixWorld(); const b = game.modules.find((m) => m.name === 'buildings');`
      + (held ? ` const { city } = await import('/src/client/world/buildings/api.ts'); city.occupy('critic', { center: [${c.from[0]}, ${c.from[2]}], radius: 220, level: 3, contingent: '${held}' });` : '')
      + ` await new Promise((r) => setTimeout(r, ${held ? 3200 : 500})); for (let i = 0; i < 90 && !b.settled; i++) await new Promise((r) => setTimeout(r, 200));`,
  };
});
await writeFile(process.argv[2], JSON.stringify(shots, null, 1));
console.log(shots.length, 'cameras');
