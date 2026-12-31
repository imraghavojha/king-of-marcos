import { levelFor } from '../lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';
import { experiment } from '../../src/sim/offers.ts';
import { hands } from './hand.ts';

const id = '04-new-year', level = await levelFor(id);
const game = new Game({ mission:id,seed:5,players:[{ id:0,character:'raghav', name:'' }] },level());
const base=game.save();
for (const mode of ['ours','area','ray','state','tree','ray-state']) {
  Object.assign(experiment,hands(mode));
  game.restore(base);
  const p = game.s.players[0];
  // Start beside the unmodified cut point rather than at the exit of the cell.
  const cut = game.s.props[game.mission.props!.findIndex(o=>o.id==='cut')].position;
  p.position = [cut[0],game.world.groundHeight(cut[0],cut[2]+1.2,cut[1]+0.2),cut[2]+1.2];
  const log = [];
  for (let t=0;t<48;t++) {
    const buttons = t>=4 && t<13 || t>=19 ? Button.use : 0;
    game.input(0, {seq:t+1, moveX:0,moveY:0,yaw:0,pitch:-0.35,buttons,weaponSlot:0});
    game.tick();
    log.push([t+1,buttons,p.on?.join('/'),p.done,p.no,game.s.used.join('/')]);
  }
  console.log(JSON.stringify({mode,log}));

}
game.world.rest();
