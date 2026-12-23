// Instance counts at the review cameras after distance tests, before frustum culling.
// Upper bounds on one colour pass. No renderer, shadows or timing harness.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import * as T from 'three/webgpu';
import { render } from '../../../../src/client/render/api.ts';
import { fixtures } from './fixtures.js';
import { spring } from '../lake-landing/seam.js';
import { g } from './levels.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, root)));
const shops = readdirSync(root)
  .filter((id) => id.startsWith('strip-') && existsSync(new URL(id + '/site.json', root)))
  .map((id) => read(id + '/site.json'));
const vents = Object.entries(read('lake-landing/site.json').places)
  .filter(([id]) => id.startsWith('Vent '))
  .map(([, point]) => point);
const views = read('strip-kit/water-views.json');
const camera = new T.PerspectiveCamera();
function count(scene, name, eye) {
  camera.position.fromArray(eye);
  for (const pass of render.passes) if (pass.stage === 'beforeOpaque') pass.render({ camera, dt: 1 / 30 });
  let triangles = 0, draws = 0;
  scene.traverseVisible((o) => {
    if (!o.isMesh || o.count === 0) return;
    draws++;
    triangles += ((o.geometry.index ?? o.geometry.attributes.position).count / 3) * (o.count ?? 1);
  });
  console.log(name, draws, 'draws,', triangles, 'triangles');
}
for (const tier of ['low', 'high']) {
  const scene = new T.Scene();
  const ctx = { scene, tier, level: { world: { ground: g } } };
  const strip = fixtures(ctx);
  for (const site of shops) strip.add(site)(new Set());
  count(scene, tier + ' kitchen', shops.find((s) => s.places.Poultry).places.Poultry);
  strip.dispose();
  const release = spring(ctx, vents);
  for (const [id, view] of Object.entries(views)) count(scene, tier + ' ' + id, view.from);
  release();
}
