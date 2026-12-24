# Derrick Hall: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Derrick, lower floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| South door | -305.14 | -7.24 | 0.81 | from the Quad |
| Lower corridor | -309.95 | -7.24 | -4.68 | 2.8 wide |
| South wing corridor | -326.27 | -7.24 | 27.39 | doors at the far end and on the east side |
| Classroom 101 | -321.63 | -7.24 | 20.18 |  |
| Classroom 104 | -318.38 | -7.24 | 0.03 |  |

## Derrick, upper floors and stairs

| Place | x | y | z | Note |
|---|---|---|---|---|
| North door | -318.58 | -3.59 | -33.26 | level with the lane behind |
| Entrance corridor | -318.03 | -3.59 | -19.2 | 2.8 wide |
| East door | -291.46 | -3.59 | -20.48 |  |
| Classroom 201 | -323.56 | -3.59 | -15.4 |  |
| Classroom 202 | -315.46 | -3.59 | -29.65 |  |
| North stair, foot | -312.25 | -7.24 | -5.26 | climbs to the fourth floor |
| South stair, foot | -324.22 | -7.24 | 13.17 | climbs to the fourth floor |
| Fourth floor corridor | -309.95 | 3.76 | -4.68 | looks over the stallions |

## Statues

| Place | x | y | z | Note |
|---|---|---|---|---|
| Fighting Stallions, east side | -300.05 | -7.95 | 34.31 | the seats are 0.48 and 0.36 high; the ridden horse is the southern one |

## Pickard Street, the site

| Place | x | y | z | Note |
|---|---|---|---|---|
| The hole | -313.9 | -5.54 | -47.44 | a ramp leads out to the west; nobody can climb the sides |
| Water under the street | -312.0 | -5.54 | -50.0 | a grating that nothing breaks; the shaft is below |
| Way round | -314.94 | -2.68 | -40.43 | between the fence and the house, always free |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`derrick0` 34, `derrick1` 57, `derrick2` 45, `derrick3` 47, `site` 5, `statues` 1

## Confirmed and guessed

- **Confirmed:** outline, heights with the penthouse over the south wing, paired square windows between solid piers. Geography, languages, mathematics lab and the soil room are in the real house. Pickard Street behind it is closed from 23 November 2026 to 12 March 2027 (`docs/CAMPUS.md`).
- **Guessed:** number of storeys on each side of the slope, all rooms, stairs and doors, what the site looks like inside its fence.
- **Invented:** the water under the street, and everything the house knows about it.

## The house

- **What nobody else has:** the town in relief, second floor. A model of 8.4 by 5.4 m to walk round, made from the game's own ground with 148 of its houses and a red lamp where one stands.
- **The surprise:** a cave under Pickard Street. The drill cores stand in the site office on the lower floor, the cave club on the fourth has drawn the section, and at the bottom of the hole behind the house there is clear water under a grating.
- **Floors:** below, laboratories, languages and the site office; second, the two lecture halls "The sky" and "The earth", model parliament and geography; third, languages; fourth, what did not fit elsewhere: cave club, chess, seedlings, old reliefs, the southern sky. Each corridor carries the theme of its storey (the river, "good day" in twelve languages).

## For missions

- `places.test.ts` proves that all 2,309 panels of before the furnishing keep name, number, place, size, opening and strength. New panels come after them and are called `x.*` (rooms) and `site.*`.
- Set `site`: fence, signs, digger, pipes, hut and lamps of Pickard Street. Without it the hole stays, with its grating and plates, which nothing breaks. The street can be walked past the hole on the far side, and between fence and house.
- The ground cuts of the site are the fourth and later entries in `hero.json`; the first three are the old ones.

## Files

`model.py` shell, then `rooms.py`, then `site.py`. Shared with the neighbours: `../quad-math/pieces.py` (furniture), `panes.py` (blinds, no curtains), `collapse.ts`, `frozen.ts`. `relief.ts` writes `relief.json` and `houses.json`; `land.json` comes from `../sima-hall/survey.ts 62 quad-derrick`. Both only have to run again when the ground changes. All data is the game's own; no outside source was used for the rooms.
