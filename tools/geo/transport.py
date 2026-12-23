import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from features import *
from scipy.interpolate import PchipInterpolator
from shapely.ops import substring
from collections import Counter, defaultdict
import heapq

PATHS = {"steps", "footway", "path", "cycleway", "pedestrian"}
WIDTHS = {
    "rail": 3.2,
    "service": 4.8,
    "footway": 1.8,
    "steps": 2.2,
    "cycleway": 3,
    "path": 1.5,
    "pedestrian": 5,
    "residential": 7,
    "track": 3.5,
    "unclassified": 6.8,
}


def shape(t):
    k = t.get("highway", "rail")
    way = t.get(
        "oneway",
        "yes" if k in ("motorway", "motorway_link") or t.get("junction") == "roundabout" else "no",
    )
    one = 1 if way in ("yes", "1", "true") else -1 if way == "-1" else 0
    lanes = int(
        number(
            t.get("lanes"), 1 if one or k in PATHS | {"rail", "service"} or k.endswith("_link") else 2
        )
    )
    w = number(t.get("width"))
    if not 0.6 <= w <= 40:
        w = WIDTHS.get(
            k, lanes * (3.65 if k == "motorway" else 3.35) + (0.9 if k == "motorway" else 0.35)
        )
    if t.get("service") == "driveway" and not t.get("width"):
        w = 3.4
    if t.get("service") == "parking_aisle":
        w = 5.4
    if (
        k in ("primary", "secondary")
        and not t.get("lanes")
        and t.get("name") in ("Aquarena Springs Drive", "East Hopkins Street")
        and not one
    ):
        lanes, w = 4, 14.2
    return k, one, lanes, q(w)


def bridge(key, x, z, base, deck, surface, offset):
    # Profile directly from classified deck returns, rejecting traffic and rails.
    j, i = np.rint(z - Z).astype(int), np.rint(x - X).astype(int)
    d = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(z)))]
    if key == "w483448705":
        # Federal NBI 141060001609442 (2018). Estimate the deck above the
        # minimum underclearance, allowing 2.1 m for girders and a rail crest.
        data = json.loads((R / "nbi.json").read_bytes())["features"][0]["properties"]
        assert data["STRUCTURE_NUMBER_008"] == "141060001609442"
        clearance = data["VERT_CLR_UND_054B"]
        anchors = [0, 58, 166, 239, 342, 449, d[-1]]
        rise = np.array([6.1, clearance + 2.1, 11.0, 12.0, 10.7, clearance + 2.1, 6.8])
        return PchipInterpolator(anchors, np.interp(anchors, d, base) + rise)(d), "nbiProfile"
    if key == "w476665363":
        # The enclosed walkway at Old Main was classified as a roof.
        roof = np.load(R / "roof.npy", mmap_mode="r")[j, i]
        return np.full_like(base, np.median(roof[(roof > 209) & (roof < 211)]) - offset), "lidarSurface"
    heights = deck[j, i] - offset
    ok = heights > -70
    if ok.mean() > 0.2:
        v = np.interp(d, d[ok], heights[ok])
        return nd.gaussian_filter1d(nd.median_filter(v, 3), 1.1), "lidarDeck"
    heights = surface[j, i] - offset
    ok = heights > -70
    if ok.mean() > 0.25 and np.median(heights[ok] - base[ok]) > 1.6:
        v = np.interp(d, d[ok], heights[ok])
        return nd.gaussian_filter1d(nd.median_filter(v, 3), 1.2), "lidarSurface"
    if key in ("w1441514703", "w30882484"):
        return np.full_like(base, 177.4 - offset), "adjacentDeck"
    return np.linspace(base[0], base[-1], len(x)) + 0.25, "bankEstimate"


def xyz(g, a, step=3):
    x, z = s.get_coordinates(g.segmentize(step)).T
    return np.round(np.c_[x, sample(a, x, z), z], 2).tolist()


def point(key, k, g, a):
    return dict(id=key, kind=k, x=q(g.x), y=q(sample(a, g.x, g.y)[0]), z=q(g.y))


def route(g, tree, kind, width):
    # Trim entrances at walls. Follow a short exterior arc for a corner cut.
    blockers = []
    for i in tree.query(g, predicate="dwithin", distance=0.02):
        p = tree.geometries[i]
        blockers.append(p.buffer(0.12, join_style="mitre"))
    if not blockers:
        return [g]
    blocks = s.union_all(blockers)
    paths = list(pieces(g.difference(blocks), "LineString"))
    if len(paths) > 1 and kind not in PATHS:
        fixed = [paths[0]]
        for path in paths[1:]:
            last = fixed[-1]
            a, b = s.Point(last.coords[-1]), s.Point(path.coords[0])
            best = None
            for poly in pieces(blocks):
                r = poly.exterior
                if r.distance(a) > 0.02 or r.distance(b) > 0.02:
                    continue
                i, j = r.project(a), r.project(b)
                direct = substring(r, i, j)
                across = (
                    s.LineString([*substring(r, i, 0).coords, *substring(r, r.length, j).coords])
                    if i < j
                    else s.LineString([*substring(r, i, r.length).coords, *substring(r, 0, j).coords])
                )
                best = min([direct, across], key=lambda u: u.length)
            if best and best.length < min(38, 1.7 * a.distance(b) + 2):
                fixed[-1] = s.LineString([*last.coords, *list(best.coords)[1:-1], *path.coords])
            else:
                fixed.append(path)
        paths = fixed
    return [l for l in paths if l.length > 0.65]


def main():
    a = dem()
    offset = read("frame")["elevationOffset"]
    deck = np.load(R / "deck.npy", mmap_mode="r")
    surface = np.load(R / "surface.npy", mmap_mode="r")
    buildings = read("buildings")
    tree = s.STRtree(
        [s.Polygon(b["footprint"][0], b["footprint"][1:]) for b in buildings if not b["underground"]]
    )
    roads = []
    crossings = []
    signals = []
    barriers = []
    nodes, lines, polys = features()
    for key, t, g in nodes:
        k = t.get("highway") or t.get("railway")
        if k in ("crossing", "level_crossing"):
            crossings.append(point(key, t.get("crossing", k), g, a))
        if k == "traffic_signals" or t.get("crossing") == "traffic_signals":
            signals.append(point(key, "traffic_signals", g, a))
        if "barrier" in t:
            p = point(key, t["barrier"], g, a)
            barriers.append(
                dict(
                    id=key,
                    kind=t["barrier"],
                    height=number(t.get("height"), 1),
                    points=[[p["x"], p["y"], p["z"]]],
                )
            )
    for key, t, g in lines:
        if "barrier" in t:
            k = t["barrier"]
            barriers.append(
                dict(
                    id=key,
                    kind=k,
                    height=number(
                        t.get("height"), {"wall": 2, "fence": 1.8, "hedge": 1.4, "kerb": 0.15}.get(k, 1)
                    ),
                    points=xyz(g, a),
                )
            )
        if (
            not ("highway" in t or t.get("railway") == "rail")
            or t.get("area") == "yes"
            or t.get("highway") in ("elevator", "construction", "proposed")
        ):
            continue
        k, one, lanes, width = shape(t)
        isbridge = t.get("bridge", "no") != "no"
        tunnel = t.get("tunnel", "no") != "no"
        sidewalk = (
            t.get("sidewalk")
            or t.get("sidewalk:both")
            or (
                "left"
                if t.get("sidewalk:left") in ("yes", "separate")
                else "right"
                if t.get("sidewalk:right") in ("yes", "separate")
                else "unknown"
            )
        )
        if key == "w483448705":
            width = 19.5
        paths = [g] if tunnel else route(g, tree, k, width)
        for i, l in enumerate(paths):
            x, z = s.get_coordinates(l.segmentize(1.5 if isbridge else 4)).T
            y = sample(a, x, z)
            source = "terrain"
            if isbridge:
                y, source = bridge(key, x, z, y, deck, surface, offset)
            if tunnel and t.get("tunnel") != "building_passage":
                # OSM tunnel paths include underpasses where the DEM follows
                # the obstruction rather than the walkable surface.
                y = np.minimum(y, np.linspace(y[0], y[-1], len(y)))
                source = "portalEstimate"
            points = np.round(np.c_[x, y, z], 2).tolist()
            roads.append(
                dict(
                    id=key + (f"~{i}" if i else ""),
                    name=t.get("name"),
                    ref=t.get("ref"),
                    **{"class": k},
                    width=width,
                    lanes=lanes,
                    surface=t.get(
                        "surface", "ballast" if k == "rail" else "concrete" if k in PATHS else "asphalt"
                    ),
                    oneway=one,
                    sidewalk=sidewalk,
                    bridge=isbridge,
                    tunnel=tunnel,
                    layer=int(t.get("layer", 1 if isbridge else -1 if tunnel else 0)),
                    points=points,
                    elevationSource=source,
                    service=t.get("service"),
                    steps=int(number(t.get("step_count"))) or None,
                )
            )
    # Propagate bridge endpoint heights down connected approaches at a capped
    # grade, using exact shared OSM vertices so overpasses stay disconnected.
    links = defaultdict(list)
    tops = {}
    for r in roads:
        p = r["points"]
        if r["bridge"]:
            for x, y, z in [p[0], p[-1]]:
                tops[x, z] = max(tops.get((x, z), -100), y)
            continue
        if r["tunnel"]:
            continue
        grade = 0.13 if r["class"] in PATHS else 0.025 if r["class"] == "rail" else 0.062
        for (x, _, z), (u, _, v) in zip(p, p[1:]):
            cost = grade * math.hypot(x - u, z - v)
            links[x, z].append(((u, v), cost))
            links[u, v].append(((x, z), cost))
    queue = [(-y, p) for p, y in tops.items()]
    heapq.heapify(queue)
    while queue:
        neg, p = heapq.heappop(queue)
        if -neg < tops[p]:
            continue
        for end, cost in links[p]:
            h = -neg - cost
            if h > tops.get(end, -100) and h > -55:
                tops[end] = h
                heapq.heappush(queue, (-h, end))
    for r in roads:
        if r["bridge"] or r["tunnel"]:
            continue
        for p in r["points"]:
            h = tops.get((p[0], p[2]), -100)
            if h > p[1] + 0.01:
                p[1] = q(h)
                r["elevationSource"] = "approach"
    # Two ponds have boardwalks which meet a path at actual shared nodes.
    joints = {(x, z): y for r in roads if r["bridge"] for x, y, z in r["points"][1:-1]}
    for r in roads:
        if r["bridge"]:
            continue
        for p in r["points"]:
            if (p[0], p[2]) in joints:
                p[1] = joints[p[0], p[2]]
    print(
        "roads",
        len(roads),
        Counter(r["elevationSource"] for r in roads),
        "crossings",
        len(crossings),
        "signals",
        len(signals),
        "barriers",
        len(barriers),
    )
    write(
        "roads",
        dict(
            roads=roads,
            crossings=crossings,
            signals=signals,
            parking=[p for p in read("landuse") if p["kind"] == "parking"],
        ),
    )
    write("barriers", barriers)


if __name__ == "__main__":
    main()
