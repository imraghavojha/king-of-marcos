/**
 * A clock that only runs when it is told to. Everything that asks for the time or sets a timer gets this one, so an evening of play
 * takes as long as the arithmetic does, and the same evening can be played again.
 */
export class Time {
  now = 1000;
  private heap: { at: number; n: number; id: number; run: () => void }[] = [];
  private dead = new Set<number>();
  private count = 0;
  private real = { now: performance.now, setTimeout, clearTimeout, setInterval, clearInterval, WebSocket: globalThis.WebSocket };

  at(when: number, run: () => void): number {
    const id = ++this.count, { heap } = this, item = { at: Math.max(when, this.now), n: id, id, run };
    let i = heap.push(item) - 1;
    for (; i > 0; ) { const up = (i - 1) >> 1; if (!before(item, heap[up])) break; heap[i] = heap[up]; i = up; }
    heap[i] = item;
    return id;
  }
  every(ms: number, run: () => void): number {
    const id = ++this.count;
    const again = () => { if (this.dead.delete(id)) return; run(); this.at(this.now + ms, again); };
    this.at(this.now + ms, again);
    return id;
  }
  /** Runs everything that is due until then. */
  to(end: number) {
    while (this.heap.length && this.heap[0].at <= end) {
      const next = this.pop();
      this.now = next.at;
      if (!this.dead.delete(next.id)) next.run();
    }
    this.now = end;
  }
  install(socket: unknown) {
    performance.now = () => this.now;
    Object.assign(globalThis, {
      setTimeout: (run: () => void, ms = 0) => this.at(this.now + ms, run), clearTimeout: (id?: number) => { if (id) this.dead.add(id); },
      setInterval: (run: () => void, ms = 0) => this.every(Math.max(1, ms), run), clearInterval: (id?: number) => { if (id) this.dead.add(id); }, WebSocket: socket,
    });
  }
  restore() { const { now, ...rest } = this.real; performance.now = now; Object.assign(globalThis, rest); }
  /** Lets real work such as reading files finish while this clock stands still. */
  async wait(until: () => boolean, ms = 60_000) {
    const { now, setTimeout: later } = this.real, from = now.call(performance);
    while (!until()) { if (now.call(performance) - from > ms) throw new Error('waited too long'); await new Promise((r) => later(r, 1)); }
  }
  private pop() {
    const { heap } = this, top = heap[0], last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (;;) {
        let k = 2 * i + 1;
        if (k >= heap.length) break;
        if (k + 1 < heap.length && before(heap[k + 1], heap[k])) k++;
        if (!before(heap[k], last)) break;
        heap[i] = heap[k]; i = k;
      }
      heap[i] = last;
    }
    return top;
  }
}
const before = (a: { at: number; n: number }, b: { at: number; n: number }) => a.at < b.at || (a.at === b.at && a.n < b.n);
