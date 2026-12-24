## Confirmed and guessed

- **Confirmed:** outline, heights, tan walls with broad dark blue windows and a deep cornice, round theatre (student-circle panorama).
- **Corrected:** it has no giant arch. The photo in the reference folder that shows one is Flowers Hall.
- **Guessed:** the entrance and its steps, window count, lobby. Only the lobby can be entered.

## Rooms (second round)

Everything that was there kept its number, name, place, size and opening; `../quad-evans/places.test.ts` compares the model with `before.json`.
`rooms.py` only adds, at the end of the panel list, with the furniture of `../quad-evans/stock.py`.

- Behind the lobby's three shut doors lay one empty hall of 50 by 20 m. Light walls (`r.*`) divide it now. They reach the ceiling to the eye only; the body ends 0.4 m lower, so that no old floor rests on them.
- **West, the past (cream, brown, gold):** lobby with a time line and a high bicycle; the school of 1903 with iron desks for two, slate board, stove and dunce's stool; uniforms of the band, of soldiers, nurses, gymnasts and graduates; the museum with the town of 1903 under glass, the bell with its crack, the tip of the tower, class photographs with an empty frame for 2026.
- **What nobody else has:** "Three rooms, three times", the same student room in 1911, 1957 and 1985, open towards a gallery behind ropes.
- **East, the health professions (white, sea green):** ward with practice beds, remedies of a hundred years ago, history, breath with an iron lung.
- **The surprise:** at the end of the ward a curtain is drawn. Behind it the patients play cards, and the skeleton is winning.
- Names, remedies, sayings and dates are invented for this building. No outside source was used.

Checks: `../quad-evans/check.sh quad-centennial -13.35,-41.8,2.6` after `model.py`.

### Found in the structure and left as it is

- There is no way up. Only the ground floor of the north block can be reached.
- A few ground slabs carry most of their row: `B.f0.1` alone brings 75 old panels down, `pad.1` or `pad.2` 77.
