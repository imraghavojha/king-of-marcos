"""Writes PLACES.md from the marks each model leaves. python3 tools/city/heroes/arba/places.py"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
marks = {}
for slug in ("arba", "arba-club", "arba-one", "arba-three", "arba-four"):
    for group, name, at, note in json.loads((HERE.parent / slug / "marks.json").read_text()):
        marks.setdefault(slug, []).append((group, name, at, note))
find = {(s, n): p for s, rows in marks.items() for _, n, p, _ in rows}
A = lambda n, s="arba": find[(s, n)]
C = lambda n: A(n, "arba-club")
info = json.loads((HERE / "hero.json").read_text())
fmt = lambda p: f"[{p[0]:.2f}, {p[1]:.2f}, {p[2]:.2f}]"


def home(x, y, z):
    import sys
    sys.path.insert(0, str(HERE))
    from lib import Place
    return [round(v, 2) for v in Place(HERE).world(x, y, z)]


# The areas of content/missions/01-quiet-hours/places.ts, where the model has them
mission = [
    ("start", A("Player start"), "", "kitchen end of the living room; `look` = yaw + PI faces the balcony wall"),
    ("wall", A("Wall: blast here"), 2, "0.45 m inside the wall on purpose. A blast centred in the wall itself is shielded by it. Radius 3.7 opens the whole 4.9 m bay"),
    ("hall", A("north corridor, floor 3"), 2.2, "corridor between the two front doors"),
    ("neighbour", [round(v, 2) for v in (*A("Neighbour's door")[:1], A("Neighbour's door")[1] + 0.8, A("Neighbour's door")[2])], 2.1, "the doorway has no leaf, so the stage's own door fits it: 1.14 m wide, 2.15 m high"),
    ("stair", A("north corridor at the stairs, floor 3"), 1.3, "top of the north stair hall"),
    ("landing", A("north stair, floor 2 landing"), 2.5, "second floor, inside the stair hall"),
    ("impact", home(8.39, -20.4, 8.0), 3, "third-floor opening of the gallery"),
    ("rail", home(8.39, -20.5, 4.25), 2, "rail of the second-floor gallery, floor at 3.25 above the ground floor"),
    ("out", home(5.6, -24.6, -0.1), 2.5, "outside the ground-floor passage"),
    ("ladder", A("Ladder foot, first gallery"), 1.5, "height 4.2, tested: a player holding forward steps over the rail"),
    ("farLadder", A("Ladder foot, home balcony"), 1.5, "height 7.6, tested the same way"),
    ("sedan", [3475, -31.9, -295], 5, "unchanged, open parking"),
    ("bonnet", [3476, -31.4, -295], 2, "unchanged"),
    ("gap", [3493, -32, -307], 6, "unchanged, between the two carports"),
    ("carport", A("Carport 2 of building 1, middle", "arba-one"), 4, "a real carport on the aerial"),
    ("breezeway", A("Carport 1 of building 2, middle"), 4, "the covered walk: a 17 m carport along building 2"),
    ("fence", C("Sport court gate, parking side"), 5, "gate in the court fence"),
    ("paving", C("Path between the courts, parking end"), 6, "mouth of the path between sport court and sand"),
    ("hose", C("Hose post and latch"), 5, "a real post with a coiled hose; the latch prop goes here"),
    ("grill", C("Path between the courts, pool end"), 4, "end of the path. The built grill counter is the next row"),
    ("grill terrace", C("Grill terrace, under the grey sail"), 4, "under the grey sail, use it if the script can reach further in"),
    ("court", C("Deck, south end"), 14, "pool deck; radius 14 takes in the grill terrace and both south gates"),
    ("turn", C("Pool gate, building 3 side"), 6, "gate by building 3"),
    ("east", C("Pool gate, building 4 side"), 6, "gate by building 4"),
    ("west", C("Pool gate, parking side"), 6, "gate from the parking side"),
    ("flagstones", C("Deck, middle of the west side"), 6, "deck by the clubhouse"),
    ("clinic", C("Behind the pool doors"), 3.5, "inside the lounge, behind the double glass doors"),
    ("road", [3487, -32, -326], 7, "unchanged"),
    ("rear", [3490, -32, -309], 5, "unchanged"),
]
out = ["# Arba, places for mission authors", "",
       "World metres, `[x, y, z]`. Heights are floors unless the note says otherwise. Made by `places.py` from the models, so run it again after a change.", "",
       f"Building 2 stands at `[{info['origin'][0]}, {info['origin'][1]}, {info['origin'][2]}]`, yaw `{info['yaw']}`. Its ground floor is {info['origin'][1]:.2f}, **0.22 m higher than the provisional shell**, because the surveyed ground rises that far inside the outline. Storeys are 3.25 m apart: {', '.join(f'{info['origin'][1] + 3.25 * k:.2f}' for k in range(4))}.", "",
       "Every place below was reached from the player start with the game's collision at radius 0.33. `route.ts` walks the mission route, a second way down and the climb to the top floor with the real player movement along the soldiers' path field.", "",
       "## Mission 1, ready to paste", "", "| Area | Centre | Radius | What is there |", "|---|---|---:|---|"]
for name, p, r, why in mission:
    out.append(f"| `{name}` | `{fmt(p)}` | {r} | {why} |")
out += ["", "Ladders: `{ id: 'rail', foot: " + fmt(A('Ladder foot, first gallery')) + ", height: 4.2 }`, `{ id: 'kitchen', foot: " + fmt(A('Ladder foot, home balcony')) + ", height: 7.6 }`.", "",
        "## Ways through building 2", "",
        "- Each floor has two long corridors joined by two cross corridors, a stair hall at the north-west side and one at the south-east side. Each stair hall has a passage straight out to an open gallery with a rail.",
        "- The two flats on the third floor share a drywall wall. Each panel has 151 hit points: two knife blows (100 each) or an explosion open bedroom 2 into the neighbour's living room.",
        "- Balconies hang at floors 2 to 4 of every gabled bay. The roommates' sliding door stands open on the left half.",
        "- Closed flat doors are breakable `door` panels. The flats left open are listed in `b.open` in each `model.py`.", ""]
titles = {"arba": "Building 2", "arba-club": "Clubhouse and courtyard", "arba-one": "Building 1", "arba-three": "Building 3", "arba-four": "Building 4"}
for slug, rows in marks.items():
    out += [f"## {titles[slug]}", ""]
    groups = {}
    for g, n, p, note in rows:
        groups.setdefault(g, []).append((n, p, note))
    for g, items in groups.items():
        out += [f"### {g}", "", "| Place | Position | Note |", "|---|---|---|"]
        out += [f"| {n} | `{fmt(p)}` | {note} |" for n, p, note in items] + [""]
(HERE / "PLACES.md").write_text("\n".join(out))
print(len(find), "places")
