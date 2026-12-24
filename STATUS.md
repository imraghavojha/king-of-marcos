state: ready
step: 2 of 4, the outside. Going on with the rooms, floor by floor.
## Take over
`tools/city/heroes/landmark-mccoy/`: `hero.json` (one ground cut), `model.py`, `seats.py`, `outside.py`, `places.py`, `ground.json`, `supports.ts`, `PLACES.md`, `lights.json`. Make the model with `python3 tools/city/heroes/landmark-mccoy/model.py`.
The outside is complete: bands and base lines, entrance with name, canopy and steps, curved wall, terrace, skylight, plant tower, dock, beds, lanterns. Rooms are still empty.
## Tested
- `try.sh landmark-mccoy`: 3489 panels, near 63,505, inside 56,184, far 580. No panel hangs loose.
- `walk.sh landmark-mccoy 26.5,31,-0.4`: every named place reached.
- `supports.ts`: one missing wall costs at most 19 panels; all columns along one side of the atrium bring down 39 to 58; nothing stays up when the two lowest storeys are gone.
- Looked at only with a small renderer of my own (flat colours, no textures), never in the game.
## Pictures, please
World metres. 10:00, clear, unless it says otherwise. Eye level from four sides, plus three.
- Entrance, from the walk below the steps: camera (-605.0, 3.9, 152.8), target (-589.1, 7.6, 132.2)
- Front, whole, from the kerb of Comanche: camera (-607.4, 4.2, 174.6), target (-568.0, 11.6, 141.5)
- Curved wall, bus loop side: camera (-611.9, 8.6, 106.6), target (-574.9, 12.6, 124.0)
- Uphill side with footbridge and back doors: camera (-554.8, 8.1, 86.6), target (-561.0, 9.6, 111.9)
- Dock and round bay, downhill side: camera (-506.4, 2.8, 152.3), target (-531.2, 7.6, 148.9)
- Terrace on level 3: camera (-541.0, 10.9, 129.4), target (-550.8, 10.2, 118.2)
- Under the canopy, 22:00: camera (-593.7, 4.4, 146.8), target (-589.5, 8.1, 131.9)
What to look for: is the buff brick light enough next to Ingram, do the dark lines shimmer from far, does grass come through the beds or the steps.
## Needs from others
- Mission 14 has a temporary porch (structure 140002) at local (12.5, 17.9). The real street stair door is there now: the porch can go. Its door opens onto the landing between levels 1 and 2, floor 2.7 m world.
## Open
Everything inside, the set, lamps indoors, notes.
