// Lossless byte shuffle for the ground file before gzip. Keep the header
// and the variable-length water, cover and span tables in their original form.
export function heightPacking(data: ArrayBuffer, decode: boolean) {
  const h = new Int32Array(data, 0, 16);
  if (h[0] !== 0x31444d53 || h[1] !== data.byteLength || !h[14]) throw Error('Unknown packed terrain format');
  const raw = new Uint8Array(data), out = raw.slice();
  const fine = h[4] * h[5], skirt = h[9] * h[10], n = fine + skirt;
  const samples = new Int16Array(decode ? out.buffer : data, 64, n);
  const bytes = decode ? raw : out;
  let last = 0;
  for (let i = 0; i < n; i++) {
    if (decode) {
      const code = bytes[64+i] | bytes[64+n+i] << 8;
      samples[i] = last + ((code >>> 1) ^ -(code & 1));
    } else {
      const diff = ((samples[i] - last) << 16) >> 16;
      const code = (diff << 1) ^ (diff >> 31);
      bytes[64+i] = code;
      bytes[64+n+i] = code >>> 8;
    }
    last = samples[i];
  }
  const solids = ((64 + n*2 + h[14]*4 + fine + 3) & ~3) + h[12]*4 + Math.ceil(h[13]/2)*4;
  const words = new Uint32Array(decode ? out.buffer : data, solids), count = words.length;
  for (let i = 0; i < count; i++) {
    const previous = i < 16 ? 0 : words[i-16];
    if (decode) {
      const v = bytes[solids+i] | bytes[solids+i+count]<<8 | bytes[solids+i+2*count]<<16 | bytes[solids+i+3*count]<<24;
      words[i] = v ^ previous;
    } else {
      const v = words[i] ^ previous;
      for (let k = 0; k < 4; k++) bytes[solids+i+k*count] = v >>> (8*k);
    }
  }
  return out.buffer;
}
