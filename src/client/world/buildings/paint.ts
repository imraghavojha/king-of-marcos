import { surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';

const { mix, smoothstep, vec2, vec3 } = tsl;

/** Texas walls are sprayed before they are painted. The drops are three to six millimetres wide and very flat: nobody sees them from three metres. Metres of wall in, slope out. */
export const peel = (at: Node): Node => {
  const drops = (x: number, y: number): Node => { const n = surfaceNoise(at.add(vec2(x, y)).mul(3.45)); return smoothstep(0.42, 0.66, n.b.mul(0.8).add(n.g.mul(0.2))); }, here = drops(0, 0).toConst();
  return vec2(here.sub(drops(0.0014, 0)), here.sub(drops(0, 0.0014)));
};

/**
 * What people leave on a painted wall, as a tint. Hands leave a grey band beside doors, chair backs a darker one below it with short strokes in it, shoes and mops
 * the strip above the skirting. `u`: metres along the wall, `up`: metres above the floor.
 */
export const lived = (u: Node, up: Node, width: Node, broad: Node, fine: Node): Node => {
  // Reuse the wall's two weather samples. The short horizontal scuffs alone need their own grain.
  const strokes = surfaceNoise(vec2(u.mul(0.34), up.mul(3.1))).toConst();
  const places = smoothstep(0.42, 0.62, broad.g.mul(0.5).add(fine.r.mul(0.5))).toConst();
  const hands = smoothstep(0.35, 0, up.sub(1.12).abs()).mul(places).mul(fine.g).mul(0.29), rubbed = smoothstep(0.16, 0.03, up.sub(0.8).abs()).mul(smoothstep(0.55, 0.72, strokes.g)).mul(places).mul(0.62);
  const kicked = smoothstep(0.42, 0.06, up).mul(smoothstep(0.35, 0.75, strokes.r.mul(0.5).add(fine.b.mul(0.5)))).mul(0.44);
  // A four-inch painted base, its top joint and the shadow where the mop cannot reach.
  // Integrate the two edges over the pixel so the narrow joint fades to a single stroke at a distance.
  const below = (y: number) => smoothstep(width.add(y), width.negate().add(y), up);
  const base = below(0.102).toConst(), joint = below(0.112).sub(base);
  const foot = base.mul(0.32).add(joint.mul(0.54)).add(smoothstep(0.09, 0, up).mul(0.38)).oneMinus();
  const tint = mix(vec3(1), vec3(0.5, 0.46, 0.41), hands.add(rubbed).add(kicked).clamp(0, 0.6));
  return tint.mul(foot).mul(broad.b.sub(0.5).mul(0.16).add(fine.b.sub(0.5).mul(0.14)).add(1));
};
