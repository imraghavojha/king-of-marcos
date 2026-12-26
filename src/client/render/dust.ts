import * as THREE from 'three/webgpu';
import { target, type Gpu } from './gpu.ts';
import { tsl, type Node } from './tsl.ts';
import { frame } from './uniforms.ts';

const { vec2, vec4, float, mix, positionWorld, screenUV, texture, uniform } = tsl;

/** Distances from the lens in metres at which it is known how much light is left, and where the dust begins. They lie closer together near the lens: with equal steps the glow behind him lay on his back. */
const depths: Node = uniform(new THREE.Vector4(1, 2, 3, 4)), begins: Node = uniform(0), there: Node = uniform(0);
const leftNode: Node = texture(new THREE.Texture());

/** The share of light from a place in the world that comes through the dust and smoke before it, 1 where there is none. */
export const dustLeft = (at: Node = positionWorld): Node => dustLeftAt(at.sub(frame.cameraPosition).length());
/** The same `metres` from the lens in this pixel. */
export const dustLeftAt = (metres: Node): Node => {
  const l = leftNode.sample(screenUV.clamp(vec2(0.001), frame.scale.sub(0.001))).level(0).toConst(), d = metres.toConst();
  let left: Node = float(1), from: Node = begins;
  for (const k of ['x', 'y', 'z', 'w']) { left = mix(left, l[k], d.sub(from).div(depths[k].sub(from)).clamp()); from = depths[k]; }
  return mix(1, left, there);
};

/**
 * A material for the second mesh of something that hangs in the air. `left` gives the share of light that is left at each of the four
 * distances. Several in one another multiply, so their order does not matter.
 */
export const dustMaterial = (left: (metres: Node) => Node, name: string): THREE.MeshBasicNodeMaterial => {
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending });
  material.blendSrc = material.blendSrcAlpha = THREE.ZeroFactor; material.blendDst = THREE.SrcColorFactor; material.blendDstAlpha = THREE.SrcAlphaFactor;
  material.name = name; material.lights = false; material.fog = false; material.userData.ownFog = true; (material as Node).fragmentNode = left(depths);
  return material;
};

interface Body { mesh: THREE.Mesh; reach: () => readonly [near: number, far: number] | null }

/**
 * How much light the dust before a place lets through, a quarter of the picture wide and at four distances. What glows is drawn after the
 * dust, because a flame stands in it and not behind it, and so it has to ask here or it stands on top of it like a sticker. The dust itself
 * gives a second mesh with `add`. No dust, no pass.
 */
export class Dust {
  private readonly scene = new THREE.Scene(); private readonly bodies: Body[] = []; private left: THREE.RenderTarget | null = null;
  /** `reach`: metres from the lens at which it begins and ends in this picture, or null if there is none. */
  add(mesh: THREE.Mesh, reach: Body['reach']): void { mesh.frustumCulled = mesh.matrixAutoUpdate = false; this.scene.add(mesh); this.bodies.push({ mesh, reach }); }
  resize(width: number, height: number): void { this.left?.dispose(); this.left = target('Light left by the dust', Math.ceil(width / 4), Math.ceil(height / 4), { type: THREE.UnsignedByteType }); leftNode.value = this.left.texture; }
  /** `glows`: metres to the farthest thing that glows. `warming`: draws everything once while the title is up, for its shaders. */
  draw(gpu: Gpu, camera: THREE.Camera, glows: number, warming: boolean): boolean {
    let near = Infinity, far = 0;
    for (const { mesh, reach } of this.bodies) {
      const r = reach(); mesh.visible = !!r || warming;
      if (r) { near = Math.min(near, r[0]); far = Math.max(far, r[1]); }
    }
    near = Math.max(0.3, near); far = Math.min(far, glows + 3);
    const shown = far > near + 0.5; there.value = shown ? 1 : 0;
    if (!this.left || (!shown && !(warming && this.bodies.length))) return false;
    begins.value = near; if (shown) for (let i = 0; i < 4; i++) depths.value.setComponent(i, near + (far - near) * ((i + 1) / 4) ** 2);
    const { renderer } = gpu;
    this.left.viewport.set(0, 0, Math.ceil(frame.size.value.x / 4), Math.ceil(frame.size.value.y / 4));
    gpu.begin('Dust before fire');
    renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(this.left); renderer.render(this.scene, camera); renderer.setClearColor(0x000000, 0);
    gpu.end();
    return shown;
  }
}
/** What `left` has to return for something thin that hangs at one distance and covers a share of what is behind it. */
export const coverAt = (metres: Node, distance: Node, cover: Node): Node => vec4(1).sub(metres.sub(distance).div(2).add(0.5).clamp().mul(cover));
