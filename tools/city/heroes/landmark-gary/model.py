"""Builds the Edward Gary Street Garage: python3 tools/city/heroes/landmark-gary/model.py. NOTES.md says what is known and what is a guess."""
import frame
from frame import G

frame.structure(); frame.walls(); [h.build() for h in frame.HOUSES]; frame.ground(); frame.drives(); frame.walks(); frame.falls()
try: import life
except ImportError: life = None

if life: life.everything()
frame.far_and_places()
G.write(clear=frame.CLEAR, cuts=frame.CUTS)
