// Run with node --experimental-strip-types tools/audio/voice/directors/m09-12/rehearse.mjs
// Isolated turns, no other lines, no gunfire and no changes to game state or audio.
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { lines } from '../../../../../content/missions/10-epiphany/lines.ts';
import { turns } from '../../../../../src/client/core/turns.ts';
import { spoken } from '../../../../../src/client/audio/words.ts';

const sheet = JSON.parse(readFileSync(new URL('sheet.json', import.meta.url), 'utf8'));
const byKey = new Map(sheet.map(row => [row.key, row]));
assert.equal(byKey.size, sheet.length);
for (const row of sheet) {
  for (const use of row.uses ?? [row]) assert.equal(spoken(row.gameSpeaker, use.text), row.key);
}
const scene = { mission: '10-epiphany', acts: [], cuts: [], signals: [] };

function rehearse(name, script) {
  const rows = script.map(([at, { speaker, line }]) => {
    const row = byKey.get(spoken(speaker, line));
    assert.ok(row, line);
    return { at, who: speaker, text: line, proposal: row.proposal ?? line };
  });
  for (const version of ['text', 'proposal']) {
    const given = rows.map(r => ({ at: r.at, who: r.who, text: r[version], due: r.at }));
    const result = turns(given, scene);
    const missed = given.filter(g => !result.some(r => r.due === g.due));
    console.log(name, version, result.length, 'of', given.length,
      'last at', result.at(-1)?.at.toFixed(2), ...missed.map(g => 'dropped ' + g.text));
    if (version === 'proposal') assert.deepEqual(missed, []);
  }
}

// list.ts advances by one tick while nobody aims or fires. "t > at" means the following tick.
const nextTick = t => (Math.round(t * 30) + 1) / 30;
rehearse('Harvers', [...lines.talk, [11.5, lines.freed[2]]].map(([at, line]) => [nextTick(at), line]));
// market.ts emits on tick 12 of each 72-tick turn while the listener stays put.
for (const name of ['rows', 'oneRope', 'behind', 'book']) {
  rehearse(name, lines[name].map(([, line], i) => [(12 + 72 * i) / 30, line]));
}
// list.ts gives each handset 2.2 seconds when nobody moves on to the next one early.
lines.calls.forEach(([call, answer], i) => rehearse('phone ' + (i + 1), [[0, call], [nextTick(2.2), answer]]));
rehearse('names', [...lines.reading, [11.6, lines.away]]);
