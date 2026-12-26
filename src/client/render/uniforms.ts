import * as THREE from 'three/webgpu';
import { tsl, type Node } from './tsl.ts';

const { uniform, renderGroup } = tsl;
const make = (value: unknown): Node => uniform(value).setGroup(renderGroup);
const v2 = () => make(new THREE.Vector2());
const v3 = () => make(new THREE.Vector3());
const v4 = () => make(new THREE.Vector4());
const m4 = () => make(new THREE.Matrix4());

/** Values every shader may read. Written once per frame before anything is drawn. */
export const frame = {
  time: make(0), timePrevious: make(0), index: make(0),
  /** Share of each internal texture that holds the picture, for dynamic resolution. */
  scale: v2(), size: v2(), outputSize: v2(),
  exposure: make(1),
  cameraPosition: v3(), cameraWorld: m4(), viewProjection: m4(), previousViewProjection: m4(), view: m4(),
  /** Projection terms: x scale, y scale, x offset, y offset. */
  lens: v4(),
  /** Turns a stored depth into metres: distance = z / (depth * x + y). */
  depth: v3(),
  jitter: v2(),
};

export const environment = {
  time: frame.time, timePrevious: frame.timePrevious,
  /** The surface of the water while the lens is under it, else far below everything. What lies deeper is not wet with rain. */
  bed: make(-1e4),
  wetness: make(0), snow: make(0), rain: make(0), snowfall: make(0), wind: v3(),
  /** The light that casts shadows: the sun by day, the moon at night. */
  sunDirection: v3(), sunColor: v3(),
  /** Where the real sun and moon are, for drawing them. */
  solarDirection: v3(), solarColor: v3(), moonDirection: v3(), moonColor: v3(), moonPhase: v3(),
  /** Extra blur of the key light's shadows in metres. Under cloud the light comes from a wide part of the sky. */
  blur: make(0),
  /** Things thinner than cloth fade between these distances from the lens. */
  lens: v2(),
  /** 1 while the camera is under a roof, and how much dust hangs in the air of rooms. */
  indoor: make(0), roomAir: make(0.001),
  /** How much darker the world outside is shown while the camera stands in a lit room before dawn. 1 otherwise. */
  outdoors: make(1),
  /** What the sky gives to walls and ground, against what it looks like itself. More than 1 before sunrise: film shows such a morning blue, not black. */
  dawn: make(new THREE.Vector3(1, 1, 1)),
  /** Soft light beside the lens, as a share of what the exposure expects. */
  fill: make(0.65),
  /** How much stronger that light is on people and other things that move. */
  body: make(1),
  /** How much more the mist shows of the lamps in it. */
  halo: make(1),
  /** What ordinary ground sends back in the open, and the same without the sun on it. */
  groundRadiance: v3(), groundShade: v3(),
  /** 1 when a low sun makes the picture: light from all around steps back, so that everything has a bright and a dark side. */
  drama: make(0),
  /** Strength of the light a low sun sends back from everything that stands upright. */
  bounce: make(2.3),
  /** Lightning: colour and strength in lux, and where the last stroke stands with a number that shapes it. */
  flash: v4(), bolt: v4(),
  fogDensity: make(0), fogHeight: make(100), fogBase: make(0), fogColor: v3(), fogSky: make(1), hazeDensity: make(0),
  /** Mist that lies on the ground like water: thickness per metre, the height of its surface above the sea, how soft that surface is, and how much lower the denser part begins. */
  mist: v4(),
};

/** Sky light on a surface, as second order spherical harmonics. */
export const skyLight: Node[] = Array.from({ length: 9 }, () => v3());
