state: ready
step: 1 of 4, structure, floors, stairs, cores and ways in. Going on with the outside.
## Take over
`tools/city/heroes/landmark-mccoy/`: `hero.json` (now with three ground cuts), `model.py`, `seats.py`, `outside.py`, `places.py`, `ground.json`, `supports.ts`, `PLACES.md`. Make the model with `python3 tools/city/heroes/landmark-mccoy/model.py`.
Rooms are still empty. It can replace the shell now: it is closed on all sides, can be entered and climbed to the roof.
## Tested
- `try.sh landmark-mccoy`: 3295 panels, near 28,698, inside 56,508, far 410. No panel hangs loose.
- `walk.sh landmark-mccoy 26.5,31,-0.4`: every named place reached.
- `supports.ts`: one missing wall costs at most 19 panels; all columns along one side of the atrium bring down 39 to 58; nothing stays up when the two lowest storeys are gone.
## Pictures, please
None yet, they come with step 2.
## Needs from others
- Mission 14 has a temporary porch (structure 140002) at local (12.5, 17.9). The real street stair door is there now: the porch can go. Its door opens onto the landing between levels 1 and 2, floor 2.7 m world.
## Open
Outside details, everything inside, ground round it, the set, lamps, notes.
