from common import *
from functools import lru_cache


def path(seq):
    return project(s.LineString([(a["lon"], a["lat"]) for a in seq]))


def relation(members):
    def area(role):
        lines = [
            path(m["geometry"])
            for m in members
            if m.get("geometry") and (m.get("role") or "outer") == role
        ]
        return s.build_area(s.MultiLineString(lines)) if lines else s.Polygon()

    return area("outer").difference(area("inner"))


@lru_cache
def features():
    nodes = []
    lines = []
    polys = []
    content = json.loads((R / "osm.json").read_bytes())
    assert "remark" not in content
    for e in content["elements"]:
        t = e.get("tags")
        if not t:
            continue
        key = e["type"][0] + str(e["id"])
        if e["type"] == "node":
            x, y = ll.transform(e["lon"], e["lat"])
            if AOI.covers(s.Point(x, -y)):
                nodes.append((key, t, s.Point(x, -y)))
            continue
        if e["type"] == "relation":
            g = relation(e["members"])
        else:
            line = path(e["geometry"])
            if not line.intersects(AOI):
                continue
            for i, l in enumerate(pieces(line.intersection(AOI), "LineString")):
                if l.length > 0.1:
                    lines.append((key + (f".{i}" if i else ""), t, l))
            if not line.is_closed or len(e["geometry"]) < 4:
                continue
            g = s.Polygon(line)
        if not g.intersects(AOI):
            continue
        g = clean(g)
        if "building" not in t:
            g = clean(g.intersection(AOI))
        for i, p in enumerate(pieces(g)):
            if p.area > 0.3:
                polys.append((key + (f".{i}" if i else ""), t, p))
    return nodes, lines, polys


def kind(t):
    if t.get("amenity") == "parking":
        return "parking"
    if t.get("highway") == "pedestrian" or t.get("place") == "square":
        return "plaza"
    if t.get("landuse") == "grass" or t.get("natural") == "grassland":
        return "grass"
    if t.get("landuse") == "forest":
        return "wood"
    if t.get("landuse") in ("farmland", "meadow"):
        return "field"
    return t.get("leisure") or t.get("landuse") or t.get("natural") or t.get("amenity")


def land():
    data = []
    for key, t, g in features()[2]:
        k = kind(t)
        if not k or "building" in t or k in ("water", "tree", "tree_row"):
            continue
        data.append(
            dict(
                id=key,
                name=t.get("name"),
                kind=k,
                polygon=rings(g),
                surface=t.get("surface"),
                sport=t.get("sport"),
            )
        )
    # Alkek's pedestrian plaza is above the parking structure. The two
    # untagged Arba parking areas are traced on the reprojected NAIP tiles.
    additions = [
        (
            "alkek-plaza",
            "plaza",
            "Alkek Plaza",
            [(-533, 43), (-464, 33), (-444, 54), (-441, 94), (-465, 99), (-514, 65), (-530, 65)],
        ),
        (
            "arba-east",
            "parking",
            None,
            [
                (3585, -406),
                (3658, -336),
                (3651, -291),
                (3639, -269),
                (3616, -251),
                (3575, -215),
                (3550, -192),
                (3528, -178),
                (3514, -196),
                (3566, -248),
                (3606, -289),
                (3570, -325),
                (3612, -367),
                (3580, -397),
            ],
        ),
        ("arba-west", "parking", None, [(3442, -288), (3492, -338), (3520, -315), (3468, -259)]),
    ]
    for key, k, name, p in additions:
        data.append(
            dict(id=key, name=name, kind=k, polygon=rings(s.Polygon(p)), surface="concrete", sport=None)
        )
    write("landuse", data)
