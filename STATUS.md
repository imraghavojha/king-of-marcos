state: working
step: both jobs are done and pushed; the last before-and-after runs on `build` 68df753 are under way

## Take over
Merged with `build` 68df753. Outside my folders nothing is changed; what others need is in `src/sim/bosses/hooks/`.

**1. Every attack teaches before it kills** (in `basis.ts`, so it holds for every boss, also for new ones)
- The first time: 1.8 times the warning and never under 40 ticks, both arms thrown up, the signal `first/<attack>` for a larger sign, at least 25 health left to whoever is hit, and 3 s in which he begins nothing. Whoever was not there to see it, or joins later, gets the same once.
- **Mission 8, for its author: `08-staff.patch`**, the Herald as he is today. First staff blow raised for 1.6 s, later ones 0.7 s, and whoever leaves is not hit. After the first one 4 s of peace, later 2.4 s. Staff and falling weight never together.
- **What really happened at 52 s:** played again, the 98 points were two staff blows of 22 each **and the falling weight, 48**, which nobody had been taught either. So the patch teaches both. Beside his desk it is now 22 points at 1.6 s, the weight at 7 s (leaves 25 health), the next staff at 11 s.
- `08-herald.patch` (my own Herald) is up to date and goes **on top of** `08-staff.patch`.

**2. Places instead of health** (`works.ts`, `rider.ts`, `archivist.ts`; README, chapter "The place")
- **Archivist:** hurt, he goes between the shelves to the nook furthest from everybody, on a way where he is seen little, puts out the lamps he passes, and has to be found again by chain and tap. His staff breaks shelves. In the end he lays his book down and nothing protects him.
- **Captain:** a lance breaks in every ride, the next one is in one of four racks with timber round them. A wound is bound there. Walk in at the side, burn it, or shoot a hole with five bullets. One to four riders keep at the captain's side, and are sent at you while the wound is bound unless you are alone.
- Both are optional for a mission (`nooks`, `lamps`, `pens`, `company`). Without them all is as before.
- **How long it takes**, players who are not perfect, middle of 8 to 12 fights, for 1 / 2 / 3 / 4 people: Archivist **82 / 84 / 85 / 87 s**, without his place 18 / 11 / 11 / 13. Captain **66 / 65 / 62 / 60 s**, without 31 / 22 / 18 / 19. Bad players 70 to 110 s. Good ones are still quicker: Archivist 43 alone and 27 with four, captain 57 and 53.
- To try: `?mission=yard-archivist` and `?mission=yard-rider`.

**Patches**, all five tried together on `build` 68df753, order: `wounds`, `12-archivist`, `15-rider`, `08-staff`, `08-herald`. Number 12 now has the nooks and keeps the novices and the cane that is only heard nearby. Number 15 has the timber and the riders.

## Tested
RESULTS

## Pictures, please
1. `yard-archivist`, after the first wound, from 8 and from 16 m: how much does one see of him where the lamps have gone out? My test players see 16 m in the light and 8 m in the dark. **That is a guess, and the length of the fight hangs on it.**
2. `yard-rider`, a film of 40 s from the first ride on: does one understand that a lance is fetched, and that the way in is at the side?
3. Mission 8 with `08-staff.patch`: the first raised staff from 6 m. Is 1.6 s with both arms up large enough?
4. The timber pens in daylight on the field. Do they look like something of this army?

## Needs from others
- **Author of 8:** `08-staff.patch`, that is the fault from the lead's game. `08-herald.patch` only if you want him.
- **Authors of 12 and 15:** your patch, if you want them. For 12 lamps are possible as well, as props of yours: `lamps: [{ id, at }]`.
- **Client:** a larger sign for `first/<attack>`; the shield and the book on the back after `slings`; the captain without a lance after `broken`, with one after `lance`; racks in the pens; sound for `whistle`, `sends`, `shelf`, `lays`.
- **Whoever owns `src/sim/combat.ts`:** `wounds.patch`, as before.
- **Whoever takes over `src/sim/bosses`:** `build` still has the captain's dogs without the limit to the field's surroundings; it comes with this branch.
- **Whoever owns `control.ts`:** `helpless()` does not know the new `p.play` of `plays.ts`. If a boss or a net is near while somebody is being carried off, both could happen at once. I have not seen it happen.

## Open
- **Not judged:** whether it is fun, whether the dark is dark enough or too dark, how the timing feels. No person has played it. Test players show that it can be won and how long it takes, nothing else.
- **Alone and bad at it, the captain wins 4 of 12 times.** Without the place it is 3 of 12, so it lies in the rides and not in the place. On hard, players of the middle kind lose 2 of 8 alone. All other fights are won.
- **The Archivist hardly hurts anybody** (0 to 5 health in a fight). Test players creep. He may be too kind for people who creep, too.
- **Height is not used.** The other things were enough for the length. A ladder onto the shelves would be the next one to try.
- **The Herald has no place yet:** on empty ground he still lasts 3 to 12 s. His scenery could do for him what the shelves do for the Archivist.
- He chooses a nook in 0.6 ms. The very first time it took 8 to 12 ms, once per fight. That is one third of a tick.
- In mission 12 one can still go past him without a fight, and in 15 past the captain. If they have to be beaten, the next act needs `enter: 'done'`.
