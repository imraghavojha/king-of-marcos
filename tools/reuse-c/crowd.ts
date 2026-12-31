import { PerspectiveCamera } from 'three/webgpu';
import { levelFor } from '../lab/level.ts';
import { Session } from '../../src/lab/session.ts';
import { ChaseCamera, lensExperiment } from '../../src/client/core/camera.ts';
import { inMan } from '../../src/client/core/solid.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { alternative } from './lens.ts';

const mission='08-command-performance', session=new Session({mission,act:'battle',seed:1,players:[{id:0,name:'',character:'raghav'}]},(await levelFor(mission))());
const game=session.game, dead=ANIMS.indexOf('death');
lensExperiment.solve=alternative;
const modes=['ours','controls','hybrid','player','arm','phantom'].map(mode=>({
  mode,cam:new ChaseCamera(),lens:new PerspectiveCamera(60,16/9,0.08,100),blocked:0,inside:0,distances:[] as number[],
}));
for (let seq=1;seq<=15;seq++) {
  game.input(0,{seq,moveX:0,moveY:0,yaw:-1.47,pitch:0,buttons:0,weaponSlot:0});
  const {snapshot:s}=game.tick(), me=s.players[0];
  for (const entry of modes) {
    const {mode,cam,lens}=entry;
    lensExperiment.mode=mode;
    cam.army=s.soldiers; cam.others=s; cam.yaw=-1.47; cam.pitch=0;
    cam.update(1/30,me,me.position,game.world,lens);
    if (seq<4) continue;
    const head=lens.position.clone().fromArray(me.position); head.y+=1.5;
    const len=head.distanceTo(lens.position);
    entry.distances.push(+len.toFixed(2));
    if (inMan(s.soldiers,lens.position.toArray(),dead)) entry.inside++;
    for (let t=0;t<len;t+=0.05) if (inMan(s.soldiers,lens.position.clone().lerp(head,t/len).toArray(),dead)) {entry.blocked++;break;}
  }
}
for (const {mode,blocked,inside,distances} of modes) console.log(JSON.stringify({mode,blocked,inside,distances}));
game.world.rest();
