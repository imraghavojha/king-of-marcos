"""Checks run against the encoded outputs, including bridge vertical separation."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import *
from collections import Counter
from PIL import Image


def lineheight(road, line, pt):
    x, y, z = np.array(road["points"]).T
    return np.interp(line.project(pt), np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(z)))], y)


def validate():
    a = dem()
    skirt = read("skirt")
    horizon = np.fromfile(D / "skirt.bin", "<i2").reshape(skirt["height"], skirt["width"]) * 0.01
    i, j = (X - skirt["x"]) // 12, (Z - skirt["z"]) // 12
    assert np.allclose(horizon[j : j + DEPTH // 12 + 1, i : i + WIDTH // 12 + 1], a[::6, ::6])
    assert np.isfinite(a).all() and abs(a[-Z // 2, -X // 2]) < 0.01 and abs(a).max() < 100
    assert abs(a - nd.median_filter(a, 3)).max() < 1
    tile = read("ortho/index")
    for i in range(tile["columns"]):
        for j in range(tile["rows"]):
            with Image.open(D / "ortho" / f"{i}_{j}.jpg") as im:
                assert im.size == (
                    min(1024, tile["width"] - i * 1024),
                    min(1024, tile["height"] - j * 1024),
                )
                im.verify()
    buildings = read("buildings")
    land = read("landuse")
    water = read("water")
    roads = read("roads")
    trees = read("trees")
    pois = read("pois")
    barriers = read("barriers")
    r = roads["roads"]
    for seq in [buildings, land, water["polygons"], water["lines"], r, pois, barriers]:
        assert len(seq) == len({b["id"] for b in seq})
    ids = {b["id"] for b in buildings}
    assert all(p["buildingId"] in ids or p["buildingId"] is None for p in pois)
    assert all(
        0 < b["eave"] <= b["ridge"] < 100 and b["groundMin"] <= b["groundY"] <= b["groundMax"]
        for b in buildings
    )
    for b in land + water["polygons"]:
        assert s.Polygon(b["polygon"][0], b["polygon"][1:]).is_valid, b["id"]
    footprints = [
        s.Polygon(b["footprint"][0], b["footprint"][1:]) for b in buildings if not b["underground"]
    ]
    assert s.is_valid(footprints).all()
    index = s.STRtree(footprints)
    overlaps = [
        q(footprints[i].intersection(footprints[j]).area)
        for i, j in index.query(footprints, predicate="intersects").T
        if i < j
    ]
    assert max(overlaps, default=0) < 0.2
    assert not len(index.query(s.points([(t["x"], t["z"]) for t in trees]), predicate="within")[0])
    assert all(t["radius"] > 0 and t["height"] >= 3 for t in trees)
    lines = [s.LineString([(x, z) for x, y, z in b["points"]]) for b in r]
    cuts = [i for i, j in index.query(lines, predicate="intersects").T]
    assert all(r[i]["tunnel"] for i in cuts), [r[i]["id"] for i in cuts if not r[i]["tunnel"]]
    paths = s.STRtree(lines)
    crossings = []
    for i, b in enumerate(r):
        if not b["bridge"]:
            continue
        for j in paths.query(lines[i], predicate="crosses"):
            for p in pieces(lines[i].intersection(lines[j]), "Point"):
                diff = q(lineheight(b, lines[i], p) - lineheight(r[j], lines[j], p))
                shared = any(x == q(p.x) and z == q(p.y) for x, y, z in b["points"]) and any(
                    x == q(p.x) and z == q(p.y) for x, y, z in r[j]["points"]
                )
                if shared and abs(diff) < 0.05:
                    continue
                crossings.append(dict(bridge=b["id"], below=r[j]["id"], separation=diff))
    print("minimum separation", min(c["separation"] for c in crossings))
    assert all(c["separation"] > 1.75 for c in crossings), [
        c for c in crossings if c["separation"] <= 1.75
    ]
    for w in water["polygons"]:
        if w["name"] == "Spring Lake":
            wet = mask([s.Polygon(w["polygon"][0], w["polygon"][1:]).buffer(-4)], 2)
            assert np.ptp(a[wet]) < 0.02
    riverChecks = []
    for key, t, g in features_for_water():
        for i in paths.query(g, predicate="crosses"):
            if not r[i]["bridge"]:
                continue
            for p in pieces(g.intersection(lines[i]), "Point"):
                diff = q(lineheight(r[i], lines[i], p) - sample(a, p.x, p.y)[0] - 0.08)
                riverChecks.append(dict(bridge=r[i]["id"], river=key, separation=diff))
    print(
        "river crossings",
        len(riverChecks),
        "minimum separation",
        min(c["separation"] for c in riverChecks),
    )
    assert all(c["separation"] > 0 for c in riverChecks)
    city = {
        o["properties"]["OBJECTID"]: o["properties"]
        for f in R.glob("city[0-9]*.json")
        for o in json.loads(f.read_bytes())["features"]
    }
    arba = project(
        s.geometry.shape(json.loads((R / "arba.json").read_bytes())["features"][0]["geometry"])
    )
    landmarks = []
    for b in buildings:
        if b["cityId"] in (21159, 27444, 33203, 27333, 38160, 36334, 31217, 24170, 25611):
            if b["name"].startswith("Arba"):
                assert arba.covers(s.Polygon(b["footprint"][0]).centroid)
                if b["use"] == "apartment":
                    assert len(b["footprint"]) == 2
            compare = q(city[b["cityId"]]["HEIGHT"] * 0.3048)
            landmarks.append(
                dict(name=b["name"], lidar=b["ridge"], city=compare, delta=q(b["ridge"] - compare))
            )
            assert b["heightSource"] == "lidar2017" and abs(compare - b["ridge"]) < 1.5
    assert len(landmarks) == 9
    counts = dict(
        buildings=len(buildings),
        roads=len(r),
        crossings=len(roads["crossings"]),
        signals=len(roads["signals"]),
        parking=len(roads["parking"]),
        barriers=len(barriers),
        landuse=len(land),
        waterPolygons=len(water["polygons"]),
        waterLines=len(water["lines"]),
        pois=len(pois),
        trees=len(trees),
        evergreen=sum(t["evergreen"] for t in trees),
    )
    print(counts, landmarks)
    write(
        "checks/results",
        dict(
            counts=counts,
            heights=Counter(b["heightSource"] for b in buildings),
            footprints=Counter(b["footprintSource"] for b in buildings),
            roadClasses=Counter(b["class"] for b in r),
            bridgeSources=Counter(b["elevationSource"] for b in r if b["bridge"]),
            roadBuildingIntersections=sum(not r[i]["tunnel"] for i in cuts),
            passageIntersections=len(cuts),
            maximumBuildingOverlapM2=max(overlaps, default=0),
            bridges=crossings,
            riverChecks=riverChecks,
            landmarks=landmarks,
        ),
    )


def features_for_water():
    from features import features

    return [(k, t, g) for k, t, g in features()[1] if t.get("waterway") == "river"]


if __name__ == "__main__":
    validate()
