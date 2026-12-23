import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from features import *
from surveys import warp


def savegrid(name, a, x, z, step):
    assert np.isfinite(a).all() and abs(a).max() < 150
    np.rint(a * 100).astype("<i2").tofile(D / (name + ".bin"))
    write(
        name,
        dict(
            file=name + ".bin",
            x=x,
            z=z,
            width=a.shape[1],
            height=a.shape[0],
            step=step,
            scale=0.01,
            format="int16le",
        ),
    )


def main():
    a = np.load(R / "ground.npy")
    offset = q(a[-Z // 2, -X // 2])
    write(
        "frame",
        dict(
            version=1,
            projection=PROJ,
            origin=dict(lat=29.8893, lon=-97.9389),
            elevationOffset=offset,
            bounds=list(A.bounds),
            geographicBounds=[W, S, E, N],
            axes=dict(x="east", y="up", z="south"),
            units="metres",
        ),
    )
    wt = np.load(R / "water.npy", mmap_mode="r")
    surfaces = []
    for key, t, g in features()[2]:
        if t.get("natural") != "water":
            continue
        water = mask([g], 2)
        rows, cols = np.where(water)
        if not len(rows):
            continue
        heights = wt[2 * rows, 2 * cols]
        valid = heights > 0
        name = t.get("name")
        if t.get("water") == "river":
            name = "San Marcos River" if key == "r5423170" else "Blanco River"
            bins = rows[valid] // 15
            loc = np.unique(bins)
            val = np.array([np.median(heights[valid][bins == i]) for i in loc])
            # Downstream monotone profile from classified water observations.
            val = nd.median_filter(val, 3, mode="nearest")
            val = np.minimum.accumulate(val)
            profile = np.interp(np.arange(len(a)), loc * 15 + 7, val)
            level = None
        else:
            h = np.median(heights[valid]) if valid.sum() > 5 else np.percentile(a[water], 15)
            profile = np.full(len(a), h)
            level = q(h - offset)
        print(key, name, profile.min(), profile.max())
        # Bank collar damps the transition to the surrounding ground.
        for steps, factor in [(2, 0.24), (1, 0.58), (0, 1.0)]:
            band = nd.binary_dilation(water, iterations=steps) if steps else water
            band &= ~water if steps else True
            row, col = np.where(band)
            a[row, col] += factor * (profile[row] - 0.08 - a[row, col])
        surfaces.append(dict(id=key, name=name, kind=t["water"], level=level, polygon=rings(g)))
    # Deck shadows leave gaps in class 2. Interpolate across them along
    # the four lower I-35 ramp axes from surveyed pavement beyond the spans.
    for key, t, g in features()[1]:
        if key not in ("w176832897", "w364749980", "w15279529", "w970315657"):
            continue
        bridges = [
            l
            for k, _, l in features()[1]
            if k in ("w150364970", "w160232124", "w150364964", "w150364966") and l.crosses(g)
        ]
        ds = [g.project(g.intersection(l)) for l in bridges]
        start, end = max(0, min(ds) - 23), min(g.length, max(ds) + 23)
        ends = s.get_coordinates(s.line_interpolate_point(g, [start, end]))
        heights = sample(a, *ends.T)
        row, col = np.where(mask([g.buffer(8)], 2))
        pt = s.points(X + 2 * col, Z + 2 * row)
        d = s.line_locate_point(g, pt)
        weight = np.clip((8 - s.distance(g, pt)) / 3, 0, 1) * np.clip(
            np.minimum(d - start, end - d) / 3, 0, 1
        )
        a[row, col] += weight * np.minimum(0, np.interp(d, [start, end], heights) - a[row, col])
    # Trim isolated spikes without blurring campus retaining walls.
    a[:] = np.clip(a, nd.median_filter(a, 3) - 0.65, nd.median_filter(a, 3) + 0.65)
    a -= offset
    savegrid("terrain", a, X, Z, 2)
    sx, sz = -5874, -5436
    skirt = warp(R / "n30w098-13.tif", (923, 1156), 12, sx - 6, sz - 6)[0] - offset
    print("skirt", skirt.min(), skirt.max())
    # Coarse grid shares node locations with fine grid along all four edges.
    i, j = (X - sx) // 12, (Z - sz) // 12
    skirt[j : j + DEPTH // 12 + 1, i : i + WIDTH // 12 + 1] = a[::6, ::6]
    savegrid("skirt", skirt, sx, sz, 12)
    streams = []
    for key, t, g in features()[1]:
        k = t.get("waterway")
        if k not in ("river", "stream", "drain", "ditch", "weir", "dam"):
            continue
        x, z = s.get_coordinates(g.segmentize(5)).T
        streams.append(
            dict(
                id=key,
                name=t.get("name"),
                kind=k,
                width=number(t.get("width"), dict(river=22, stream=3).get(k, 1.5)),
                points=np.round(np.c_[x, sample(a, x, z) + 0.08, z], 2).tolist(),
            )
        )
    write("water", dict(polygons=surfaces, lines=streams))
    land()


if __name__ == "__main__":
    main()
