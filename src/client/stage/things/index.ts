import * as T from 'three/webgpu';
import { Make, type Thing } from './make.ts';
import { canvas, material } from './material.ts';
import { table } from './table.ts';
import { theatre } from './theatre.ts';
import { cloth } from './cloth.ts';
import { depths } from './depths.ts';
import { dam } from './dam.ts';
import { lake } from './lake.ts';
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
import { tents } from './tent.ts';
import { camp } from './camp.ts';
import { rigging } from './rigging.ts';

export const things = { ...tents, ...camp, ...cases, ...theatre, ...tower, ...table, ...snow, ...sport, ...cloth, ...lake, ...dam, ...depths, ...soap, ...evening, ...newyear, ...library, ...offices, ...gym, ...lastday, ...quiet, ...lastMile, ...busLoop, ...grips, ...locks, ...bolts, ...beams, ...rigging };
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
const mesh = (name: ThingName): T.Mesh => {
  const g = shape(name), m = new T.Mesh(g, g.hasAttribute('air') ? canvas() : material());
  m.name = name; m.receiveShadow = true; m.castShadow = g.boundingSphere!.radius > 0.12;
  return m;
};
/** From here on a tent is its far version, under 300 triangles. */
export const FAR = 27;
/** Shows the near version or the far one, by where the eye is. The sun's camera, which draws the shadows, has no say. */
class Both extends T.LOD {
  override update(camera: T.Camera): void { if ((camera as T.PerspectiveCamera).isPerspectiveCamera) super.update(camera); }
}
/** For make() in ../index.ts: a mesh with the one material all things share. What has a twin called `...Far` brings it along. */
export function build(name: ThingName): T.Object3D {
  const far = name + 'Far';
  if (!isThing(far)) return mesh(name);
  const both = new Both(); both.name = name; both.addLevel(mesh(name), 0); both.addLevel(mesh(far), FAR, 0.06);
  return both;
}
