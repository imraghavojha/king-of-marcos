"""Builds the Matthews garage: python3 tools/city/heroes/landmark-matthews/model.py. NOTES.md says what is known and what is a guess."""
import frame
from frame import G

frame.structure(); frame.in_the_ground(); frame.guards(); frame.ground(); frame.drives()
G.write(cuts=frame.cuts())
