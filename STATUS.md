state: ready
step: critique of 13 is written (critique/13.md); 14, 15 and 16 follow, each with its own `ready`

## Take over
Nothing in the missions is changed. `critique/13.md` is for the author of 13.

All changes so far, sorted by what a player gains:
1. **13, act `out`:** the player drives, and is told so ("You drive. I'll count."). The marker stays on the bus until somebody is in it. The bus does not leave while somebody is on the stairs above it.
2. **13, act `queue`:** the group on the deck comes down by itself 6 s after the tower stands. Two minutes less of the same fight.
3. **13, act `queue`:** the driver counts aloud after each group, so that "Eighteen." at the end is earned.
4. **13, act `rain`:** the hunt does not begin because somebody walked 45 m.
5. **13:** four lines at the wrong moment, and "Down!" four times at most.

## Tested
Two games alone, two with four, by the lab's bots. They cannot show whether it is fun. No picture was seen, no sound was heard.

## Pictures, please
None.

## Needs from others
**Engine, `src/sim/acts.ts`, the loop over `act.beats`:** a beat with `once: false` (the horn in 13, the hammer in 14) sets `lastBeat` and `progressAt` every time it plays. While it repeats, no line with a `gap` and no nudge can play. In a copy I wrote `if (beat.once !== false) s.acts.lastBeat = s.acts.progressAt = s.time;` and stood still for 130 s: in 13 `idleRain` came at 60 and 121 s, in 14 `barred`, `crane` and `idleSite` came for the first time. Without it: none of them.

## Open
14, 15, 16.
