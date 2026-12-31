import { calm } from '../characters/locomotion/inside.ts';
import { ChaseCamera, lensExperiment } from '../../src/client/core/camera.ts';
import { alternative } from './lens.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from '../../tests/sim/arenas.ts';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { aimPoint, direction } from '../../src/client/core/aim.ts';
lensExperiment.solve = alternative;
for (const mode of ['ours','controls','player','arm','phantom','hybrid']) {
  lensExperiment.mode = mode;
  const game = new Game(config(),{mission:arena(),buildings:[building(wall([0,1.5,-2.1],[5,1.5,0.1]))]});
  const p = game.s.players[0], c = new ChaseCamera(), lens = new PerspectiveCamera(56,16/9,0.08,100);
  p.position = [0,0,0]; p.weapon = 'carbine';
  const step = () => c.update(1/30,p,p.position,game.world,lens);
  for (let i=0;i<30;i++) step();
  const mark = new Vector3(...aimPoint(game.world,undefined,0,c.position,direction(c.yaw+c.glance,c.pitch-c.tip),[0,1.5,0]));
  p.aiming = true;
  let error = 0, zoom = 0;
  for (let i=0;i<60;i++) {
    if (i===15) c.shoulder=-1;
    step();
    if (!zoom && c.zoom >= 0.98) zoom=i+1;
    error = Math.max(error,lens.getWorldDirection(new Vector3()).angleTo(mark.clone().sub(lens.position))*180/Math.PI);
  }
  game.world.rest();
  console.log(JSON.stringify({mode,zoom,error}));
  for (const room of process.argv.slice(2)) {
    const times: number[] = [];
    class Timed extends ChaseCamera {
      override update(...args: Parameters<ChaseCamera['update']>) {
        const start = performance.now();
        super.update(...args);
        if (!args[6]) times.push(performance.now()-start);
      }
    }
    const { list,...result } = await calm(room,Timed);
    times.sort((a,b)=>a-b);
    const median = times[Math.floor(times.length/2)], p95 = times[Math.floor(times.length*0.95)];
    console.log(JSON.stringify({mode,room,median,p95,...result}));
  }
}
