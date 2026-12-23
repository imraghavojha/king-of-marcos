// Which places can a person walk to, and what do they see from there. Rays go through glass and stop at walls.
import { writeFileSync } from 'node:fs';
import { level } from './level.ts';
import { World } from '../../../src/sim/world.ts';
import { navigator } from '../c-path.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
const areas: any = { c: { center: [3540,-30,-300], radius: 130 } };
const l = level({ start: [3524,-25.36,-293.7], areas });
const w = new World(l.buildings, l.ground, []); w.installParked(l.parked, { start: [3524,-25,-293], areas } as any);
const spots: Record<string, Vec3> = {
  bedroom4: [3518.23,-25.36,-287.01], bedroom1: [3517.04,-25.36,-294.67], kitchen: [3523.73,-25.36,-292.59], neighbour3: [3512.71,-25.36,-286.43], balcony: [3517.41,-25.36,-300.07],
  flatN1: [3527.95,-31.86,-297.2], flatN2: [3521.5,-31.86,-290.58], flatN3: [3513.89,-31.86,-282.77], flatN5: [3503.23,-31.86,-271.83], flatN6: [3498.33,-31.86,-266.8], flatS2: [3541.33,-31.86,-273.79], flatS4: [3531.29,-31.86,-263.49], flatS5: [3523.77,-31.86,-255.76],
  garden: [3522.29,-31.97,-273.05], northMouth: [3502.89,-32.17,-285.53], southMouth: [3541.62,-32.11,-260.5], floor4: [3508.31,-22.11,-275.68],
  office: [3513.91,-31.9,-372.38], lounge: [3514.8,-31.9,-363.34], gym: [3500.76,-31.9,-356.27], pool: [3528.11,-31.86,-343.75], glovebox: [3461.95,-32.5,-296.65], horse: [3502.3,-32.6,-317], hedge: [3503,-32.5,-318],
  truckA: [3590,-33,-245], truckB: [3598,-33,-286], frontEntry: [3488,-32,-384], backGate: [3579,-33,-162], bldg3: [3576,-31.3,-301], bldg4south: [3552,-32,-362],
};
const only = process.argv[2];
const home: Vec3 = [3524.11,-25.36,-293.69];
for (const [n, to] of Object.entries(spots)) {
  if (only && !only.split(',').includes(n)) continue;
  const next = navigator(w); let p: Vec3 = [...home], len = 0, k = 0;
  for (; k < 6000 && Math.hypot(p[0]-to[0], p[2]-to[2]) > 1.3; k++) { const q = next(p, to, n, 0); if (Math.hypot(q[0]-p[0], q[2]-p[2]) > 3) break; if (q[0]===p[0]&&q[2]===p[2]) break; len += Math.hypot(q[0]-p[0], q[2]-p[2]); p = [...q]; }
  const d = Math.hypot(p[0]-to[0], p[2]-to[2]), ok = d < 1.4 && Math.abs(p[1]-to[1]) < 1.6;
  console.log((ok ? 'ok  ' : 'NO  ') + n.padEnd(12), 'floor', w.groundHeight(to[0], to[2], to[1]+.5).toFixed(2), ok ? Math.round(len)+' m on foot' : 'stops '+p.map((v)=>v.toFixed(1)), w.blocked(to[0], w.groundHeight(to[0],to[2],to[1]+.5), to[2], .33, 1.75) ? 'SPOT INSIDE SOMETHING' : '');
}
const clear = (a: Vec3, b: Vec3) => { let o = [...a] as Vec3; for (let k = 0; k < 12; k++) { const d = Math.hypot(b[0]-o[0], b[1]-o[1], b[2]-o[2]); if (d < .7) return true; const v: Vec3 = [(b[0]-o[0])/d,(b[1]-o[1])/d,(b[2]-o[2])/d]; if (w.terrainRay(o, v, d) < d-1.5) return false; const j = w.ray(...o, ...v, d-.6); if (j < 0) return true; if (w.boxes[j].panel.surface !== 'glass') return false; const t = w.distance + .15; o = [o[0]+v[0]*t, o[1]+v[1]*t, o[2]+v[2]*t]; } return false; };
const eyes: Record<string, Vec3> = { start: [3524.11,-23.7,-293.69], livingWindow: [3518.6,-23.7,-298.2], balcony: [3517.4,-23.7,-300.9], bedroom1: [3517,-23.7,-294.7], northGallery3: [3501.8,-23.7,-281.8], northGallery2: [3501.8,-26.95,-281.8], southGallery3: [3542.6,-23.7,-263.9], southGallery2: [3542.6,-26.95,-263.9], eastCorridorEnd3: [3499.6,-23.7,-263.6], northMouth: [3502.2,-30.4,-286.4], southMouth: [3542.2,-30.4,-259.6], underBalcony: [3516,-30.6,-302.5], court: [3530,-30.2,-344], carport1: [3466,-30.8,-303], clubPorch: [3504,-30.4,-370] };
const things: Record<string, Vec3> = { horse: [3502.3,-31.3,-317], officeLamp: [3513.9,-30,-372.4], truckA: [3590,-31.8,-245], truckB: [3598,-31.8,-286], lightsAquarena: [3460,-31,-411], lightsAquarena2: [3421,-31,-389], frontEntry: [3488,-30.5,-384], lightsRiver: [3668,-32,-240], lightsRiver2: [3640,-31.5,-203], lightsSouth: [3577,-31.4,-135], neighbourBalcony: [3509.5,-24,-291.8], bldg1Gallery: [3471.2,-23.5,-332.7], bldg1Corner: [3476,-22,-351], roofB4: [3553,-19,-372] };
const table: Record<string, string[]> = {};
for (const [e, a] of Object.entries(eyes)) { table[e] = Object.entries(things).filter(([, b]) => clear(a, b)).map(([n]) => n); console.log(e.padEnd(17), table[e].join(', ')); }
writeFileSync('tests/missions/m1/sight.json', JSON.stringify({ eyes, things, table }));
