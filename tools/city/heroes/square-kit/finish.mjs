// After a build: gives every lamp its panel number, counts, and writes courthouse/PLACES.md for mission authors.
// node --experimental-strip-types tools/city/heroes/square-kit/finish.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { buildHero } from '../../buildings/hero.ts';
import { SLUGS } from './slugs.mjs';
const here = new URL('../', import.meta.url), titles = { room: 'Rooms', stair: 'Stairs', door: 'Doors', roof: 'Roofs and high places', breach: 'Party walls to break through', spot: 'Useful spots', mark: 'Other marks' };
const lines = [`# The courthouse square: places

World metres at foot level: x east, y up, z south. Written by \`square-kit/finish.mjs\`, do not edit by hand.

## For the mission

- **Seven models.** \`courthouse\` with the lawn and the trial, and one for each block: \`square-nw\`, \`square-ne\`, \`square-east\`, \`square-sw\`, \`square-se\`, \`square-west\`. Find ids with \`heroId(index, slug)\`.
- **Occupation.** Hide these sets when the square is freed, in the client with \`city.hideSet\` and in the simulation with \`placePanels\`: \`courthouse\` trial, awning, banners, market, braziers, barricades; \`square-east\` forge.
- **Lamps, bulbs, fires and baked rooms** come from [square.mjs](../square-kit/square.mjs). \`const square = await mountSquare(ctx, index, { power, occupied })\`, then \`update(dt)\` each frame, \`events(events)\`, \`reset(broken)\`, \`dispose()\`. \`power(false)\` or \`power({ shops: false, street: true })\` switches circuits: shops, courthouse, street, string. Fires burn while \`occupied(true)\`. Pair it with \`city.light(slug, 0 or 1)\` for the window glass.
- **Dusk.** Rooms are lit to a few hundred lux, so shop windows glow from about 16:45 on January 6 and look dark at noon.
- **Fighting indoors.** Every shop has a street door and a back door, and every party wall has boarded-up doorways, listed below with their panel numbers. They break after about 70 damage and are then 1.7 m wide. Each is one panel of kind \`wall\`, so a search by position finds it at x, *middle y*, z, and one point per wall is enough.
- **Opening on the roofs.** North side: climb the alley stairs behind Central Texas Ballot or Jimmy Joins, or the stairs inside Ran. All roofs from Ballot to Cyclo connect. Across the alley, Black Robbit to Root Collar connect over the Harvers roof bar. Both rows look down on the court.
- **Trial.** The court sits before the *north* door, not on the south steps, because only there can the north roofs see it. The stage is laid out around the mission's own judge and witness marks. The dock is railed on three sides. The cloth over it is a set of its own, \`awning\`: hide it, or break its poles, to drop it on the guards. The seats are walkable tiers.
- **Marks that still need moving** in mission 10, tested with \`run.sh mission\`: *taproom* and *taproomBack* to y -25.39, *pub* off the table to the Harvers room mark below, *wall2* to a Black Robbit doorway and *wall3* to a Toproom doorway. Roof marks, ladders, lookout and *wall1* fit as they are.
- **Ground cuts.** Six shops and the museum sit into the hill. The game must call \`cutGround(field, index.cuts)\` once on the height field, on the client and in the simulation, or the hill shows through their floors.
`], counts = [];
for (const slug of SLUGS) {
  if (!existsSync(new URL(`${slug}/model.glb`, here))) continue;
  const { building, meshes, sets, info } = await buildHero(slug, 0), names = [];
  const scene = (await new NodeIO().read(new URL(`${slug}/model.glb`, here).pathname)).getRoot().listScenes()[0];
  scene.traverse((n) => { if (n.getExtras().panel) names.push(n.getName()); });
  const file = new URL(`${slug}/fixtures.json`, here), fixtures = JSON.parse(readFileSync(file)), number = new Map(names.map((n, i) => [n, i]));
  for (const p of [...fixtures.panes ?? [], ...fixtures.shades ?? []]) if (typeof p.panel === 'string') p.panel = number.get(p.panel) ?? -1;
  for (const l of fixtures.lights) if (typeof l.panel === 'string') l.panel = number.get(l.panel) ?? -1; else l.panel ??= -1;
  writeFileSync(file, `{"lights":${JSON.stringify(fixtures.lights).replaceAll('},{', '},\n{')},\n"bulbs":${JSON.stringify(fixtures.bulbs).replaceAll('},{', '},\n{')},\n"panes":${JSON.stringify(fixtures.panes ?? []).replaceAll('},{', '},\n{')},\n"shades":${JSON.stringify(fixtures.shades ?? []).replaceAll('},{', '},\n{')}}\n`);
  const { places } = JSON.parse(readFileSync(new URL(`${slug}/places.json`, here))), tri = (k) => meshes[k].index.length / 3;
  counts.push([slug, building.panels.length, tri('near'), tri('glass'), tri('inside'), tri('far'), fixtures.lights.length]);
  lines.push(`## ${slug}`, '', `Origin ${info.origin.join(', ')}, yaw ${info.yaw.toFixed(4)}. Survey lots ${info.replaces.join(', ')}.`);
  if (Object.keys(sets).length) lines.push('', `Switchable sets: ${Object.entries(sets).map(([n, runs]) => `\`${n}\` (${runs.reduce((a, r) => a + r[1], 0)} panels)`).join(', ')}.`);
  for (const [kind, title] of Object.entries(titles)) {
    const mine = places.filter((p) => p.kind === kind); if (!mine.length) continue;
    lines.push('', `| ${title} | x | y | z |${kind === 'breach' ? ' middle y | panel |' : ''}`, `|---|---:|---:|---:|${kind === 'breach' ? '---:|---:|' : ''}`, ...mine.map((p) => `| ${p.name} | ${p.at.map((v) => v.toFixed(2)).join(' | ')} |${kind === 'breach' ? ` ${p.middle.toFixed(2)} | ${number.get(p.panel) ?? ''} |` : ''}`));
  }
  lines.push('');
}
lines.push('## Counts', '', '| Model | Panels | Near | Glass | Inside | Far | Lamps |', '|---|---:|---:|---:|---:|---:|---:|', ...counts.map((r) => `| ${r.join(' | ')} |`), '');
writeFileSync(new URL('courthouse/PLACES.md', here), lines.join('\n'));
console.table(counts.map(([slug, panels, near, glass, inside, far, lamps]) => ({ slug, panels, near, glass, inside, far, lamps })));
