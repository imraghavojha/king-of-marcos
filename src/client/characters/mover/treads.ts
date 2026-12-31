// Where a shoe really finds hold on a flight of stairs. For the simulation a
// flight is a ramp. The treads one sees lie up to a whole step above or below it.
import type { Panel } from '../../../shared/city.ts';
import type { World } from '../../../sim/world.ts';
import { flights, shapes } from './flights.ts';

/** Treads along the panel: how many, start, depth, height of the first over the centre, rise. */
type Flight = readonly [count: number, from: number, deep: number, first: number, rise: number];
let list: Flight[] | undefined;
const known = new WeakMap<Panel, Flight | null>(), drawn = new Map<number, Map<number, number>>();

function find(p: Panel, building: number, id: number): Flight | null {
  list ??= shapes.split(' ').map(s => { const v = s.split(',').map(Number); return [v[0],v[1]/1000,v[2]/1000,v[3]/1000,v[4]/1000]; });
  let of = drawn.get(building);
  if (!of) {
    of = new Map();
    let at = 0;
    for (const s of flights[building]?.split(' ') ?? []) {
      const [step,shape] = s.split('.');
      of.set(at += parseInt(step,36),parseInt(shape,36));
    }
    drawn.set(building,of);
  }
  const shape = of.get(id);
  if (shape !== undefined) return list[shape];
  if (flights[building] !== undefined || p.pitch < .08) return null;
  // The houses without a model of their own: facade.ts, case 'stair'.
  const run = p.half[2]*Math.cos(p.pitch), rise = p.half[2]*Math.sin(p.pitch), n = Math.max(3,Math.round(2*rise/.18));
  return [n,-run,2*run/n,rise,-2*rise/n];
}

/** World.groundHeight with the treads as they are drawn. */
export function tread(world: World, x: number, z: number, max = Infinity): number {
  let h = world.groundHeight(x,z,max);
  const under = world.underfoot?.(x,z);
  if (!under || !Number.isFinite(h)) return h;
  const ground = h;
  for (const i of under) {
    const box = world.boxes[i], p = box.panel;
    if (p.kind !== 'stair' || box.owner !== i) continue;
    let f = known.get(p);
    if (f === undefined) known.set(p,f = find(p,box.b,box.id));
    if (!f || !world.active(i)) continue;
    const dx = x-p.center[0], dz = z-p.center[2], v = dx*box.s+dz*box.c;
    if (Math.abs(dx*box.c-dz*box.s) > p.half[0]+.01) continue;
    const ramp = p.center[1]+(p.half[1]-v*box.sp)/box.cp;
    if (ramp > max || ramp < ground-.25) continue;
    const k = Math.floor((v-f[1])/f[2]);
    if (k < 0 || k >= f[0]) continue;
    const y = p.center[1]+f[3]+k*f[4];
    // Where the flight itself is the ground, its tread is. Elsewhere, at a
    // landing, whichever lies higher.
    h = Math.abs(ramp-ground) < .004 ? (h === ground ? y : Math.max(h,y)) : Math.max(h,y);
  }
  return h;
}

/** How far a moving floor took a place in this picture, metres. */
export type Went = (x: number, y: number, z: number) => ArrayLike<number>;
