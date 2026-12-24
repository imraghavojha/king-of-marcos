state: ready
step: 3 of 5, the inside of all eight storeys and the roof. The six pictures from step 2 are still wanted. Work goes on with the site and the set
## Take over
`tools/city/heroes/sima-hall/` is new. Build it with `python3 tools/city/heroes/sima-hall/model.py`, then `hero.ts build sima-hall` or the stage. It replaces `c289924` and brings its own ground cuts in `hero.json`.
In it now: the frame, all outer walls, scaffold, chute, hoist, gravel, fence, yard, far mesh, and the inside: rooms, ceilings, ducts, trays, stacks, machines, strings of bulbs with `lights.json`.
## Tested
`model.py`: 2,890 panels, 57,722 triangles outside, 98,451 inside, 930 far. No panel floats. One note is left: 14 panels round the lift shafts stand when the ground storey is gone.
`clash.py`: none of the 216 solid things stands in a wall, a column, a doorway or over a hole.
`quad-kit/walk.ts sima-hall` from the stage: 13 of 13 routes finish, now with walls and rooms.
`tsc --noEmit` prints nothing. `tests/sim`: 291 of 291 pass. The lowered ground comes up through no floor (checked on a half-metre grid).
Supports: one lost column takes only the columns above it. Four in a line take the bay on every floor above. One lost wall panel takes no floor.
The look was only judged with `look.ts`, a small software renderer in the folder. It shows shape and colour, not textures or the game's light.
Not tested: anything in the running game, on a graphics chip, or with several players.
## Pictures, please
Camera and target in world metres, x y z. Clear weather.
1. North Street: from -748.9 -1.8 284.8 to -791.7 11 268.1, 10:00. Is the brick tone right, and do the two tones differ too much?
2. James Street: from -757.0 6.4 222.6 to -791.6 12 262.1, 10:00. Does the grey sheathing read as a building site, not as finished cladding?
3. South-east, low: from -758.1 -1.2 298.6 to -791.9 10 282.1, 16:30. Is the open hall under the terrace deep and dark enough, or black?
4. Academy Street through the trees: from -857.9 9 281.1 to -801.7 14 270.0, 10:00. Which survey trees stand inside the fence?
5. Roof toward Old Main: from -793.7 31.1 272.1 to -844.8 22 207.3, 17:15. Can you see Old Main over the parapet?
6. The yard close up: from -778.1 3 298.3 to -785.1 -1.5 297.2, 10:00. Does the gravel lie clean on the ground, with no grass coming through?
7. Inside, sixth floor: from -807.6 22.3 264.9 to -794.0 21.8 292.1, 20:00. Do the strings of bulbs light enough to fight by?
## Needs from others
- Survey trees inside the site fence should go, if picture 4 or 6 shows any. The likely ones, in the model's axes: (6,30), (27,22), (-36,-13), (31,12), (-4,25). World positions follow once a picture confirms them.
- The brief puts James Street at the north-east corner. In `data/geo` it runs past the north-west one and Vista Street meets North Street at the north-east. I followed the data.
## Open
Steps 4 and 5: the rest of the site, the set, places and notes.
