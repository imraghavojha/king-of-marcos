import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { common } from '../../src/client/stage/common.ts';
import { officeHours } from '../../src/client/stage/missions/14.ts';
import { porch } from '../../content/missions/14-office-hours/places.ts';

test('the classmate stays where she reached the door when Office Hours ends', {skip: !existsSync('assets/built/' + INDEX_PATH)}, async () => {
  const mission = '14-office-hours';
  const s = new Session({mission, seed:1, players:[{id:0, character:CHARACTERS[0], name:'A'}], act:'last'}, (await levelFor(mission))());
  const snap = s.game.tick().snapshot;
  const student = snap.people!.find(p=>p.id==='classmate')!;
  student.position = porch(-1.2,0.1,2.4);
  function people(id:string) {
    const f = new Frame(s.game.mission, snap, new Map(), id, 0);
    common(f,snap,1);
    officeHours(f);
    return f.notes.filter(n=>n.key==='person:classmate'||n.key==='friend');
  }
  const first=people('last');
  assert.equal(first.length,1);
  const ending=people('complete');
  assert.equal(ending.length,1);
  assert.equal(ending[0].key,first[0].key);
  assert.deepEqual(ending[0].position,first[0].position);
  snap.people=[];
  assert.equal(people('complete')[0].key,first[0].key);
});
