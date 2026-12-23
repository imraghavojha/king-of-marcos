import * as THREE from 'three/webgpu';

const c = new THREE.Color();
/** sRGB hex to the linear colour the shader wants. */
export const linear = (hex: number): [number, number, number] => { c.setHex(hex); return [c.r, c.g, c.b]; };
export const random = (seed: number): (() => number) => { let s = (seed * 2654435761 + 1) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** paint, second colour, metallic, sun fade, rust */
export type Finish = [number, number, number, number, number];
/** The colours each drivable model comes in. The first is the one a mission's only truck or car gets. */
export const HERO_PAINT: Record<string, Finish[]> = {
  pickup: [[0x7d1f1b, 0xcfc4a8, 0, 0.75, 0.31], [0x274a63, 0xd3cdbb, 0, 0.6, 0.3], [0x6b5a3c, 0xc9b995, 0.2, 0.7, 0.5], [0x34463a, 0xc7c2b2, 0, 0.55, 0.35], [0xc9c5b8, 0x5d4632, 0, 0.5, 0.4]],
  sedan: [[0x27405f, 0x27405f, 0.55, 0.5, 0.12], [0x9b9a94, 0x9b9a94, 0.8, 0.35, 0.08], [0x4b2226, 0x4b2226, 0.5, 0.6, 0.15], [0x3a4a3c, 0x3a4a3c, 0.6, 0.5, 0.18]],
  suburban: [[0x4d4a45, 0x37342f, 0.7, 0.35, 0.1], [0xd2d0c9, 0x8f887a, 0.1, 0.25, 0.08], [0x1f2a3a, 0x77736a, 0.5, 0.4, 0.1], [0x5b2023, 0x8d8371, 0.4, 0.45, 0.14]],
  golfCart: [[0xe2dfd4, 0x5a1a1c, 0, 0.25, 0]], dirtBike: [[0xb3331b, 0xe5e2d8, 0, 0.3, 0.05]], bus: [[0xe3e1da, 0x5a1518, 0, 0.2, 0.05]], glassBoat: [[0xe4e2d8, 0x2b6076, 0, 0.35, 0.08]],
};
