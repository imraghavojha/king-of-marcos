import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { IN, HOUSES, CROSS, TRACK } from '../../content/missions/10-epiphany/list.ts';
import { FLIGHT } from '../../content/missions/10-epiphany/places.ts';

test('neighbors reach the staircase and the generator without crossing posts or partitions', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '10-epiphany';
  const session = new Session({mission, seed:1, players:[{id:0, character:CHARACTERS[0],name:'A'}],act:'drag'}, (await levelFor(mission))());
  const w = session.game.world;
  function check([x,y,z]: Vec3, [u,v,t]: Vec3) {
    const steps = Math.ceil(Math.hypot(x-u,z-t) / 0.05);
    for (let j=0;j<=steps;j++) {
      const a=j/steps, X=x+(u-x)*a, Z=z+(t-z)*a, Y=y+(v-y)*a;
      const floor=w.groundHeight(X,Z,Y+0.6);
      assert.ok(!w.blocked(X,(Math.abs(Y-floor)<1.2 ? floor : Y)+0.15,Z,0.22,0.9), 'obstruction at ' + [X,Y,Z]);
    }
  }
  for (const {room} of HOUSES) check(room, IN.at(-1)!);
  const path=[...IN].reverse().concat(CROSS,TRACK.slice(0,-1).reverse());
  // The engine itself stands at the end of it, and since 31 December it is as solid as it looks (docs/audit/stage-bodies.md): they go up to it, not into it.
  const engine=path.pop()!, before=path.at(-1)!, far=Math.hypot(before[0]-engine[0],before[2]-engine[2]), left=(far-0.95)/far;
  path.push(before.map((v,k)=>v+(engine[k]-v)*left) as Vec3);
  for(let k=1;k<path.length;k++)check(path[k-1],path[k]);
  // She runs the same way and on to her window. The window itself has a table before it: the last step is the engine's.
  const hers=FLIGHT.slice(4,-1);
  for(let k=1;k<hers.length;k++)check(hers[k-1],hers[k]);
});
