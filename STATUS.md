state: handoff
step: mission 10 of the gameplay pass: power, wire, drag finished, tested and merged with cloud/next cd0ff4ec. Read docs/handoff/epiphany.md. One case of wire is open: her stairs gone
## Take over
Branch `cloud/play-10` from de81cabf. It merges into `build` 3fc80d56 without a conflict, and all 81 tests of the mission pass there too. Easiest is the whole branch. For one act alone: its commits in this order. Later ones repair what the whole games showed about the earlier ones, so please no act without its last commit.

| act | commits | files |
|---|---|---|
| `power` | e8176042, then 792e39a6 (needs 096baaa2) | dark.ts (new), cast.ts, index.ts, list.ts, NOTES, SIGNALS, test |
| `wire` | cbe70066, 7123a594 | stairs.ts (new), list.ts, NOTES, SIGNALS, test |
| `drag` | 5d100a6b, ba3619cb, 94b21ebb, fad4c13e, efd8e3fa | door.ts (new), list.ts, moment.ts, NOTES, SIGNALS, test |
| the marker on the doorstep | 096baaa2 | the patch from cloud/old-main-rooms, one line fitted to `drag` |
| pictures, each one small | 14fbba5b (power), 592f16f8 and 06d30375 (wire, needs 7123a594), c08b391b (drag) | src/client/stage/missions/10.ts |

**Why the danger did not arrive.** `power`: they were called 33 m away, and nobody came after the second pull. `wire`: the procession came out of the street instead of her yard, and reached the stairs when she was done. `drag`: they were called 38 m away and stood in front of the house, where they saw nobody.

**What happens now.** `power`: three pulls, each lights the street for a second: one man at its end, twelve half way, all within reach and the light stays on. They walk only in the dark. Holding on to the cord is the way out without a shot. `wire`: one stops on the landing with the only candle, one without a light comes by the other gap meanwhile and wants her. At the end four with a beam push everybody on the landing back into the room; one can duck under it, and two can carry it off. `drag`: it screams on the boards, one looks in and shouts, two shut the front door in five shoves and wedge it. The way out is the other opening then. The others wait for each other and come from both sides, and one shoots in through the opening. Whoever stops the two, or stands in the door, or knocks the wedge away outside, keeps the front door.
## Tested
**With cloud/next cd0ff4ec merged in:** all 81 tests of the mission, stage 46 of 46, c-signals green, types clean. Twelve whole games: all finished, one helped on (alone, seed 4). Alone, `power` is attacked 10.0 % and loses 29 a minute, `wire` 2.7 % and 3, `drag` 6.2 % and 31; downs in ten minutes 2.31 alone, 1.96 with four. With four all three stay under 1 % attacked.

**Open in `wire`:** when her stairs have been broken in `houses`, nobody can come up them, and he stands below her with nothing to do (148 s in that game). Place and next step in docs/handoff/epiphany.md, part 3.

The table and the notes below are from the old base, de81cabf.

Whole games of the lab's player, eight alone / four with four. "In the scene" also counts men who are on their way to him but not fighting yet; the counter calls them "staged".

| | before | after | aim |
|---|---|---|---|
| finished | 8 of 8 / 4 of 4 | 8 of 8 / 4 of 4 | |
| helped on | 0 / 2 games | 0 / 0 | 0 |
| length, mean | 716 s / 708 s | 812 s / 667 s | |
| downs in ten minutes | 1.07 / 2.04 | 1.27 / 1.98 | 1–2.5 / 2–4.5 |
| `power`: seconds | 35 / 25 | 67 / 29 | |
| enemy near (in the scene) | 37 % / 74 % | 43 % (83 %) / 29 % (83 %) | 60 % |
| attacked, health lost a minute | 0 %, 0 / 1.6 %, 0 | 4.1 %, 0 / 0.5 %, 0 | quiet act: none for the careful |
| longest with nothing | 14 s / 7 s | 12 s / 10 s | 25 s |
| `wire`: seconds | 95 / 80 | 100 / 90 | |
| enemy near (in the scene) | 54 % / 78 % | 43 % (59 %) / 59 % (73 %) | 60 % |
| attacked, health lost a minute | 0.3 %, 0 / 0.8 %, 0 | 5.7 %, 4 / 1.1 %, 0 | 8–20 %, 20–60 |
| longest with nothing | 20 s / 28 s | 13 s / 11 s | 15 s |
| `drag`: seconds | 72 / 66 | 87 / 92 | |
| enemy near (in the scene) | 48 % / 45 % | 22 % (52 %) / 19 % (55 %) | 60 % |
| attacked, health lost a minute | 0.9 %, 0 / 1.7 %, 0 | 4.2 %, 19 / 1.4 %, 13 | 8–20 %, 20–60 |
| longest with nothing | 23 s / 20 s | 33 s / 22 s | 15 s |

- **Not reached.** `wire` and `drag` are attacked less than 8 % of the time. With four, `wire` costs nobody anything. The lab's player hits nearly always, and each of them falls within one or two seconds of getting up. More men would lift the number, and the rules say that comes last, so I stopped here. The 33 s in `drag` are the way down from her room to the generator, before anything screams.
- The numbers move by a few seconds and a few percent from one run to the next.
- **Disobedient ones**, on the final state, from saved games at the start of each act; 16 games for each act, two alone and two with four for each habit (runs away, goes back into the yard, stands still, shoots at once).
  - `power`: 15 of 16 within 200 s. With four nobody is hurt. Alone, whoever stands still in the dark goes down once; whoever shoots at once is through in 80 and 104 s, unhurt. The one not through in time goes back, and goes down once.
  - `wire`: 15 of 16 within 230 s. The one who is not shoots at once, alone, runs out of ammunition on the landing and goes down. After the restart in the first house the lab's player hangs there on the furniture, although the way out is free and the marker is right; it goes down a second time and had not got through after 420 s either. In the whole games this did not happen.
  - `drag`: 15 of 16 within 230 s. Whoever goes back into the yard alone goes down once, and one of those was not through in time.
- **Faults of my own, found and repaired:** six men drove a player with an empty gun across the whole Square for two minutes. A marker inside the taproom kept people there. After the wedge the marker led to the shut door.
- **The other acts of mission 10**, measured once more and left alone: `houses` 95 % near and 60 health a minute, `list` 81 % and 12 % attacked, `court` 239 a minute. `two` and `one` are thin alone (27 % and 7 % near) and full with four. `star` has 34 s with nothing alone: the walk under the star, which is the big moment's own approach.
- epiphany.test.ts 81 of 81, stage.test.ts 46 of 46, types clean. c-signals.test.ts: mission 10 green; 01, 02, 03, 04, 09, 12, 16 are red at de81cabf without me too.
- **New spoken lines: none.** No new goal text.
- **Nobody has seen it.** There is no graphics chip here.
## Pictures, please
Stills, High, from the eyes of a player: (1) `power`, first pull, looking east along the street: is the one man at its end seen, and does he turn his head? (2) second pull, the twelve; (3) third pull, the light stays on; (4) `wire`, from her room through the gap: the man with the candle on the landing, and is the second one in the dark seen too early or not at all? (5) the beam across the landing; (6) `drag`, from the middle of the room, the front door half shut, a man at the leaf; (7) the wedge from outside.
Films: (8) `power` from the first pull to the third, 30 s; (9) the beam from the yard to the landing, 12 s; (10) `drag` from the shout until they come in, 15 s.
To look at: does the leaf cut into the wall or the frame while it swings, and does the flash reach the end of the street?
## Needs from others
- `src/sim`, the map of ways (`land`): it does not know that a hinged piece of the course is shut. `door.ts` leads everybody round by hand. No hurry.
- `tools/lab/zz-acts.ts`: posed men who walk up to somebody count as "staged", so `power` looks emptier than it is. One more column would do (the men of a scene within 25 m).
## Open
Only people can judge:
1. Is the dark in `power` frightening, or is it a nuisance? And does one understand at the third pull that holding on is right, and letting go is not?
2. Does the candle draw the eye, so that the second man is a surprise, and a fair one?
3. Does one think of ducking under the beam?
4. Is it clear that the front door is lost and the other opening is the way? The marker says it. Does the room say it too?
5. The crossbow through the opening: does one find out where it comes from before the second bolt?
