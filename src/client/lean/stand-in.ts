import * as THREE from 'three/webgpu';

/** Thirty pictures a second, less half a refresh of a screen with 90. */
export const HELD = 1000 / 30 - 5;

/**
 * Takes the place of three.js's renderer for modules that were written for the full game. They may ask it what the machine can do and hand it
 * textures, but it draws nothing: the lean renderer reads the scene they build and draws it its own way.
 */
export class StandIn {
  readonly isWebGPURenderer = true; readonly isStandIn = true;
  readonly domElement: HTMLCanvasElement; readonly coordinateSystem = THREE.WebGLCoordinateSystem; readonly reversedDepthBuffer = false;
  readonly shadowMap = { enabled: false, type: 0 }; toneMapping = THREE.NoToneMapping; toneMappingExposure = 1;
  readonly info = { render: { drawCalls: 0, triangles: 0, calls: 0, frameCalls: 0 }, memory: { geometries: 0, textures: 0 } };
  /** Nothing here has a buffer, and nothing is a WebGPU device. */
  readonly backend = { isLean: true, has: () => false, get: () => ({}) };
  /** Pictures that must be on the graphics chip before they are first seen. */
  readonly waiting: THREE.Texture[] = []; /** Takes over pictures that shall lie ready before they are seen. */ ready: ((t: THREE.Texture) => void) | null = null;
  /**
   * The picture of the last step, drawn before the next step is worked out. A browser hands out the next frame when the chip has finished this one. Drawing
   * at the end of a step made the two take turns; drawn first, the chip paints while the processor is already at the next step.
   */
  owed: (() => void) | null = null;
  /**
   * Milliseconds that must have passed since the last picture before another is begun. A computer with two cores has no thread to spare: drawing at every refresh of the
   * screen takes from the simulation, the sound and the browser what they need a moment later. It draws at every second one, and all of them the same distance apart.
   * A little less than the distance itself, because a refresh is never quite on time.
   */
  apart = (globalThis.navigator?.hardwareConcurrency ?? 8) <= 4 ? HELD : 0;
  private loop: ((t: number) => void) | null = null; private ratio = 1; private running = false;
  constructor(canvas: HTMLCanvasElement) { this.domElement = canvas; }
  async init(): Promise<this> { return this; }
  hasFeature(name: string): boolean { return name === 'texture-compression-bc'; }
  initTexture(texture: THREE.Texture): void { if (this.ready) this.ready(texture); else this.waiting.push(texture); }
  setPixelRatio(ratio: number): void { this.ratio = ratio; }
  getPixelRatio(): number { return this.ratio; }
  /** The canvas keeps the size the lean renderer gives it. */
  setSize(): void {}
  getSize(target: THREE.Vector2): THREE.Vector2 { return target.set(this.domElement.width, this.domElement.height); }
  getDrawingBufferSize(target: THREE.Vector2): THREE.Vector2 { return target.set(this.domElement.width, this.domElement.height); }
  getAnimationLoop(): ((t: number) => void) | null { return this.loop; }
  async setAnimationLoop(loop: ((t: number) => void) | null): Promise<void> {
    this.loop = loop; if (this.running || !loop) return; this.running = true;
    let last = -1e9; const beat = (t: number): void => { if (!this.loop) { this.running = false; return; } requestAnimationFrame(beat); if (t - last < this.apart) return; last = t; const draw = this.owed; this.owed = null; try { draw?.(); } finally { this.loop(t); } }; requestAnimationFrame(beat);
  }
  render(): void {} compute(): void {} async computeAsync(): Promise<void> {} setRenderTarget(): void {} getRenderTarget(): null { return null; } setMRT(): void {} dispose(): void {}
}
/** For `game.ts`, which knows only the real one. */
export const standIn = (canvas: HTMLCanvasElement): THREE.WebGPURenderer => new StandIn(canvas) as unknown as THREE.WebGPURenderer;
