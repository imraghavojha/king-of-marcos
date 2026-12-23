"""Prints each lot of the blocks in the block's own axes, with the ground in it. Plain python3."""
import json, math, sys
from pathlib import Path
R = Path(__file__).resolve().parents[4]
g = json.loads((Path(__file__).parent / "ground.json").read_text())
names = {b["id"]: b for b in json.loads((R / "data/geo/buildings.json").read_text())}
def top(x, z, k="top"):
    u, v = x - g["x0"], z - g["z0"]; i, j = int(u), int(v); dx, dz = u - i, v - j; a, n = g[k], g["nx"]
    return (a[i+j*n]*(1-dx)+a[i+1+j*n]*dx)*(1-dz)+(a[i+(j+1)*n]*(1-dx)+a[i+1+(j+1)*n]*dx)*dz
def world(info, x, y):
    c, s = math.cos(info["yaw"]), math.sin(info["yaw"]); z = -y
    return info["origin"][0] + x*c + z*s, info["origin"][2] - x*s + z*c
if __name__ == "__main__":
    for slug in sys.argv[1:]:
        info = json.loads((R / f"tools/city/heroes/{slug}/hero.json").read_text())
        o = info["origin"][1]
        print("==", slug, "yaw", round(math.degrees(info["yaw"]), 1), "origin", info["origin"], "gmin", info["groundMin"])
        for i, ring in zip(info["replaces"], info["footprints"]):
            xs, ys = [p[0] for p in ring], [p[1] for p in ring]; b = names[i]
            f = lambda x, y, k="top": round(top(*world(info, x, y), k) - o, 2)
            x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
            grid = [f(x0+(x1-x0)*a/8, y0+(y1-y0)*c/12) for a in range(1, 8) for c in range(1, 12)]
            print(i, b["name"], f"x {x0:.1f}..{x1:.1f} y {y0:.1f}..{y1:.1f} eave {b['eave']} ridge {b['ridge']} st {b['storeys']} roof {b['roofColor']}",
                  "walk", [f(x0+(x1-x0)*a/4, y1+1) for a in range(5)], "back", [f(x0+(x1-x0)*a/4, y0-1) for a in range(5)], "in", min(grid), max(grid))
            print("    ", " ".join(f"({p[0]:.1f},{p[1]:.1f})" for p in ring))
