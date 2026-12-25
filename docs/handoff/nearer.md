# Nearer: missions 15, 12 and 09 with three and four players, handover of 25 December

Order of the lead: with three and four only, bring men who are in the mission already nearer, and from two sides 8 to 12 s apart. No more men, no more
damage, nobody who appears in sight, no change of `src/sim`. With one or two players the same game to the last number.

## Where it stands
Everything is on `cloud/nearer`, one commit for each mission. The table of proof is in STATUS.md, "Take over". The count is not done: STATUS.md, "For the testers".

## What I found, honestly
- **Nobody should expect 2 downs from this step.** More men stand near, but they do not strike more. My own tries, act `door` of 12 with four, four
  seeds each: five near in 17 % of the dangerous time instead of 12 %, but harm 188 instead of 225, downs 2 instead of 1. That is chance. In `officers`
  of 15, two seeds: harm 196 and 183 instead of 242 and 173.
- **Why.** Four guns kill about one man a second in these acts, two or three when a group comes at once. In `officers` six men stood 1 to 6 m from two riders within four seconds and
  were all dead after eight, with two or three blows begun. Places are filled one by one (one man every 8 ticks), and `household`, who
  stand on that lawn, form a wall first and are called two fewer at a time.
- Halving a group of six into three and three makes each half die sooner. Both groups at the same second instead of eight apart (tried in 12, four seeds) gave
  22 % near and the same harm, so I kept what the lead ordered.
- Four seeds in 12 were more than the "one or two tries" of the order. I say so because the numbers above come from there.

## How it works
- `content/missions/nearer.ts`: `many(c)` is the gate for three and four. `steps(c, men, not)` finds places on stairs or the next floor, nearest first,
  unseen (`hidden`), reachable, and with `not` on another side of the player. `come()` puts the men there.
- **15** `reserve.ts`: `corner` moves the six of `colours` from their fire to the corner beside the portal before anybody comes up, `lawn` calls the groups after 1.5 and 9 s,
  `landing` lets the spare men of the watch wait round the landing of the third floor.
- **12** `reserve.ts` (the bell, `ears.ts` asks it) and `near`, `PAIRS` in `hold.ts` (the alarmed door).
- **09** `reserve.ts`: `brought()` is asked by the five beats that send somebody. For four it says yes, and `reserve()` brings them.

## Learnt
- **`send` looks at the plan only, not at the height.** In a house with floors the men may be set down on any floor within 8 m of the name. I read this in
  `acts.ts`; how often it goes wrong I have not counted. It holds for one and two players as well, and I did not touch it there. See "Needs from others".
- `hidden` says no within 12 m in the plan, also one floor up. In a tower the stairs in the middle are therefore never hidden, the far ends of the next floor are.
- `hidden` across an open field is almost always no: move groups before anybody comes, not when the act begins.
- One seed says nothing about downs with four: 12 with seed 1 had 9 before, 2 now.

## Tools
- `tools/lab/zz-near.ts <mission> <crew> <seed> [other checkout]`: who stands where, act by act, and `same`, a sum over every man and player ten times a second. `ACT=door AT=x,y,z ONLY=1 MOST=200`
  plays one act only, in about 30 s.
- `tools/lab/zz-spots.ts <mission> <act> <x,y,z> <from m> <to m>`: unseen places near a point.

## Next
1. Wait for the count. If an act became easier, take its part out alone: the gate is `many(c)` in one place each (`hold.ts`: `PAIRS` and `near`).
2. If the lead wants 2 or more in these three missions, moving men is not enough. That needs the engine (STATUS.md, "Needs from others") or a word of the lead on
   warning, number or damage.
