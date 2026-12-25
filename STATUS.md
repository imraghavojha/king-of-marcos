state: working
step: 13 `tower`: something that leads from the bus to the garage stair at (-610, 14, -10)
## Take over
1. **13 `rain`: the lamps lead to the bus.** File: `src/client/stage/missions/13.ts` (only lamps, no rule of the game).
   Why they got lost: two of three never saw any light from the start, and nothing lit could be seen from the desk to the west doors of level 2 and the stair behind them, where all ways through the building meet.
   Now: three oil lamps up the steps from the Mall, then hanging lamps in an order, each brighter than the last (1500 to 3900 cd), through the west doors and up to the kerb. Shop, food court, booths and upstairs are dimmer (800 to 1300, they had 1900 to 2600). Two lamps round Jackson for whoever comes out on Matthews Street.
   Proof: `zz-stray.ts 13-bus-loop rain <seed> 300`: before 0 of 3 found the bus, now 6 of 6 (seeds 1 to 6). west 14, life-13 29, turn-13 25, all pass; types clean.
## For the testers
- 13 `rain`, strangers: `npm run -s lab -- 13 --who stranger --seeds 3 --budget 1500`. Bar: `rain` alone in 3 of 3. Commit: the one that brings this file.
## Pictures, please
- 13 `rain`, 5 s in, from the start (-466, 6, 52) looking to (-487, 8, 35): are the lamps on the steps to be seen, and do they look put down by somebody?
- 13 `rain`, inside level 2 from (-553, 11.2, 0) to (-568, 11, -1): the lamp in the west doors is the brightest thing. Too bright?
## Needs from others
- Test lab, `tools/lab/stranger.ts`: his first look comes at tick 15, but he chooses at tick 1 with an empty list. So he always begins with up to 14 s of walking anywhere. In 13 that was away from the building.
