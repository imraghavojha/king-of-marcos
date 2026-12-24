"""Builds the Matthews garage: python3 tools/city/heroes/landmark-matthews/model.py. NOTES.md says what is known and what is a guess."""
import frame
from frame import G

frame.structure(); frame.in_the_ground(); frame.guards(); [h.build() for h in frame.HOUSES]; frame.ground(); frame.drives(); frame.walks(); frame.falls()
import life  # noqa: E402

life.everything(); frame.far_and_places()
G.write(clear=frame.CLEAR, cuts=frame.cuts())
