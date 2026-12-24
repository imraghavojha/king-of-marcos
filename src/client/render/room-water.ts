import * as THREE from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import { nits, sceneColor, sceneDistance } from './api.ts';
import { pixelNoise, worldDirection } from './gpu.ts';
import { eachLight } from './lights.ts';
import { surfaceNoise } from './noise.ts';
import { tsl, type Node } from './tsl.ts';
import { aboveWater } from './under.ts';
import { environment, frame } from './uniforms.ts';
import { beamNits, GAP, inBeam, roomFrom, roomNumbers, roomSight, stirred, type WetRoom } from './waters.ts';

// The water that stands in a room: black, clear and slow. It mirrors walls, lamps and people, and never a sky. See "Water in rooms" in README.md.

const { Fn, If, Loop, Break, attribute, float, mix, positionLocal, positionView, positionWorld, reflect, refract, screenUV, smoothstep, vec2, vec3, vec4 } = tsl;

/** One sheet for all rooms of a mission. */
export function roomWater(ctx: ClientContext, rooms: readonly WetRoom[]): THREE.Mesh {
  const high = ctx.tier === 'high', steps = high ? 18 : ctx.tier === 'low' ? 0 : 9, cells = ctx.tier === 'low' ? 12 : 44;
  const position: number[] = [], at: number[] = [], size: number[] = [], index: number[] = [];
  for (const r of rooms) {
    // A finger further than the wall, which cuts it off where the water really ends.
    const first = position.length / 3, [a, b] = roomNumbers(r), c = Math.cos(r.yaw), s = Math.sin(r.yaw);
    for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) { const x = (i / cells * 2 - 1) * (r.half[0] + 0.03), z = (j / cells * 2 - 1) * (r.half[1] + 0.03); position.push(r.x + x * c + z * s, r.level, r.z - x * s + z * c); at.push(...a.toArray()); size.push(...b.toArray()); }
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) { const k = first + j * (cells + 1) + i, n = k + cells + 1; index.push(k, n, k + 1, k + 1, n, n + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setIndex(index);
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('room', new THREE.Float32BufferAttribute(at, 4)); g.setAttribute('size', new THREE.Float32BufferAttribute(size, 4));
  g.computeBoundingSphere();

  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), node = material as Node, room = roomFrom(attribute('room', 'vec4'), attribute('size', 'vec4'));
  material.name = 'Water in a room'; material.userData.ownFog = true;
  node.positionNode = positionLocal.add(vec3(0, stirred(positionLocal.xz).x, 0));
  const t = frame.time;
  const seen = Fn(() => {
    const p = positionWorld.toConst(), off = p.sub(frame.cameraPosition).toConst(), away = off.length().max(1e-3).toConst(), view = off.div(away).toConst(), here = positionView.z.negate().max(0.02).toConst(), axis = away.div(here).toConst();
    const l = room.local(p.xz).toConst(), gap = room.half.sub(l.abs()).max(0).toConst(), near = gap.x.min(gap.y).toConst(), moved = stirred(p.xz).toConst();
    // Two slow swells, and the skin of the water that climbs a finger's breadth up the wall.
    const slow = surfaceNoise(p.xz.mul(0.13).add(vec2(t.mul(0.0043), t.mul(-0.0031)))).level(1).rg.sub(0.5), quick = surfaceNoise(p.zx.mul(0.47).add(vec2(t.mul(-0.012), t.mul(0.0095)))).rg.sub(0.5);
    const climbs = room.outward(l.sign().mul(gap.div(-0.009).exp())).mul(0.55);
    const slope = moved.yz.add(slow.mul(0.075)).add(quick.mul(0.045)).add(climbs).toConst(), n = vec3(slope.x.negate(), 1, slope.y.negate()).normalize().toConst();
    const facing = view.dot(n).negate().clamp(0.02, 1).toConst(), share = facing.oneMinus().pow(5).mul(0.98).add(0.02).toConst();
    const project = (q: Node): Node => { const c = frame.viewProjection.mul(vec4(q, 1)).toConst(); return vec3(c.xy.div(c.w.max(1e-3)).mul(vec2(0.5, -0.5)).add(0.5), c.w); };
    const on = (s: Node): Node => s.z.greaterThan(0.05).and(s.x.min(s.y).greaterThan(0.004)).and(s.x.max(s.y).lessThan(0.996));

    // Light that lands on the surface from above, and what comes up through it from lamps below.
    const above = vec3(0.09, 0.11, 0.13).add(environment.fill.mul(0.16).div(frame.exposure)).toVar(), below = vec3(0).toVar(), glints = vec3(0).toVar(), back = reflect(view, n).toConst(), mirror = vec3(back.x, back.y.max(0.02), back.z).normalize().toConst();
    eachLight(p.add(vec3(0, 0.02, 0)), ({ direction, lux, distance }) => {
      above.addAssign(lux.mul(direction.y.max(0))); below.addAssign(lux.mul(direction.y.negate().max(0)));
      // The day in the gap is no lamp: `roomSight` shows the gap as it is.
      const from = room.local(p.xz.add(direction.xz.mul(distance))).sub(vec2(GAP.x, GAP.z)).abs().toConst(), lamp = from.x.max(from.y).greaterThan(0.6).select(1, 0);
      glints.addAssign(lux.mul(mirror.dot(direction).max(0).pow(700)).mul(701 / (2 * Math.PI)).mul(lamp));
    });

    // The day from the gap lands on it as a stripe.
    const spot = inBeam(l, float(0)).toConst(); above.addAssign(beamNits().mul(Math.PI).mul(spot));

    // Down through it: what lies there is bent, loses its red first, and is lost in the dark.
    const plain = screenUV.div(frame.scale).toConst(), bent = refract(view, n, float(1 / 1.333)).toConst(), thick = sceneDistance().sub(here).max(0).mul(axis).toConst();
    const aim = project(p.add(mix(view, bent, 0.4).mul(thick.min(1)))).toConst(), move = aim.xy.sub(plain).toConst();
    // At the edge of the picture there is less and less to look at, so the bend grows weaker towards it. Cut off, it would show things twice.
    const free = move.sign().mul(0.5).add(0.5).sub(plain).abs().mul(0.5).max(1e-3).toConst(), kept = move.div(free).abs().pow(3).add(1).pow(-1 / 3).toConst();
    const guess = vec3(plain.add(move.mul(kept)), aim.z).toConst(), texel = vec2(1.2).div(frame.size).toConst(), there = sceneDistance(guess.xy.mul(frame.scale)).max(sceneDistance(guess.xy.add(texel).mul(frame.scale))).max(sceneDistance(guess.xy.sub(texel).mul(frame.scale))).toConst(), good = guess.z.greaterThan(0.05).and(there.greaterThan(here.add(0.02))).toConst();
    const to = good.select(guess.xy, plain).toConst(), end = frame.cameraPosition.add(worldDirection(to).mul(good.select(there, sceneDistance()).min(400))).toConst(), deep = room.level.sub(end.y).max(0).toConst(), length = end.sub(p).length().toConst();
    const murk = vec3(0.95, 0.6, 0.72), left = murk.mul(length).negate().exp().toConst();
    // The room stands over its own bed and shades it. What light there is comes in under the edge of its walls.
    const outer = room.local(end.xz).abs().sub(room.half).toConst(), shade = mix(1, mix(0.05, 0.5, smoothstep(-1.4, 1.2, outer.x.max(outer.y))), smoothstep(1.3, 1.9, deep));
    const through: Node = sceneColor(to.mul(frame.scale)).mul(left).mul(vec3(0.42, 0.3, 0.28).mul(deep).negate().exp()).mul(shade)
      .add(above.mul(vec3(0.016, 0.03, 0.024)).add(below.mul(vec3(0.026, 0.058, 0.04))).div(Math.PI).mul(left.oneMinus())).toVar();

    // The sheet of light goes on below, green and shorter with every hand of depth, and fine silt hangs in it.
    const reach = length.min(2.2).toConst(), into = room.inward(bent.xz).toConst(), shaft = vec3(0).toVar(), jitter = pixelNoise().toConst();
    for (let i = 0; i < (high ? 7 : 4); i++) {
      const s = jitter.add(i).div(high ? 7 : 4).mul(reach).toConst(), q = l.add(into.mul(s)).toConst(), y = bent.y.mul(s).toConst();
      shaft.addAssign(murk.mul(s.sub(y)).negate().exp().mul(inBeam(q, y)).mul(surfaceNoise(vec2(q.x.add(q.y).mul(0.7), y.mul(0.8).add(t.mul(0.01)))).level(0).g.add(0.35)));
    }
    through.addAssign(shaft.mul(reach).div(high ? 7 : 4).mul(beamNits()).mul(vec3(0.05, 0.12, 0.09)).mul(smoothstep(0.3, 2, away)));

    // Up again: first what is in the picture anyway, then the room as it is known to be.
    const seen = roomSight(room, p, mirror).toVar();
    if (steps) {
      const d = room.inward(mirror.xz).toConst(), side = room.half.sub(l.mul(d.sign())).max(0.01).div(d.abs().max(1e-4)), far = side.x.min(side.y).min(room.top.div(mirror.y)).mul(1.04).toConst(), noise = pixelNoise().toConst();
      const a = float(0).toVar(), b = float(0).toVar(), found = float(0).toVar();
      Loop(steps, ({ i }: Node) => {
        const u = float(i).add(noise).add(0.35).div(steps).toConst(), s = far.mul(u.mul(u.mul(0.5).add(0.5))).toConst(), q = project(p.add(mirror.mul(s))).toConst();
        If(on(q).not(), () => { Break(); });
        const past = q.z.sub(sceneDistance(q.xy.mul(frame.scale))).toConst();
        If(past.greaterThan(0.005).and(past.lessThan(s.sub(a).mul(1.3).add(0.14))), () => { b.assign(s); found.assign(1); Break(); });
        a.assign(s);
      });
      If(found.greaterThan(0.5), () => {
        for (let k = 0; k < (high ? 5 : 3); k++) { const m = a.add(b).mul(0.5).toConst(), q = project(p.add(mirror.mul(m))).toConst(), over = q.z.greaterThan(sceneDistance(q.xy.mul(frame.scale))).toConst(); a.assign(over.select(a, m)); b.assign(over.select(m, b)); }
        const q = project(p.add(mirror.mul(b))).toConst(), stands = frame.cameraPosition.y.add(worldDirection(q.xy).y.mul(sceneDistance(q.xy.mul(frame.scale)))).toConst(), rim = q.xy.sub(0.5).abs().toConst();
        seen.assign(mix(seen, sceneColor(q.xy.mul(frame.scale)), smoothstep(-0.02, 0.01, stands.sub(room.level)).mul(smoothstep(0.495, 0.43, rim.x.max(rim.y)))));
      });
    }
    const color = mix(through, seen, share).add(glints.min(4000).mul(share)).toVar();

    // What floats: dust, and the grey-brown skin that a draught has pushed into the corners and along the walls.
    const drift = p.xz.add(moved.yz.mul(0.35)).add(slow.mul(0.12)).toConst(), rough = surfaceNoise(drift.mul(0.9).add(vec2(t.mul(0.0011), 0))).toConst(), grain = surfaceNoise(drift.mul(5.3)).toConst();
    const corner = gap.x.add(gap.y).div(-0.34).exp().toConst(), along = near.div(-0.035).exp().toConst();
    const skin = smoothstep(0.56, 0.98, rough.g.mul(0.62).add(grain.b.mul(0.3)).add(corner.mul(0.46)).add(along.mul(0.2))).toConst(), froth = smoothstep(0.58, 0.8, grain.g.mul(0.7).add(grain.b.mul(0.35))).toConst();
    const dust = smoothstep(0.7, 0.78, surfaceNoise(drift.mul(3.7).add(0.37)).b).mul(smoothstep(0.42, 0.62, rough.r)).mul(0.5).mul(smoothstep(5, 1.5, away)).toConst();
    const dirt = mix(vec3(0.15, 0.14, 0.085), vec3(0.4, 0.38, 0.3), froth);
    color.assign(mix(color, above.mul(dirt).div(Math.PI).add(seen.mul(share).mul(0.35)), skin.mul(0.86)));
    color.assign(mix(color, above.mul(vec3(0.2, 0.19, 0.15)).div(Math.PI), dust.mul(skin.oneMinus())));
    // Where the day hits it: fine dust on the skin of the water makes a stripe of it, the brightest thing in the room. Small waves break it up.
    color.addAssign(beamNits().mul(spot).mul(vec3(0.95, 1, 0.93)).mul(rough.g.mul(0.3).add(grain.g.mul(0.3)).add(quick.x.add(moved.y).mul(1.6)).add(0.1).clamp(0.05, 0.9)));
    return color;
  });
  node.colorNode = nits(seen(), 1);
  node.opacityNode = aboveWater();
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'Water in rooms'; mesh.renderOrder = 2; mesh.matrixAutoUpdate = false;
  return mesh;
}
