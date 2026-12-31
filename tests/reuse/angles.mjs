// Repeat contacts without animation or steering. Compare against the known
// plane, with a thin wall at world and city coordinates and several speeds.
import RAPIER from '../../src/physics/rapier.ts';
import { building, wall } from '../sim/arenas.ts';
import { World } from '../../src/sim/world.ts';
import { trials } from '../../src/physics/trials.ts';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';
import { Button } from '../../src/shared/types.ts';

// Sweep Rapier's two separation parameters in this process only.
const create = RAPIER.World.prototype.createCharacterController;
const settings = process.argv.includes('--tune') ? [.0001,.0005,.001,.002,.004].flatMap(nudge=>[.005,.01,.015].map(offset=>[offset,nudge])) : [[.005,.002]];
const clear = new World();
for (const [offset,nudge] of settings) for (const mode of ['game', 'rapier']) {
  if (mode==='game' && (offset!==.005||nudge!==.002)) continue;
  if (process.argv.includes('--tune')) RAPIER.World.prototype.createCharacterController = function() {
    const controller = create.call(this,offset);
    controller.setNormalNudgeFactor(nudge);
    controller.setNormalNudgeFactor = () => {};
    return controller;
  };
  trials.walker = mode;
  for (const city of [0, 3500]) {
    let worst = 0, stuck = 0, through = 0, n = 0, ratio = 1, caseAt, slowest, slow = 0;
    for (const yaw of [0,.18,.63,1,1.57,2.14,2.8]) {
      const a = Math.sin(yaw), b = Math.cos(yaw);
      const world = new World([building(wall([city,1,0],[20,1,.035],{yaw}))]);
      for (const angle of [-60,-30,-15,0,15,30,60]) for (const buttons of [0,Button.sprint,Button.crouch]) {
        const h = angle*Math.PI/180;
        let p = { id:0, position:[city+a,0,b],velocity:[0,0,0],yaw:yaw+h,pitch:0,stance:'stand',health:100,weapon:'pistol',ammo:15,reserve:30,
          reloading:false,aiming:false,vehicle:null,ackSeq:0,motion:newMotion() };
        let free = structuredClone(p), away = 0, release = 0, tangent = 0;
        n++;
        for (let seq = 1; seq <= 68; seq++) {
          const input = {seq,moveX:0,moveY:seq<=60?1:-1,yaw:yaw+h,pitch:0,buttons,weaponSlot:0};
          p = stepMovement(p,input,world);
          if (seq<=60) free = stepMovement(free,input,clear);
          const dx = p.position[0]-city, z = p.position[2], distance = a*dx+b*z-.035;
          if (distance < 0) { through++; break; }
          if (.31-distance > worst) { worst = .31-distance; caseAt = {yaw,angle,buttons,seq}; }
          if (seq===60) { release = distance; tangent = Math.abs(dx*b-z*a); }
          if (seq===68) away = distance-release;
        }
        if (away<.01) stuck++;
        if (angle) {
          const want = Math.abs((free.position[0]-city)*b-free.position[2]*a);
          if (tangent < want * .9) slow++;
          if (tangent < want * ratio) { ratio=tangent/want; slowest={yaw,angle,buttons,tangent,want}; }
        }
      }
      world.rest();
    }
    console.log(JSON.stringify({mode,city,...(mode==="rapier" ? {offset,nudge} : {}),n,worst,caseAt,stuck,through,ratio,slow,slowest}));
  }
}
clear.rest();
