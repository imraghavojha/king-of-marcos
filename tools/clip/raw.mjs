// Reads what probe.js wrote. Records come in the order in which they happened.
import { closeSync, openSync, readSync, statSync } from 'node:fs';
const TYPES = { Float32Array, Uint32Array, Uint16Array, Uint8Array, Float64Array, Int32Array };
export function* records(file) {
  const fd = openSync(file, 'r'), size = statSync(file).size; let at = 0; const head = Buffer.alloc(8);
  try { while (at + 8 <= size) {
    readSync(fd, head, 0, 8, at); const h = head.readUInt32LE(0), n = head.readUInt32LE(4), padded = h + ((4 - (h % 4)) % 4), body = new ArrayBuffer(padded + n); if (at + 8 + padded + n > size) return; readSync(fd, new Uint8Array(body), 0, padded + n, at + 8); at += 8 + padded + n;
    const meta = JSON.parse(Buffer.from(body, 0, h).toString()); let from = padded;
    for (const [name, type, length] of meta.arrays) { const T = TYPES[type], bytes = length * T.BYTES_PER_ELEMENT; meta[name] = from % T.BYTES_PER_ELEMENT ? new T(body.slice(from, from + bytes)) : new T(body, from, length); from += bytes + ((4 - (bytes % 4)) % 4); }
    yield meta;
  } } finally { closeSync(fd); }
}
