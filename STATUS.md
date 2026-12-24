state: working
step: the rooms of mission 12: the first furnishing of all seven floors and the stairs passes its test; the bare stretches are next

## Take over
Nothing in the missions is changed. `critique/13.md`, `critique/14.md`, `critique/15.md` and `critique/16.md` are for their authors. Each begins with the sentence somebody will say, the three best moments and the five changes with act, second, place, reason and what to do.

### All changes, sorted by what a player gains
1. **15, act `officers`:** the rope hangs at the front door, not on the roof. The act takes 3½ to 21 minutes today, and with nobody left alive the marker still leads nobody up.
2. **14, act `forge`:** while the master talks, the goal is "Answer him", the marker is on him and the chain cannot be used. Today the goal "Break the chain" ends the best scene of the mission after 1 to 6 s, in every game I recorded.
3. **13, act `out`:** the player drives, and is told so ("You drive. I'll count."). The marker stays on the bus until somebody is in it. The bus does not leave while somebody is on the stairs above it.
4. **16, act `king`:** the goal becomes "Hold the rope", the surgeon says so after 6 s, and the king's men do not take it before a minute has passed. Today doing nothing and pressing the key once lead to the same end after the same 70 s.
5. **15, act `field`:** ten seconds more, in which one sees and hears what the stampede has done, before the captain comes.
6. **14, opening:** the patrol `gatemen` starts 60 m away. Today it shoots the player during the opening film in six of eight games, and that ends the film.
7. **16, act `quad`:** a sentence about the beam across the gate ("There's a beam across it. Cover me."), and the marker does not leave while somebody lifts it. One player got lost for 3½ minutes.
8. **14, act `site`** (and 13, `rain`): the lines that tell the plan can play. One word in the engine, see below.
9. **13, act `queue`:** the group on the deck comes down by itself 6 s after the tower stands. Two minutes less of the same fight.
10. **16, act `wall`:** two of the people one has saved say one sentence each, in the half minute that is empty today.
11. **15, act `duel`:** when the clock ends it (six times out of six), he rides away and somebody says so. The hint once, and when one can see it.
12. **14, act `store`:** the goal is "Shoot the window".
13. **13, act `queue`:** the driver counts aloud after each group, so that "Eighteen." at the end is earned.
14. **15, act `ready`:** the goal is "Saddles, ramp, horn", and the reminder names only what is left.
15. **13, act `rain`:** the hunt does not begin because somebody walked 45 m, today 3½ s after the opening.
16. **14, act `gun`:** the barrel stands still once the fuse is lit, and nobody names a new target after that.
17. **14, printers:** "Those are firing pins.", so that the ending is understood.
18. **16, act `wall`:** no reminder about the rack once the towers burn, and four seconds of silence when one first sees the host.
19. **15, act `stampede`:** four sentences in four seconds, two of them in the wrong order; the groom's first sentence after his second.
20. **13:** four lines at the wrong moment, and "Down!" four times at most.
21. **14:** three lines for the way in front of the muzzle, one for the flag.

### Where two of the four feel the same
- **15 `officers` and 16 `quad`** are one act played twice: a sign far off ("as long as it's up", "the last thing they've got"), through camps, a prop. Change 1 ends that.
- **13, 14 and 15 all end with a walk**, 330, 160 and 370 m to a lit place, after the best moment is over. 13 has a bus for it. 14 can lose the men at `lower`. In 15 a horse stands below the house: put it at the front door, where the rope is, and the last way is a ride.
- **The friend on the telephone** says the same sentences in all four missions ("Still there? Good. Drink something.", "That was a lot of screaming. Was any of it you?", "Somebody's stealing your ammo, man."). Each comes once in a mission, but the campaign is played in a row. Remember across missions what has been said, or write three for each mission.

## Tested
Bots of the lab, recorded second by second, what is on the screen and what is said. 13: four games alone, three with four. 14: three alone, three with four. 15: four alone, three with four, of which one each was stopped at 30 minutes. 16: four alone, three with four. Beyond that, one question each: eight openings of 13, 14 and 15 with nobody touching anything; the talk at the bench by the goal and in silence; the gun lit early and late on each target; the window from six distances; the way to the banner with nobody alive, four times; the captain with somebody who only stands there; the rope held, tapped and left alone; the beam lifted at once and after 45 s; 130 s of standing still in 13 to 16.
None of it can show whether something is fun. I saw no picture and heard no sound. A bot does not find stairs as a person does, does not press where it is not told to, and shoots at people who kneel. Where that touches a finding, the page says so.
For 13 I had opened PLAN.md and NOTES.md before my page was written. For 14, 15 and 16 I had not.

## Pictures, please
None are needed for the list. One thing a person can settle in two minutes, and I cannot: from the front door of Blanco (-1325, 24, 211), how long does somebody who does not know the house need to the banner on the roof?

## Needs from others
**Engine, `src/sim/acts.ts`, the loop over `act.beats`:** a beat with `once: false` (the horn in 13, the hammer in 14) sets `lastBeat` and `progressAt` every time it plays. While it repeats, no nudge can come, and no line whose `gap` is longer than the pause between two of them. In a copy I wrote `if (beat.once !== false) s.acts.lastBeat = s.acts.progressAt = s.time;` and stood still for 130 s: in 13 `idleRain` came at 60 and 121 s, in 14 `barred`, `crane` and `idleSite` came for the first time. Without it: none of them. With it these tests pass: `tests/sim/acts` 22, `tests/sim/big` 9, `tests/missions/west` 11, `office` 10, `office-bench` 13, `way-14` 16. The other missions I have not run with it. The same kind of beat is in 02, 03, 08, 09 and 10.

## Open
Nothing of the brief.
