// Turns the open-licence sign faces in ../square-fonts into flat triangles for mini.py. Run once: node tools/city/heroes/arba/glyphs.mjs
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ShapePath, ShapeUtils } from 'three';
const here = fileURLToPath(new URL('./', import.meta.url)), out = {};
const want = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 !?.,:;=+-/&()\'"^#%\u2212\u222b\u00b2\u2013';
for (const file of ['BebasNeue-Regular.ttf', 'OldStandard-Bold.ttf']) {
  const { glyphs, em } = JSON.parse(execFileSync('python3', ['-c', `
import json,sys
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
class P(BasePen):
    def _moveTo(s,p): s.c.append(['m',*p])
    def _lineTo(s,p): s.c.append(['l',*p])
    def _qCurveToOne(s,c,p): s.c.append(['q',*c,*p])
    def _curveToOne(s,c,d,p): s.c.append(['b',*c,*d,*p])
f=TTFont(sys.argv[1]); g=f.getGlyphSet(); o={}
for i,n in f.getBestCmap().items():
    if chr(i) in sys.argv[2]:
        p=P(g); p.c=[]; g[n].draw(p); o[chr(i)]=dict(w=g[n].width,c=p.c)
print(json.dumps(dict(glyphs=o,em=f['head'].unitsPerEm)))`, `${here}../square-fonts/${file}`, want], { maxBuffer: 1e8 }));
  for (const [ch, g] of Object.entries(glyphs)) {
    if (out[ch]) continue;
    const path = new ShapePath();
    for (const [op, ...n] of g.c) { const v = n.map((q) => q / em); if (op === 'm') path.moveTo(...v); else if (op === 'l') path.lineTo(...v); else if (op === 'q') path.quadraticCurveTo(...v); else path.bezierCurveTo(...v); }
    const t = [];
    // Fonts wind either way, so take whichever reading gives the ink and not the counters.
    const shapes = path.toShapes(file.startsWith('Old'));
    for (const s of shapes) {
      const { shape, holes } = s.extractPoints(3);
      // Outlines come closed. A repeated last point leaves a sliver across the counter of an O.
      for (const ring of [shape, ...holes]) while (ring.length > 3 && ring[0].distanceTo(ring[ring.length - 1]) < 1e-5) ring.pop();
      if (ShapeUtils.isClockWise(shape)) shape.reverse();
      for (const h of holes) if (!ShapeUtils.isClockWise(h)) h.reverse();
      const all = [...shape, ...holes.flat()];
      for (const f of ShapeUtils.triangulateShape(shape, holes)) t.push(f.map((i) => [+all[i].x.toFixed(4), +all[i].y.toFixed(4)]));
    }
    out[ch] = { w: +(g.w / em).toFixed(4), t };
  }
}
out['\u02e3'] = { w: out.x.w * 0.6, t: out.x.t.map((f) => f.map(([x, y]) => [x * 0.55, y * 0.55 + 0.38])) };
writeFileSync(`${here}glyphs.json`, JSON.stringify(out));
const missing = [...want].filter((c) => !out[c]);
console.log(Object.keys(out).length, 'glyphs, missing', missing.join(' ') || 'none', 'O', out.O.t.length, 'triangles');
