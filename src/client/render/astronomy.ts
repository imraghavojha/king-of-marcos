import type { Vec3 } from '../../shared/types.ts';

const LATITUDE = 29.8893 * Math.PI / 180;
const LONGITUDE = -97.9389;
const RAD = Math.PI / 180;

/** World axes: x east, y up, z south. */
function toWorld(declination: number, hourAngle: number): Vec3 {
  const cosD = Math.cos(declination), sinD = Math.sin(declination);
  const east = -cosD * Math.sin(hourAngle);
  const north = Math.cos(LATITUDE) * sinD - Math.sin(LATITUDE) * cosD * Math.cos(hourAngle);
  const up = Math.sin(LATITUDE) * sinD + Math.cos(LATITUDE) * cosD * Math.cos(hourAngle);
  return [east, up, -north];
}

/** `hour` is local solar time, so the sun is due south at 12. */
export function sunDirection(day: number, hour: number): Vec3 {
  const declination = -23.44 * RAD * Math.cos((2 * Math.PI * (day + 10)) / 365);
  return toWorld(declination, (hour - 12) * 15 * RAD);
}

/** Days since 2000-01-01 12:00 UT. The break runs from December 2026 into January 2027. */
export function julianDays(day: number, hour: number): number {
  const start = Date.UTC(day > 200 ? 2026 : 2027, 0, 1) / 86_400_000 - 10957.5;
  return start + (day - 1) + (hour - LONGITUDE / 15) / 24;
}

export interface Moon { direction: Vec3; /** 0 new to 1 full. */ lit: number }

/** Good to about half a degree, which is one moon width. */
export function moon(day: number, hour: number): Moon {
  const d = julianDays(day, hour);
  const anomaly = (134.963 + 13.064993 * d) * RAD;
  const longitude = (218.316 + 13.176396 * d + 6.289 * Math.sin(anomaly)) * RAD;
  const latitude = 5.128 * Math.sin((93.272 + 13.22935 * d) * RAD) * RAD;
  const tilt = 23.439 * RAD;
  const x = Math.cos(latitude) * Math.cos(longitude);
  const y = Math.cos(tilt) * Math.cos(latitude) * Math.sin(longitude) - Math.sin(tilt) * Math.sin(latitude);
  const z = Math.sin(tilt) * Math.cos(latitude) * Math.sin(longitude) + Math.cos(tilt) * Math.sin(latitude);
  const direction = toWorld(Math.asin(z), siderealTime(day, hour) - Math.atan2(y, x));
  const sun = sunDirection(day, hour);
  const cos = direction[0] * sun[0] + direction[1] * sun[1] + direction[2] * sun[2];
  return { direction, lit: (1 - cos) / 2 };
}

/** Local sidereal time in radians: how far the stars have turned. */
export function siderealTime(day: number, hour: number): number {
  return ((280.46061837 + 360.98564736629 * julianDays(day, hour) + LONGITUDE) % 360) * RAD;
}

/** Sky position of a star from right ascension in hours and declination in degrees. */
export function starDirection(ascension: number, declination: number, sidereal: number): Vec3 {
  return toWorld(declination * RAD, sidereal - ascension * 15 * RAD);
}

// ---- Light through the atmosphere, matching the shader in sky.ts ------------------------------------------------

export const AIR = {
  ground: 6360, top: 6460,
  rayleigh: [5.802e-3, 13.558e-3, 33.1e-3] as Vec3, rayleighHeight: 8,
  mieScatter: 3.996e-3, mieExtinct: 4.44e-3, mieHeight: 1.2,
  ozone: [0.65e-3, 1.881e-3, 0.085e-3] as Vec3,
};
/** Illuminance outside the atmosphere, in lux. */
export const SUN_LUX = 128_000;
export const FULL_MOON_LUX = 0.32;

export function transmittance(sine: number, haze: number): Vec3 {
  const r0 = AIR.ground + 0.2;
  const b = r0 * sine;
  const under = b * b - r0 * r0 + AIR.ground * AIR.ground;
  if (sine < 0 && under > 0) return [0, 0, 0];
  const far = -b + Math.sqrt(b * b - r0 * r0 + AIR.top * AIR.top);
  const depth = [0, 0, 0];
  const steps = 40;
  let previous = 0;
  for (let i = 1; i <= steps; i++) {
    const t = far * (i / steps) ** 2;
    const mid = (t + previous) / 2, dt = t - previous;
    previous = t;
    const height = Math.sqrt(r0 * r0 + mid * mid + 2 * b * mid) - AIR.ground;
    const air = Math.exp(-height / AIR.rayleighHeight), dust = Math.exp(-height / AIR.mieHeight) * haze;
    const ozone = Math.max(0, 1 - Math.abs(height - 25) / 15);
    for (let c = 0; c < 3; c++) depth[c] += (AIR.rayleigh[c] * air + AIR.mieExtinct * dust + AIR.ozone[c] * ozone) * dt;
  }
  return depth.map((value) => Math.exp(-value)) as Vec3;
}
