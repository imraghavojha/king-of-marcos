import * as T from 'three/webgpu';
import { Layer, render } from '../render/api.ts';

interface Record {
  matrix: T.Matrix4;
  shape: T.BufferGeometry;
  seconds: number;
  box?: T.Box3;
}

// Only rigid props directly below the stage root. Loose pieces, people
// and anything in someone's hand keep their per-frame shadows.
export class PropShadows {
  private readonly records = new WeakMap<T.Mesh, Record>();

  private changed(box: T.Box3) {
    render.sun?.changed(box);
    render.lampShadow?.changed(box);
  }

  drop(object?: T.Object3D) {
    if (!(object instanceof T.Mesh)) return;
    const old = this.records.get(object);
    if (old?.box) this.changed(old.box);
    if (object.layers.isEnabled(Layer.settled)) object.layers.set(Layer.dynamic);
    this.records.delete(object);
  }

  update(mesh: T.Mesh, dt: number) {
    if (!mesh.visible || !mesh.castShadow || mesh.layers.isEnabled(Layer.shadowOnly)) {
      this.drop(mesh);
      return;
    }
    mesh.updateMatrix();
    let r = this.records.get(mesh);
    if (!r) {
      // A near fade can restore the layer the object wore on its way in.
      if (mesh.layers.isEnabled(Layer.settled)) mesh.layers.set(Layer.dynamic);
      if (mesh.layers.mask !== 1 << Layer.dynamic) return;
      this.records.set(mesh, { matrix: mesh.matrix.clone(), shape: mesh.geometry, seconds: 0 });
      return;
    }
    if (!mesh.matrix.equals(r.matrix) || r.shape !== mesh.geometry) {
      if (r.box) {
        this.changed(r.box);
        mesh.layers.set(Layer.dynamic);
        r.box = undefined;
      }
      r.matrix.copy(mesh.matrix);
      r.shape = mesh.geometry;
      r.seconds = 0;
      return;
    }
    if (r.box || (r.seconds += dt) < 0.5) return;
    if (!r.shape.boundingBox) r.shape.computeBoundingBox();
    r.box = r.shape.boundingBox!.clone().applyMatrix4(r.matrix);
    mesh.layers.set(Layer.settled);
    this.changed(r.box);
  }
}
