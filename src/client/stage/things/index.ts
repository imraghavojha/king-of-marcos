import * as T from 'three/webgpu';
import { Make, type Thing } from './make.ts';
import { material } from './material.ts';
import { table } from './table.ts';
import { theatre } from './theatre.ts';
import { cloth } from './cloth.ts';
import { depths } from './depths.ts';
import { dam } from './dam.ts';
import { lake } from './lake.ts';
import { breach } from './breach.ts';
import { tinPockets } from './tin-pockets.ts';
import { lastday } from './lastday.ts';
import { library } from './library.ts';
import { newyear } from './newyear.ts';
import { offices } from './offices.ts';
import { evening } from './evening.ts';
import { gym } from './gym.ts';
import { soap } from './soap.ts';
import { snow } from './snow.ts';
import { quiet } from './quiet.ts';
import { lastMile } from './lastmile.ts';
import { busLoop } from './busloop.ts';
import { sport } from './sport.ts';
import { tower } from './tower.ts';
import { cases } from './cases.ts';
import { grips } from './grips.ts';
import { locks } from './locks.ts';
import { bolts } from './bolts.ts';
import { beams } from './beams.ts';
import { rigging } from './rigging.ts';
import { hall } from './hall.ts';
import { camp, wreckage } from '../missions/06-camp.ts';
import { drapery } from '../missions/08-velvet.ts';
import { boards } from '../missions/08-boards.ts';

export const things = { ...breach, ...camp, ...wreckage, ...drapery, ...boards, ...cases, ...theatre, ...tower, ...table, ...snow, ...sport, ...cloth, ...lake, ...tinPockets, ...dam, ...depths, ...soap, ...evening, ...newyear, ...library, ...offices, ...gym, ...lastday, ...quiet, ...lastMile, ...busLoop, ...grips, ...locks, ...bolts, ...beams, ...rigging, ...hall };

export type ThingName = keyof typeof things;
export { kingHangs, MOUTH } from './theatre.ts';

export const isThing = (model: string): model is ThingName => model in things;

const drawn = new Map<ThingName, T.BufferGeometry>();
/** Its shape alone. Drawn once and then kept. */
export function shape(name: ThingName): T.BufferGeometry {
  let g = drawn.get(name);
  if (!g) { const m = new Make(); (things[name] as Thing).draw(m); drawn.set(name, (g = m.bake())); }
  return g;
}
/** For make() in ../index.ts: a mesh with the one material all things share. */
export function build(name: ThingName): T.Mesh {
  const g = shape(name), mesh = new T.Mesh(g, material());
  mesh.name = name; mesh.receiveShadow = true; mesh.castShadow = g.boundingSphere!.radius > 0.12;
  return mesh;
}
