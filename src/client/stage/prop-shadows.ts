import * as T from 'three/webgpu';
import { Layer, render } from '../render/api.ts';

interface Record {
  matrix: T.Matrix4;
  shape: T.BufferGeometry;
  revision: number;
  seconds: number;
  box?: T.Box3;
}

// Rigid props below the stage root, and floor fragments once they rest.
// A fragment supplies its full transform and visibility through both parents.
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

  update(mesh: T.Mesh, dt: number, world?: T.Matrix4, shown = true) {
    if (!shown || !mesh.visible || !mesh.castShadow || mesh.layers.isEnabled(Layer.shadowOnly)) {
      this.drop(mesh);
      return;
    }
    if (!world) mesh.updateMatrix();
    const current = world ?? mesh.matrix, revision = mesh.geometry.index?.version ?? 0;
    let r = this.records.get(mesh);
    if (!r) {
      // A near fade can restore the layer the object wore on its way in.
      if (mesh.layers.isEnabled(Layer.settled)) mesh.layers.set(Layer.dynamic);
      if (mesh.layers.mask !== 1 << Layer.dynamic) return;
      this.records.set(mesh, { matrix: current.clone(), shape: mesh.geometry, revision, seconds: 0 });
      return;
    }
    if (!current.equals(r.matrix) || r.shape !== mesh.geometry || r.revision !== revision) {
      if (r.box) {
        this.changed(r.box);
        mesh.layers.set(Layer.dynamic);
        r.box = undefined;
      }
      r.matrix.copy(current);
      r.revision = revision;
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
