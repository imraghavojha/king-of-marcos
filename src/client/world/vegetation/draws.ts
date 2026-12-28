/** Bark and leaves share instance rows, but some plants only have one of the two.
 * WebGPU advances firstInstance by summing instance counts. A single zero-index
 * draw skips any gap before the next real draw, including the camera's offset. */
export class PlantDraws {
  readonly starts: Int32Array;
  readonly counts: Int32Array;
  readonly sizes: Int32Array;
  length = 0;
  private next = 0;

  constructor(buckets: number) {
    // Each gap consumes at least one omitted bucket, except the camera offset.
    this.starts = new Int32Array(buckets + 1);
    this.counts = new Int32Array(buckets + 1);
    this.sizes = new Int32Array(buckets + 1);
  }

  reset(): void { this.length = this.next = 0; }

  add(first: number, size: number, start: number, count: number): void {
    if (!count) return;
    if (first > this.next) {
      const gap = this.length++;
      this.starts[gap] = this.counts[gap] = 0;
      this.sizes[gap] = first - this.next;
    }
    const i = this.length++;
    this.starts[i] = start;
    this.counts[i] = count;
    this.sizes[i] = size;
    this.next = first + size;
  }
}
