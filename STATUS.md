state: working
step: the balance step for all missions. Step 1 (measured) is below, step 2 (the change) is being built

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
