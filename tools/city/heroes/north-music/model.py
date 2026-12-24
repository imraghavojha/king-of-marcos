"""Music Building, 1956. python3 tools/city/heroes/north-music/model.py

x points east, y north, the court opens to -y. Outline, heights and roof shapes are surveyed; every room is invented. The parts:
base (levels and colours), shell, band (instruments), then the rooms file by file, and outside."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shell  # noqa: E402,F401
import hall  # noqa: E402,F401
import front  # noqa: E402,F401
import west  # noqa: E402,F401
import east  # noqa: E402,F401
import wings  # noqa: E402,F401
import outside  # noqa: E402,F401
import north  # noqa: E402
from base import G, HERE, L, PIT, STAGE, U, finish, h, kit  # noqa: E402

for name, p, note in (("Court, under the oak", (3.2, -22.6, 0.5), "opens south"), ("Main doors", (0, -12.6, 0.5), "below the canopy"), ("West door", (-34.2, -1.2, 0.5), "four steps down from the hill"), ("East door", (32.0, -1.6, 0.5), ""), ("Loading yard", (33.8, 25.6, L), "roll door to the instrument store"), ("Stage door", (-19.4, 42.2, STAGE), "north-west annex")):
    kit.place("Music, outside", name, p, note)
for name, p, note in (("Lobby", (0, -7.0, G), "brass staff in the floor, open stair on the east"), ("Hall, back row", (0, 1.4, G), ""), ("Stage, beside the piano", (2.6, 19.4, STAGE), "the panel is called piano.grand"), ("Practice corridor", (-22.0, 3.0, G), "sixteen cells"), ("Repair shop", (-18.0, 21.0, G), "west side"), ("Choir room", (17.5, 10.5, G), "steps rise to the east"), ("Percussion", (22.0, 23.5, G), "over the store"), ("Instrument store", (22.6, 24.6, L), "racks 1 to 4"), ("Score library", (24.0, -22.6, G), "east wing"), ("Lounge", (-24.0, -26.0, G), "west wing")):
    kit.place("Music, ground floor", name, p, note)
for name, p, note in (("Upper foyer", (0, 0.4, U), "bar and balcony doors"), ("Rehearsal room", (-22.0, 10.0, U), ""), ("Studio, control room", (25.6, 24.0, U), "window to the live room"), ("The collection", (-18.6, -17.0, U), "old instruments in cases"), ("Uniform store", (24.6, -10.0, U), "marching band")):
    kit.place("Music, upstairs", name, p, note)

finish(h, HERE,
       [(-31.4, -2.8, 30.9, 0.3, G - 0.5), (-31.4, 0.3, -11.3, 17.2, G - 0.5), (-31.4, 17.2, -13.4, 30.5, G - 0.5), (-13.6, 17.0, -11.3, 30.5, STAGE - 0.55), (-11.5, 0.3, 11.5, 31.7, -2.2), (11.3, 0.3, 30.9, 17.0, G - 0.5), (11.3, 17.0, 30.9, 31.7, L - 0.5), (-30.0, -32.7, -14.7, -2.8, G - 0.5), (15.7, -32.7, 30.9, -2.8, G - 0.5), (-14.7, -10.1, 15.7, -2.8, G - 0.5), (-20.8, 30.5, -10.2, 43.8, STAGE - 0.6),
        (-14.5, -36.1, 15.5, -10.1, 0.42), (-33.8, -2.7, -31.4, 0.3, 0.1), (-17.7, -35.6, -14.5, -32.7, 0.1), (31.0, 18.4, 36.3, 29.9, L - 0.35)],
       [(-15, -37.5, 16, -9), (-37.8, -3.6, -30, 1.2), (-19, -37, -13, -32), (15, -37, 19, -32), (30.5, -6, 34, 1), (30.5, 18, 39, 32.5), (4, 32, 12.4, 36.4), (-24.5, 34.5, -8, 45)], 2,
       {"court": (-14, -32, 0, 15, -10.6, 8), "hall": (-11, 0.6, -2, 11, 31, 12.5), "lobby": (-14, -9.8, 0.5, 15, -3.2, 7.6)}, keep=("choir", "balcony", "seats", "hall", "piano"))
north.sounds(h, HERE, {"piano.grand": "piano", "choir.piano": "piano", "timpani.0": "kettledrum", "timpani.1": "kettledrum", "timpani.2": "kettledrum", "perc.gong": "gong"})
