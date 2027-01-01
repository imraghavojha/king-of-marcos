# Voices in missions 01–04

Direction against `948060b03`. [Casting sheet](sheet.json) and [61 proposed script changes](lines.md). Dialogue and game assets are unchanged.

I listened twice to the 670 available mission recordings in the sound team's snapshot and the three opening phone clips extracted from the film bank. The sheet follows `tools/audio/voice/script.py` with separate rows for the four playable voices. Shared crew responses and battle calls belong to the other sheets. A row’s distance is an acting target in metres. Game positions change. Situations group adjacent or alternate responses, with source links to the literal lines. Counts include unused material.

| Mission | Keep for review | Redo | Words | Missing |
|---|---:|---:|---:|---:|
| Quiet Hours | 16 | 76 | 16 | 2 |
| Toll Road | 18 | 126 | 23 | 0 |
| Dine In | 19 | 256 | 35 | 0 |
| New Year | 6 | 71 | 11 | 2 |

* In the first nine seconds of Quiet Hours the phone changes subject twice without a breath. The caller has 2.00, 1.45 and 1.35 seconds. The current interruptions are at 7.80 and 9.30 s. The proposed second line runs to 7.851 s. These are `film.call.1–3` in the effects bank. A normal voice pack alone cannot replace them.
* All four original engine pleas exceed the title subtitle’s 1.50 seconds (1.90–3.66 s). The picture holds the cab to 3.80. The film calls at 0.70 and the mission has a second engine beat after 1.50. Check for overlap in play before assuming a mixer fault. The mission and film owners should check this together.
* No current recordings for the running truck and spare sedan in 01, or the tower ropes and lit ladder in 04. Several existing roles change age or vocal register across cuts, especially Walt, the student and the guard. The cook sounds male despite the character being referred to as a woman. Recast as a continuous role.
* The last 47 rows have `availability` set. Seven are behind `HUNT = false`. The other 40 have no call I could find in this build. Keep these for the mission owners to check before spending recording time on them.
* The shared sound folder has `directors/m01-04/manifest.json` for each decision and `shortlist.json` for new takes where both the director and independent listener agree. Paths in the shortlist start at the sound folder. No in-game mix check or pack changes.

The casting validator at `cd64c331e` accepted all 677 rows. With one take requested, 590 had a role, 47 were marked inactive and 40 active keys had no role yet. Casting’s cook is still listed as a man in that revision. Check the role before generating the cooler exchange. Two keys also occur outside this set. The guard’s “Back a bit” plays in 04 and 10. Mohit’s “It’s coming down” lacks a 04 call, but 09 uses it. Preserve the 09 request if combining sheets.

## Auditions

The shared manifest uses paths relative to the director’s folder and preserves all refusals. [Shortlist](shortlist.json) contains only new files where both listeners agreed. The sheet’s 24 `accepted` entries record independent choices. These include one different choice and three conditional phone edits.

I heard all 316 audition files for 97 keys twice in shuffled groups including the incumbent where available. Casting rendered opening, engine edits and the five recast lines. I ran the first and support batches using VoxCPM2 with synthetic references, three takes each, through the model lane. For weak shouting and whispering references I called out over noise or pressed low with the urgent reference. See `originalHow`, `how` and each prompt in the shared manifest.

28 new files have both listeners' agreement. They include the neighbour’s balcony exchange, both motel sightings by Raghav and Dhruv, the missing truck start call and four of the five recasts. The new lower Aadin and Mohit engine pleas fit 1.50 s. The independent listener picked Aadin’s kitchen read `fee7214c8c7501cdd257.wav` over my `8ce6ce0fcad40922a92d.wav`. Both are listed in the manifest. Keep the disputed Dhruv engine edit for another listener too. The roommate’s urgent reference slips into British vowels. The herald should soften the second Walter.

## Opening phone

All three revised reads passed the independent comparison in `judge/accepted.json`, conditional on length and picture. **Do not install against the current cue times.** The dry files below are in `directors/m01-04/phone-edits/`. They must change together. The pickup begins at 3.08 s, the phone reaches the ear at 4.35, and the click stays at 9.30. Check the earlier “Hey” against the moving handset. Give clips 2 and 3 their full lengths because the mixer delays interrupted clips to the end of their slots.

| Stem | Proposed start (s) | Length (s) |
|---|---:|---:|
| breathe1.wav | 3.465958 | 2.268604 |
| breathe2.wav | 5.850563 | 2.000333 |
| slot3.wav | 7.955896 | 1.344104 |

I compared the call twice dry and twice through the narrow phone filter. The first slot edit pitched “You up?” high and rushed “hundreds of”. The new question stays lower and the caller takes air before the number. The alternative trim left a stray “it”. Exact edits are in `phone-edits/manifest.json`. Use only the dry stems for the film effects pipeline. In this build `tools/audio/sfx/film.py` calls `narrow` with two arguments while `lib/phone.py` declares one. The pack owner should resolve this before rebaking. My audition used the one-argument function.

## Follow-up and remaining work

The short batches use `casting/refs-v2.json`, two takes per line. The first 14 lines included a second pass at eight roommate calls and the student’s rescue warning, the student’s missing ladder warning and four versions of the warning from behind in mission 02. The lower reference helped the roommate. Both ladder calls still sound like children. Casting should replace the student reference before another attempt. The spare sedan and tower ropes still need voices.

533 active keys have no new takes here. 0 candidates await independent review. At the 96 percent cutoff I removed my waiting job before it rendered. No jobs remain. Both truck headcounts for Aadin and Mohit, the cell warning and both new herald calls passed. The ammunition calls, Walt’s back-window warning and the Quartermaster’s shield order still need work. Next, run the 13 lines of house.json with roles.json for the mechanic, clerk and tower warning. Then run the 12 lines of road.json with refs-v2.json. These sheets are in the shared director folder.
