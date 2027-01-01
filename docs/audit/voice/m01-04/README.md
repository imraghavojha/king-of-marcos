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
* The shared sound folder has `directors/m01-04/manifest.json` for each decision and `shortlist.json` for new takes where both the director and independent listener agree. Paths in the shortlist start at the sound folder. No in-game mix check or pack changes.

The casting validator at `cd64c331e` accepted all 677 rows. With one take requested, 590 had a role, 47 were marked inactive and 40 active keys had no role yet. Casting’s cook is still listed as a man in that revision. Check the role before generating the cooler exchange. Two keys also occur outside this set. The guard’s “Back a bit” plays in 04 and 10. Mohit’s “It’s coming down” lacks a 04 call, but 09 uses it. Preserve the 09 request if combining sheets.

## Auditions

Casting’s opening and engine edits plus the director’s first and support batches cover 79 keys. The 247 performances and edits were heard twice in shuffled groups with the existing take wherever present. I used VoxCPM2 with casting’s synthetic references, three takes per key, in the shared lane. To keep the voices recognisable I used an urgent voice called out over noise or pressed low instead of the weaker shouting and whispering references. The specific changes are in the manifest.

Fourteen new performances have agreement from both listeners, including Raghav at the stalled truck, Dhruv in the kitchen, the neighbour on the balcony, both motel sightings by those friends, and the previously absent call that the truck is running. Keep Aadin out until the high, childlike register is addressed. The roommate’s urgent voice repeatedly switches into British vowels. The herald should soften the second Walter. The two listeners chose different edits of Dhruv at the wheel. Hold for another listener. Mohit’s existing read has the stronger plea in my comparison. At 1.90 s it would need the title subtitle to end at 2.60 s.

**Phone.** In `directors/m01-04/phone-edits/`, audition `slot-mix.wav` beside `old-mix.wav` before exchanging anything. I compared three new timings and the packed call twice in shuffled order, with a narrow phone channel, the packed line bed and the 9.30 disconnect. The version keeping all three original windows won on the audible change from warning to disbelief. The second phrase still runs fast. Check “walking on it” with an independent listener. For that version, use the dry stems `slot1.wav`, `slot2.wav`, `slot3.wav` (1.981, 1.447, 1.344 s). The mix files are listening aids only. Edit decisions and timing are in `phone-edits/manifest.json`. The current `tools/audio/sfx/film.py` calls `narrow` with two arguments while `lib/phone.py` declares one. The pack owner should resolve this before rebaking the call. The comparison used the one-argument function.

[Agreed new files](shortlist.json) lists exact paths, durations and both listening decisions. Only that subset goes to the pack owner, still subject to checking identity and timing in the game. In the shared manifest `selected` also nominates files for the independent listener. The independent listener accepted the horses interruption, but the pitch on “You up?” and the rush through “hundreds of” failed. Hold the set of three. See the independent calls in `judge/decisions-seventhb.json`. The other 551 active keys outside the first 79 have no new takes in this review. The mission owners have the wording proposals. The next batch in the model queue is `directors/m01-04/next.json`, including the roommate retest with a conversational reference, the missing ladder call and selected dialogue from 02–04. Its output will be under `next/`.

**Phone retest.** In a second blind comparison, twice dry and twice through the filter, `breathe1.wav` and `breathe2.wav` gave “You up?” a lower register and the count a moment to land. I nominated them for listening with `slot3.wav`. They require new cue times at 3.466, 5.851 and 7.956 s. Pickup starts at 3.08 but the hand reaches the ear only at 4.35. Check that earlier start against the picture before changing cues. Do not pack this set yet. The alternative `trim` leaves a stray “it” and `close` jumps in pitch. See `phone-edits/manifest.json`.
