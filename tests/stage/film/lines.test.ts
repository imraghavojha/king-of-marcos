import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ENDS, SCENES } from '../../../src/client/stage/film/index.ts';

// 01 `title` played "No. No no no. Come on." twice, a second apart, out of one mouth: the film had it, and so had the mission.
test('no film says a line that its mission says as well', () => {
  const root = 'content/missions', said = new Map<string, string>();
  for (const dir of readdirSync(root, { withFileTypes: true })) if (dir.isDirectory()) for (const f of readdirSync(`${root}/${dir.name}`)) if (f.endsWith('.ts')) for (const m of readFileSync(`${root}/${dir.name}/${f}`, 'utf8').matchAll(/(['"`])((?:(?!\1).){6,})\1/g)) said.set(m[2], `${dir.name}/${f}`);
  for (const [id, scene] of Object.entries({ ...SCENES, ...ENDS })) for (const l of scene.lines ?? []) assert.equal(said.get(l.text), undefined, `${id}: "${l.text}"`);
});
