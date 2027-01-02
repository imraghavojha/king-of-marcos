import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { Game, type Act } from '../../src/sim/index.ts';
import { goOn, safeAct, startAt } from '../../src/sim/start-at.ts';
import { continuations } from '../../src/sim/continuations.ts';
import { allowed, differences, facts } from '../../tools/lab/start-at.ts';
import { arena, config } from './arenas.ts';

const act = (id: string): Act => ({ id, region: ['yard'], beacon: 'yard', quiet: true, done: () => false });

test('the checker rejects a missing prerequisite, even with the right objective', () => {
  const g = new Game(config(1), {mission:arena({ acts:[act('start')], areas:{yard:{center:[0,0,0],radius:20}},
    props:[{id:'gate',via:'use',at:'yard',actions:[]}],
    setup:[{vehicle:'pickup',tag:'truck',at:[9,0,9]}, {person:'guest',kind:'student',at:[3,0,4]}],
  })});
  const original = facts(g);
  g.s.counters.stolen = 3;
  g.s.counters.cosmetic = 5;
  g.runtime.activate(0);
  g.s.people[0].health = 0;
  g.s.vehicles[0].occupants.push(0);
  const diff = differences(original,facts(g),new Set(['stolen']));
  assert.deepEqual(diff, { props:['gate'], people:['guest'], vehicles:['truck'], counters:['stolen'] });
  assert.deepEqual(allowed([{id:'a',diff:{},missed:[]},{id:'b',diff,missed:[]},{id:'c',diff:{},missed:['b']}]), ['a']);
  g.s.objective!.target = [0,5,0];
  assert.ok(differences(original,facts(g),new Set()).goal);
});

test('every campaign act uses exactly the last checked entrance in the report', async () => {
  const report = readFileSync(new URL('../../docs/evidence/codex/start-at.md',import.meta.url),'utf8').split('## Comparisons')[1];
  const table = report.split('\n').filter(l => /^\| \d\d \|/.test(l)).map(l => l.split(' | '));
  assert.deepEqual(Object.keys(continuations), CAMPAIGN);
  for (const id of CAMPAIGN) {
    const m = await loadMission(id), rows = table.filter(r => r[0] === '| '+id.slice(0,2));
    assert.deepEqual(rows.map(r => r[1]), m.acts!.map(a => a.id), id);
    let last = '';
    for (const [,name,source,diff,answer] of rows) {
      if ((diff === 'same' && !source.startsWith('staged')) || diff.includes(' · matched film/')) last = name;
      assert.equal(answer, last + ' |', id + '/' + name);
      assert.equal(safeAct(m,name), last, id + '/' + name);
    }
  }
});

test('an unsafe act remains available to the lab, but a mismatched save and its retry stay at the checked destination', async () => {
  const id = '11-last-mile', m = await loadMission(id);
  const mission = arena({ id, areas:{yard:{center:[0,0,0],radius:20}}, acts:m.acts!.map(a => act(a.id)) });
  const make = async () => new Game({...config(1),mission:id}, { mission });
  const game = await make();
  startAt(game,'run');
  assert.equal(game.runtime.id, 'run');
  const point = game.copy();
  assert.equal((await goOn(await make(),make,{point,act:'run'})).game.runtime.id, 'run');
  const on = await goOn(await make(),make,{act:'run'});
  assert.notEqual(on.game.runtime.id,'run');
  assert.equal(on.game.runtime.id,safeAct(m,'run'));
  on.game.restore();
  assert.equal(on.game.runtime.id,safeAct(m,'run'));
});
