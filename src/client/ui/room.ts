// Where a sign may stand. Words of their own place (what is said, the goal, the count, his health, his friends) never move, and whatever is drawn at a place in
// the world goes above them when it would lie on them. One rule for the key, the small marks, the way and the names.

export type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;
/** So long the slowest of them takes to fade (style.css, the goal): until then it can be read, and has its room. */
const GAP = 4, FADES = 500;

/** Above every box it would touch, and above the next one if that is where it lands. */
export function above(x: number, y: number, left: number, right: number, up: number, down: number, boxes: readonly Box[]): [number, number] {
  for (let turn = 0; turn < boxes.length; turn++) {
    const on = boxes.find((b) => x + right > b.left && x - left < b.right && y + down > b.top && y - up < b.bottom);
    if (!on) break;
    y = on.top - down - GAP;
  }
  return [x, y];
}

/** What is written now, measured anew only when it has changed: asking a page for its measures in every picture makes it work them out in every picture. */
export function room(written: readonly (readonly [HTMLElement, () => boolean])[]) {
  let was = '', boxes: Box[] = [], looked = 0;
  const seen = written.map(() => -Infinity);
  return {
    clear(x: number, y: number, left: number, right: number, up: number, down: number): [number, number] {
      const now = performance.now();
      if (now - looked > 50) {
        looked = now;
        const shows = written.map(([, is], i) => { if (is()) seen[i] = now; return now - seen[i] < FADES; });
        const is = `${innerWidth} ${innerHeight} ${written.map(([n], i) => (shows[i] ? n.textContent : '-')).join('|')}`;
        if (is !== was) { was = is; boxes = written.filter((_, i) => shows[i]).map(([n]) => n.getBoundingClientRect()).filter((b) => b.width > 0); }
      }
      return above(x, y, left, right, up, down, boxes);
    },
  };
}
