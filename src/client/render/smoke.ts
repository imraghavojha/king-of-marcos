import * as THREE from 'three/webgpu';
import type { Vec3 } from '../../shared/types.ts';
import { farGlow, fogDepth } from './fog.ts';
import { grainy, pixelNoise } from './gpu.ts';
import { phaseM, skyIrradiance } from './sky.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

const { Fn, If, Loop, Break, attribute, float, vec3, vec4, mix, smoothstep, positionGeometry, positionWorld, int, texture3D, uv, vec2 } = tsl;

/** One great column of smoke from something burning out of sight. Metres. */
export interface Column { position: Vec3; width: number; height: number; /** 0 grey wood smoke, 1 oily black. */ soot?: number; seed?: number; beacon?: boolean }

const MOST = 8;
/** The upper part thins out and drifts away, so the solid part ends about at the height that was asked for. */
const TALL = 1.6;
/** Half the width at the foot, as a share of the width that was asked for. A town that burns gives a broad foot, not a thread. */
const NARROW = 0.3;
/** How much wider the smoke gets with every metre it climbs. A column that keeps its width is a sausage. */
const SPREAD = 0.17;

/**
 * Far smoke for whole-town fires. Each column is a leaning tube that is marched through in a few steps, so it has a lit side, a dark
 * core and a ragged edge from every direction. Near smoke is made of sprites in combat/.
 */
export class Columns {
  private readonly mesh: THREE.Mesh; private readonly glow: THREE.Mesh; private readonly place: THREE.InstancedBufferAttribute; private readonly form: THREE.InstancedBufferAttribute; private count = 0;

  constructor(scene: THREE.Scene, shapes: THREE.Data3DTexture, steps: number) {
    const box = new THREE.BoxGeometry(2, 1, 2).translate(0, 0.5, 0), geometry = new THREE.InstancedBufferGeometry();
    geometry.index = box.index; geometry.setAttribute('position', box.attributes.position);
    this.place = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); this.form = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    geometry.setAttribute('columnPlace', this.place); geometry.setAttribute('columnForm', this.form); geometry.instanceCount = 0;
    const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide }), m = material as Node;
    material.userData.ownFog = true;
    const place = attribute('columnPlace', 'vec4'), form = attribute('columnForm', 'vec4');
    const opens = (form: Node): Node => form.y.div(form.x).mul(SPREAD).max(1 - NARROW);
    // The box has room for the wind to push the top over.
    m.positionNode = place.xyz.add(vec3(positionGeometry.x.mul(form.x.mul(opens(form).mul(1.45).add(1.385))), positionGeometry.y.mul(form.y), positionGeometry.z.mul(form.x.mul(opens(form).mul(1.45).add(1.385))))).add(this.lean(positionGeometry.y, form));
    const beacon = place.w.toVarying('kmBeacon');
    const base = place.xyz.toVarying('kmColumn'), size = form.toVarying('kmForm');
    const girth = (h: Node): Node => h.clamp().mul(opens(size)).add(NARROW).mul(size.x);
    const shape = Fn(([p, size, fine]: Node[]) => {
      const h = p.y.div(size.y).toConst(), open = opens(size).toConst(), grow = h.clamp().mul(open).add(NARROW).toConst(), centre = this.lean(h, size).toConst(), off = p.xz.sub(centre.xz).div(grow.mul(size.x)).toConst();
      // Billows are as large as the column is wide there, so they swell as they climb.
      const climb = grow.div(NARROW).log().mul(size.y.div(size.x.mul(open))).sub(frame.time.mul(0.16)).toConst(), at = vec3(off.x, climb, off.y).toConst();
      const big = texture3D(shapes, at.mul(0.17).add(size.w), 0).toConst(), small = texture3D(shapes, at.mul(vec3(0.62, 0.55, 0.62)).add(size.w.mul(3)), 0).toConst();
      const lumps = big.g.mul(0.5).add(big.r.mul(0.5)).sub(0.5).mul(3.1).add(small.g.mul(0.6).add(small.b.mul(0.4)).sub(0.5).mul(1.3)).toVar();
      // Heads like cauliflower: small round bulges on the big ones, only where the eye looks and not in the shadow.
      If(fine.greaterThan(0.5), () => { const curls = texture3D(shapes, at.mul(vec3(1.75, 1.5, 1.75)).add(size.w.mul(5)), 0).toConst(); lumps.addAssign(curls.g.mul(0.55).add(curls.b.mul(0.45)).sub(0.5).mul(0.55)); });
      const body = off.length().oneMinus().mul(1.15).add(lumps.mul(0.8)).sub(0.2), top = smoothstep(1, 0.35, h.add(lumps.mul(0.22)));
      // Thin at the rim and dense inside. A steep rise here makes a ribbon with an outline.
      // What burns stands among roofs and trees: the foot frays out over half its width, or the whole pillar ends in a ruled line.
      const frayed = smoothstep(0.05, 0.95, p.y.div(size.x.mul(NARROW)).add(lumps.mul(0.3)));
      return smoothstep(0, 0.55, body).mul(top).mul(frayed).mul(h.greaterThan(0).and(h.lessThan(1)).select(1, 0));
    }, { p: 'vec3', size: 'vec4', fine: 'float', return: 'float' }), thick = (p: Node, fine = 0): Node => shape(p, size, float(fine));
    const shade = Fn(() => {
      const eye = frame.cameraPosition.sub(base).toConst(), exit = positionWorld.sub(base).toConst(), whole = exit.sub(eye).toConst(), length = whole.length().toConst(), way = whole.div(length).toConst();
      // Where the ray passes closest to the leaning axis, found in two rounds, so that every step falls inside the column.
      const flat = way.xz.length().max(1e-3).toConst(), along = way.xz.div(flat).toConst(), climb = way.y.div(flat).toConst();
      const near = eye.xz.negate().dot(along).toVar(), h = float(0).toVar(), miss = float(0).toVar();
      for (let i = 0; i < 3; i++) {
        h.assign(eye.y.add(climb.mul(near)).div(size.y).clamp());
        near.assign(this.lean(h, size).xz.sub(eye.xz).dot(along));
      }
      h.assign(eye.y.add(climb.mul(near)).div(size.y));
      const wide = girth(h).mul(1.45).toConst(), to = this.lean(h, size).xz.sub(eye.xz).toConst();
      miss.assign(to.x.mul(along.y).sub(to.y.mul(along.x)).abs().div(wide));
      const left = float(1).toVar(), light = vec3(0).toVar();
      If(miss.lessThan(1).and(h.greaterThan(-0.02)).and(h.lessThan(1.05)).and(near.greaterThan(0)), () => {
        const reach = miss.mul(miss).oneMinus().sqrt().mul(wide).toConst(), start = near.sub(reach).max(0).toConst(), step = near.add(reach).sub(start).div(steps).toConst();
        const shown = frame.exposure.max(1e-9).toConst(), noise = pixelNoise().toConst(), sun = environment.sunDirection, unit = girth(h).toConst();
        const cosine = way.dot(sun), glow = phaseM(cosine, 0.62).mul(0.6).add(phaseM(cosine, -0.15).mul(0.4)).add(0.012).toConst();
        const above = skyIrradiance(vec3(0, 1, 0)).div(Math.PI).toConst(), soot = mix(vec3(0.3, 0.285, 0.27), vec3(0.062, 0.05, 0.041), size.z).toConst();
        const byDay = environment.sunColor.g.greaterThan(above.g.mul(0.05)).toConst();
        Loop({ start: int(0), end: int(steps), name: 's' }, ({ s }: Node) => {
          const far = start.add(step.mul(float(s).add(noise))).toConst(), p = vec3(eye.x.add(along.x.mul(far)), eye.y.add(climb.mul(far)), eye.z.add(along.y.mul(far))).toConst(), solid = thick(p, 1).toConst();
          If(solid.greaterThan(0.004), () => {
            // At night there is no sun to look for, and the two looks are spared.
            const shadow = float(1).toVar();
            If(byDay, () => { shadow.assign(thick(p.add(sun.mul(unit.mul(0.16)))).mul(0.35).add(thick(p.add(sun.mul(unit.mul(0.5)))).mul(0.65))); });
            const toSun = shadow.mul(-3.6).exp(), depth = thick(p.add(vec3(0, 1, 0).mul(unit.mul(0.3)))).toConst(), toSky = depth.mul(-1.5).exp().mul(0.85).add(0.08);
            const source = environment.sunColor.mul(glow).mul(toSun).mul(2.6).add(above.mul(toSky).mul(0.62)).mul(soot).toVar();
            // Only the foot burns: torn tongues, white-yellow inside. The smoke above has their light from below on its bellies for a few metres, then it is black.
            // `foot` counts half widths of the fire. The light is given as the picture shows it, or a night exposure would turn the whole column into a lamp.
            const foot = p.y.div(size.x.mul(NARROW)).toConst();
            If(foot.lessThan(12), () => {
              const wide = size.x.mul(NARROW), licks = texture3D(shapes, vec3(p.x.div(wide).mul(0.25), foot.mul(0.1).sub(frame.time.mul(0.05)), p.z.div(wide).mul(0.25)).add(size.w), 0).toConst();
              const tongue = licks.g.sub(0.36).mul(0.7).add(licks.r.sub(0.67).mul(0.9)).mul(3).add(0.8).sub(foot.mul(0.2)).toConst(), flame = smoothstep(0, 0.42, tongue).toConst(), core = smoothstep(0.25, 0.95, tongue).toConst();
              const below = thick(p.sub(vec3(0, 1, 0).mul(unit.mul(0.3)))).toConst(), belly = below.mul(-2.2).exp().mul(0.8).add(0.2).toConst();
              const pulse = frame.time.mul(7.3).add(size.w.mul(40)).sin().mul(0.1).add(frame.time.mul(2.9).sin().mul(0.1)).add(0.9);
              const hot = mix(vec3(1.5, 0.27, 0.025), vec3(9, 4.6, 1.15), core).mul(flame).mul(shown.mul(9000).min(1)), lit = vec3(1, 0.27, 0.05).mul(foot.mul(-0.62).exp().mul(9)).mul(belly).mul(smoothstep(12, 7, foot)).mul(shown.mul(3000).min(1));
              // The work beacon illuminates the underside inside the volume.
              // A roof in front still occludes the lamp and the lower smoke.
              const flash = smoothstep(0.45, 0.9, frame.time.mul(Math.PI * 2).sin()).mul(beacon);
              source.addAssign(hot.add(lit.mul(flash.mul(3).add(1))).mul(pulse).mul(size.z).div(shown));
            });
            const thin = solid.mul(step).div(unit).mul(-7).exp().toConst();
            light.addAssign(source.mul(left).mul(thin.oneMinus())); left.mulAssign(thin);
          });
          If(left.lessThan(0.02), () => { Break(); });
        });
        // The air in front of it, but never more than a fifth of the picture while the sun shines: next to it black smoke would turn into a pale ghost.
        // Before sunrise the distance swallows it, or it stands on the horizon as a hard dark band.
        const reachOut = vec3(along.x, climb, along.y).mul(near).toConst(), metres = reachOut.length().toConst(), toward = reachOut.div(metres).toConst();
        const veil = fogDepth(toward, metres).negate().exp().oneMinus().min(mix(0.55, 0.2, environment.sunColor.g.div(above.g.mul(2).add(1e-3)).clamp())).toConst();
        light.assign(mix(light.mul(frame.exposure), farGlow(toward, float(1)).mul(frame.exposure).mul(left.oneMinus()), veil));
      });
      return vec4(light, left.oneMinus());
    })().toVar();
    m.colorNode = shade.xyz.div(shade.w.max(1e-3)); m.opacityNode = shade.w;
    this.mesh = new THREE.Mesh(geometry, material); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10; this.mesh.visible = false; this.mesh.name = 'Smoke columns'; grainy(material); this.mesh.matrixAutoUpdate = false;
    scene.add(this.mesh);
    // Before sunrise what burns over there lights the haze around it. Trees and roofs stand black in front, and that makes a town of the horizon.
    const card = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0);
    card.index = plane.index; card.setAttribute('position', plane.attributes.position); card.setAttribute('uv', plane.attributes.uv); card.setAttribute('columnPlace', this.place); card.setAttribute('columnForm', this.form); card.instanceCount = 0;
    const shine = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), n = shine as Node;
    shine.lights = false; shine.userData.ownFog = true;
    const away = place.xz.sub(frame.cameraPosition.xz), across = vec2(away.y.negate(), away.x).div(away.length().max(1)), nearer = away.div(away.length().max(1)).mul(form.x.mul(1.2));
    n.positionNode = place.xyz.add(vec3(across.x.mul(positionGeometry.x).mul(form.x.mul(2.6)), positionGeometry.y.mul(form.x.mul(3.4)).sub(form.x.mul(0.25)), across.y.mul(positionGeometry.x).mul(form.x.mul(2.6)))).sub(vec3(nearer.x, 0, nearer.y));
    // It is a flat card, right for a fire a kilometre away. Whoever drives up to one saw its edge cut through the road and through his own car: it goes before that.
    const distant = smoothstep(3, 9, away.length().div(form.x)).toVarying('kmDistant');
    n.colorNode = Fn(() => {
      const p = vec2(uv().x.sub(0.5).mul(2), uv().y.sub(0.125).div(0.875)).toConst(), drift = texture3D(shapes, vec3(p.x.mul(0.35), p.y.mul(0.3).sub(frame.time.mul(0.012)), base.x.mul(0.01)), 0).toConst();
      const fall = p.x.abs().mul(-2.6).exp().mul(p.y.max(0).mul(-3.1).exp()).mul(smoothstep(1, 0.55, p.x.abs())).mul(smoothstep(1, 0.5, p.y)).mul(smoothstep(-0.14, 0.02, p.y)).toConst(), pulse = frame.time.mul(5.1).add(base.x).sin().mul(0.06).add(frame.time.mul(1.7).add(base.z).sin().mul(0.08)).add(1);
      // The haze over a great fire at night. It stands a little in front of it, so the roofs round the foot get it too.
      const ring = vec2(p.x, p.y.max(0).mul(1.25)).length().toConst(), night = ring.mul(ring).add(0.012).sqrt().mul(-3.6).exp().mul(smoothstep(1, 0.15, p.x.abs())).mul(smoothstep(1, 0.2, p.y)).mul(smoothstep(-0.14, 0, p.y)).toConst();
      const haze = vec3(1, 0.27, 0.055).mul(night).mul(drift.r.mul(0.7).add(0.55)).mul(pulse).mul(1.25).mul(frame.exposure.mul(3000).min(1));
      return haze.add(vec3(1, 0.36, 0.1).mul(fall).mul(drift.r.mul(0.7).add(0.6)).mul(pulse).mul(environment.dawn.y.sub(1).clamp().mul(150)).mul(frame.exposure)).mul(distant);
    })();
    this.glow = new THREE.Mesh(card, shine); this.glow.frustumCulled = false; this.glow.renderOrder = -9; this.glow.visible = false; this.glow.name = 'Far fires'; this.glow.matrixAutoUpdate = false;
    scene.add(this.glow);
  }
  /** How far the wind has pushed the smoke at a height of 0..1. */
  private lean(h: Node, size: Node): Node {
    const speed = environment.wind.xz.length().add(1e-3), blow = environment.wind.xz.div(speed).mul(speed.div(speed.add(2.5)).mul(0.75).add(0.35));
    return vec3(blow.x, 0, blow.y).mul(size.y).mul(h.mul(h).mul(1.15).add(h.mul(0.1)));
  }
  set(columns: readonly Column[]): void {
    this.count = Math.min(columns.length, MOST);
    columns.slice(0, MOST).forEach((c, i) => { this.place.setXYZW(i, ...c.position, c.beacon ? 1 : 0); this.form.setXYZW(i, c.width, c.height * TALL, c.soot ?? 0.8, (c.seed ?? i * 0.37) % 1); });
    this.place.needsUpdate = this.form.needsUpdate = true;
    (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = this.count; this.mesh.visible = this.count > 0;
    (this.glow.geometry as THREE.InstancedBufferGeometry).instanceCount = this.count; this.glow.visible = this.count > 0;
  }
}
