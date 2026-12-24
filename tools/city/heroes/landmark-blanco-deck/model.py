"""Builds the Blanco garage: python3 tools/city/heroes/landmark-blanco-deck/model.py. NOTES.md says what is known and what is a guess."""
import frame
import life

G = frame.G  # the checks in deck/ read it
frame.structure(); frame.walls(); frame.H.build(); frame.ways()
life.everything()
frame.far_and_places()
frame.G.write(clear=frame.CLEAR, cuts=frame.CUTS)
