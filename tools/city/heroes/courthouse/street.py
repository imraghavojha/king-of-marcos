# The east pavement, which its own block has no room for. Runs inside model.py.
import json as _json
import props as P_
import survey as _survey


class Side:
    """Places things in another block's measures: x along its fronts, d metres out from them."""

    def __init__(self, slug, front):
        self.info, self.front = _json.loads((HERE.parent / slug / "hero.json").read_text()), front
        self.turn = self.info["yaw"] - g.info["yaw"]

    def at(self, x, d):
        return local(*_survey.world(self.info, x, self.front + d))

    def put(self, fn, x, d, /, turn=0.0, size=(.5, .5, 1.0), build="metalSheet", **k):
        return g.stand(fn.__name__.rstrip("_"), fn, *self.at(x, d), self.turn + turn, size, build, **k)


def local(wx, wz):
    dx, dz = wx - g.info["origin"][0], wz - g.info["origin"][2]; c, s = math.cos(g.info["yaw"]), math.sin(g.info["yaw"])
    return dx * c - dz * s, -(dx * s + dz * c)


g.set = None; east = Side("square-east", 19.9)
for x, d, w in ((21.2, 4.4, 2.8), (13.6, 4.4, 2.6), (-12.6, 3.2, 2.2), (-52.0, 3.6, 2.8)):
    east.put(P_.bed, x, d, 0, (w, .9, .42), "brick", w=w, d=.9, h=.42)
for x in (17.2, 17.8):
    east.put(P_.newsbox, x, 4.3, pi, (.46, .42, 1.2), body="paint#a32620@0.4" if x < 17.5 else "paint#2f4a6a@0.4")
east.put(P_.bagbin, 16.2, 4.3, 0, (.6, .6, 1.1), mat="paint#27457a@0.35"); east.put(P_.bagbin, 15.5, 4.3, 0, (.6, .6, 1.1)); east.put(F.bench, 24.6, 4.2, pi, (1.8, .55, .95)); east.put(F.bench, -56.6, 3.4, pi, (1.8, .55, .95)); east.put(P_.loops, 28.0, 4.4, 0, (2.2, .8, .85), "railing")
for x in (-14.3, -24.9, 11.6):
    east.put(P_.parking_sign, x, 3.4, 0, (.1, .1, 2.35), "steelColumn")
for x, d in ((11.0, 4.6), (-10.9, 3.3), (-49.9, 3.6)):
    o = east.put(P_.gooseneck, x, d, 0, (.34, .34, 5.6), "steelColumn"); q = east.at(x, d); zz = g.ground(*q)
    for s in (-1, 1):
        g.lamp(q[0] + s * 1.12 * math.cos(east.turn), q[1] + s * 1.12 * math.sin(east.turn), zz + 5.02, "none", "#ffe2b8", 1500, 15, .1, "street", o, direction=[0, -1, 0], angle=1.2, softness=.6)
