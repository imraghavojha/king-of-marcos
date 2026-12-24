"""Blanco Hall. python3 tools/city/heroes/landmark-blanco/model.py

Three wings in a chain round a round lawn, five floors on a slope: three stand over the lawn, two more look out at the back. Built for a fight
floor by floor. What is measured and what is guessed is in NOTES.md.
"""
import json
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "dorm-san-jacinto"), str(HERE.parent / "science-kit")]
from lab import *  # noqa: E402,F403
import lab  # noqa: E402
import rooms  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
def run(path): exec(compile(path.read_text(), path.name, "exec"), globals())
for part in ("frame.py", "plan.py", "outside.py", "lobby.py", "dress.py", "occupied.py", "places.py", "routes.py"):
    if (HERE / part).exists(): run(HERE / part)
finish()
