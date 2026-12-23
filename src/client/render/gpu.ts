import * as THREE from 'three/webgpu';
import { frame } from './uniforms.ts';
import { tsl, type Node } from './tsl.ts';

const { uv, vec2, vec3, vec4, float, Fn, screenCoordinate } = tsl;

export interface TargetOptions { type?: THREE.TextureDataType; format?: THREE.PixelFormat; filter?: THREE.MagnificationTextureFilter; depth?: boolean }

export function target(name: string, width: number, height: number, options: TargetOptions = {}): THREE.RenderTarget {
  const filter = options.filter ?? THREE.LinearFilter;
  const rt = new THREE.RenderTarget(Math.max(1, width), Math.max(1, height), {
    type: options.type ?? THREE.HalfFloatType, format: options.format ?? THREE.RGBAFormat,
    minFilter: filter, magFilter: filter, depthBuffer: options.depth ?? false, generateMipmaps: false,
  });
  rt.texture.name = name;
  return rt;
}

/** One fullscreen shader. */
export class Pass {
  readonly quad: THREE.QuadMesh;
  readonly material = new THREE.NodeMaterial();
  readonly name: string;
  constructor(name: string, fragment: Node) {
    this.name = name;
    this.material.name = name;
    this.material.fragmentNode = fragment;
    this.material.depthTest = this.material.depthWrite = false;
    this.material.fog = false;
    this.quad = new THREE.QuadMesh(this.material);
    this.quad.name = name;
  }
  /** Draws into `rt`, or into the top left part of it when a size is given. */
  render(gpu: Gpu, rt: THREE.RenderTarget | null, width?: number, height?: number, timed = true): void {
    const { renderer } = gpu;
    if (rt) rt.viewport.set(0, 0, width ?? rt.width, height ?? rt.height);
    if (timed) gpu.begin(this.name);
    renderer.setRenderTarget(rt);
    this.quad.render(renderer);
    if (timed) gpu.end();
  }
  dispose(): void { this.material.dispose(); }
}

export interface Timing { name: string; ms: number }

/** Holds the renderer and measures passes. Per-pass timing is off unless the bench asks for it. */
export class Gpu {
  profiling = false;
  /** Smoothed milliseconds per pass. Overlapping passes make the sum larger than `total`. */
  readonly timings = new Map<string, number[]>();
  total = 0;
  private readonly timer: THREE.GPUTimer;
  private readonly idle: THREE.GPUTimer[] = [];
  private current: { name: string; timer: THREE.GPUTimer } | null = null;
  private pending = 0;
  readonly renderer: THREE.WebGPURenderer;
  constructor(renderer: THREE.WebGPURenderer) { this.renderer = renderer; this.timer = new THREE.GPUTimer(renderer); }

  begin(name: string): void {
    if (!this.profiling || this.current) return;
    const timer = this.idle.pop() ?? new THREE.GPUTimer(this.renderer);
    timer.begin();
    this.current = { name, timer };
  }
  end(): void {
    if (!this.current) return;
    const { name, timer } = this.current;
    this.current = null;
    void timer.end().then((result) => { if (result) this.record(name, result.delta); });
    this.idle.push(timer);
  }
  record(name: string, ms: number): void {
    let list = this.timings.get(name);
    if (!list) this.timings.set(name, list = []);
    list.push(ms);
    if (list.length > 600) list.shift();
  }
  beginFrame(): void { this.timer.begin(); }
  endFrame(): void {
    this.pending++;
    void this.timer.end().then((result) => {
      this.pending--;
      if (!result || !result.delta) return;
      this.total = result.delta;
      if (this.profiling) this.record('frame', result.delta);
    });
  }
  /** Frames the GPU has not finished yet. */
  get backlog(): number { return this.pending; }
}

// ---- Shared shader helpers -------------------------------------------------------------------------------------

/** Position in an internal texture for a position on screen, both 0..1. Stays off the unused edge. */
export const internalUv = (view: Node): Node => {
  const half = vec2(0.5).div(frame.size).mul(frame.scale);
  return view.mul(frame.scale).clamp(half, frame.scale.sub(half));
};

/** Metres along the view axis for a stored depth. */
export const distanceFromDepth = (depth: Node): Node => frame.depth.x.div(depth.mul(frame.depth.y).add(frame.depth.z)).abs();

/** View space position for a screen position and a distance in metres. */
export const viewPositionAt = (view: Node, distance: Node): Node => {
  const ndc = vec2(view.x.mul(2).sub(1), float(1).sub(view.y.mul(2)));
  return vec3(ndc.add(frame.lens.zw).div(frame.lens.xy), -1).mul(distance);
};
export const worldFromView = (position: Node): Node => frame.cameraWorld.mul(vec4(position, 1)).xyz;
export const worldDirection = (view: Node): Node => frame.cameraWorld.mul(vec4(viewPositionAt(view, 1), 0)).xyz;

/** Repeating pattern with little visible structure that shifts every frame. Smoothed by the antialiasing. */
export const noiseAt = Fn(([pixel, index]: Node[]) => {
  const p = pixel.add(index.mod(64).mul(5.588238));
  return p.dot(vec2(0.06711056, 0.00583715)).fract().mul(52.9829189).fract();
}, { pixel: 'vec2', index: 'float', return: 'float' });
export const pixelNoise = (): Node => noiseAt(screenCoordinate.xy, frame.index);

/** Classic materials are converted inside three.js and never get the `lights` flag, so go by what they are. */
export const isLit = (material: Node): boolean => material.lights ?? !(material.isMeshBasicMaterial || material.isSpriteMaterial || material.isPointsMaterial || material.isLineBasicMaterial || material.isMeshNormalMaterial || material.isMeshMatcapMaterial || material.isShaderMaterial);

export const luma = (color: Node): Node => color.dot(vec3(0.2126, 0.7152, 0.0722));

/** Unit vector to square and back. */
export const octEncode = Fn(([n]: Node[]) => {
  const p = n.xy.div(n.x.abs().add(n.y.abs()).add(n.z.abs())).toVar();
  const wrapped = float(1).sub(p.yx.abs()).mul(vec2(p.x.greaterThanEqual(0).select(1, -1), p.y.greaterThanEqual(0).select(1, -1)));
  return n.z.lessThan(0).select(wrapped, p).mul(0.5).add(0.5);
}, { n: 'vec3', return: 'vec2' });
export const octDecode = Fn(([e]: Node[]) => {
  const p = e.mul(2).sub(1).toVar();
  const z = float(1).sub(p.x.abs()).sub(p.y.abs()).toVar();
  const t = z.negate().max(0);
  return vec3(p.x.sub(p.x.greaterThanEqual(0).select(t, t.negate())), p.y.sub(p.y.greaterThanEqual(0).select(t, t.negate())), z).normalize();
}, { e: 'vec2', return: 'vec3' });

export const screenUvNode = (): Node => uv();
