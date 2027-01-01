# For whoever looks at keys, signs and screen without having built them

Not for blind players. State: `t3/fundamentals-interactions-menus-screen`, 31 December, *developer tested*. Start: `node tools/play/play.mjs start me --mission <mission> --act <act>` ([how to play](../../tools/play/README.md)); E uses, Tab shows the way. Try each from several sides, with the wrong thing beside it, interrupted, and tapped as well as held.

| # | Mission, act | Do | Should happen |
|---|---|---|---|
| 1 | `02-toll-road`, `strip` | Hold Tab and follow the mark to the bar | The mark leads round the house by its door, not into the wall; "Lift bar" at the end |
| 2 | `11-last-mile`, `chase` | Get into cars and out, from each side, running and a step too early | The key names the car he looks at; no "Get out" while he drives |
| 3 | the same with `--beside dirtBike` | Ride, fall off, press E while he lies | "Get on", "Get off"; nothing offered until he stands |
| 4 | `14-office-hours`, `forge` | At the bench: take the gun, keep holding E, press again | One press, one deed: it is laid down only by a second press |
| 5 | `06-home-court`, `yard` | Take the horn while its guard blows it himself, and after shooting him | The key is there whenever a horn is seen on the post |
| 6 | `09-top-down`, `ward` | Go hurt to every bag; tap E at the lamp, then hold | Only the red bag with the cross heals; canvas bags, wooden chests and grey toolboxes never do. A tap answers "Hold" |
| 7 | `16-first-day`, `hill` | E on the red bag at his feet while unhurt; run to the chest 10 m behind him, (-147, 10); in a room of two, E again after one's share | "Not hurt"; "+7 shotgun" beside the count, only "+20" when it is for the gun in his hand; "Full" or "Empty" |
| 8 | `16-first-day`, `wall` | Go down alone; get up at once, late, with breaks | While he holds E his time stands still; the ring shows what is left |
| 9 | the same with `--query "friends=1&down=1"` | Help the friend, with a gun case beside him | The friend comes first when one looks at him |
| 10 | any, `--menu`, then Escape in play | Every menu with keys, with mouse, and both mixed | One line is lit at a time; back to the last checkpoint from the pause |
| 11 | `02-toll-road`, `strip` | Run, jump and crouch at the bar in the door before lifting it, from both sides; then lift it | Nobody gets through; afterwards the rails lean on the wall and the door is free |
| 12 | `15-open-gym`, `ready` | The same at the front doors with the bar across, from inside | Stops who runs, can be jumped like any beam at the belt; lifted, the way is free |
| 13 | `05-still-water`, `coats`, then the stair up to the ballroom | Stand before the door and wait, then knock | It stays shut until the knock |
| 14 | `08-command-performance`, `swords` | "Kill lights" when nobody plays any more | Half a minute dark |
| 15 | `13-bus-loop`, `queue`, and any other place where one eats, drinks or takes | Use it hurt, with few cartridges | It goes to him at once, no bag or chest appears on the ground |
| 16 | any | Press half a step too far; hold E through one deed into the next; stand so that a sign would fall on the subtitle or the count | "Too far"; what he did is read before "Hold" comes; the sign stands above the words |

**Known to be wrong**
- 14 `learned`: "Take the cartridges" cannot be reached, the three notice him first. 11: the smith's "Repair the car" probably does nothing once he has fled (read, not tried).
- 14 `forge`: "Get out" without a mark; a gun wedged between anvil and cutter. 4: "Cut bonds" shows nothing being cut. 9 `ward`: the mark stands 2 m before the lamp; the sweeper and the desk show little after the press.
- In a car the mark points through walls. In 2 `out` following the mark was worse than walking straight. There is no table of the marker for all missions.
- At the wheel the first thing offered is getting out. A bare fist gives no sign of a hit. Marks at a bike that lies there keep the outline of one that stands.
- 6: after the horn is taken the goal stays "Blow their horn", and its place is 75 m west.

**Tested in code only, never seen in the picture:** "Get off", "Full", "Empty", the horn after its last repair, the decoration of 1, 3 and 4. **Never tried:** two real people at one thing, 14 `site` by hand, any whole mission from start to end.
