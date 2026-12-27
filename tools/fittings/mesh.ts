import { arena } from '../../src/client/stage/arena.ts';
import { business } from '../../src/client/stage/business.ts';
import { crossing } from '../../src/client/stage/crossing.ts';
import { effects } from '../../src/client/stage/effects.ts';
import { piece } from '../../src/client/stage/kit.ts';
import { models } from '../../src/client/stage/props.ts';
import { river } from '../../src/client/stage/river.ts';
import { street } from '../../src/client/stage/street.ts';
import { supplies } from '../../src/client/stage/supplies.ts';
import { isThing, shape } from '../../src/client/stage/things/index.ts';
import { workshops } from '../../src/client/stage/workshops.ts';

const catalogue = { ...models, ...supplies, ...street, ...effects, ...business, ...crossing, ...arena, ...river, ...workshops } as Record<string, (typeof models)[keyof typeof models]>;
export function points(model: string, edges = false) {
  const geometry = isThing(model) ? shape(model) : catalogue[model] ? piece(model, catalogue[model] as never).geometry : null;
  if (!geometry) throw new Error('No stage mesh for ' + model);
  const p = geometry.getAttribute('position');
  const vertices = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)] as [number, number, number]);
  // A shaft may have just two rings of vertices, several metres apart.
  if (edges) {
    const index = geometry.index, count = index?.count ?? vertices.length;
    const at = (i: number) => vertices[index ? index.getX(i) : i];
    for (let i = 0; i < count; i += 3) for (let j = 0; j < 3; j++) {
      const a = at(i + j), b = at(i + (j + 1) % 3);
      const n = Math.ceil(Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]) / 0.08);
      for (let k = 1; k < n; k++) vertices.push(a.map((x,d) => x + (b[d]-x)*k/n) as [number,number,number]);
    }
  }
  return vertices;
}
