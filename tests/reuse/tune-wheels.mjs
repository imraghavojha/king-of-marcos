// Tuning probe, isolated process. The actual mass, travel, image and drivetrain
// are held constant. Vary the spring frequency and lateral impulse response.
import RAPIER from '../../src/physics/rapier.ts';
import { trials } from '../../src/physics/trials.ts';
import { CARS } from '../../src/shared/car-specs.ts';
import { readChassis } from '../../src/shared/car-grid.ts';
import { run } from './driving.ts';
const create = RAPIER.World.prototype.createVehicleController;
const state = v => readChassis(v.chassis,{});
const f = n => +n.toFixed(3);
trials.wheels = 'rapier';
for (const hz of [.9,1.3,1.65]) for (const side of [.65,1,1.35]) {
  CARS.pickup.hz = hz;
  RAPIER.World.prototype.createVehicleController = function(body) {
    const v = create.call(this,body), set = v.setWheelSideFrictionStiffness.bind(v);
    v.setWheelSideFrictionStiffness = i => set(i,side);
    return v;
  };
  const bend=run('bend'), drop=run('land'), hill=run('slope'), lock=run('slide');
  const g=bend.slice(36,81).reduce((sum,v)=>sum+Math.abs(state(v).yawRate*v.speed)/9.81,0)/45;
  console.log({hz,side,g:f(g),lean:f(Math.max(...bend.map(v=>Math.abs(state(v).roll)*180/Math.PI))),
    lowest:f(Math.min(...drop.map(v=>v.position[1]))),rest:f(drop[59].position[1]), drift:f(hill[149].position[2]),
    slide:f(lock.at(-1).yaw*180/Math.PI)});
}
