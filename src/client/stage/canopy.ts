import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import { vehicles } from '../vehicles/api.ts';
import { Layer } from '../render/api.ts';

// Legacy packs merge canopy, wheelhouse and hull into "body".
// Keep the driver's view into the glass well open while looking down. The
// alternate draw shares all live attributes, including suspension and motion.
// Never modify a vehicle's buffers, shadow, physics or another boat's draw.
type Draw = T.Mesh<T.InstancedBufferGeometry>;
export function cutaway(g: T.InstancedBufferGeometry) {
  const index = g.index!,
    end = g.drawRange.start + g.drawRange.count;
  const position = g.getAttribute('position'),
    kept: number[] = [];
  for (let j = g.drawRange.start; j < end; j += 3) {
    const a = index.getX(j),
      b = index.getX(j + 1),
      c = index.getX(j + 2);
    // The packed position is signed-normalized in a 16 metre frame.
    if (Math.min(position.getY(a), position.getY(b), position.getY(c)) * 16 > 2.22) continue;
    kept.push(a, b, c);
  }
  const copy = new T.InstancedBufferGeometry();
  for (const [name, attr] of Object.entries(g.attributes)) copy.setAttribute(name, attr);
  copy.instanceCount = 1;
  copy.setIndex(kept);
  return copy;
}
export class Canopy {
  private readonly original = new Map<Draw, T.InstancedBufferGeometry>();
  private readonly open = new WeakMap<T.InstancedBufferGeometry, T.InstancedBufferGeometry>();
  reset() {
    for (const [mesh, g] of this.original) mesh.geometry = g;
    this.original.clear();
  }
  update(ctx: ClientContext) {
    this.reset();
    const me = ctx.local,
      id = me?.state.vehicle ?? me?.state.deck;
    if (id == null || !me || me.pitch > -0.06) return;
    const boat = vehicles.cars.get(id);
    if (boat?.kind !== 'glassBoat' || typeof boat.cutaway === 'number') return;
    const group = ctx.scene.getObjectByName('Vehicles');
    if (!group) return;
    for (const object of group.children) {
      if (!object.visible || object.layers.isEnabled(Layer.shadowOnly)) continue;
      const mesh = object as Draw,
        g = mesh.geometry;
      if (
        !g?.isInstancedBufferGeometry ||
        !g.index ||
        g.getAttribute('position') !== boat.model.attributes.position ||
        g.instanceCount !== 1 ||
        g.getAttribute('slot')?.getX(0) !== boat.row
      )
        continue;
      let open = this.open.get(g);
      if (!open) {
        open = cutaway(g);
        this.open.set(g, open);
      }
      this.original.set(mesh, g);
      mesh.geometry = open;
    }
  }
}
