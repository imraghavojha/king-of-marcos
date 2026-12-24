state: done
step: all 5 are on this branch, not only the outside. New since the last report: the open floors can be read from the street, as wished. The pictures below are still wanted; I will act on them
## Take over
`tools/city/heroes/sima-hall/`, all of it. Build it with `python3 tools/city/heroes/sima-hall/model.py`, then `hero.ts build sima-hall` or the stage. It replaces `c289924` and brings its own ground cuts in `hero.json`.
## Tested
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
## Needs from others
- `occupied` has to be hidden everywhere but in its mission.
- `src/client/stage/campus.ts`, near line 135: lamps of the circuit `occupied` should follow the set, as `camp` and `chapel` do. Now they follow the power and would burn with the set hidden.
- Paint the ground inside the site fence as gravel or dirt.
- Survey trees inside the fence should go, if picture 4 or 6 shows any. Likely ones, world x z: (-765.8, 274.5), (-774.1, 295.4), (-808.1, 231.9), (-784.1, 299.2), (-770.6, 264.4).
- `docs/CAMPUS.md`: the row of Sima Hall still says "missing".
## Open
- `origin/build`, as I can fetch it, does not hold `sima-hall/` yet. If step 1 is merged on the Mac, it is not pushed.
- The brief puts James Street at the north-east corner. In `data/geo` it runs past the north-west one. I followed the data.
- The slabs add up to about 143,000 sq ft, not 168,000. `NOTES.md` says why.
- Steps 4 and 5 came as one commit, not two.
