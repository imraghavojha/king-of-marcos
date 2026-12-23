"""Outline the two OFL sign faces already in square-fonts for three's Font."""
import json
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen

class Pen(BasePen):
    def _moveTo(self,p): self.code.extend(['m',*p])
    def _lineTo(self,p): self.code.extend(['l',*p])
    def _qCurveToOne(self,c,p): self.code.extend(['q',*p,*c])
    def _curveToOne(self,c,d,p): self.code.extend(['b',*p,*c,*d])

face=TTFont(sys.argv[1])
glyphs=face.getGlyphSet()
out={}
for i,name in face.getBestCmap().items():
    if not 32<=i<=126: continue
    pen=Pen(glyphs)
    pen.code=[]
    glyphs[name].draw(pen)
    out[chr(i)]={'ha':glyphs[name].width,'o':' '.join(map(str,pen.code))}
print(json.dumps(dict(glyphs=out,resolution=face['head'].unitsPerEm,boundingBox=dict(yMin=-200,yMax=850),underlineThickness=0)))
