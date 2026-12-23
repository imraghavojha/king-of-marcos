"""Fuse planimetric footprints with OSM semantics and classified roof returns."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from features import *
from collections import Counter, defaultdict

TYPES = {
    "Single Family": "house",
    "Duplex": "house",
    "Manufactured Housing": "mobile_home",
    "Accessory": "shed",
    "Garage": "garage",
    "Condo": "apartment",
    "Townhome": "house",
    "TxSt-Academic": "academic",
    "TxSt-Residential": "dorm",
    "TxSt-Parking Garage": "garage",
    "TxSt-Athletics": "sports",
    "TxSt-Services": "academic",
    "TxSt-Dining": "restaurant",
    "Lodging": "motel",
    "Private School": "school",
    "Public School": "school",
    "Gas Station": "fuel",
    "Mini-Warehouse": "warehouse",
    "Mixed-Use": "mixed_use",
    "Medical": "medical",
    "County": "civic",
    "Municipal": "civic",
    "Tavern": "bar",
    "Triplex or Quadplex": "apartment",
    "Car Wash": "car_wash",
    "Grocery": "retail",
    "Park Facility": "park",
    "Utility": "utility",
    "TxSt-Bus Stop": "shelter",
}
OSM = {
    "apartments": "apartment",
    "dormitory": "dorm",
    "detached": "house",
    "semidetached_house": "house",
    "parking": "garage",
    "university": "academic",
    "library": "academic",
    "place_of_worship": "church",
    "supermarket": "retail",
}
ARBA = {38160: 1, 36334: 2, 31217: 3, 24170: 4, 25611: 0}


def use(t, c, g):
    sub = (c.get("SUBCAT") or "").strip()
    k = t.get("building")
    if t.get("amenity") in (
        "fast_food",
        "restaurant",
        "cafe",
        "bar",
        "courthouse",
        "library",
        "fuel",
        "bank",
        "place_of_worship",
    ):
        k = t["amenity"]
    elif t.get("tourism") in ("hotel", "motel"):
        k = t["tourism"]
    elif t.get("shop"):
        k = "retail"
    if k in ("yes", "commercial", "residential", "public", None):
        if "Multi-Family" in sub:
            k = "apartment"
        elif sub not in ("", "Unknown", "Other"):
            k = TYPES.get(sub, sub.lower().replace(" ", "_"))
        elif g.area < 55:
            k = "shed"
        elif c.get("CATEGORY") == "Residential" or k == "residential" or (not c and g.area < 310):
            k = "house"
        elif c.get("CATEGORY") == "Institutional":
            k = "civic"
        else:
            k = "commercial"
    if "garage" in str(c.get("NAME")).lower():
        k = "garage"
    if c.get("OBJECTID") == 27333:
        k = "stadium"
    if c.get("OBJECTID") in ARBA:
        k = "apartment" if ARBA[c["OBJECTID"]] else "clubhouse"
    if c.get("OBJECTID") == 31735:
        k = "water_tower"
    if c.get("OBJECTID") == 29948:
        k = "industrial"
    k = k.split(";")[0]
    return OSM.get(k, k)


def candidates():
    city = []
    for f in sorted(R.glob("city[0-9]*.json")):
        for obj in json.loads(f.read_bytes())["features"]:
            c = obj["properties"]
            g = project(s.geometry.shape(obj["geometry"]))
            if not g.intersects(AOI):
                continue
            for i, p in enumerate(pieces(clean(g.simplify(0.14)))):
                if p.area > 7 and p.intersects(AOI):
                    city.append(("c" + str(c["OBJECTID"]) + (f".{i}" if i else ""), c, p))
    tree = s.STRtree([p for _, _, p in city])
    matches = defaultdict(list)
    skip = set()
    for key, t, p in sorted(features()[2], key=lambda f: -f[2].area):
        if t.get("building") in (None, "no", "construction", "ruins") or p.area < 7:
            continue
        found = []
        for i in tree.query(p, predicate="intersects"):
            g = city[i][2]
            area = p.intersection(g).area
            if area > 4:
                found.append((area, i))
        if found:
            area, i = max(found)
            # Replace former small structures inside a single redeveloped block.
            if (
                p.area > 900
                and len(found) >= 2
                and area < 0.39 * p.area
                and sum(a for a, j in found) < 0.64 * p.area
                and t.get("building") not in ("roof", "carport")
            ):
                skip.update(j for a, j in found if a > 0.5 * city[j][2].area)
            elif area > 0.24 * min(p.area, city[i][2].area):
                matches[i].append((area, key, t))
                continue
            elif area > 0.15 * p.area:
                continue
        yield key, key, t, {}, p
    for i, (key, c, g) in enumerate(city):
        if i in skip:
            continue
        _, osm, t = max(matches[i], default=(0, None, {}), key=lambda r: r[0])
        yield key, osm, t, c, g


def deduplicate():
    rows = sorted(candidates(), key=lambda f: (f[0][0] != "c", -f[-1].area))
    tree = s.STRtree([r[-1] for r in rows])
    accepted = {}
    for i, (key, osm, t, c, g) in enumerate(rows):
        hits = [
            accepted[j]
            for j in sorted(tree.query(g, predicate="intersects"))
            if j in accepted and g.intersection(accepted[j]).area > 0
        ]
        if hits:
            a = g.area
            g = max(
                pieces(clean(g.difference(s.union_all(hits).buffer(0.035, join_style="mitre")))),
                key=lambda p: p.area,
                default=None,
            )
            if not g or g.area < max(7, a * 0.72):
                continue
        accepted[i] = g
        yield key, osm, t, c, g


def roofmodel(g, x, z, h, style):
    rect = s.get_coordinates(g.minimum_rotated_rectangle)
    edges = np.diff(rect, axis=0)[:2]
    lengths = np.linalg.norm(edges, axis=1)
    d = edges[np.argmax(lengths)] / lengths.max()
    if d[0] < 0:
        d = -d
    if len(h) < 10 or np.ptp(h) < 0.6:
        return style or "flat", d
    p = np.c_[x, z] - rect[:4].mean(axis=0)
    u, v = p @ d, p @ np.array([-d[1], d[0]])
    a, b = lengths.max() / 2, lengths.min() / 2
    mid = np.median(h)
    residual = np.mean(abs(h - mid))
    best = ("complex", residual * 0.78, d)
    for k, w, axis in [
        ("shed", u, d[::-1] * [-1, 1]),
        ("shed", v, d),
        ("gable", -abs(v), d),
        ("gable", -abs(u), d[::-1] * [-1, 1]),
        ("hip", np.minimum(a - abs(u), b - abs(v)), d),
    ]:
        w = w - w.mean()
        slope = (w @ (h - mid)) / (w @ w + 1e-6)
        if k != "shed" and slope <= 0:
            continue
        err = np.mean(abs(h - slope * w - np.median(h - slope * w)))
        if err < best[1]:
            best = (k, err, axis)
    return style or best[0], best[2]


def build():
    ground = dem()
    offset = read("frame")["elevationOffset"]
    roof = np.load(R / "roof.npy", mmap_mode="r")
    img = np.load(R / "naip.npy", mmap_mode="r")
    nodes = [
        (k, t, p)
        for k, t, p in features()[0]
        if "name" in t and ("shop" in t or "amenity" in t or "tourism" in t)
    ]
    places = s.STRtree([r[-1] for r in nodes])
    out = []
    for key, osm, t, c, g in deduplicate():
        cid = c.get("OBJECTID")
        k = use(t, c, g)
        name = t.get("name") or (c.get("NAME") or "").strip() or None
        if name and (
            re.match(r"^\d+\s", name)
            and not t.get("name")
            or name.lower() in ("unknown", "n/a", "none", "_", "ocl", "-", ".")
        ):
            name = None
        if cid in ARBA:
            name = f"Arba Building {ARBA[cid]}" if ARBA[cid] else "Arba Clubhouse"
        if cid == 27333:
            name = "UFCU Stadium"
        entries = places.query(g, predicate="contains")
        if len(entries) == 1:
            tags = nodes[entries[0]][1]
            if not name:
                name = tags.get("name")
            if k in ("retail", "commercial", "restaurant", "motel"):
                k = use({**t, **tags}, c, g)
        a, b, e, f = g.bounds
        zz, xx = np.mgrid[math.ceil(b) : math.floor(f) + 1, math.ceil(a) : math.floor(e) + 1]
        ok = s.contains_xy(g, xx, zz) & (xx >= X) & (zz >= Z) & (xx < X + WIDTH) & (zz < Z + DEPTH)
        x, z = xx[ok], zz[ok]
        if not len(x):
            continue
        border = sample(ground, *s.get_coordinates(g.boundary.segmentize(1.5)).T)
        y = np.median(border)
        h = roof[z - Z, x - X].astype(float) - offset - y
        keep = (h > 1.65) & (h < 95)
        coverage = np.mean(keep)
        rgb = img[:, np.floor((z - Z) / 0.6).astype(int), np.floor((x - X) / 0.6).astype(int)].T.astype(
            float
        )
        veg = (rgb[:, 3] - rgb[:, 0]) / (rgb[:, 3] + rgb[:, 0] + 0.01)
        colorMask = (veg < 0.21) & (np.mean(rgb[:, :3], axis=1) > 42)
        if coverage > 0.5:
            colorMask &= keep
        if colorMask.sum() < 4:
            colorMask = veg <= np.percentile(veg, 35)
        color = np.percentile(rgb[colorMask, :3], 65, axis=0).astype(int)
        if not osm and coverage < 0.08 and np.mean(veg > 0.28) > 0.75 and not name:
            continue
        if not osm and c.get("SUBCAT") == "Other" and coverage < 0.08 and g.area < 22:
            continue
        tagged = number(t.get("height"))
        levels = int(number(t.get("building:levels")) or c.get("NOSTORIES") or 0)
        municipal = (c.get("HEIGHT") or 0) * 0.3048
        if municipal > 70 or municipal < 2 or (levels and municipal > levels * 5.5 + 5):
            municipal = 0
        pitch = 3.1 if k in ("house", "dorm", "apartment", "garage", "mobile_home", "motel") else 3.8
        minimum = 2018 <= number(t.get("start_date")) <= 2100
        observed = h[keep]
        if len(observed):
            peak = np.percentile(observed, 99.85 if cid in (21159, 33203, 27333) else 98)
            if levels and peak < levels * 2.55 - 0.65:
                minimum = True
            if (tagged or municipal) > max(peak * 1.75, peak + 5) and coverage < 0.75:
                minimum = True
        if len(observed) >= 8 and (coverage >= 0.28 or cid == 27333) and not minimum:
            eave = max(1.8, np.percentile(observed, 10))
            ridge = max(eave, peak)
            source = "lidar2017"
            confidence = min(0.97, 0.5 + 0.5 * coverage)
            if cid == 27333:
                eave = np.percentile(observed, 35)
            flat = np.percentile(observed, 90) - eave < 0.85
            style = "flat" if flat else None
            if cid in ARBA and ARBA[cid] or cid == 27444:
                style = "flat"
            if cid in (27333, 33203, 21159):
                style = "complex"
            model, axis = roofmodel(g, x[keep], z[keep], observed, style)
        else:
            if 2 <= tagged <= 100:
                ridge, source, confidence = tagged, "osmHeight", 0.77
            elif levels and t.get("building:levels"):
                ridge, source, confidence = levels * pitch + 0.85, "osmLevels", 0.63
            elif municipal:
                ridge, source, confidence = municipal, "cityHeight", 0.68
            elif levels:
                ridge, source, confidence = pitch * levels + 0.9, "cityLevels", 0.6
            else:
                n = {
                    "academic": 3,
                    "apartment": 3,
                    "dorm": 4,
                    "hotel": 4,
                    "motel": 2,
                    "church": 2,
                    "garage": 3 if g.area > 700 else 1,
                    "office": 2,
                }.get(k, 1)
                ridge, source, confidence = (
                    n * pitch + (0.2 if g.area < 40 else 1.1),
                    "assumedLevels",
                    0.28,
                )
            model, axis = roofmodel(
                g, [], [], [], "gable" if k in ("house", "shed", "church", "mobile_home") else "flat"
            )
            eave = max(1.8, ridge - (0.25 if model == "flat" else min(2, ridge * 0.29)))
        if t.get("roof:shape") in ("flat", "gable", "gabled", "hip", "hipped", "shed", "complex"):
            model = {"gabled": "gable", "hipped": "hip"}.get(t["roof:shape"], t["roof:shape"])
        if k == "water_tower":
            levels = 1
        if levels < 1 or levels > 40:
            levels = max(1, round((eave if model != "flat" else 0.6 * eave + 0.4 * ridge) / pitch))
        out.append(
            dict(
                id=key,
                osmId=osm.split(".")[0] if osm else None,
                cityId=cid,
                name=name,
                use=k,
                footprint=rings(g),
                groundMin=q(border.min()),
                groundMax=q(border.max()),
                groundY=q(y),
                eave=q(eave),
                ridge=q(ridge),
                roof=model,
                ridgeDir=np.round(axis, 5).tolist(),
                storeys=levels,
                roofColor="#%02x%02x%02x" % tuple(color),
                heightSource=source,
                confidence=q(confidence),
                underground=cid == 27715,
                footprintSource="city" if c else "osm",
                lidarCoverage=q(coverage),
            )
        )
    print(
        "buildings", len(out), Counter(b["heightSource"] for b in out), Counter(b["roof"] for b in out)
    )
    write("buildings", out)


if __name__ == "__main__":
    build()
