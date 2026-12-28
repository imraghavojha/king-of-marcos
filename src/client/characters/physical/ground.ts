// What a body can touch. The game, the course and the tests each give their own.

/** Something solid within reach. A box, upright, turned by `yaw`; it may move. */
export interface Thing {
  kind: 'wall' | 'rail' | 'car' | 'man';
  x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; vx: number; vz: number;
  /** A horse: a wall as long as it is, that walks. Whoever falls beside it does not fall against it. */ horse?: boolean;
}
export interface Ground {
  /** Whose turn it is: Body.who. */ who?: number;
  /** Height of the floor at a place, not higher than `max`. */
  floor(x: number, z: number, max: number): number;
  /** The solid floor without other bodies, for a long dropped weapon. */
  bare?: Pick<Ground, 'floor'>;
  /** 1 is asphalt, 0.35 mud, 0.12 ice. */
  grip(x: number, z: number): number;
  /** Speed of the floor under a place, into `out`. False where nothing moves. */
  drift?(x: number, y: number, z: number, out: Float32Array): boolean;
  /** Fills `out` with the nearest things within `r` metres and returns how many. */
  near(x: number, y: number, z: number, r: number, out: Thing[]): number;
}
export const newThing = (): Thing => ({ kind: 'wall', x: 0, y: 0, z: 0, hx: 0, hy: 0, hz: 0, yaw: 0, vx: 0, vz: 0 });

const at = { x: 0, y: 0, z: 0, d: 0, nx: 0, ny: 0, nz: 0 };
/** The place on a thing nearest to a point, with the way out of it. Borrowed: read it before the next call. */
export function closest(t: Thing, x: number, y: number, z: number) {
  const c = Math.cos(t.yaw), s = Math.sin(t.yaw), dx = x - t.x, dz = z - t.z, u = dx * c - dz * s, w = dx * s + dz * c, v = y - t.y;
  let a = Math.max(-t.hx, Math.min(t.hx, u)), b = Math.max(-t.hy, Math.min(t.hy, v)), e = Math.max(-t.hz, Math.min(t.hz, w)), nu = u - a, nv = v - b, nw = w - e;
  let d = Math.sqrt(nu * nu + nv * nv + nw * nw);
  if (d < 1e-5) {
    // Inside: out by the nearest side, never by the top.
    const ox = t.hx - Math.abs(u), oz = t.hz - Math.abs(w);
    if (ox < oz) { nu = Math.sign(u) || 1; nv = nw = 0; a = nu * t.hx; d = -ox; } else { nw = Math.sign(w) || 1; nu = nv = 0; e = nw * t.hz; d = -oz; }
  } else { nu /= d; nv /= d; nw /= d; }
  at.x = t.x + a * c + e * s; at.y = t.y + b; at.z = t.z - a * s + e * c; at.d = d; at.nx = nu * c + nw * s; at.ny = nv; at.nz = -nu * s + nw * c;
  return at;
}
