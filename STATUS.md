state: working
step: San Jacinto Hall (dorm-san-jacinto), then Alamito and Cibolo. McCoy is finished; its second round is on this branch, but `origin/build` still holds the first one (identical to 0ec5422).
## Take over
`tools/city/heroes/landmark-mccoy/`: everything in the folder. New files: `colours.py`, `marvels.py`. Make the model with `python3 tools/city/heroes/landmark-mccoy/model.py`. `hero.json` has `clear` now, so `tools/models/vegetation/settle.mjs` must run again, or the oak stays in front of the name.
What changed, by your list:
- Brick: warm tan with a little pink, `#bfa389` on the wall (red to green 1.17). The low walls and the darker bricks follow.
- Diamond band: only a slightly darker brick now, no light stripe.
- Entrance: `clear` covers forecourt, steps, paths and every outer door. The survey oak at (-595, 110) that hid the name is inside it; the one further down the street stays. A small oak and a yucca stand right and left of the steps, in the plant boxes, as part of the model.
- Panes: tagged as offices, see "Needs from others": the shader has no kind for offices yet. Off-white blinds of our own hang inside some windows.
- Names: McCoy keeps its name; only the university is TEXAS SLATE.
## The inside, floor by floor
"Could I tell this floor from the others?" Before: by the number in the atrium and the carpet; in most rooms not. Now each floor has its own wall colour with a band up to a chair rail, in every room.
"Is there one thing here I would tell a friend about?"
- Level 1, ochre. Before: no, only stores. Now a round vault door, two metres across, stands open in the strong room, with a wall of deposit boxes behind it.
- Level 2, stone and red. Yes already: the trading room with its wall of screens, the ticker, and the machine that sorts coins.
- Level 3, green. Before: only the view. Now the bell that opens the trading day hangs over the trading room.
- Level 4, blue. Before: no. Now an abacus 2.3 m high stands behind the tall windows, set to 2026.
- Level 5, walnut. Yes already: thirty gold coins hang under the skylight, at eye level.
Also found and mended: the mail room had no wall at one end; slits at the corners of the round bay; a slit along the side wall of lecture hall 1; bare tables (papers and folders lie on some now).
## Tested
Here, on this machine, with `build` merged:
- `try.sh landmark-mccoy`: 3804 panels, near 66,335, inside 146,086, far 580. Below Ingram (77,299 and 146,630), inside only just, and above the budget of 60k and 120k. No panel hangs loose.
- `walk.sh landmark-mccoy 26.5,31,-0.4`: every named place reached, with and without the set `occupied`, the new ones too.
- With `--ways`: four places have only one door, as before: the store under the seats, the canopy, the sacks on it, and an office on level 5.
- `supports.ts`: all good; with the two lowest storeys gone nothing stays up.
- The same model, lamps and places came out of two runs.
- Types, and all 300 tests in `tests/sim`.
- Not done: the game itself was never started. I looked with a small renderer of my own (flat colours, no lamps, no textures). No frame rate, no light at night, no mission 14 played in here. `settle.mjs` was not run.
## Pictures, please
World metres, camera then target. 10:00, clear, unless it says otherwise.
Inside, six:
1. Vault door from the common room: (-561.2, 2.2, 139.6), (-567.7, 1.8, 142.4)
2. Trading room, screens, ticker and coin machine: (-570.2, 6.6, 139.1), (-564.3, 6.5, 149.9). Once more at 22:00 with only the circuit `occupied` on, if you can.
3. Bell over the trading room: (-561.3, 10.9, 145.2), (-561.1, 10.3, 148.6)
4. Abacus behind the tall windows: (-594.1, 15.4, 130.4), (-589.8, 14.8, 131.6)
5. Coins and all floors of the atrium from the top gallery: (-553.5, 19.8, 135.4), (-571.3, 19.2, 129.1)
6. Round lecture hall from the top row: (-592.8, 19.6, 119.5), (-579.1, 14.6, 129.6)
Outside:
- Curved wall, new camera, 2 m above the ground there: (-611.9, 13.2, 106.6), (-574.9, 12.6, 124.0). If a tree stands in the line: (-610.1, 6.2, 127.8), (-574.9, 12.6, 124.0)
- Entrance again, for the brick, the band and the oak: (-603.2, 3.8, 150.3), (-590.9, 7.6, 134.6)
What to look for: is the brick right in soft light and not too pale in the sun; is the name free; is a wall colour too strong inside; is any room too dark or burnt out.
## Needs from others
- **Window panes for offices**, `src/client/world/buildings/material.ts`, `makeGlass`. I looked it up: no kind for offices exists there or in `look.ts`. The kind comes from `third`, a random number from the pane's seed: below 0.42 blinds, below 0.62 half blinds, else often curtains. A hero cannot choose. My proposal: a pane written `glass#rrggbb@0.6` (any number from 0.5 up to 0.85; no other hero uses that range) means office. McCoy's panes are written so. Three small changes; with them on a copy, the type check passes:
  1. after `shop = step(0.95, vInfo.y)` add `, office = step(0.5, vInfo.y).mul(sized.oneMinus())`
  2. `cloth = step(0.42, kind).mul(shop.oneMinus())` gets `.mul(office.oneMinus())` behind it
  3. `slats = vec3(0.66, 0.63, 0.55).mul(` becomes `slats = mix(vec3(0.66, 0.63, 0.55), vec3(0.78, 0.76, 0.7), office).mul(`
  Any other building gets it by writing its panes with `@0.6`. Until this is in, McCoy shows curtains as before.
- `tools/models/vegetation/settle.mjs` must run again for `clear`.
- Mission 14 has a temporary porch, structure 140002 in `content/missions/14-office-hours/places.ts`. The real street stair door is behind it now at (-580.2, 2.34, 143.7): the porch can go, and the areas `door` and `inside` can move in. The door opens onto the landing between levels 1 and 2.
- `docs/CAMPUS.md`, row McCoy (c37961): `shell` can become live.
- The set `occupied` shows until somebody hides it. Mission 14 wants it; other missions may not.
- If the ticker is to run, the game needs a moving texture. The letters are lit but stand still.
## Open
Nothing that needs no answer. If the pictures show something, I would change that.
