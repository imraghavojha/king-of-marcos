// How well words can be read on what lies under them, from two pictures of one page: the colour of the letters against the middle of their box, and against the worst tenth of what touches them. W3C's measure.
export async function contrast(page, queries) {
  const places = await page.evaluate((queries) => queries.map((q) => {
    const n = [...document.querySelectorAll(q)].filter((e) => e.getClientRects().length && e.textContent.trim()).at(-1); if (!n) return { q };
    const range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect(), s = getComputedStyle(n), px = parseFloat(s.fontSize) * (n.currentCSSZoom ?? 1);
    return { q, x: r.left, y: r.top, width: r.width, height: r.height, colour: s.color, px, bold: Number(s.fontWeight) >= 600 };
  }), queries);
  // Once with the letters and once without them, but with the dark round them: the difference says where a letter is, the second one what lies under and beside it.
  const full = (await page.screenshot()).toString('base64'); const style = await page.addStyleTag({ content: '.hud *, #ui > .line, #ui > .line * { -webkit-text-fill-color: transparent !important; transition: none !important; }' });
  const bare = (await page.screenshot()).toString('base64'); await style.evaluate((n) => n.remove());
  const found = await page.evaluate(async ([full, bare, places]) => {
    const pixels = async (b) => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
    const a = await pixels(full), b = await pixels(bare), W = a.width, line = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), lum = (d, i) => 0.2126 * line(d[i]) + 0.7152 * line(d[i + 1]) + 0.0722 * line(d[i + 2]);
    return places.map((p) => {
      if (!p.width) return p;
      const box = [], edge = [], x0 = Math.max(2, Math.floor(p.x)), x1 = Math.min(W - 3, Math.ceil(p.x + p.width)), y0 = Math.max(2, Math.floor(p.y)), y1 = Math.min(a.height - 3, Math.ceil(p.y + p.height)), ink = (x, y) => { const i = (y * W + x) * 4; return Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 90; };
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const l = lum(b.data, (y * W + x) * 4); box.push(l); if (!ink(x, y) && (ink(x - 2, y) || ink(x + 2, y) || ink(x, y - 2) || ink(x, y + 2))) edge.push(l); }
      box.sort((p, q) => p - q); edge.sort((p, q) => p - q);
      const [r, g, bl] = p.colour.match(/[\d.]+/g).map(Number), own = lum([r, g, bl], 0), against = (l) => +((Math.max(own, l) + 0.05) / (Math.min(own, l) + 0.05)).toFixed(1);
      return { ...p, box: against(box[box.length >> 1]), edge: edge.length ? against(edge[Math.floor(edge.length * 0.9)]) : 0 };
    });
  }, [full, bare, places]);
  return found;
}
