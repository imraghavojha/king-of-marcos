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
