# Research Greenhouse (RESG): places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Shade house | -779.62 | -2.59 | 316.45 | black cloth on poles, two sides rolled up, trees in pots under it |
| The unfinished house | -771.91 | -3.1 | 326.94 | hoops without film: no cover from sight |
| Head house, street door | -749.45 | -3.48 | 308.99 | stands open |
| Head house, yard door | -763.19 | -3.43 | 315.76 | a wide opening, 2.8 m |
| House 1, first yard door | -755.3 | -3.78 | 325.49 | one door for each of the four rooms |
| House 2, lower door | -754.56 | -4.55 | 363.55 | wide enough for a cart |
| Lab, street door | -717.96 | -4.74 | 341.67 | steps |
| Yard | -755.66 | -3.96 | 333.53 | gravel, compost bays, rain cistern |
| Shade house, open side | -775.03 | -2.88 | 315.25 | cloth rolled up |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Beds in the potting shed | -755.28 | -3.33 | 312.13 | three beds and a lantern, near the boiler's warmth |
| Lookout in the pot loft | -761.76 | -0.58 | 305.27 | sees Sima Hall's gate through the louvre |
| The clerk's table | -730.12 | -3.78 | 349.89 | counts the king's tomatoes in the violet light |
| Bed in the warm house | -739.87 | -3.7 | 337.47 | somebody found the warmest place on the hill |
| Fire in the yard | -763.11 | -3.66 | 323.95 | it flickers on every pane |
| Shooting range between the hoops | -769.45 | -3.26 | 330.71 | two straw targets |

## Inside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Propagation | -749.41 | -3.7 | 323.05 | Room 1: seed trays, a mist line |
| Violet room | -745.96 | -3.7 | 328.32 | Room 2: grow lamps, circuit `grow`; whoever stands here at night is seen from everywhere |
| Drought trial | -741.59 | -3.7 | 335.02 | Room 3: the plants dry out by design, sign "do not water" |
| Warm house | -738.5 | -3.7 | 339.93 | Room 4: bananas and a lily pond; the leaves hide a person |
| Wild rice tanks | -744.01 | -3.78 | 357.85 | Texas wild rice in moving water, six tanks to crouch behind |
| Tomato rows | -732.39 | -3.78 | 351.57 | green walls on strings: they hide people and stop nothing |
| Teaching lab | -725.79 | -3.78 | 341.07 | microscopes, a window onto the tomatoes |
| Pump room | -721.25 | -3.78 | 348.85 | nutrient tanks A, B and acid |
| Potting shed | -758.94 | -3.33 | 309.88 | benches, soil, tools |
| Boiler room | -765.42 | -3.33 | 307.7 | fire, circuit `heat` |
| Store | -761.06 | -3.33 | 306.49 | yellow shelves with canisters |
| Greenhouse office | -758.26 | -3.33 | 302.95 | desk, files |
| Pot loft | -761.48 | -0.58 | 305.32 | over the small rooms, a louvre toward Sima Hall and one toward House 1 |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`grow` 11, `heat` 8, `house` 18, `occupied` 5, `walk` 5

# The research greenhouses (c64502, c64503, c23273, c30460, c36008)

Build: `python3 tools/city/heroes/west-greenhouses/model.py`, then `hero.ts build west-greenhouses`. Checks: `python3 clash.py`, `quad-kit/walk.ts west-greenhouses`, `science-kit/walk.sh west-greenhouses -3,-11,0` (with and without `--without occupied`).

## Known
- Outlines, turn, eaves and ridges, the ground: the survey (`hero.json`, `land.json`).
- Pale roofs on House 1 (c64502) and House 2 (c23273), red roofs on the head house (c64503) and on the street end of House 2, black shade cloth on c30460, bare ground where c36008 stands on paper: the aerial photograph.
- Four spurs of the footpath to four doors in the yard wall of House 1: the survey's paths. So House 1 has four rooms.
- Glass, benches, seedlings, heaters, violet lamps, a potting shed: the brief.

## Guessed
- What grows where, all rooms of the head house and of the lab, every door except the four, the loft, the yard's furniture.
- c36008 as a house that has only its hoops yet. The survey knows a building, the aerial shows none.
- Texas wild rice in the tanks. The plant is real, grows only in the San Marcos River and is endangered; that this yard keeps it is invented.
- The sign, the trial numbers and the notices.

## Glass
The game's glass is opaque and shows a painted room behind each pane. A greenhouse of it would hide everybody. So:
- Every pane IS a panel, build `glass`: it stops people, breaks from one shot, falls as shards. There are about 390, each about 1.8 m wide.
- What one sees of a pane is what clings to it: glazing bars, mist at its foot, algae in the corners, the summer's shading paint, washed off in streaks from the gutter up. Between that one looks through.
- `CLEAR` in `plan.py` waits for a real clear pane. Put the material's name there and every pane gets its sheet.
- Broken glass gives nobody away yet. STATUS.md says what the simulation needs.

Who is seen: the violet room and the tomato rows are lit all night, so anyone in there shows from Sima Hall and from the street. Who hides: behind tanks and benches, between the vines (they hide and stop nothing), among the bananas in Room 4.

## How it is built
- `plan.py` frames, levels, colours; `glass.py` one way to build a glass house, used for both; `house1.py`, `house2.py` (with the lab), `head.py`, `shade.py`; `growing.py` plants; `gear.py` heating, lamps, furniture; `grounds.py` the yard; `camp.py` the set `occupied`; `far.py`; `walks.py`.
- `common.py` comes from `west-thornton`, which must be there.
- A roof pane rests on the two posts at its sides (`need` 0.5). A lost post takes its half of the truss with it, and a bay falls when both its posts are gone.
- Benches, tanks and most plants lie in the outer mesh, because rooms are only drawn within 7 m and here one looks in from the street. Seedlings, fruit and tags come close by.
- The stage says about 98 panels still stand with the ground storey gone. That check leaves floors in place, and the walls of the lab and the shed stand on their floors.
- `clear` keeps the survey's trees out of the houses and the yard. The trees along the street stay.

## Circuits
`grow` violet lamps, `house` white lamps, `heat` heaters and boiler, `walk` lamps over the doors and in the yard, `occupied` lanterns and the fire.

## Sources
Only the project's own survey data. No photographs, drawings or texts from outside were used.
