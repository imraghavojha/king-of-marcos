// Browsers and Node round sin, cos and atan differently in the last bit, and a battle turns that bit into another battle within seconds.
// These versions use only operations that every machine rounds the same way. The formulas are the well-known ones from FreeBSD's msun
// (Copyright 1993 Sun Microsystems, free to use, copy, modify and distribute with this notice).
const INV_PIO2 = 6.36619772367581382433e-1, PIO2_1 = 1.57079632673412561417, PIO2_1T = 6.07710050650619224932e-11;

function sine(x: number, y: number) {
  const z = x * x, v = z * x, r = 8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10)));
  return x - (z * (0.5 * y - v * r) - y - v * -1.66666666666666324348e-1);
}
function cosine(x: number, y: number) {
  const z = x * x, r = z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 + z * -1.13596475577881948265e-11)))));
  const h = 0.5 * z, w = 1 - h;
  return w + (1 - w - h + (z * r - x * y));
}
function turn(x: number, quarter: number) {
  if (!Number.isFinite(x)) return NaN;
  const n = Math.abs(x) < 0.7853981633974483 ? 0 : Math.round(x * INV_PIO2), r = x - n * PIO2_1, w = n * PIO2_1T, a = r - w, b = r - a - w;
  switch ((((n % 4) + 4) % 4 + quarter) & 3) {
    case 0: return sine(a, b);
    case 1: return cosine(a, b);
    case 2: return -sine(a, b);
    default: return -cosine(a, b);
  }
}
const AT = [3.33333333333329318027e-1, -1.99999999998764832476e-1, 1.42857142725034663711e-1, -1.11111104054623557880e-1, 9.09088713343650656196e-2, -7.69187620504482999495e-2, 6.66107313738753120669e-2, -5.83357013379057348645e-2, 4.97687799461593236017e-2, -3.65315727442169155270e-2, 1.62858201153657823623e-2];
const HIGH = [4.63647609000806093515e-1, 7.85398163397448278999e-1, 9.82793723247329054082e-1, 1.57079632679489655800], LOW = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
function atan(x: number): number {
  if (x !== x) return x;
  const sign = x < 0 ? -1 : 1;
  let a = Math.abs(x), k = -1;
  if (a > 7.378697629483821e19) return sign * (HIGH[3] + LOW[3]);
  if (a < 0.4375) { if (a < 7.450580596923828e-9) return x; }
  else if (a < 1.1875) { if (a < 0.6875) { k = 0; a = (2 * a - 1) / (2 + a); } else { k = 1; a = (a - 1) / (a + 1); } }
  else if (a < 2.4375) { k = 2; a = (a - 1.5) / (1 + 1.5 * a); }
  else { k = 3; a = -1 / a; }
  const z = a * a, w = z * z;
  const s = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10]))))) + w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9]))));
  return sign * (k < 0 ? a - a * s : HIGH[k] - (a * s - LOW[k] - a));
}
function atan2(y: number, x: number): number {
  if (x !== x || y !== y) return NaN;
  const back = x < 0 || Object.is(x, -0), below = y < 0 || Object.is(y, -0);
  let a: number;
  if (y === 0) a = 0;
  else if (x === 0) return below ? -Math.PI / 2 : Math.PI / 2;
  else if (!Number.isFinite(x)) a = Number.isFinite(y) ? 0 : Math.PI / 4;
  else if (!Number.isFinite(y)) return below ? -Math.PI / 2 : Math.PI / 2;
  else a = atan(Math.abs(y / x));
  if (back) a = Math.PI - (a - 1.2246467991473531772e-16);
  return below ? -a : a;
}

/** Call once, before a simulation is built, in every place that records or replays. */
export function steadyMath() {
  Math.sin = (x) => turn(x, 0);
  Math.cos = (x) => turn(x, 1);
  Math.atan = atan;
  Math.atan2 = atan2;
}
