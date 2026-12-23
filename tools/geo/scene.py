import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from features import *
from collections import Counter


def pois(buildings, index, a):
    nodes, lines, polys = features()
    out = []
    seen = set()

    def add(key, name, kind, p, building=None):
        if not name:
            return
        sig = (name.lower(), building)
        if sig in seen and building:
            return
        seen.add(sig)
        out.append(
            dict(
                id=key,
                name=name,
                kind=kind,
                x=q(p.x),
                y=q(sample(a, p.x, p.y)[0]),
                z=q(p.y),
                buildingId=building,
            )
        )

    for key, t, g in nodes + polys:
        if "name" not in t or "building" in t or ("highway" in t and t.get("highway") != "bus_stop"):
            continue
        kind = next(
            (
                t[k]
                for k in (
                    "amenity",
                    "shop",
                    "tourism",
                    "leisure",
                    "office",
                    "craft",
                    "natural",
                    "historic",
                    "railway",
                    "place",
                    "landuse",
                    "man_made",
                    "emergency",
                    "public_transport",
                    "highway",
                )
                if k in t
            ),
            "other",
        )
        p = g.representative_point()
        building = None
        if key == "w664471909":
            building = "c27333"
        if g.area < 3000 and kind not in (
            "park",
            "parking",
            "memorial",
            "statue",
            "bus_stop",
            "tree",
            "pitch",
            "garden",
            "spring",
            "lake",
            "river",
            "artwork",
        ):
            i = index.nearest(p)
            if index.geometries[i].distance(p) < (4 if "shop" in t or "amenity" in t else 0.1):
                building = buildings[i]["id"]
        add(key, t["name"], kind, p, building)
    for b, g in zip(buildings, index.geometries):
        add("poi-" + b["id"], b["name"], b["use"], g.representative_point(), b["id"])
        if b["cityId"] == 25611:
            add("arba", "Arba", "apartment", g.representative_point(), b["id"])
    write("pois", out)
    print("pois", len(out), "linked", sum(bool(p["buildingId"]) for p in out))


def crowns(index, a, buildings):
    from scipy.spatial import cKDTree

    ground = nd.zoom(a.astype("f4"), ((DEPTH + 1) / a.shape[0], (WIDTH + 1) / a.shape[1]), order=1)
    canopy = np.load(R / "canopy.npy")
    canopy -= ground + read("frame")["elevationOffset"]
    canopy[(canopy < 1) | (canopy > 37)] = 0
    cover = nd.maximum_filter(canopy, 2)
    field = nd.gaussian_filter(cover, 1.05)
    # Local maxima define candidate individual crowns, not one trunk per return.
    v, u = np.where((field == nd.maximum_filter(field, 5)) & (field > 2.65))
    h = nd.maximum_filter(canopy, 3)[v, u]
    yes = (h >= 3) & s.contains_xy(AOI, u + X, v + Z)
    u, v, h = u[yes], v[yes], h[yes]
    built = mask(
        s.buffer(
            [g for b, g in zip(buildings, index.geometries) if not b["underground"]], 0.85, quad_segs=2
        )
    )
    roads = read("roads")["roads"]
    drivable = [
        s.LineString([(x, z) for x, y, z in r["points"]]).buffer(r["width"] * 0.48, quad_segs=2)
        for r in roads
        if r["class"] not in ("steps", "footway", "path") and not r["tunnel"]
    ]
    built |= mask(drivable)
    waters = [s.Polygon(w["polygon"][0], w["polygon"][1:]) for w in read("water")["polygons"]]
    built |= mask(waters)
    img = np.load(R / "naip.npy", mmap_mode="r")
    # Summer near-infrared suppresses elevated returns on old buildings,
    # construction sites, field lighting, and pavement.
    i, j = np.floor(u / 0.6).astype(int), np.floor(v / 0.6).astype(int)
    vegetation = []
    for dx, dz in [(0, 0), (-3, 0), (3, 0), (0, 3), (0, -3)]:
        red = img[0, j + dz, i + dx].astype("f4")
        ir = img[3, j + dz, i + dx].astype("f4")
        vegetation.append((ir - red) / (ir + red + 1))
    green = img[1].astype("f4")
    # Suppress homogeneous pasture and lawns where 2017 trees have disappeared.
    texture = nd.uniform_filter(green * green, 13) - nd.uniform_filter(green, 13) ** 2
    ok = (
        (~built[v, u])
        & (np.median(vegetation, axis=0) > 0.13)
        & ((texture[j, i] > 44) | (green[j, i] < 102))
    )
    u, v, h = u[ok], v[ok], h[ok]
    # Mean of 12 radial crown transects down to 55% of apex height.
    widths = []
    for theta in np.arange(12) * math.pi / 6:
        ray = np.arange(1, 11)
        yi = v[:, None] + np.rint(np.sin(theta) * ray).astype(int)
        xi = u[:, None] + np.rint(np.cos(theta) * ray).astype(int)
        widths.append(np.sum(np.cumprod(cover[yi, xi] > 0.55 * h[:, None], axis=1), axis=1))
    radius = np.clip(np.mean(widths, axis=0) + 0.45, 1.05, np.minimum(h * 0.47 + 1, 8.5))
    # Dense foliage during the winter lidar flight is a weak evergreen proxy.
    river = mask(s.buffer(waters, 38))
    density = nd.uniform_filter((canopy > 2.5).astype("f4"), size=5)[v, u]
    winter = density > 0.87 + 0.12 * river[v, u] + 0.08 * (h > 14)
    points = np.c_[u, v]
    tree = cKDTree(points)
    used = np.zeros(len(u), bool)
    out = []
    for i in np.argsort(-h, kind="stable"):
        if used[i]:
            continue
        overlap = tree.query_ball_point(points[i], max(2.9, radius[i] * 1.14))
        used[overlap] = True
        out.append(
            dict(
                x=int(u[i] + X),
                y=q(ground[v[i], u[i]]),
                z=int(v[i] + Z),
                height=q(h[i]),
                radius=q(radius[i]),
                evergreen=bool(winter[i]),
            )
        )
    print("trees", len(out), "evergreen", sum(t["evergreen"] for t in out))
    write("trees", out)


if __name__ == "__main__":
    B = read("buildings")
    index = s.STRtree([s.Polygon(b["footprint"][0], b["footprint"][1:]) for b in B])
    a = dem()
    pois(B, index, a)
    crowns(index, a, B)
