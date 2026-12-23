// Facts for the plan: can the truck climb to the deck, and what can be seen from where.
import { level } from './level.ts';
import { World } from '../../../src/sim/world.ts';
import { stepVehicle } from '../../../src/shared/vehicle.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
const areas: any = {}; const add = (n: string, c: Vec3, radius = 20) => (areas[n] = { center: c, radius });
const north: Vec3[] = [[3579,-33,-159],[3609,-33,-168],[3640,-33,-203],[3668,-34,-240],[3693,-35,-280],[3711,-36,-320],[3722,-37,-365],[3720,-38,-408],[3706,-38,-452],[3690,-38,-478],[3641,-37,-464],[3595,-35,-452],[3550,-33,-440],[3505,-33,-427],[3460,-33,-411],[3421,-32.5,-389],[3385,-32.4,-362],[3353,-32.5,-330],[3320,-33,-297],[3287,-33,-264],[3255,-33,-231],[3222,-32,-198],[3187,-32,-171],[3146,-32,-158],[3105,-32,-162],[3065,-31,-179],[3025,-30,-199],[2984,-30,-220],[2944,-30,-241],[2906,-30,-265],[2871,-31,-289],[2837,-31,-317],[2804,-31,-347],[2769,-32,-375],[2731,-32,-393],[2700,-32,-405]];
north.forEach((p, i) => add('r' + i, p));
add('home', [3524,-25,-293], 40); add('deck', [2575,-25.5,-424], 60); add('ramp', [2650,-28,-500], 80);
const l = level({ start: [3524,-25.36,-293.7], areas });
const w = new World(l.buildings, l.ground, []); w.installParked(l.parked, { start: [3524,-25,-293], areas } as any);
console.log('buildings', l.buildings.length, 'panels', w.boxes.length);
function drive(from: Vec3, way: Vec3[], cruise = 17) {
  let yaw = Math.atan2(from[0]-way[0][0], from[2]-way[0][2]);
  let v: any = { id: 0, kind: 'pickup', position: [from[0], w.groundHeight(from[0], from[2]), from[2]], rotation: [0, Math.sin(yaw/2), 0, Math.cos(yaw/2)], velocity: [0,0,0], steer: 0, wheelSpin: 0, health: 540, occupants: [0] };
  let k = 0, t = 0, still = 0;
  while (k < way.length && t < 30*400) {
    const q = way[k], d = Math.hypot(v.position[0]-q[0], v.position[2]-q[2]);
    if (d < 9) { k++; continue; }
    const want = Math.atan2(v.position[0]-q[0], v.position[2]-q[2]), y = 2*Math.atan2(v.rotation[1], v.rotation[3]), e = Math.atan2(Math.sin(y-want), Math.cos(y-want));
    const goal = Math.abs(e) > .5 ? 6 : cruise;
    v = stepVehicle(v, { seq:0, moveX: Math.max(-1, Math.min(1, e*2)), moveY: v.speed < goal ? 1 : 0, yaw:0, pitch:0, buttons:0, weaponSlot:0 } as any, w as any);
    t++; still = Math.abs(v.speed) < .6 ? still+1 : 0;
    if (still > 60) return `STUCK leg ${k} at ${v.position.map((n: number)=>n.toFixed(1))} after ${(t/30).toFixed(0)}s`;
  }
  return `ok ${(t/30).toFixed(0)}s end ${v.position.map((n: number)=>n.toFixed(1))}`;
}
console.log('back gate, River Road, Aquarena', drive([3560,-33,-178], north));
console.log('front gate, Aquarena', drive([3488,-32,-385], north.slice(14)));
for (const [name, way] of Object.entries({
  'bank at 2655,-505': [[2672,0,-450],[2680,0,-480],[2672,0,-512],[2655,0,-524],[2640,0,-505],[2600,0,-456],[2575,0,-424]],
  'bank at 2700,-560': [[2672,0,-450],[2700,0,-505],[2712,0,-540],[2700,0,-566],[2680,0,-556],[2640,0,-505],[2575,0,-424]],
  'exit ramp the wrong way': [[2679,0,-465],[2714,0,-529],[2772,0,-615],[2858,0,-724],[2890,0,-770],[2867,0,-752],[2779,0,-659],[2700,0,-575],[2646,0,-513],[2575,0,-424]],
  'south bank': [[2650,0,-398],[2620,0,-360],[2575,0,-335],[2540,0,-330],[2520,0,-352],[2548,0,-389],[2575,0,-424]],
} as Record<string, Vec3[]>)) console.log(name, drive([2700,-32,-405], way, 13));
const prof = (a: number[], b: number[]) => Array.from({length:9},(_, i)=> w.groundHeight(a[0]+(b[0]-a[0])*i/8, a[1]+(b[1]-a[1])*i/8).toFixed(1)).join(' ');
console.log('bank profile', prof([2690,-505],[2640,-505])); console.log('deck', w.groundHeight(2575,-424), w.groundHeight(2575,-424,-28));
const eye = { bed: [3517,-23.8,-294.7], window: [3518.5,-23.8,-298], balcony: [3517.4,-23.8,-300.9], northStair3: [3501.8,-23.8,-281.6], southStair3: [3542.4,-23.8,-264.2], corridor: [3520.2,-23.8,-284.8], groundNorth: [3502.9,-30.5,-286.5], groundSouth: [3541.6,-30.5,-259.8], court: [3530,-30.3,-344], overpass: [2575,-23.8,-424] } as Record<string, Vec3>;
const things = { horseHedge: [3490,-31.5,-309], hedgeEast: [3503,-31.5,-318], officeLamp: [3513.9,-30,-372.4], truckSouth: [3570,-31.7,-216], truckRow: [3553,-31.7,-235], aquarenaLights: [3460,-30.8,-411], frontEntry: [3488,-30.5,-384], riverRoadLights: [3668,-32,-240], floodplain: [3720,-34,-300], balconyNext: [3509,-24,-292], bldg1balcony: [3473,-24,-331], hostWest: [2300,-26,-405], arbaRoof: [3522,-17,-273] } as Record<string, Vec3>;
for (const [e, a] of Object.entries(eye)) console.log(e.padEnd(12), Object.entries(things).filter(([, b]) => { const d = Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const dir: Vec3 = [(b[0]-a[0])/d,(b[1]-a[1])/d,(b[2]-a[2])/d]; const j = w.ray(...a, ...dir, d - .6); const wall = j >= 0 && w.boxes[j].panel.surface !== 'glass'; return !wall && w.terrainRay(a, dir, d) >= d - 1.5; }).map(([n]) => n).join(', '));
