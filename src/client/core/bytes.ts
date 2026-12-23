/** Retire large, exclusively owned scratch buffers before the next GC. */
export function releaseBytes(bytes?: ArrayBufferLike) {
  if (bytes instanceof ArrayBuffer && bytes.byteLength >= 65536) {
    (bytes as ArrayBuffer & { transfer?(size: number): ArrayBuffer }).transfer?.(0);
  }
}

// Large upgrades can complete together on a fast connection. Give each
// its own display frame, and leave queued upgrades alone in a hidden tab.
let previous = Promise.resolve();
export function nextUpload() {
  return previous = previous.then(() => new Promise<void>(resolve => {
    requestAnimationFrame(() => resolve());
  }));
}
