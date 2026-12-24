state: done
step: every attack teaches before it kills, and the Archivist and the captain have places instead of more health

## Take over
Merged with `build` 8529f1c. Outside my folders nothing is changed; what others need is in `src/sim/bosses/hooks/`.

**1. Every attack teaches before it kills** (in `basis.ts`, so it holds for every boss, also for new ones)
- The first time: 1.8 times the warning and never under 40 ticks, both arms thrown up, the signal `first/<attack>` for a larger sign, at least 25 health left to whoever is hit, and 3 s in which he begins nothing. Whoever was not there to see it, or joins later, gets the same once.
- **Mission 8:** while I worked, its author took over the Herald from `src/sim/bosses` in their own `fight.ts`, with a lesson of their own around him. My two patches for 8 are therefore gone. Their code steps back by itself once the basis brings the rule, and this branch does: both together, the first staff blow comes 1.3 s after it is raised (1.5 s before) and leaves 25 health. Their test and mine pass.
- **What really happened at 52 s,** played again on the version of that evening: the 98 points were two staff blows of 22 each **and the falling weight, 48**, which nobody had been taught either. The rule covers both now.

**2. Places instead of health** (`works.ts`, `rider.ts`, `archivist.ts`; README, chapter "The place")
- **Archivist:** hurt, he goes between the shelves to the nook furthest from everybody, on a way where he is seen little, puts out the lamps he passes, and has to be found again by chain and tap. His staff breaks shelves. In the end he lays his book down and nothing protects him.
- **Captain:** a lance breaks in every ride, the next one is in one of four racks with timber round them. A wound is bound there. Walk in at the side, burn it, or shoot a hole with five bullets. One to four riders keep at the captain's side, and are sent at you while the wound is bound unless you are alone.
- Both are optional for a mission (`nooks`, `lamps`, `pens`, `company`). Without them all is as before.
- **How long it takes**, players who are not perfect, middle of 8 to 12 fights, for 1 / 2 / 3 / 4 people: Archivist **82 / 88 / 67 / 52 s**, without his place 18 / 11 / 11 / 15. Captain **63 / 61 / 59 / 56 s**, without 31 / 22 / 18 / 19. Bad players 63 to 111 s. **Good ones are still under a minute:** Archivist 43 alone and 28 with four, captain 55 and 51.
- To try: `?mission=yard-archivist` and `?mission=yard-rider`.

**Patches**, all three tried together on `build` 8529f1c: `wounds`, `12-archivist`, `15-rider`. Number 12 now has the nooks and keeps the novices and the cane that is only heard nearby. Number 15 has the timber and the riders, and the timber stands clear of the way of the new ride.

## Tested
The long runs on `build` 692cf61, the short ones again on 8529f1c, see the last point. "Patched" is this branch with all three patches in a clean checkout, "plain" is `build` alone.
- `npx tsc --noEmit`: nothing new, only the known errors in `c-*`.
- **`tests/sim`:** plain 613 pass, patched 628 pass, 0 fail on both. 98 are about the bosses. After the last fix (below) I ran those and the tests of missions 8, 12 and 15 again: 132 pass.
- **`tests/missions`:** the same 20 fail on both (missions 1, 2, 4, 5, 6, 10, 14 and one more), 517 pass plain, 518 patched. On a cloud machine; whether they fail on the Mac too I cannot say.
- **Lab, games finished, plain → patched:** mission 8 23 of 23 → 23 of 23 (both miss the moment "castle/1" the same seven times). Mission 15 23 of 23 → 20 of 20, no time for three. Mission 12 27 of 27 → 48 of 49 in a longer run.
  - That one is a sitter in the crowd before the entrance, 19 m below the Archivist, whom he never meets. In 23 other games it does not happen again.
  - **The lab found a real mistake of mine in mission 12, and it is out:** a novice who sees your lamp rings every four seconds, and the new Archivist struck the same place each time. Whoever crouched there without moving died, over and over. Now he is told once and then listens for himself. There is a test for it (13 blows a minute before, at most 2 now).
- **`npm run lab -- all`**, 10 minutes each: plain 111 of 278 games, patched 125. No mission is worse. The other half of the games found no time.
- **Cost**, 300 awake men, 4 players: a tick takes 1.4 to 1.6 ms with a boss and 1.8 without, so it is lost in the noise. He alone takes 0.04 to 0.06 ms on average. In a saved game under 2 KB.
- **Again on `build` 8529f1c:** `tests/sim` 632 pass, 0 fail. All boss tests and those of missions 8 and 12 pass with the patches. In mission 15 five fail, "the herd takes the open door" four times and "through the front…", on plain `build` as well: they do not know the new act "ride" yet. Lab 15: every ordinary game finishes, 16 plain and 17 patched, and both miss the same seven moments of the ride.
- **Length of the fights:** `boss-fair.ts`, on 8529f1c, all numbers in `README.md`, "How long they last". 2 of 96 fights with the Archivist ran out of time, because a test player did not find him within 240 s.

## Pictures, please
1. `yard-archivist`, after the first wound, from 8 and from 16 m: how much does one see of him where the lamps have gone out? My test players see 16 m in the light and 8 m in the dark. **That is a guess, and the length of the fight hangs on it.**
2. `yard-rider`, a film of 40 s from the first ride on: does one understand that a lance is fetched, and that the way in is at the side?
3. Mission 8, the first raised staff from 6 m: is 1.3 s with both arms up large enough to be understood?
4. The timber pens in daylight on the field. Do they look like something of this army?

## Needs from others
- **Author of 8:** nothing you must do. In `gently()` the part with `staff/held` can go once this branch is in.
- **Authors of 12 and 15:** your patch, if you want them. For 12 lamps are possible as well, as props of yours: `lamps: [{ id, at }]`.
- **Client:** a larger sign for `first/<attack>`; the shield and the book on the back after `slings`; the captain without a lance after `broken`, with one after `lance`; racks in the pens; sound for `whistle`, `sends`, `shelf`, `lays`.
- **Whoever owns `src/sim/combat.ts`:** `wounds.patch`, as before.
- **Whoever takes over `src/sim/bosses`:** `build` still has the captain's dogs without the limit to the field's surroundings; it comes with this branch.
- **Whoever owns `control.ts`:** `helpless()` does not know the new `p.play` of `plays.ts`. If a boss or a net is near while somebody is being carried off, both could happen at once. I have not seen it happen.
- **Author of 11:** on `build` 68df753, without anything of mine, 6 of 11 test games got stuck, five in "run" and one in "chase". Not looked at again on 692cf61.
- **Author of 15:** the five tests of the herd above. And the ride: "grass" is missed by all seven test players of the moment.
- **Author of 14:** "act does not begin" in "site" in 4 of 19 games, with and without my patches.

## Open
- **Not judged:** whether it is fun, whether the dark is dark enough or too dark, how the timing feels. No person has played it. Test players show that it can be won and how long it takes, nothing else.
- **Alone, the captain is dangerous.** Players of the middle kind lose 2 of 12 fights (1 of 8 on easy, 3 of 8 on hard), bad ones 3 of 12, the same as without the place. With two or more nobody loses. If that is too hard, the rides are the place to turn it down, not the timber.
- **The Archivist hardly hurts anybody** (0 to 8 health in a fight). Test players creep. He may be too kind for people who creep, too.
- **Height is not used.** The other things were enough for the length. A ladder onto the shelves would be the next one to try.
- **The Herald's place is his author's:** mission 8 has a castle he hides behind, a light he cannot leave empty and four machines. I have not measured how long that fight takes.
- He chooses a nook in 0.6 ms. The very first time it took 8 to 12 ms, once per fight. That is one third of a tick.
- In mission 12 one can still go past him without a fight, and in 15 past the captain. If they have to be beaten, the next act needs `enter: 'done'`.
