"""Vector footprints for the near surface mask, and linework in survey metres."""
import numpy as np
import shapely as sh
from scipy import ndimage as nd


def finish(out, marks, roads, water, ground):
    shapes=[]
    for poly, mat in marks:
        if mat not in (8,9,10,11): continue
        for piece in sh.get_parts(poly.simplify(.024)):
            if not isinstance(piece,sh.Polygon) or piece.is_empty: continue
            rings=[piece.exterior,*piece.interiors]
            record=[mat, *piece.bounds, len(rings)]
            for ring in rings:
                record.append(len(ring.coords)-1)
                record.extend(np.asarray(ring.coords)[:-1].ravel())
            shapes.extend(record)
    # Prefer the gravel bed to the underlying terrain paint at shore level.
    for body in water['polygons']:
        poly=sh.Polygon(body['polygon'][0],body['polygon'][1:])
        shapes.extend([14,*poly.bounds,len(body['polygon'])])
        for ring in body['polygon']:
            shapes.append(len(ring))
            shapes.extend(np.asarray(ring).ravel())
    np.asarray(shapes,'<f4').tofile(out/'edges.bin')

    wear=[]
    for road in roads:
        if road['bridge'] or road['tunnel'] or road['mat']!=8 or road['class']=='service': continue
        l,w,n=road['line'].simplify(.17),road['half'],max(1,road['lanes'])
        if l.length<9: continue
        for k in range(n):
            center=((2*k+1)/n-1)*(w-.42)
            for offset in (-.78,.78):
                path=l.offset_curve(center+offset,quad_segs=2)
                for part in sh.get_parts(path):
                    c=np.asarray(part.segmentize(24).coords)
                    for a,b in zip(c,c[1:]): wear.extend([*a,*b,.38,5])
    np.asarray(wear,'<f4').tofile(out/'polish.bin')
    # Ponding is concentrated in closed depressions and the toes of slopes.
    curvature=nd.gaussian_filter(ground,1.6)-ground
    slope=np.hypot(*np.gradient(ground,2))
    lows=np.clip((curvature+.006)/.047,0,1)*np.clip(1-slope/.095,0,1)
    np.rint(lows*255).astype('u1').tofile(out/'lows.bin')
