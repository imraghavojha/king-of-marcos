// After a build: gives every lamp its panel number, counts, and writes courthouse/PLACES.md for mission authors.
// node --experimental-strip-types tools/city/heroes/square-kit/finish.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { buildHero } from '../../buildings/hero.ts';
import { SLUGS } from './slugs.mjs';
const here = new URL('../', import.meta.url), titles = { room: 'Rooms', stair: 'Stairs', door: 'Doors', roof: 'Roofs and high places', breach: 'Party walls to break through', spot: 'Useful spots', mark: 'Other marks' };
const lines = ['# The courthouse square: places', '', 'World metres at foot level: x east, y up, z south. Written by `square-kit/finish.mjs`, do not edit by hand.', ''], counts = [];
for (const slug of SLUGS) {
  if (!existsSync(new URL(`${slug}/model.glb`, here))) continue;
  const { building, meshes, sets, info } = await buildHero(slug, 0), names = [];
  const scene = (await new NodeIO().read(new URL(`${slug}/model.glb`, here).pathname)).getRoot().listScenes()[0];
  scene.traverse((n) => { if (n.getExtras().panel) names.push(n.getName()); });
  const file = new URL(`${slug}/fixtures.json`, here), fixtures = JSON.parse(readFileSync(file)), number = new Map(names.map((n, i) => [n, i]));
  for (const l of fixtures.lights) if (typeof l.panel === 'string') l.panel = number.get(l.panel) ?? -1; else l.panel ??= -1;
  writeFileSync(file, `{"lights":${JSON.stringify(fixtures.lights).replaceAll('},{', '},\n{')},\n"bulbs":${JSON.stringify(fixtures.bulbs).replaceAll('},{', '},\n{')}}\n`);
  const { places } = JSON.parse(readFileSync(new URL(`${slug}/places.json`, here))), tri = (k) => meshes[k].index.length / 3;
  counts.push([slug, building.panels.length, tri('near'), tri('glass'), tri('inside'), tri('far'), fixtures.lights.length]);
  lines.push(`## ${slug}`, '', `Origin ${info.origin.join(', ')}, yaw ${info.yaw.toFixed(4)}. Survey lots ${info.replaces.join(', ')}.`);
  if (Object.keys(sets).length) lines.push('', `Switchable sets: ${Object.entries(sets).map(([n, runs]) => `\`${n}\` (${runs.reduce((a, r) => a + r[1], 0)} panels)`).join(', ')}.`);
  for (const [kind, title] of Object.entries(titles)) {
    const mine = places.filter((p) => p.kind === kind); if (!mine.length) continue;
    lines.push('', `| ${title} | x | y | z |${kind === 'breach' ? ' panel |' : ''}`, `|---|---:|---:|---:|${kind === 'breach' ? '---:|' : ''}`, ...mine.map((p) => `| ${p.name} | ${p.at.map((v) => v.toFixed(2)).join(' | ')} |${kind === 'breach' ? ` ${number.get(p.panel) ?? ''} |` : ''}`));
  }
  lines.push('');
}
lines.push('## Counts', '', '| Model | Panels | Near | Glass | Inside | Far | Lamps |', '|---|---:|---:|---:|---:|---:|---:|', ...counts.map((r) => `| ${r.join(' | ')} |`), '');
writeFileSync(new URL('courthouse/PLACES.md', here), lines.join('\n'));
console.table(counts.map(([slug, panels, near, glass, inside, far, lamps]) => ({ slug, panels, near, glass, inside, far, lamps })));
