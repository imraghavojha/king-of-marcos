state: handoff
step: the last order is done: the 10 m only with three or four players (**f92c25d4**). Three commits to take, below. The reserves are done by another session

## Take over, in this order
They go on to cloud/next 848d9849a one after the other without a conflict (tried); mission 9's repair is there already.
1. **a06459f2**, the balance step.
2. **743baaa7**, the 10 m rule.
3. **f92c25d4**, the 10 m only with three or four players. Files: `src/sim/front.ts`, `src/sim/drive.ts`, `tests/sim/drive.test.ts`.

The same third commit is **bd50054f** on cloud/pressure-count, on top of c238ac1e, for games that are compared with the counts.

**What f92c25d4 does:** `byDistance()` in `front.ts` asks for the number of players in the game, whoever is down included. With one or two, everything in `front.ts` and `drive.ts` that the 10 m rule had changed is again as in a06459f2, not only `holds()`: who counts and how far out, in which order they are called, and the heads of the army hold no place. With three or four nothing changes against 743baaa7.

**Counted differently in a06459f2, and left so:** how many press in at all (`PRESS`: 2, 3, 4, 5) goes by the players still **on their feet**, not by those in the game. So with four players and two down the 10 m stays, but three press in instead of five.

**Proof, seed 1.** Compared in every tick: place, health, blows and calls of every man, the players, all events.
| Game | Compared with | Result |
|---|---|---|
| 12 alone | a06459f2 | the same to the last number (667 s, 1 down); on c238ac1e it was another game (513 s) |
| 15 alone | a06459f2 | the same (462 s, no down); on c238ac1e another one (555 s, 3 downs) |
| 13, four | c238ac1e | the same (626 s, 20 downs) |

The numbers of each act are also equal to the testers' raw files of these games. Played on bd50054f.
- Types clean, `tests/sim/drive` and `manner` 23 of 23 on cloud/pressure with cloud/next 848d9849a. The whole suite is run by the lead.
- New test: a man 20 m away on his way in holds a place with one and two players, with three and four he does not, whoever of them is down. The older tests of the 10 m rule now have three or four players.

**Alone nothing needs to be counted again, with one exception: mission 9.** Its count on a06459f2 had the loop of deaths in it (102 downs, 95 of them in `cloth`), and the count without the loop is that of c238ac1e. a06459f2's rule together with the repair has never been counted there. Eight games of 09 alone on bd50054f would close that.
**Two players** were not played, only tested.

## For the testers
**1b. Blows at one player at once**, tool `tools/lab/zz-blows.ts`, commit **0e93449c** on cloud/pressure. It is not on the commits that are counted, so copy it into each checkout first (0a474031, a06459f2, c238ac1e):
- `git show 0e93449c:tools/lab/zz-blows.ts > tools/lab/zz-blows.ts`
- `node --experimental-strip-types --no-warnings tools/lab/zz-blows.ts <mission> <crew> <seed>`, for example `13 4 1`. One process for each game; the full one below took about two minutes here.
- **What counts as a blow:** one that is announced and means this player, until it lands or is dropped: an arm drawn back on foot or in the saddle, a shot or a throw being aimed, a machine, the blow or ride of a head of the army. Not a bolt already in the air. Shoves and grabs are printed apart. Wounds by the mission itself (its riders in 03, 04, 11 and 15) are not seen.
- **Bar:** no line with `!!`, that is never three from close by. "Of all kinds" may show 3, see the question below.
- Tried: 13 with four, seed 1, on c238ac1e. The same game as before (626 s, 20 downs). Most at one player **3 of all kinds, 2 from close by**; three at once for 7.7 s in 34 cases, never three from close by. On the other two commits only the first minute, to see that it runs. The heads were tried in a small arena, not in a mission. `acts` plays on regular only, so hard is not covered.

## Question for the lead
**Does a shot count for "never more than two blows at one player at once"?** The game allows two from close by **and** one shot or throw at the same time (`RULES` in `pressure.ts`: regular 2 + 1, hard 3 + 1). That was so on 0a474031 already; neither the balance step nor the 10 m rule changed it. If a shot counts, the bar is missed on every commit, and it needs a change of its own. My test for the rule had only men with swords in it, so it did not show this.

## The rule of 743baaa7, with three or four players
- A place is taken by whoever is called out and within 10 m, or strikes, from wherever that is. He keeps it out to 12 m, so a push does not take it.
- The heads of the army hold a place while their blow is announced.
- `drive.ts` calls those who stand near first, and sends from far only while fewer than three are with that player or on their way to him.
- `front.ts` sends from far as many as before: 3 on regular, 5 on hard, up to 8 when the crowd grows bold.
- Not touched: a third count in `bands.ts:187`, for bands with a plan. There a man far off still blocks.

**Older tests I changed:**
- With the rule: `manner`, "no contingent is harmless": 16 fights instead of 4. The household failed it with 19.5 health lost (bar 25). Over 32 fights it is 57 with the rule and 58 without, but a single fight gives anything from 0 to 262.
- With a06459f2, as reported before: `courage` (sets the boldness itself), `manners` (men who are sent in do not count for how their contingent looks), `manner` (Orsola circles 1.6 times as much as any other, was 2).

## Needs from others
- **Level engine, no hurry:** where two floor panels only touch there is no ground in the line between them. Whoever falls exactly there falls through every storey. A hair of overlap in `groundHeight` would end it everywhere.
- If Physical bodies brings `jostle.ts`: call `pushed(g, p)` from `pressure.ts` for a hard body check.

## Pictures, please
None.

## Step 1: how many press at once, before (0a474031, one game each, seed 1)

Time counted: at least one free man within 25 m of a player on his feet, no truce. "Strikes": winds up a blow or a shot. "On his way in": called out (`cast`), closer than 16 m and coming. Goal: 2, 3, 4, 5. Tool: `docs/handoff/pressure/zz-press.ts` (copy into `tools/lab/`), table with `press-table.py` beside it.

| Mission, players | danger s | strike at once | on their way in | free men near | somebody strikes | goal reached | enough men near | from two sides |
|---|---|---|---|---|---|---|---|---|
| 9, one | 174 | 0.27 | 0.02 | 3.1 | 24 % | 2 % | 89 % | 1 % |
| 9, four | 144 | 0.07 | 0.26 | 2.4 | 6 % | 0 % | 10 % | 1 % |
| 13, one | 172 | 0.19 | 0.19 | 2.8 | 18 % | 9 % | 69 % | 1 % |
| 13, four | 637 | 0.40 | 0.56 | 5.8 | 30 % | 7 % | 55 % | 7 % |
| 16, one | 214 | 0.13 | 0.31 | 4.3 | 12 % | 6 % | 88 % | 1 % |
| 16, four | 266 | 0.28 | 0.67 | 12.1 | 22 % | 7 % | 86 % | 4 % |

What holds back the nearest others while enough are near (share of the missing places):
- 9, one: 71 % wait for their turn, at 7 m on average. Nearly all in act `cloth`, 93 % of it `fade` or `rest`. It looks like shooters whom `spareTheWeak()` keeps from firing at somebody under 45 health.
- 13 and 16: 40 to 60 % are simply not called out: "coming" without `cast` or "no sight yet, comes". Then hurt (8 to 11 %), stands off (8 to 9 %), a pose of their own such as praying or a raised shield (up to 15 %).
- "Turn", the limit of two blows and one shot, hardly holds anybody outside mission 9. So the ceiling is not the reason. Too few are called out, too late, and nearly always from one side.
- With four players in mission 9 there are too few men near for five at once 90 % of the time. This step cannot change that.

One game each: good for the reasons, not for exact numbers.
