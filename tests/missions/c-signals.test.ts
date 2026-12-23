import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';

const root = new URL('../../content/missions/', import.meta.url);
const sheet = readFileSync(new URL('SIGNALS.md', root), 'utf8');
for (const id of CAMPAIGN.slice(10, 15))
  test(id + ' staging cues have a description', async () => {
    const section = sheet.split('## ' + (id.startsWith('16') ? id : id.slice(0, 2)) + ' · ')[1]?.split('\n## ')[0];
    assert.ok(section);
    const keys = new Set([...section.matchAll(/^\| ([^|]+) \| .+ \|$/gm)].map((m) => m[1]));
    const m = await loadMission(id);
    for (const p of m.props ?? []) assert.ok(keys.has(p.id), p.id);
    for (const o of m.objectives) for (const phase of o.phases ?? []) assert.ok(keys.has(phase.id), phase.id);
    const dir = new URL(id + '/', root);
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.ts'))) {
      const source = readFileSync(new URL(file, dir), 'utf8');
      for (const [, key] of source.matchAll(/signal:\s*['"]([^'"]+)['"]/g)) {
        if (!key.endsWith('/') && !key.endsWith('-')) assert.ok(keys.has(key), key);
      }
    }
    if (id === '16-quad')
      for (const side of ['north', 'east', 'west'])
        for (const kind of ['rope', 'wall', 'powder']) assert.ok(keys.has(kind + '/' + side));
  });
