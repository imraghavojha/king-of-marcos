"""Builds the Woods Street garage: python3 tools/city/heroes/landmark-woods/model.py. NOTES.md says what is known and what is a guess."""
import frame
from frame import G

frame.structure(); frame.walls(); [h.build() for h in frame.H]; frame.ground(); frame.drives(); frame.walks(); frame.falls()
import life  # noqa: E402

life.everything(); frame.far_and_places()
G.write(clear=frame.CLEAR, cuts=frame.CUTS)
