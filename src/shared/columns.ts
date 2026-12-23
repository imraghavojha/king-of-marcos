/** Group like bytes before compression. A column holds the XOR against
 * the preceding record. A short leading header is copied unchanged. */
export function columns(buffer: ArrayBuffer, stride: 4 | 32, decode: boolean) {
  if (stride !== 4 && stride !== 32) throw Error('Unknown column width');
  const input = new Uint8Array(buffer), output = new Uint8Array(input.length);
  const head = input.length % stride;
  output.set(input.subarray(0,head));
  let p = head;
  for (let i=0; i<stride; i++) {
    let last = 0;
    for (let j=head+i; j<input.length; j+=stride) {
      if (decode) output[j] = last ^= input[p++];
      else { output[p++] = last ^ input[j]; last = input[j]; }
    }
  }
  return output.buffer;
}
