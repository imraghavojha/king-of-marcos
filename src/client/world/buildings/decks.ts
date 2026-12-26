import { surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';

const { float, floor, mix, select, smoothstep, vec2, vec3, vec4 } = tsl;
const hash = (v: Node): Node => v.dot(vec2(127.1, 311.7)).sin().mul(43758.5453).fract();

/**
 * The car park at the student centre, the only house in town one drives through (mission 11). Its picture of worn concrete is of a rough wall, and laid on
 * a floor as large as a field it looked like sand with ripples. Poured floors are smooth: what one sees on them is how they were made and what has stood there.
 * `FOOT`, `UP`: as in content/missions/11-last-mile/garage.ts, metres up along its ramps and to the right of them.
 */
const FOOT = [-614.23, -25.24] as const, UP = [-0.7037, -0.7105] as const, ENDS = [-26, 66.3] as const, SIDES = [-20.4, 17.75] as const, ROOF = 24.4;
/** Metres between two joints, and between two bays. */
const JOINT = 2.5, BAY = 2.79;
/** Metres along and across, from the place in the world. */
export const across = (p: Node): Node => { const x = p.x.sub(FOOT[0]).toConst(), z = p.z.sub(FOOT[1]).toConst(); return vec2(x.mul(UP[0]).add(z.mul(UP[1])), z.mul(UP[0]).sub(x.mul(UP[1]))); };
export const inside = (at: Node): Node => at.x.greaterThan(ENDS[0] - 1).and(at.x.lessThan(ENDS[1] + 1)).and(at.y.greaterThan(SIDES[0] - 1)).and(at.y.lessThan(SIDES[1] + 1));

/** 1 on a line that is `half` metres wide to each side, thinner and paler where a pixel is wider than it. */
const line = (off: Node, half: number, wide: Node): Node => smoothstep(float(half).add(wide), half, off).mul(float(half * 2).div(float(half * 2).add(wide)));
/** Metres to the next joint, along and across. */
const joints = (at: Node): Node => { const g = at.div(JOINT).fract(); return g.min(g.oneMinus()).mul(JOINT); };

/** `at`: from `across`. `high`: metres of the world. `wide`: metres in one pixel. `grain`: the picture of concrete there, about 1. Colour, and in the last number how wet it is. */
export const floors = (at: Node, high: Node, wide: Node, grain: Node): Node => {
  const u = at.x, v = at.y, broad = surfaceNoise(at.mul(0.06)).toConst(), middle = surfaceNoise(at.mul(0.31).add(0.37)).toConst(), fine = surfaceNoise(at.mul(1.3).add(0.71)).toConst();
  const near = joints(at).toConst(), cut = line(near.x.min(near.y), 0.007, wide), tone = hash(at.div(JOINT).floor());
  // Swept by hand in arcs, and grey where tyres have run for thirty years.
  const lane = v.abs().sub(8.2).abs().sub(0.8).abs().toConst(), run = smoothstep(0.55, 0.1, lane).mul(0.14).mul(middle.r.add(0.4));
  const color = vec3(0.236, 0.229, 0.213).mul(tone.mul(0.15).add(0.925)).mul(broad.r.mul(0.34).add(0.83)).mul(middle.g.mul(0.2).add(0.9)).mul(fine.r.mul(0.12).add(0.94)).mul(grain.sub(1).mul(0.3).add(1)).mul(run.oneMinus()).mul(cut.mul(-0.62).add(1)).toVar();
  // Two rows of bays, one along each side. Under each engine there is what it lost, never twice the same.
  const bay = u.sub(19).div(BAY).toConst(), n = vec2(bay.floor(), select(v.greaterThan(0), 7, 3)).toConst(), luck = hash(n).toConst(), other = hash(n.add(31.7)).toConst();
  const drop = vec2(bay.fract().sub(other.mul(0.2).add(0.4)).mul(BAY), v.abs().sub(mix(15.6, 17.9, other)).add(select(v.greaterThan(0), 0.6, 0))).toConst(), blot = drop.length().add(fine.g.sub(0.5).mul(0.34)).add(middle.b.sub(0.5).mul(0.3)).toConst(), size = luck.mul(0.5).toConst();
  const oil = smoothstep(size.add(0.05), size.mul(0.45), blot).mul(smoothstep(0.3, 0.42, luck)).toConst(), old = smoothstep(size.add(0.5), size, blot).mul(smoothstep(0.3, 0.42, luck)).mul(0.24);
  color.mulAssign(old.oneMinus()); color.assign(mix(color, vec3(0.03, 0.028, 0.027), oil.mul(0.78)));
  // Where they turn at the end of a ramp, rubber: two wheels, more than once.
  const end = u.greaterThan(19).toConst(), round = vec2(select(end, u.sub(37.8), u.mul(-1).add(-0.6)), v.abs().sub(4.2)).toConst(), far = round.length().toConst();
  const ring = (r: number, off: number): Node => smoothstep(0.13, 0.07, far.sub(r).add(surfaceNoise(vec2(u, v).mul(0.09).add(off)).r.sub(0.5).mul(1.1)).abs()).mul(smoothstep(0.38, 0.62, surfaceNoise(vec2(u, v).mul(0.21).add(off)).g));
  const rubber = ring(3.1, 0.1).max(ring(4.6, 0.1)).max(ring(3.9, 0.6)).max(ring(5.4, 0.6)).mul(smoothstep(-0.5, 1.6, round.x)).toConst();
  color.mulAssign(rubber.mul(-0.58).add(1));
  // Open at the sides: there the snow has blown in a little way, and what melts stands before it. On the roof it does so in every hollow.
  const top = high.greaterThan(ROOF).toConst(), edge = v.sub(SIDES[0]).min(v.mul(-1).add(SIDES[1])).min(u.mul(-1).add(ENDS[1])).min(u.sub(ENDS[0])).toConst(), reach = edge.add(broad.g.sub(0.5).mul(select(top, 6, 2.6))).add(middle.r.sub(0.5).mul(select(top, 1.6, 0.9))).toConst();
  const snow = smoothstep(select(top, 1.5, 0.4), select(top, 0.9, 0.1), reach.add(fine.r.sub(0.5).mul(0.5))).toConst();
  const deep = surfaceNoise(at.mul(0.019).add(0.53)).r.add(fine.r.sub(0.5).mul(0.012)).toConst(), pool = smoothstep(0, 0.02, select(top, deep.sub(0.56), deep.add(smoothstep(2.6, 0.8, reach).mul(0.3)).sub(0.86))).mul(snow.oneMinus()).toConst(), damp = smoothstep(select(top, 3.4, 2.4), 0.6, reach).mul(0.36);
  color.mulAssign(damp.max(pool.mul(0.42)).oneMinus());
  return vec4(mix(color, vec3(0.74, 0.77, 0.8), snow), pool.mul(0.96));
};

/** Seen from below: the print of the boards it was poured on, and what has come through at the joints in forty winters. */
export const ceilings = (at: Node, wide: Node, grain: Node): Node => {
  const u = at.x, v = at.y, broad = surfaceNoise(at.mul(0.07).add(0.19)).toConst(), middle = surfaceNoise(at.mul(0.42)).toConst(), fine = surfaceNoise(at.mul(1.5).add(0.3)).toConst();
  const BOARD = 0.17, row = floor(u.div(BOARD)).toConst(), piece = v.div(3.6).add(hash(vec2(row, 5))).toConst(), tone = hash(vec2(row, piece.floor())), off = u.div(BOARD).fract().toConst(), butt = piece.fract().toConst();
  const gap = line(off.min(off.oneMinus()).mul(BOARD), 0.003, wide).max(line(butt.min(butt.oneMinus()).mul(3.6), 0.003, wide));
  const near = joints(at).toConst(), side = near.x.min(near.y).toConst(), cut = line(side, 0.009, wide);
  const color = vec3(0.37, 0.362, 0.338).mul(tone.sub(0.5).mul(smoothstep(0.12, 0.03, wide)).mul(0.17).add(1)).mul(broad.r.mul(0.3).add(0.85)).mul(grain.sub(1).mul(0.25).add(1)).mul(gap.mul(-0.4).add(1)).mul(cut.mul(-0.6).add(1)).toVar();
  const wet = side.add(middle.r.sub(0.5).mul(0.9)).add(fine.g.sub(0.5).mul(0.2)).toConst(), leaks = smoothstep(0.46, 0.6, broad.b.mul(0.65).add(middle.b.mul(0.35))).toConst();
  // A stain is darkest at its middle, and lime stays where its rim was.
  color.mulAssign(mix(vec3(1), vec3(0.6, 0.53, 0.43), smoothstep(0.5, 0.05, wet).mul(leaks))); color.addAssign(vec3(0.13).mul(smoothstep(0.08, 0, wet.sub(0.52).abs())).mul(leaks));
  const rust = smoothstep(0.17, 0.02, side.add(fine.r.sub(0.5).mul(0.22))).mul(smoothstep(0.55, 0.66, middle.g.mul(0.6).add(fine.b.mul(0.4)))).mul(smoothstep(0.3, 0.7, leaks.add(0.25)));
  return mix(color, vec3(0.19, 0.092, 0.04), rust.mul(0.8));
};
