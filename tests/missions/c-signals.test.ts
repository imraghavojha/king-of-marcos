import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';

const root = new URL('../../content/missions/', import.meta.url);
const sheet = readFileSync(new URL('SIGNALS.md', root), 'utf8');
for (const id of CAMPAIGN)
  test(id + ' staging cues have a description', async () => {
    const section = sheet.split('## ' + (id.startsWith('16') ? id : id.slice(0, 2)) + ' ·')[1]?.split('\n## ')[0];
    assert.ok(section, 'SIGNALS.md has no section for ' + id);
    // One line may describe several: `load/doors, load/chest, load/gas`, or shorter `life/kettle, wash, phones`, all of them in life/.
    const keys = new Set([...section.matchAll(/^\| ([^|]+) \| .+ \|$/gm)].flatMap((m) => {
      const names = m[1].split(', '), folder = names[0].slice(0, names[0].lastIndexOf('/') + 1);
      return names.flatMap((n) => (n.includes('/') ? [n] : [n, folder + n]));
    }));
    const m = await loadMission(id);
    // `gate/n` stands for gate/1, gate/2 and so on.
    const missing = new Set<string>(),
      need = (key: string) => keys.has(key) || keys.has(key.replace(/\d+$/, 'n')) || missing.add(key);
    for (const p of m.props ?? []) need(p.id);
    for (const o of m.objectives) for (const phase of o.phases ?? []) need(phase.id);
    const dir = new URL(id + '/', root);
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.ts'))) {
      const source = readFileSync(new URL(file, dir), 'utf8');
      // A name that is put together while the game runs ('play/beat' + n) cannot be read here.
      for (const [, , key] of source.matchAll(/(signal:\s*|\bcue\()['"]([^'"]+)['"](?!\s*\+)/g)) need(key);
    }
    assert.deepEqual([...missing], [], 'no line in SIGNALS.md');
  });
