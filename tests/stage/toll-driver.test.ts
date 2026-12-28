import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Game } from '../../src/sim/index.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { tollRoad } from '../../src/client/stage/missions/02.ts';
import { PAID } from '../../content/missions/02-toll-road/life.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the toll driver stays at the wheel after the scare and gives up the seat when occupied', {skip:!existsSync('assets/built/'+INDEX_PATH)}, async () => {
  const mission='02-toll-road';
  const g = new Game({mission, seed:1, players:[{id:0, name:'A', character:CHARACTERS[0]}]}, (await levelFor(mission))());
  const snapshot = g.tick().snapshot;
  snapshot.players[0].position = [PAID[0]-10,PAID[1],PAID[2]];
  const car = g.runtime.vehicle('paid')!;
  const driver = (tick:number) => {
    const f = new Frame(g.mission,{...snapshot,tick},new Map([['life/receipt/spoiled',837]]),'strip',tick/30);
    tollRoad(f);
    return f.notes.find(n=>n.key==='driver');
  };
  const before = driver(984)!;
  assert.equal(before.pose, 'cower');
  for(const tick of [987,1083,1350]) assert.deepEqual(driver(tick)?.position,before.position);
  car.occupants.push(0);
  assert.equal(driver(1353),undefined);
});
