import * as THREE from 'three/webgpu';
import { particleLight, sceneDistance } from './api.ts';
import type { Quality } from './quality.ts';
import type { Cover } from './shadows.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

const { Fn, vec2, vec3, float, hash, instanceIndex, positionGeometry, positionView, mix, smoothstep, uv } = tsl;

const BOX = new THREE.Vector3(26, 15, 26);

/**
 * Rain, its splashes and snow. Everything is worked out in the vertex shader from the time, so nothing is uploaded. They are drawn into
 * a layer of their own that goes over the picture after antialiasing. Averaging frames would wipe out anything this small and fast.
 */
export class Precipitation {
  private readonly rain: THREE.Mesh; private readonly splash: THREE.Mesh; private readonly snow: THREE.Mesh;
  private readonly most: number; readonly scene = new THREE.Scene();
  /** Whether anything is falling. */
  active = false;

  constructor(cover: Cover, quality: Quality) {
    const { scene } = this;
    this.most = quality.rain;
    const id = instanceIndex, eye = frame.cameraPosition, side = positionGeometry.x, along = positionGeometry.y;
    const random = (n: number): Node => hash(id.add(n * 7919));
    /** Keeps a falling field around the camera without anyone noticing it repeat. */
    const wrap = (p: Node): Node => p.sub(eye).div(vec3(BOX.x, BOX.y, BOX.z)).add(0.5).fract().sub(0.5).mul(vec3(BOX.x, BOX.y, BOX.z)).add(eye);
    const quad = new THREE.PlaneGeometry(1, 1);
    const make = (name: string, position: Node, color: Node, opacity: Node): THREE.Mesh => {
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), n = m as Node;
      m.forceSinglePass = true; m.name = name;
      n.positionNode = position; n.colorNode = color; n.opacityNode = opacity.mul(smoothstep(-0.02, 0.05, sceneDistance().add(positionView.z)));
      m.depthTest = false;
      const mesh = new THREE.Mesh(quad, m);
      mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = 40; mesh.visible = false; mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      return mesh;
    };
    /** A thin card from `p` along `way` that faces the camera and never gets thinner than most of a pixel. */
    const card = (p: Node, way: Node, length: Node, width: Node): Node => {
      const toEye = eye.sub(p).toConst(), least = toEye.length().mul(1.1).div(frame.size.y.mul(frame.lens.y)).toConst();
      return p.add(way.cross(toEye).normalize().mul(side.mul(width.max(least)))).add(way.mul(along.mul(length)));
    };

    const speed = random(4).mul(3).add(8.5);
    this.rain = make('Rain', Fn(() => {
      const fall = vec3(environment.wind.x.mul(0.9), speed.negate(), environment.wind.z.mul(0.9)).toConst();
      const p = wrap(vec3(random(1).mul(BOX.x), random(2).mul(BOX.y), random(3).mul(BOX.z)).add(fall.mul(frame.time))).toConst();
      const dry = cover.heightAt(p.xz).greaterThan(p.y);
      return dry.select(vec3(0, -1e4, 0), card(p, fall.normalize(), random(5).mul(0.18).add(0.16), mix(0.011, 0.0013, smoothstep(0.8, 3, eye.sub(p).length()))));
      // One sees rain where a lamp shines through it or something dark stands behind it. By daylight alone it is hardly there.
    })(), particleLight(vec3(1.6), { thickness: 0.1, sky: 0.45 }), Fn(() => {
      // A drop right at the lens is a faint, wide smear. Drawn as sharp as the far ones it would be a white line on the glass.
      const far = eye.sub(tsl.positionWorld).length().toConst(), ends = float(1).sub(uv().y.sub(0.5).abs().mul(2).pow(3)), sides = float(1).sub(uv().x.sub(0.5).abs().mul(2).pow(2).mul(smoothstep(4, 2, far)));
      return environment.rain.mul(0.14).add(0.12).mul(ends).mul(sides).mul(smoothstep(0.4, 1, far)).mul(mix(0.1, 1, smoothstep(1.2, 4.8, far)));
    })());

    const beat = frame.time.mul(random(6).mul(1.2).add(2.6)).add(random(7)).toVarying(), age = beat.fract();
    this.splash = make('Splashes', Fn(() => {
      const turn = beat.floor(), a = hash(id.add(turn.mul(131)).add(17)), b = hash(id.add(turn.mul(173)).add(91));
      const p2 = vec2(a, b).sub(0.5).mul(17).add(eye.xz).toConst(), ground = cover.heightAt(p2).toConst();
      const size = age.mul(0.05).add(0.018).mul(random(8).mul(0.8).add(0.6)), p = vec3(p2.x, ground.add(size.mul(0.42)), p2.y).toConst();
      const flat = eye.sub(p).mul(vec3(1, 0, 1)).normalize(), across = vec3(flat.z, 0, flat.x.negate());
      return ground.sub(eye.y).abs().greaterThan(9).select(vec3(0, -1e4, 0), p.add(across.mul(side.mul(size).mul(1.7))).add(vec3(0, 1, 0).mul(along.mul(size))));
    })(), particleLight(vec3(1.2), { thickness: 0.2 }), Fn(() => {
      // A crown of droplets: they fly up and apart and fall back, the middle ones highest. Drawn as lines they would look like birds.
      const p = uv().sub(vec2(0.5, 0)).toConst(), up = age.mul(age.oneMinus()).mul(4).toConst(), sum = float(0).toVar();
      for (const [x, high, thick] of [[-0.4, 0.42, 0.055], [-0.19, 0.7, 0.07], [0.03, 0.86, 0.06], [0.22, 0.6, 0.075], [0.41, 0.36, 0.05]]) {
        const off = p.sub(vec2(age.mul(0.75).add(0.25).mul(x), up.mul(high).add(0.05))).mul(vec2(1.7, 1));
        sum.addAssign(smoothstep(thick * 1.5, thick * 0.5, off.length()));
      }
      return sum.min(1).mul(age.oneMinus().sqrt()).mul(environment.rain.mul(0.35).add(0.25)).mul(smoothstep(0.5, 1.5, eye.sub(tsl.positionWorld).length()));
    })());

    this.snow = make('Snow', Fn(() => {
      const t = frame.time, sway = vec3(t.mul(random(4).add(0.6)).add(random(5).mul(6)).sin(), 0, t.mul(random(6).add(0.5)).add(random(7).mul(6)).cos()).mul(0.22);
      const p = wrap(vec3(random(1).mul(BOX.x), random(2).mul(BOX.y), random(3).mul(BOX.z)).add(vec3(environment.wind.x.mul(0.7), random(8).mul(-0.6).sub(0.8), environment.wind.z.mul(0.7)).mul(t)).add(sway)).toConst();
      const size = random(9).pow(2).mul(0.02).add(0.011);
      return cover.heightAt(p.xz).greaterThan(p.y).select(vec3(0, -1e4, 0), card(p, vec3(0, 1, 0), size.max(eye.sub(p).length().mul(1.3).div(frame.size.y.mul(frame.lens.y))), size));
    })(), particleLight(vec3(1.7), { thickness: 0.4 }), smoothstep(0.5, 0.15, uv().sub(0.5).length()).mul(0.8).mul(smoothstep(0.4, 1.4, eye.sub(tsl.positionWorld).length())));
  }

  update(): void {
    const rain = environment.rain.value as number, snow = environment.snowfall.value as number;
    const set = (mesh: THREE.Mesh, share: number, most: number): void => { mesh.visible = share > 0.02; (mesh as Node).count = Math.max(1, Math.round(Math.min(share, 1) * most)); };
    this.active = rain > 0.02 || snow > 0.02;
    set(this.rain, rain, this.most); set(this.splash, rain, this.most * 0.35); set(this.snow, snow, this.most * 0.9);
  }
}
