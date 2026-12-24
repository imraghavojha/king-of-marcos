"""Nobody lays slabs on a hillside. The survey knows height every two metres only, so a retaining wall two metres high became a slope, and the paving
the aerial shows at its foot and on its top was laid over it like a skate park.

The rule for the whole campus: paving on more than 8 % is a mapped walk or stair, a drive or a car park. Everything else there is a bank: leaves and
shrubs where it is steep, lawn where it is gentle. Between 8 and 12 % the survey cannot tell the edge of a level place from a slope, so paving there
stays within five metres of level paving and goes beyond. Heights stay as they are, so every way through stays open.
"""
import json
from pathlib import Path

import numpy as np
import shapely as sh
from affine import Affine
from rasterio.features import rasterize, shapes
from scipy import ndimage as nd

CAMPUS = (-1300, -520, 420, 480)  # x0, z0, x1, z1
LIMIT, SURE, STEEP, EDGE, CELL, PAVED = 0.08, 0.12, 0.17, 5.0, 0.5, (9, 10, 15)
# Paved in the photographs although the survey shows a slope: the plaza between the student centre and the library, west of its steps.
SEEN = [sh.Polygon([(-486, 51.2), (-478, 50.2), (-470, 48.0), (-462.6, 46.4), (-461.6, 58), (-461.6, 66), (-486, 72)])]


def banks(marks, keep, terrain, step, X, Z, buildings, out):
    """Returns the marks with the banks cut out of their paving and added as soil (0 lawn, 2 leaves), and writes the lists. `keep`: polygons that stay paved."""
    x0, z0, x1, z1 = CAMPUS
    w, h = round((x1 - x0) / CELL), round((z1 - z0) / CELL)
    at = Affine(CELL, 0, x0, 0, CELL, z0)
    frame = sh.box(*CAMPUS)
    paved = np.zeros((h, w), 'u1')
    rasterize(((p, 1 if m in PAVED else 0) for p, m in marks if not p.is_empty and p.intersects(frame)), out=paved, transform=at)
    # The grade over three metres: a kerb of 15 cm does not count.
    j, i = np.mgrid[0:h, 0:w]
    u, v = (x0 + (i + .5) * CELL - X) / step, (z0 + (j + .5) * CELL - Z) / step
    high = nd.map_coordinates(terrain, [v, u], order=1, mode='nearest')
    e = round(1.5 / CELL)
    gz = (np.roll(high, -e, 0) - np.roll(high, e, 0)) / (2 * e * CELL)
    gx = (np.roll(high, -e, 1) - np.roll(high, e, 1)) / (2 * e * CELL)
    grade = np.hypot(gx, gz)
    stay = np.zeros((h, w), 'u1')
    rasterize(((p, 1) for p in keep if not p.is_empty and p.intersects(frame)), out=stay, transform=at, all_touched=True)
    house = np.zeros((h, w), 'u1')
    rasterize(((p, 1) for p in buildings if p.intersects(frame)), out=house, transform=at, all_touched=True)
    rasterize(((p, 1) for p in SEEN), out=stay, transform=at)
    level = nd.binary_opening((paved > 0) & (grade <= LIMIT), np.ones((5, 5)))
    away = nd.distance_transform_edt(~level) * CELL
    hill = (paved > 0) & ((grade > SURE) | ((grade > LIMIT) & (away > EDGE))) & (stay == 0) & (house == 0)
    # One bank instead of twenty scraps: close gaps under a metre and a half, forget what is narrower than a metre.
    disc = np.hypot(*np.mgrid[-2:3, -2:3]) <= 2.3
    hill = nd.binary_opening(nd.binary_closing(hill, disc, iterations=1), disc[1:4, 1:4]) & (stay == 0) & (house == 0) & (paved > 0)
    soft, found, kept = [], [], []
    ids, n = nd.label(hill, np.ones((3, 3)))
    if n:
        area = np.bincount(ids.ravel(), minlength=n + 1) * CELL ** 2
        ids[(area < 6)[ids]] = 0
        for geom, k in shapes(ids.astype('i4'), mask=ids > 0, transform=at):
            k = int(k)
            poly = sh.geometry.shape(geom).buffer(.55).buffer(-.4).simplify(.22)
            if poly.is_empty or poly.area < 5:
                continue
            here = ids == k if area[k] > 4000 else None
            b = [int(round(c)) for c in ((poly.bounds[0] - x0) / CELL, (poly.bounds[1] - z0) / CELL, (poly.bounds[2] - x0) / CELL, (poly.bounds[3] - z0) / CELL)]
            win = np.s_[max(0, b[1]):b[3] + 1, max(0, b[0]):b[2] + 1]
            q = grade[win][(ids[win] == k)] if here is None else grade[here]
            if not len(q):
                continue
            c = poly.representative_point()
            found.append(dict(x=round(c.x, 1), z=round(c.y, 1), area=round(poly.area), mean=round(float(q.mean()), 3), most=round(float(q.max()), 2)))
            soft.append((poly, 2 if q.mean() > STEEP else 0))
    for geom, _ in shapes(((paved > 0) & (grade > LIMIT) & (stay > 0) & (house == 0)).astype('u1'), mask=(paved > 0) & (grade > LIMIT) & (stay > 0) & (house == 0), transform=at):
        p = sh.geometry.shape(geom)
        if p.area >= 6:
            kept.append([round(c, 1) for c in p.buffer(.8).simplify(.4).bounds])
    found.sort(key=lambda q: -q['area'])
    (Path(out) / 'banks.json').write_text(json.dumps(dict(rule=LIMIT, campus=CAMPUS, banks=found, ramps=kept)))
    print('Paving on slopes turned into banks:', len(found), 'places,', sum(q['area'] for q in found), 'square metres; walks, stairs and drives that stay:', len(kept), flush=True)
    tree = sh.STRtree([p for p, _ in soft])
    done = []
    for p, m in marks:
        near = tree.query(p, predicate='intersects') if m in PAVED and soft else ()
        done.append((p.difference(sh.union_all(tree.geometries[near])) if len(near) else p, m))
    return [q for q in done if not q[0].is_empty] + soft
