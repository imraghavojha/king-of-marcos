state: done
step: 4 of 4. Outside, rooms on all five floors, the set, lamps, places and notes. Waiting only for pictures from the game.
## Take over
`tools/city/heroes/landmark-mccoy/`: everything in the folder. Make the model with `python3 tools/city/heroes/landmark-mccoy/model.py`; it reads `seats.py`, `dress.py`, `outside.py`, `occupied.py`, `walls.py`, `places.py` itself. `hero.json` changed: the ground cut is a little wider, because ground came up through the lowest floor. `lights.json` has 276 lamps in 16 circuits. `NOTES.md` says what is known, what is guessed and what mission 14 can use.
## Tested
Here, on this machine, after merging `build` of today:
- `try.sh landmark-mccoy`: 3794 panels, near 64,961, inside 145,755, far 580. Below Ingram (77,299 and 146,630) but above the budget of 60k and 120k. No panel hangs loose.
- `walk.sh landmark-mccoy 26.5,31,-0.4`: every named place reached, with and without the set `occupied`.
- With `--ways`: four places have only one door: the store under the seats, the canopy, the sacks on it, and an office on level 5. Everything else has two or more.
- With `--shut` (closed doors stay closed) the walker cannot get in from the street: every outer door starts closed.
- `supports.ts`: one missing piece costs at most 21 others; a whole row of atrium columns brings down 40 to 63; with the two lowest storeys gone nothing stays up. `try.sh` prints a note that 1246 panels stand with only the ground storey gone: the lowest storey is half in the hill, and level 2 stands on the ground uphill.
- The same model, lamps and places came out of two runs.
- Types, and all 291 tests in `tests/sim`.
- Not done: the game itself was never started. I looked with a small renderer of my own (flat colours, no lamps, no textures). No frame rate, no light at night, no mission 14 played in here.
## Pictures, please
World metres, camera then target. 10:00, clear, unless it says otherwise.
Outside:
- Entrance with the flags, from the walk: (-603.2, 3.8, 150.3), (-590.9, 7.6, 134.6)
- Front, whole, from the kerb of Comanche: (-607.4, 4.2, 174.6), (-568.0, 11.6, 141.5)
- Curved wall, bus loop side: (-611.9, 8.6, 106.6), (-574.9, 12.6, 124.0)
- Uphill side with footbridge: (-554.8, 8.1, 86.6), (-561.0, 9.6, 111.9)
- Dock and round bay, downhill: (-506.4, 2.8, 152.3), (-531.2, 7.6, 148.9)
Inside:
- Lobby, givers' wall and coffee: (-592.5, 6.6, 125.9), (-579.7, 6.2, 130.4)
- Atrium from its floor: (-549.5, 6.6, 136.6), (-564.7, 8.1, 135.3)
- Atrium from the top gallery: (-567.4, 19.8, 123.9), (-557.9, 19.1, 144.7)
- Trading room: (-570.7, 6.6, 138.3), (-561.8, 6.2, 149.9)
- Coin machine, by day and again at 22:00 with only `occupied` on: (-566.3, 6.6, 150.3), (-560.2, 6.0, 148.6)
- Lecture hall 1 from the stage: (-542.7, 2.6, 162.8), (-557.7, 6.1, 157.9)
- Lecture hall 2 from the top row: (-592.8, 19.6, 119.5), (-579.1, 14.6, 129.6)
- Strong room: (-569.6, 2.1, 143.6), (-574.9, 1.2, 143.4)
What to look for: is the brick light enough next to Ingram; do the thin dark lines shimmer from far; is any room too dark or burnt out; do the many lamps cost frames.
## Needs from others
- Mission 14 has a temporary porch, structure 140002 in `content/missions/14-office-hours/places.ts`. The real street stair door is behind it now at (-580.2, 2.34, 143.7): the porch can go, and the areas `door` and `inside` can move in. The door opens onto the landing between levels 1 and 2.
- `docs/CAMPUS.md`, row McCoy (c37961): `shell` can become live.
- The set `occupied` shows until somebody hides it. Mission 14 wants it; other missions may not.
- If the ticker is to run, the game needs a moving texture. The letters are lit but stand still.
## Open
Nothing that needs no answer. If the pictures show something, I would change that.
