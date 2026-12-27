import { surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';

const { float, floor, mix, smoothstep, vec2, vec3, vec4 } = tsl;
const hash = (v: Node): Node => v.dot(vec2(127.1, 311.7)).sin().mul(43758.5453).fract();

/**
 * A flat roof as it is built here: felt in sheets a metre wide, lapped and tarred, with gravel thrown over it. Wind scours the gravel off in places, and water
 * stands in the hollows for days and leaves a pale rim of silt. `at`: metres on the roof. `stones`: the picture of gravel there. `wide`: metres in one pixel.
 * Colour, and in the last number the share of gravel behind the point and a hundred times the water before it.
 */
export const roofing = (at: Node, stones: Node, wide: Node, grain: Node): Node => {
  const broad = surfaceNoise(at.mul(0.017)).toConst(), middle = surfaceNoise(at.mul(0.083).add(0.31)).toConst(), fine = surfaceNoise(at.mul(0.9).add(0.7)).toConst();
  // Sheets are laid beside one another, each begun at another place.
  const sheet = floor(at.x).toConst(), along = at.y.div(7.5).add(hash(vec2(sheet, 3))).toConst(), tone = hash(vec2(sheet, along.floor())).toConst();
  const seam = at.x.sub(sheet).toConst(), end = along.fract().mul(7.5).toConst(), line = float(0.014), blur = wide.max(0.004).toConst();
  const tar = smoothstep(line.add(blur), line, seam.min(end)).mul(line.mul(2.2).div(line.add(blur)).min(1)).toConst(), lap = smoothstep(0.11, 0.09, seam).mul(0.12);
  const felt = vec3(0.158, 0.154, 0.145).mul(tone.mul(0.26).add(0.87)).mul(fine.r.mul(0.5).add(0.75)).mul(grain.mul(0.3).add(0.85)).mul(lap.add(1)).mul(tar.mul(-0.72).add(1)).toConst();
  const heap = broad.r.mul(0.62).add(middle.g.mul(0.3)).add(fine.b.mul(0.08)).add(0.03).toConst(), lies = smoothstep(0.41, 0.49, heap.add(stones.a.sub(0.5).mul(0.12))).toConst();
  const pebble = stones.rgb.dot(vec3(0.3, 0.55, 0.15)).div(0.35).toConst(), gravel = vec3(0.225, 0.215, 0.196).mul(mix(pebble, pebble.mul(pebble), 0.6)).mul(middle.r.mul(0.5).add(0.75)).mul(fine.g.mul(0.24).add(0.88));
  // The broad blotches only: with finer ones a puddle has the outline of an ink spot. `deep` is nought at its rim.
  const deep = surfaceNoise(at.mul(0.021).add(0.47)).r.sub(0.46).add(fine.r.sub(0.5).mul(0.008)).toConst(), water = smoothstep(0, 0.016, deep.sub(lies.mul(stones.a.sub(0.5)).mul(0.012))).toConst(), damp = smoothstep(-0.07, 0, deep).toConst(), silt = smoothstep(-0.045, -0.006, deep).mul(smoothstep(0.016, 0, deep)).toConst();
  const dry = mix(felt, gravel, lies).mul(damp.mul(-0.3).add(1)).toConst();
  const color = mix(mix(dry, vec3(0.2, 0.18, 0.15), silt.mul(0.35)), dry.mul(vec3(0.6, 0.6, 0.59)), water);
  return vec4(color, water.mul(100).round().add(lies.mul(water.oneMinus()).mul(0.98)));
};
