# Voices in missions 01–04

Direction against `948060b03`. [Casting sheet](sheet.json) and [61 proposed script changes](lines.md). Dialogue and game assets are unchanged.

I listened twice to the 670 available mission recordings in the sound team's snapshot and the three opening phone clips extracted from the film bank. The sheet follows `tools/audio/voice/script.py` with separate rows for the four playable voices. Shared crew responses and battle calls belong to the other sheets. A row’s distance is an acting target in metres. Game positions change. Situations group adjacent or alternate responses, with source links to the literal lines. Counts include unused material.

| Mission | Keep for review | Redo | Words | Missing |
|---|---:|---:|---:|---:|
| Quiet Hours | 16 | 76 | 16 | 2 |
| Toll Road | 18 | 126 | 23 | 0 |
| Dine In | 19 | 256 | 35 | 0 |
| New Year | 6 | 71 | 11 | 2 |

* In the first nine seconds of Quiet Hours the phone changes subject twice without a breath. The caller has 2.00, 1.45 and 1.35 seconds. Preserve the interrupted endings at 7.80 and 9.30. These are `film.call.1–3` in the effects bank. A normal voice pack alone cannot replace them.
* All four engine pleas exceed the title subtitle’s 1.50 seconds (1.90–3.66 s). The picture holds the cab to 3.80. The film calls at 0.70 and the mission has a second engine beat after 1.50. Check for overlap in play before assuming a mixer fault. The mission and film owners should check this together.
* No current recordings for the running truck and spare sedan in 01, or the tower ropes and lit ladder in 04. Several existing roles change age or vocal register across cuts, especially Walt, the student and the guard. The cook sounds male despite the character being referred to as a woman. Recast as a continuous role.
* The last 47 rows have `availability` set. Seven are behind `HUNT = false`. The other 40 have no call I could find in this build. Keep these for the mission owners to check before spending recording time on them.
* In the shared sound folder, `directors/m01-04/manifest.json` tracks takes. No independent review or in-game mix check yet. Next, use the casting team's READY instructions for the film and early kitchen calls, then the other active rows. Blind-compare candidates before offering any to the independent listener.

The casting validator at `cd64c331e` accepted all 677 rows. With one take requested, 590 had a role, 47 were marked inactive and 40 active keys had no role yet. Casting’s cook is still listed as a man in that revision. Check the role before generating the cooler exchange. Two keys also occur outside this set. The guard’s “Back a bit” plays in 04 and 10. Mohit’s “It’s coming down” lacks a 04 call, but 09 uses it. Preserve the 09 request if combining sheets.
