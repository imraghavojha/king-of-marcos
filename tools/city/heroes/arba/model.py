"""Arba building 2, with the roommates' flat on the third floor. python3 tools/city/heroes/arba/model.py"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import rooms  # noqa: E402
import fronts  # noqa: E402
import home as rooms_home  # noqa: E402
import ways  # noqa: E402
import lot  # noqa: E402
from block import COR, PITCH, Block, snap  # noqa: E402
from lib import M  # noqa: E402

ring = snap([tuple(p) for p in json.loads((HERE / "hero.json").read_text())["footprints"][0]])
NORTH, SOUTH = (3.4, 10.05), (-9.74, -3.27)


class Home(Block):
    def fill_panel(self, name, wall, style="sash", blind=0.0, glass=True, **kw):
        # The roommates' windows get blinds and curtains of their own. Glass is drawn with an invented room behind it, which is wrong from inside.
        mine = ".2." in name and self.panels[wall]["centre"].x < -2.7 and self.panels[wall]["centre"].y < -20
        return super().fill_panel(name, wall, style, blind=0.0 if mine else blind, glass=glass and not mine, **kw)

    def balcony_things(self, name):
        return name not in ("w29.2.11", "w27.2.126")

    def extra_balcony(self, x, y):
        # The neighbour films from hers, in sight of the roommates'.
        return y < -20 and abs(x + 4.1) < 0.8

    def slider(self, name, k, a, b, s, n):
        x = (a[0] + b[0]) / 2
        if s == 2 and n[1] < 0 and x < 0:
            # The roommates' sliding door stands open: one leaf of glass, one way out.
            o = self.panels[name]["obj"]["opening"]
            whole = list(o)
            self.panels[name]["obj"]["opening"] = [0.02, whole[1], whole[2], whole[3]]
            self.fill_panel(name + "g", name, "plain")
            self.panels[name]["obj"]["opening"] = whole
            return
        super().slider(name, k, a, b, s, n)


b = Home(HERE, ring, 4, 2, (NORTH, SOUTH), cuts={-1: (-8.6, -5.6, -2.6, 0.4), 1: (0.2,)})
b.damage = ((-15.9, -21.5, 7.6, 9.0),)  # where the opening stone hits
b.rich = {(2, -1, 4), (1, -1, 2)}
b.open = {(2, -1, 1), (2, -1, 2), (2, -1, 4), (1, -1, 2), (1, -1, 0), (0, -1, 2), (0, -1, 4), (3, -1, 1), (0, 1, 3), (1, 1, 4), (2, 1, 1)}  # (floor, side, flat) whose door stands open
b.bands = {
    -1: [((-31.2, -18.4), -21.4), ((-18.4, -5.6), -17.3), ((-5.6, 3.4), -2.0), (NORTH, 0), ((NORTH[1], 18.3), 14.0), ((18.3, 31.4), 21.3)],
    1: [((-31.0, -17.9), -21.2), ((-17.9, SOUTH[0]), -13.0), (SOUTH, 0), ((SOUTH[1], 4.4), 0.8), ((4.4, 18.3), 11.0), ((18.3, 31.4), 21.2)],
}
def corridor_things():
    # Corridor: things people leave outside their doors
    for s in range(4):
        m = M()
        for x in (-23.9, 23.6):
            m.at = b.exit_sign((x, -9.7), s * PITCH + 2.55, 1.5708).at
        for x, y in ((-12.12, -9.0), (12.12, 9.0)):
            m.place(x, y, s * PITCH, 0)
            m.box((-0.05, -0.14, 0.95), (0.05, 0.14, 1.45), "paint#b3262a")
            m.rod((0, 0, 1.0), (0, 0, 1.38), 0.06, "paint#d83a30", 8)
        b.attach(f"hall things {s}", m, f"e{s}.-1.0")
        m = M()
        lx, ly = -12.0 + 0.09, 0.0
        m.box((lx, ly - 1.05, s * PITCH), (lx + 0.05, ly + 1.05, s * PITCH + 2.2), "steel#8f908e")
        for d in (-0.5, 0.5):
            m.box((lx + 0.05, ly + d - 0.48, s * PITCH + 0.02), (lx + 0.07, ly + d + 0.48, s * PITCH + 2.12), "steel#b2b3b0")
        m.box((lx, ly + 1.2, s * PITCH + 1.0), (lx + 0.03, ly + 1.32, s * PITCH + 1.25), "steel#9a9b98")
        m.rod((lx + 0.03, ly + 1.26, s * PITCH + 1.12), (lx + 0.035, ly + 1.26, s * PITCH + 1.12), 0.02, "paint#ffd890!0.3", 8)
        b.attach(f"lift {s}", m, f"e{s}.-1.{len([k for k in b.panels if k.startswith(f'e{s}.-1.')]) // 2}")
        b.mark("Corridor", f"north corridor west end, floor {s + 1}", -23.0, -9.7, s * PITCH)
        b.mark("Corridor", f"north corridor, floor {s + 1}", -7.0, -9.7, s * PITCH)
        b.mark("Corridor", f"north corridor at the stairs, floor {s + 1}", 6.7, -9.7, s * PITCH)
        b.mark("Corridor", f"north corridor east end, floor {s + 1}", 22.6, -9.7, s * PITCH)
        b.mark("Corridor", f"south corridor, floor {s + 1}", 0.0, 9.7, s * PITCH)
        b.mark("Corridor", f"west cross corridor, floor {s + 1}", -10.8, 2.5, s * PITCH)
        b.mark("Corridor", f"east cross corridor, floor {s + 1}", 10.8, 2.5, s * PITCH)
    b.mark("Outside", "Garden inside the ring", 0, 0, b.ground(0, 0))
    b.mark("Outside", "North passage mouth, ground", 4.6, -22.6, b.ground(4.6, -22.6))
    b.mark("Outside", "South passage mouth, ground", -4.5, 22.6, b.ground(-4.5, 22.6))
    b.mark("Outside", "Ladder foot, first gallery", 8.39, -21.35, b.ground(8.39, -21.35), "gallery floor 3.5 m above, use height 4.2: a taller one puts the climber's head against the header")
    b.mark("Outside", "Ladder foot, home balcony", -15.95, -23.2, b.ground(-15.95, -23.2), "balcony 6.5 m above, use height 7.6")


# The flat first: the renderer takes the first volume that holds a point.
b.volume("home", (-18.4, -21.5, 6.75), (3.3, -8.6, 9.2), [1.25, 1.2, 1.25])
b.volume("block", (-31, -21.5, 0.3), (31, 21.5, 12.6), [1.85, 1.54, 1.85])


def carports():
    import grounds as g
    for i, (p, q) in enumerate([((3493.7, -296.9), (3506.0, -309.7)), ((3530.5, -230.8), (3542.6, -242.6)), ((3545.8, -246.0), (3558.4, -257.8))]):
        a, c = b.local(*p), b.local(*q)
        g.carport(b, f"carport{i}", a, c)
        b.mark("Outside", f"Carport {i + 1} of building {b.info['name'][-1]}, middle", (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, b.ground((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), "open roof on steel posts")


b.run(b.shell, b.skirts, b.floors, b.well, b.corridors, b.stairs, b.ramps, b.roof, b.corridor_lamps,
      lambda: b.furnish(skip={(2, -1, 1), (2, -1, 2), (0, -1, 2)}), lambda: rooms.home(b), lambda: rooms.neighbour(b), corridor_things, lambda: ways.corridors(b), lambda: ways.stair_halls(b), lambda: ways.dress_ways(b), lambda: fronts.build(b), lambda: rooms_home.front_door(b), lambda: ways.service_door(b), lambda: ways.laundry(b, rooms.light), carports, lambda: lot.build(b), b.finish)
