state: ready
step: San Jacinto Hall (dorm-san-jacinto) is ready. Alamito and Cibolo are next, in that order; each will be reported here. McCoy is finished.
## Take over
`tools/city/heroes/dorm-san-jacinto/`: everything in the folder. `python3 tools/city/heroes/dorm-san-jacinto/model.py` makes the model; the old `model.mjs` only calls it now, so older build lists keep working. `NOTES.md` says what is measured and what is guessed.
- Outside: the surveyed bays, render over a stone ground floor, arcade, porch, tower with the lantern, hip roofs that cut into each other as on the aerial picture. The aerial picture also shows a big square roof in the court, joined to the front: that is the hall now.
- What one remembers: the hall. A tree nobody took down, the luggage nobody could carry, and a board where everyone who leaves hangs a brass tag from HERE to AWAY. Nine tags still say HERE. The army has nailed its own list under it.
- Inside: four loops of corridor with 26 open pairs of suites (52 living rooms, 104 bedrooms: stripped, packed in a hurry, lived in, soldiers), lounges in the corners, laundry, game room, parcels, office, study hall, long kitchen. All other suite doors are shut.
- The common room that existed is kept piece by piece (`common.bin`), at its old height; its fake window panes are left as they were.
- `hero.json` has `clear` now. Origin and turn are the old ones, so the mirrors in `dorm-kit/reflections.mjs` still fit.
## Tested
Here, on this machine:
- `try.sh dorm-san-jacinto`: 5089 panels, near 59,746, inside 152,031, far 2,027. Inside is above the budget of 120k and above Ingram (146,630). It says the building is 4 m taller than the survey: that is the lantern.
- `walk.sh dorm-san-jacinto 0,-26,0.3`: all 237 named places reached, with and without the set `occupied`.
- `ways.sh` (new, in the folder, for any hero): only bedrooms have one door; everything else has two ways round.
- `supports.ts` (in the folder, takes a slug): no single piece costs more than 3 others; with the ground storey gone nothing above stays up.
- The same model came out of two runs.
- Not done: the game itself was never started, no frame rate, no night light, no mission. I looked with a small renderer of my own (flat colours, no lamps). `settle.mjs` was not run. `sim` tests and types were not run again since McCoy; nothing outside hero folders has changed.
## Pictures, please
World metres, camera then target. Clear weather. San Jacinto:
1. Front, porch and tower, 16:00: (-466.8, 1.3, 212.2), (-484.0, 6.3, 256.5)
2. Whole building from the air, 10:00: (-432.2, 42.3, 188.4), (-479.7, 2.3, 283.2)
3. West steps, down in the lane, 16:00: (-411.7, -5.3, 302.5), (-434.6, 0.8, 286.0)
4. Hall: tree, stair, gallery, 22:00: (-472.9, 0.3, 285.1), (-485.5, 1.3, 275.0)
5. Key board, 22:00: (-477.5, 0.3, 275.3), (-472.3, 0.9, 274.1)
6. Laundry, 22:00: (-472.6, 0.3, 266.6), (-461.4, -0.5, 264.6)
7. Corridor on level 2 with the packs, 22:00: (-455.8, 4.3, 260.1), (-446.2, 3.8, 258.4)
8. Kept common room, 22:00: (-482.9, 4.3, 262.8), (-487.5, 3.7, 261.1)
9. Court with the fountain, 10:00: (-487.9, 0.5, 293.6), (-501.9, -1.1, 283.7)
What to look for: is the render too orange, is the pink of the roofs right, is any corridor or bedroom too dark, do the panes look blue by day.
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
- `tools/city/heroes/dorm-kit/exteriors.mjs` still lists `alamito` and `cibolo`: whoever runs it would write the old shells over the new models. Please take the two lines out once those halls are ready.
- `src/client/stage/campus.ts` loads `lights.json` only for `quad-*` and `old-main`; `landmark-*` and `dorm-*` have one too.
- `tools/city/heroes/theatre-center/bake.mjs` made `probes.bin` for the old, smaller San Jacinto; it needs a new run if it is still used. `docs/CAMPUS.md`: San Jacinto is `shell` and can become live.
## Open
McCoy: the six pictures inside were promised for tonight; I would change what they show.
