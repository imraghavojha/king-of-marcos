state: ready
step: 6 of 8 can go in: Thornton House and its garage (`west-thornton`). I carry on with 7, the greenhouses; then 8, the ground between them and the fence. Sima Hall (1 to 5) is finished; I will act on its pictures
## Take over
`tools/city/heroes/sima-hall/`, all of it. Build it with `python3 tools/city/heroes/sima-hall/model.py`, then `hero.ts build sima-hall` or the stage. It replaces `c289924` and brings its own ground cuts in `hero.json`.

`tools/city/heroes/west-thornton/`, all of it: `python3 tools/city/heroes/west-thornton/model.py`, then `hero.ts build west-thornton`. It replaces `c23881` and `c32966` and brings cuts and `clear` in `hero.json`.
## Tested
Thornton House:
- `model.py`: 823 panels, 30,124 triangles outside, 54,903 inside, 327 far. Two builds with different hash seeds give the same five files. No panel floats.
- `quad-kit/walk.ts west-thornton`: 13 of 13 routes finish, from the cellar to the attic, down the iron stair, and through the garage and its loft.
- `science-kit/walk.sh west-thornton 2.1,20,-2.8`: every place in `PLACES.md` is reached, with `occupied` and without it.
- `clash.py`: none of 129 solid things stands in a wall or a doorway.
- Not tested: the running game, textures and light. `tests/sim` was not run again, nothing outside the hero folders changed.

Sima Hall:
- `model.py`: 2,951 panels, 59,902 triangles outside (limit 60,000), 115,044 inside (limit 120,000), 930 far. Two builds in a row give the same file. No panel floats.
- `quad-kit/walk.ts sima-hall` from the stage: 13 of 13 routes finish.
- `science-kit/walk.sh sima-hall`: every place in `PLACES.md` is reached from the street, with `occupied` and without it. With `--ways`, only the hoist deck depends on a single door, as intended.
- Every floor has at least three separate ways from north to south (own script on the simulation's collision; not in the folder).
- Supports: one lost column takes the columns above it. Four in a line on level 2 take 250 panels, on level 4 189. One lost wall takes no floor (tried on an outer, a core and a partition panel). Taking out `occupied` takes nothing else.
- The stage prints one note: 14 panels stand with the ground storey gone. They lean on the lift shaft, whose walls stand on the ground slab, and that check leaves the slab in.
- `clash.py`: none of 259 solid things stands in a wall, a doorway or over a hole.
- `tests/sim` 291 of 291 and `tsc --noEmit` clean, both on the final state.
- Sight from the street: `look.ts --people people.json` puts figures on the open floors and says how much of each one shows. From across North Street, a person at the slot edge shows 60 % on level 5, 59 % on 6 and 48 % on 7. From the south-east corner, people in the hall show 38 to 78 %, except one at the foot of the ramp (8 %).
- What stays hidden: slot levels 3 and 4 lie behind the terrace, and people more than about 3 m from a slot edge behind the slab. Straight before the street gate, the skip and the wall being cast hide the hall floor; its gallery and the terrace show.
- Not tested: anything in the running game, on a graphics chip, or with several players. The look was only judged with `look.ts`, which shows shape and colour, not textures or the game's light.
## Pictures, please
Camera and target in world metres, x y z. Clear weather.
1. North Street: from -748.9 -1.8 284.8 to -791.7 11 268.1, 10:00. Is the brick tone right, and do the two tones differ too much?
2. James Street: from -757.0 6.4 222.6 to -791.6 12 262.1, 10:00. Does the grey sheathing read as a building site, not as finished cladding?
3. South-east, low: from -758.1 -1.2 298.6 to -791.9 10 282.1, 16:30. Is the open hall under the terrace deep and dark enough, or black?
4. Academy Street through the trees: from -857.9 9 281.1 to -801.7 14 270.0, 10:00. Which survey trees stand inside the fence?
5. Roof toward Old Main: from -793.7 31.1 272.1 to -844.8 22 207.3, 17:15. Can you see Old Main over the parapet?
6. The yard close up: from -778.1 3 298.3 to -785.1 -1.5 297.2, 10:00. Does the gravel lie clean on the ground, with no grass coming through?
7. Inside, sixth floor: from -807.6 22.3 264.9 to -794.0 21.8 292.1, 20:00. Do the strings of bulbs light enough to fight by?
8. Horses in the hall: from -778.8 0.2 287.8 to -783.6 -0.8 279.2, 20:00, `occupied` shown. Do the horses read, and is the lantern enough?
9. Slot, by day: from -747.7 -0.1 271.8 to -791.7 13 270.1, 16:30, `occupied` shown, a few people on levels 5 to 7 near the edge. Do they read as people moving?
10. Loading deck, level 7: from -793.7 26.7 271.1 to -786.6 25 266.2, 16:30. Is it clear that one can step out there?
11. The same as 9 at 20:00. Do the lamps at the slot edges show who moves there?
12. Terrace hall from the corner: from -766.3 -1.6 310.5 to -785.0 2 288.2, 16:30, a few people in the hall. Is the frame readable behind the bare wire fence?
Thornton House:
13. Porch from West Woods Street: from -720.4 0.2 268.6 to -734.5 5.8 248.9, 10:00. Does it read as a house of 1907 and not as a new one? Is the metal roof too bright?
14. The porch gable from the greenhouses' side: from -735.5 0.6 274.2 to -734.0 5.8 253.1, 16:30, `occupied` shown. Is the king's cloth under the window too much?
15. Photographs: from -734.1 5.3 251.6 to -733.0 5.2 250.8, 20:00. Do the empty ovals read as cut-out faces from two metres?
16. Hall from the back door: from -738.5 5.3 243.2 to -732.7 4.8 253.5, 20:00. Is it light enough, and is the stair clear?
17. Meeting room: from -723.4 5.3 243.9 to -725.6 4.5 249.9, 16:30. Striped wallpaper, table, sliding doors: too dark or right?
18. Attic: from -724.0 8.6 243.0 to -735.9 8.0 249.6, 20:00, `occupied` shown. Do the bulbs and lanterns leave it readable?
19. Attic, table with the cut-out faces: from -732.8 8.5 255.4 to -733.6 7.7 256.9, 16:30. Can one tell what is on the table?
20. Garage from the drive: from -747.6 5.0 239.9 to -761.4 5.8 245.9, 10:00. Open bay against the light: does one see the cart and the car?
## Needs from others
- `occupied` has to be hidden everywhere but in its mission.
- `src/client/stage/campus.ts`, near line 135: lamps of the circuit `occupied` (Sima Hall, Thornton House) should follow the set, as `camp` and `chapel` do. Now they follow the power and would burn with the set hidden.
- Paint the ground inside the site fence as gravel or dirt.
- Run `tools/models/vegetation/settle.mjs` again. Sima's `hero.json` now has `clear` with the area inside the site fence, so trees and grass leave it.
- `docs/CAMPUS.md`: the row of Sima Hall still says "missing".
- A wish: creaking boards. `west-thornton/PLACES.md` lists eight loose boards under "Creaking boards". A step there could call `s.noise` with a sound of its own, so that one hears people in the house. The sim has no such place today.
## Open
- Thornton House, a question for the story: every face in the hall's photographs has been cut out, and the ovals stand in a jar in the attic. Nothing explains it. Say so if a mission wants the reason, or if it should go.
- The brief puts James Street at the north-east corner. In `data/geo` it runs past the north-west one. I followed the data.
- The slabs add up to about 143,000 sq ft, not 168,000. `NOTES.md` says why.
- Steps 4 and 5 came as one commit, not two.
