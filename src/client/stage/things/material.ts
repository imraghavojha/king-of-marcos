import * as T from 'three/webgpu';
import { surface, surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';

/**
 * One material for every thing. What it is made of comes with each vertex (make.ts), so nothing has to be looked up or
 * switched. The pattern sits on the thing and not in the world, and so it goes along when somebody carries it away.
 */
let made: T.MeshStandardNodeMaterial | undefined;
export function material(): T.MeshStandardNodeMaterial {
  if (made) return made;
  const { attribute, float, vec3, mix, smoothstep, normalView } = tsl;
  const m = new T.MeshStandardNodeMaterial(), own: Node = attribute('color', 'vec3'), under: Node = attribute('under', 'vec3'), finish: Node = attribute('finish', 'vec4'), grain: Node = attribute('grain', 'vec4'), feel: Node = attribute('feel', 'vec3');
  const broad: Node = surfaceNoise(grain.xy.mul(2.3)), close: Node = surfaceNoise(grain.xy.mul(13));
  const coarse: Node = broad.g.sub(0.5).add(broad.r.sub(0.5).mul(0.6)), fine: Node = close.b.sub(0.5).add(broad.b.sub(0.5).mul(0.6));
  // Threads three millimetres apart. Once they are smaller than a pixel they are gone, or they would crawl.
  const thread: Node = grain.xy.mul(2094), small: Node = smoothstep(0.9, 2.4, thread.x.fwidth().max(thread.y.fwidth())).oneMinus(), weave: Node = thread.x.sin().mul(thread.y.sin()).mul(grain.z).mul(small);
  const tone: Node = coarse.mul(feel.x).add(fine.mul(feel.y)).add(weave.mul(0.16)).add(1).max(0.15);
  const worn: Node = smoothstep(0.4, 0.62, feel.z.mul(0.72).add(close.g.sub(0.5).mul(0.75)).add(broad.b.sub(0.5).mul(0.25)));
  m.colorNode = mix(own, under, worn).mul(tone);
  m.roughnessNode = finish.x.add(coarse.mul(0.12)).add(fine.mul(0.22)).add(mix(float(0), mix(0.1, -0.08, finish.w), worn)).clamp(0.05, 1);
  m.metalnessNode = mix(finish.y, finish.w.mul(0.9), worn);
  m.emissiveNode = own.mul(finish.z);
  m.normalNode = normalView.add(vec3(close.r.sub(0.5).add(weave.mul(0.3)), close.g.sub(0.5).sub(weave.mul(0.3)), 0).mul(grain.w)).normalize();
  m.side = T.DoubleSide;
  return (made = surface(m as never, { porosity: 0.5, puddles: 0 }) as unknown as T.MeshStandardNodeMaterial);
}
