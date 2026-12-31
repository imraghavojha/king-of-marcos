# Quiet Hours, Still Water, Top Down, Bus Loop

**Developer tested. No independent approval.** Evidence is local to this worktree in reports/r5, with earlier evidence under reports/round4. Times below are 30 Hz simulation ticks. A direct act or room check does not prove that somebody can find the way unaided. Only the named segments were played with keys.

## 01 Quiet Hours

| Site | Seen | Change or owner |
| --- | --- | --- |
| Wake and bedroom | On d6d7700cc, q1/0002–0005, the phone and room appeared. The view briefly tightened against the right jamb on handover. I could leave by turning into the warm light. Earlier kitchen view entered a cabinet at tick 195 in round4/arba-run/kitchen.mp4. | Camera owner. Recheck the kitchen after the furniture change. |
| Down stairs | q1/0012, 2001, went up by mistake. On two I returned to closed doors twice by 2977. Reached ground floor at 3225. | bd3f92f2b marks the down treads with amber studs. Needs a new first-time play. |
| Yard and guide | At (3545.19, −31.86, −283.81) the exit jamb stopped a forward sprint, jump and turn, 3501–3678. Backing out diagonally freed me. Down at 3942. See q1/0022–0024. In the solo test the three lantern patrolmen reached the arch by 1200 and cost 34 health by 1260. | 3941edd9d keeps the jacket beyond the exit and suppresses late directions. bd3f92f2b marks the entry and starts the patrol pursuit outdoors. The jamb still needs movement review. |
| Breach and pool | Both blind players missed the opening beside the falling flight. One lost sight of the player under the pool deck. | Mission and camera. Current play pending. |
| Lot | Measuring from the bonnet missed a collision. From pavement level runner 12 crossed car 383 at (3617.72, −364.92), as did three others. A post and two Building 4 corners also obstructed runners. | c54ede597 reroutes them. See lot-before, lot-after, poles-before, lot-routes, poles-after logs. Earlier v17 shove did not reproduce the old parked-car overlap on 7443aeb21, seed 1 through 6300, round4/lot.json. Recheck on this build. |
| First shot | On 7443aeb21 the solo test counted the hiding guide. With two it ended in run, never checking a shot. Both were green on 372a00095. On the new solo run the one reported line passed a crouched friend behind the sprinting player at 3398. First shot 3422. | Check the film before judging the assertion. No changed thresholds. |
| Cables and charge | Earlier clubhouse probe showed Take jumper cables. An optional one-second connection saves ten of 36 seconds. The cab was missing a visible indication of progress. | 83a515c6e puts the charge lamps on both sides of the cab. See battery-before and battery-after. Visual check pending. |
| Overpass | qdrive/0001 drove straight through the T. At 580 Tab pointed back to the pickup. A dead pickup in the lot could regain 150 HP while waiting for passengers. In qturn/0001 I turned left and in 0003, 909, Tab pointed up the road as soon as I got out. | 36cc0f20c stops the wait and the resurrection and adds amber reflectors. See road-before, road-after and road-recheck. The turn still reads faintly at speed. |

## 05 Still Water

39f054a3d corrects the direct slip and boardwalk entries. Earlier swimmer contacts at 13254, 13686, 14043, 14400, passenger at 20808 and skipper at 20892 need new pictures. The previous changes gave the swimmer a jump and the passengers a step onto the lake bed. Camera owner has the reeds.

## 09 Top Down

The guard's shut panel and the archive crew facing the wrong way were fixed in d57824fa5 and 41c3510e8. e230bc6eb puts a fresh finale outside. c6a2e432e releases the furniture and invisible supporting floor with the office. See round4/lookfinal and frags-before and frags-after at tick 369.

On 7443aeb21, solo seed 2, the test player slid back onto the wing at 7794. On 5c7c4b1c7 I crossed with keys in round4/wing-from-desks by 435, wing-at by 686 and wing-bank by 1311 with 7.6 seconds left. The last two used placed starts. 96958fa02 uses the jump in the test and waits on the landing. All four runs passed, including two and four players. This proves feasibility only. In r5/map.log the actual land graph lost all 11 links across the sampled office tear by four seconds and none returned through 20. The objective marks the opposite side. This was not evidence of a stale navigation mesh. Check the climber at 2264, guard at 9468–12387, sister, guard and mason at 20445–21951 on current film.

## 13 Bus Loop

Earlier boarding reached the door on foot but the camera cut away from the seat. Video in round4/king-of-marcos-play/bus13/0005.mp4. Driving and camera owners have that transition. The waiter at 7425, soldier 293 at 14452 and the whole bus drive need fresh play.

## Still open from the longer audit

The full text is in `git show 720a79aca:docs/audit/missions-1-5-9-13.md`. None of these has been seen again since; check each on the merged build before trusting or striking it.

- 01, furniture without a body: the red gaming chair at (3516.91, −25.36, −295.64) and the dining chair in the clubhouse at (3513.34, −31.90, −365.77) cut through the player. Furniture owner; the later furniture merge may have ended it.
- 01 `truck`: by the freezer the camera looks into the corner, tick 171. Camera.
- 01 `drive`: a direct start faces parked cars, away from the pickup. `src/sim/start-at.ts`.
- 01: the shape of the shoulder in the opening, reported by the lead, never measured. Movement and animation.
- 05: the reeds at (577.5, −37.76, −150) fill the picture in `call`. Camera.
- 09 `lean`: bodies of fallen soldiers were lost in an earlier log. Physics.
- 09 `drive`: the mason stays at (136.52, −7.39, 62.50), 10.98 m up, when his floor goes. Physics.
- 13 `out`: a post hides the player at ticks 14–50. 13 `counted`: a direct start cannot show the bus arriving.
- 13 `tower`: soldier 293 moved 12.66 m in one tick at 14451, written in `src/sim/authority.ts:85`. Physics.

Never tested with keys: 05 bells and boats; 09 the stairs, the van and every use key; 13 aiming, changing weapons, the whole drive and reverse. Nowhere: whole games, four players in the picture, saving and rejoining at bad moments, real-time feel and sound.

## Next

Check the first-shot recordings, then follow the breach and the pool with keys. The remaining acts need play in order on the integrated branch. Local logs are developer evidence only.
