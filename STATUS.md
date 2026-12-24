state: ready
step: critique of 13, 14 and 15 is written; 16 follows

## Take over
Nothing in the missions is changed. `critique/13.md`, `critique/14.md` and `critique/15.md` are for their authors.

All changes so far, sorted by what a player gains:
1. **15, act `officers`:** the rope hangs at the front door, not on the roof. The act takes 3½ to 21 minutes today, and with nobody left alive the marker still leads nobody up.
2. **14, act `forge`:** while the master talks, the goal is "Answer him", the marker is on him and the chain cannot be used. Today the goal "Break the chain" ends the best scene of the mission after 1 to 6 s, in five games out of five.
3. **13, act `out`:** the player drives, and is told so ("You drive. I'll count."). The marker stays on the bus until somebody is in it. The bus does not leave while somebody is on the stairs above it.
4. **15, act `field`:** ten seconds more, in which one sees and hears what the stampede has done, before the captain comes.
5. **14, opening:** the patrol `gatemen` starts 60 m away. Today it shoots the player during the opening film in six of eight games, and that ends the film.
6. **14, act `site`** (and 13, `rain`): the lines that tell the plan can play. One word in the engine, see below.
7. **13, act `queue`:** the group on the deck comes down by itself 6 s after the tower stands. Two minutes less of the same fight.
8. **15, act `duel`:** when the clock ends it, he rides away and somebody says so. The hint once, and when one can see it.
9. **14, act `store`:** the goal is "Shoot the window".
10. **13, act `queue`:** the driver counts aloud after each group, so that "Eighteen." at the end is earned.
11. **15, act `ready`:** the goal is "Saddles, ramp, horn", and the reminder names only what is left.
12. **13, act `rain`:** the hunt does not begin because somebody walked 45 m.
13. **14, act `gun`:** the barrel stands still once the fuse is lit, and nobody names a new target after that.
14. **14, printers:** "Those are firing pins.", so that the ending is understood.
15. **15, act `stampede`:** four sentences in four seconds, two of them in the wrong order; the groom's first sentence after his second.
16. **13:** four lines at the wrong moment, and "Down!" four times at most.
17. **14:** three lines for the way in front of the muzzle, one for the flag.

## Tested
13: two games alone, two with four. 14: three alone, two with four, eight openings, the talk at the bench played by the goal and by silence, the gun lit early and late on each target. 15: four alone, three with four, the way to the roof with nobody alive (four times), the captain with somebody who only stands there. All by the lab's bots. They cannot show whether it is fun. No picture was seen, no sound was heard.

## Pictures, please
None.

## Needs from others
**Engine, `src/sim/acts.ts`, the loop over `act.beats`:** a beat with `once: false` (the horn in 13, the hammer in 14) sets `lastBeat` and `progressAt` every time it plays. While it repeats, no line with a `gap` and no nudge can play. In a copy I wrote `if (beat.once !== false) s.acts.lastBeat = s.acts.progressAt = s.time;` and stood still for 130 s: in 13 `idleRain` came at 60 and 121 s, in 14 `barred`, `crane` and `idleSite` came for the first time. Without it: none of them.

## Open
16.
