import * as THREE from 'three/webgpu';

/** The only children here are tiles with permanent local transforms.
 * Tile edits change buffers and visibility, never the transform. The scene
 * forces every child on every frame even when its matrix is unchanged. */
export class TileRoot extends THREE.Group {
  private readonly previous = new THREE.Matrix4();
  constructor() {
    super();
    this.matrixAutoUpdate = false;
    this.addEventListener('childadded', ({ child }) => child.updateMatrixWorld(true));
  }

  override updateMatrixWorld(_force?: boolean): void {
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldAutoUpdate) {
      if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
      else this.matrixWorld.copy(this.matrix);
    }
    this.matrixWorldNeedsUpdate = false;
    if (this.previous.equals(this.matrixWorld)) return;
    this.previous.copy(this.matrixWorld);
    for (const child of this.children) child.updateMatrixWorld(true);
  }
}
