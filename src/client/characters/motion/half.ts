// Two numbers in one word as half floats, the way three.js cuts them off, but straight from their bits and without its checks and tables:
// a command of the army holds more than thirty of them. motion.test.ts holds it against three.js.
const number = new Float32Array(1), bits = new Uint32Array(number.buffer);
/** The half float for a number given as the bits of a 32-bit float. More than 65504 stays 65504. */
export const half = (b: number): number => {
  const e = b & 0x7fffffff, sign = (b >>> 16) & 0x8000;
  if (e >= 0x477fe000) return sign | 0x7bff;
  if (e >= 0x38800000) return sign | ((e - 0x38000000) >>> 13);
  // Below 0.00006 there is no leading one any more, and below 0.00000006 nothing.
  return e < 0x33800000 ? sign : sign | (((e & 0x7fffff) | 0x800000) >>> (126 - (e >>> 23)));
};
export const half2 = (a: number, b: number): number => { number[0] = a; const low = half(bits[0]); number[0] = b; return (low | (half(bits[0]) << 16)) >>> 0; };
