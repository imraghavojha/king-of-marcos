# Open Gym and First Day · logic review

Build `948060b03749fb449dcdf103aaaeab497b33446b`. Failed progression and interactions. Review only. No game page, film or audio.
**Proven** means simulation state, emitted events or built collision. **Read** means an inference from code. Times are simulation seconds at 30 ticks/s.
Run [the stage probe](logic-m15-16.mjs) from the root for 15 and 16. For a short run append `acts`, one act name or `cases`. [Blanco Hall](logic-m15-roof.mjs) isolates the built hall and selected hooks with one player.

```sh
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m15-16.mjs 15
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m15-roof.mjs
```

Seed 1. The stage probe uses four local player slots and the built city. Each case starts independently. The probe places players, sets up damage and advances clocks or activates props where indicated. Both initial runs completed. An expanded repeat of 15 timed out during the act sweep. The isolated hall check completed. No full route played. A probe using a hook alone bypasses movement, physics and combat for that interval.
File names without directories are in `content/missions/15-open-gym` or `content/missions/16-first-day`. Shared simulation references are under `src/sim`. Short client paths resolve under `src/client/stage` with mission files under `missions/`.

## Progression and choices

*repaired (3f0e1add7)* **15 officers · Proven, the rope and banner disagree both ways.** At (-1326.6,32.25,212.59), cut the rope. The mission announces `banner/down` and sends the guard away.
`works.ts:167–181` only collapses tall panels within 0.9 m of the interaction mark. Building 31's mast 3499 is 1.202 m away and cloth 3500 is 1.343 m away.
The isolated hook emitted `rope/cut` and `banner/down` at tick 105. No fall queued. Health stayed 2600 and 50, and `done` was true at 271.
Reverse it. Shoot the mast from (-1325.68,33.8,214.82) with the lever action. `combat.ts:494–508` destroys 3499 and queues 3500 to fall, but the rope stays active and the completion timer never starts. The probe calls `shoot` directly.
Destroy both adjoining roof slabs 1977/1978, front wall 1089 and cap 3143 instead. The rope is still active with its mast gone. A 5 cm grid still found 71 standing samples in reach including one on the isolated halyard fixture at (-1325.95,33.07,212.9). No complete lockout established.
`src/client/stage/missions/15.ts:144–153` leaves these to the building, removes the line and adds dust. The mast should fall with the cloth before `blanco.ts:581` ends the act.

**16 king · Proven, a rescue makes the final choice.** When the rope is offered, have a friend fall at (-10.6,23.22,-9.65). From (-11.7,23.22,-9.65), face them and press E to help.
At tick 3 the grip is `['player',1]`. The rope was never activated, yet the same tick emits “Give me the rope.” and `sky/arrows-rise`, starts the crossing and disables the bench. E with no offer at (-15.89,23.22,-9.65) does it too.
`king.ts:240–247,277–280` checks raw buttons within 3.4 m, ignoring selection and the actual reach test in `offers.ts:98–106,131–159`. Only a rope interaction should choose this ending.

**16 quad · Proven collision, drawing read.** Fire the battle rifle into one bay from (-147.6,-7.65,13). The probe uses `combat.ts:296,494–508` directly.
Building 160003 panel 6 goes from 460 to 0. All 13 standing samples across it clear, where five were blocked. The bar is still active. `night.ts:356–359,386–395` waits for two broken bays or the bar.
`src/client/stage/missions/16-first-day.ts:541–545` keeps drawing every bay upright until that shared event. The opening should be shown the instant it works.

**16 wall → hill · Proven trigger, route inferred.** Before the breach starts, send one runner round the stockade to (-138,-8.11,4.8). Leave three at the soup terrace near (-344,-3.69,44).
Placing that runner there fired `wall/blown`, `stockade/falls` and `hill` together, then `sky/opens` and `breach/over` one tick later. Both towers were alive. No carrier, battle or Quad act required.
`acts.ts:461–475`, `index.ts:120–130,191–214`, `places.ts:35–40`, `breach.ts:1169–1176`. Following the leader is intentional. The three behind lose the staged siege (`16-first-day.ts:754–779`) while its live towers remain. Settle what they can still see. No traversal timed.

**16 breach → quad · Proven, four scenes lose their cast.** Stay together at the west end, more than 45 m from the men in Derrick and the two camps. The probe enters breach at tick 9, checks tick 10 and enters quad directly.
`life.ts:298–315` sends them home during breach. `runtime.ts:48–62` and `entrance.ts:208–220` move their group membership. Quad never recruits them again. Direct starts in quad miss the failure.
At (-246,-9.55,87.1) the chess opponent is gone and the board disabled. At (-151.2,-9.05,-27) the empty lesson accepts a seat. At (-323,-7.24,1.4) English is still active.
At (-312.6,-3.59,-18.6) directly activating “Ask him” issues dynamite with zero engineers in `life/relief`. Keep the cast until their last act or close the offers. See `life.ts:40–58,117–154,158–189,196–220`.

**repaired (3840a0864) for [Continue](start-at.md).** Continue goes back to stable. The direct duel beacon is also corrected (3f7bdf209). **15 duel, officers · Proven, a fallback save moves the team back to the street.** Resume with just the act name, as after an incompatible checkpoint.
The first player in both starts at (-1084,18.77,6) across from the gym. In duel the target is null, the captain starts at (-1328,22,-56) and the timeout can end his fight without meeting him. The officers marker is over 300 m away at (-1325.99,23.67,212.07).
`start-at.ts:17–21,103–122` asks the previous beacon while the current act is still stable. `index.ts:203,229`, `field.ts:124–151,165,176–181` return no point. Re-enter near the field as in the normal passage.

## Other reproducible problems

*repaired (263a8b9a1)* **15 stampede · Proven hit, camera consequence read.** Leave one player at (-1098.161,21.09,68.125), trigger the alarm with the court route and let the shot play.
The herd hits at tick +111 (3.70 s), taking health from 100 to 84 before the authored 4.5 s release. `works.ts:95–115,124–144`, `src/client/stage/film/scenes/open-gym.ts:33–38`.
A film can be refused for danger or interrupted by the hit (`film/film.ts:177,224,279,391–405`). It should give control back in time to dodge the first hit.

**repaired (3840a0864) for [Continue](start-at.md).** Continue goes back to stable. The unretired jobs remain a script issue. **15 ride · Proven, jobs outlive what they operate.** Start ride by act name and go back to the weight room. At (-1140,21,45.5) and at the free-throw line, the saddles, broom and belt all return work offers.
The trestle and saddles are drawn only in stable/ready (`src/client/stage/missions/15.ts:70–73`). `life.ts:142–149,205–209,559–561` stops the two other jobs after stampede. No one responds.
`works.ts:74–82` also leaves the alarm active on this entry, unlike lines 115–117. Pulling it cannot repeat the herd. Retire unavailable jobs when the scene changes.

*repaired (fdf0c99a4)* **15 ride → field · Proven, late horn has no effect on headcount.** Take the horn at (-1119.2,25.9,37) after ride starts but before mounting. The line has 16 before, 16 after and forms with 16.
`works.ts:151–158` sets the count once. `passes.ts:170–175` can only add riders. Taking it before ride would give 11. Either honour the reduction until formation or end the offer when the line forms.

*repaired (f3c091179)* **15 officers · Proven blocked posts, arrival inferred.** Alert the watch with four players, on either staircase. West post 5 (-1337.4,29.39,224.7) and east post 6 (-1273,29.39,267.3) are inside the bottom kegs.
`blanco.ts:34–35,386–387`, `set.json:7,10`. A 0.24 m radius standing check hit stage 30990 panels 8 and 5. The post centres are just 0.023 m from the keg centres. Give the guards free floor. Which guard reaches them depends on casualties and assigned jobs.

**16 king · Proven, sitting without a scene.** Kill the king in the ward, or wait on the roof until the helpers have started without you (14 s idle plus one second of pulling). Press E by the bench (-8.8,23.22,-10.1).
Both runs recorded `bench`, `sits` and `sky/arrows-rise`, shut off both choices and left the player standing, without `film/beside`. The probe zeroes his HP or seeds one second of progress. `king.ts:208–235,249–278` accepts the choice when it can no longer seat anyone. Withdraw it then.

**16 king · Proven, mistimed instructions.** With everybody below when he reaches (10.5,0.02,-12.75), the king's request and the roof ladder call are emitted in the same tick (`king.ts:159–162,216–218`). Queue separately. Audible overlap untested.
Take the rope and keep holding. By tick 33 the goal goes back to “Go to the king” with no target, even after he leaves. With the departure clock advanced, progress falls from 1 to 0 the tick after `gone`, though pull stays above 26.
`king.ts:58–63,237–239,280,315–328` clears the text with undefined and returns before updating progress. `acts.ts:64–70,288` restores the old goal and clears progress. Keep the completion state through release.

**16 class · Proven, wrong student and a seat claimed twice.** In room 201 leave player 0 at the aisle mark. Have player 1 press E from 1.15 m west. Player 0 gets the bag chair (-16.725,4.97,-17.161). `king.ts:360–374` chooses the closest body, including downed players.
With a downed player at the mark and direct seat activation the same chair gets a standing player with zero health and 599 bleed ticks. `players.ts:380–381` only advances a rescue for downed stance. Choose the living user and resolve the others' injuries.
Remove 0 during the lesson. Player 3 retains (-16.341,5.42,-14.287), the same x,z as `CLASS.others[0]`. With the default campaign the stage assigns a classmate there (`places.ts:121–122`, `16-first-day.ts:721–725`, drawing inferred).
Rejoining puts 0 at (-13.294,5.409,-17.294), outside all four acting marks. The bag mover is gone. `index.ts` in the simulation (lines 273–321) and `src/client/stage/film/scenes/lesson.ts:37–42`. Reassign seats when membership changes.

**16 class · Proven placement.** On the first tick of class the fourth start is (-24.656,4.97,-7.817), 0.827 m above the measured floor (4.143). `places.ts:125`, `king.ts:336–347`. Put all four on the landing. Duration and visibility during the film untested.

**16 quad · Proven, instruction for a wreck.** Destroy the trebuchet from afar and approach (-205.7,-10.28,14.8). With its HP set to zero, the probe gets “Turn it around” at 15 s. `index.ts:180–190` checks proximity alone. `night.ts:363–371` skips the dead engine. Point to the bar or the way round.

**open** for soldier placement. [Continue](start-at.md) goes back to wall (3840a0864). **16 king/class · Proven start positions, persistence unknown.** Load either act by name. Soldier 713 at (-41.532,-0.85,-11.699) intersects parapet 158/1747, and 568 at (-101.44,-2.56,-9.185) starts 0.57 m above ground.
`index.ts:83,224–226,255–263`, `night.ts:26–39`. Neither act runs the hill formation's placement pass on direct entry. Ensure the ranks start on clear ground. No visibility claim.

## Further edge cases

* *repaired (3083c855e)* **15 ready, proven in the dialogue hooks.** Kill the grooms and wait at (-1096.81,21.09,85.86). With zero grooms and the dialogue channel free, both the plea and advice fire at sampled ticks 271 and 460. `index.ts:153–154`, `lines.ts:10–11` check proximity alone for the speaker. `src/client/stage/lines.ts:152–167` can assign these words to an unrelated soldier or the party. Require a surviving groom.
* *repaired (e68b09a5f)* **15 ridge, read.** Go down on the roof just as the rope is cut. `home.ts:17–35` creates a horse but skips the downed player when the rest move to (-1379.4,22.77,87). Until bleed-out and respawn (`combat.ts:100–105`, `players.ts:281–282`, `acts.ts:220–234`), the only helpers are over 130 m away. Bring the injured player along.
* *repaired (ebaf61592)* **15 stable → stampede, read.** Stand at (-1096.81,21.09,85.86) in the court and have a distant friend fire. `players.ts:296` takes the maximum shot noise anywhere. `works.ts:84–98` asks for any living player inside and never checks the source. One distant shot in stampede or twelve loud ticks over eight seconds in ready suffice. Check where the bang came from.
* *repaired (66c5d8f61)* **15 officers, proven in the door hook.** If a keeper holds the west roof door (-1338.81,32.25,223.08), stand within 4 m and fire 12 rounds away from it. `stairs.ts:211–237` adds 0.09 per shot based on muzzle location alone. Twelve simulated shot events pointing west from (-1340.5,33.8,224.4) raised damage to 1.08 and marked the door broken at tick 192. Count impacts.
* *repaired (33c15b6e5)* **15 duel, read.** Unhorse him inside the multi-storey gym, park above the mare on the running track near (-1084.2,24.99,73.0) and stay over her for three seconds after the initial two. `field.ts:156–163` and `bosses/rider.ts:311–322` accept horizontal proximity through the floor as a hand on the bridle. Require reach on her floor. This depends on where he falls.
* **16 wall, read.** With both theatre and binder explicitly false in a loaded campaign, wait away from a raised house ladder at (-319.7,-2.4,20.5). `ladders.ts:355–364` still calls for a student. Both speakers in `lines.ts:73` are excluded by `friends.ts:18–19,58`. The basket, soup and rocket calls have the same problem if the stadium or kitchen friend is explicitly absent (`night.ts:282–283,331–334`). Use a present speaker. Only binder loss found in the current campaign writer. Other false flags need imported state.
* **16 king, proven in the mission hook.** Have two players reach the rope before the king starts up the east ladder (10.5,0.02,-12.75). At his request, pull together. `king.ts:98–137,159–162,229–235,278–310` allows 26 units in 13 s. The 23.18 m climb and over 17 m on foot take over 18 s. Starting at the last step to the ladder and advancing the hook alone, he turned towards the exit at (2.64,23.22,-11.46), about 10 m short of his place. Allow him to finish crossing to the party.

## Coverage

* All nine acts of 15 and six of 16 accepted a full save after their first tick, a trial tick and a second restore via `start-at.ts:89–97`. This checks loadability only.
* At least one unobstructed standing sample was in reach of the intact saddles, alarm, banner rope, stockade bar, roof rope, bench and classroom seat. This does not establish a route or a working prompt in play.
* Read safeguards include the living-player gate in `acts.ts:449–452`, restoration of the four ride horses to 150 health each tick through the ride (`ride.ts:183–193`), automatic mounting after 13 s in saddles, and timeout exits for the field, duel and breach. The golf cart is optional. Destroying the trebuchet leaves the bar and both paths around.
* No separate clients, packet delays, films, audio, full runs, or exhaustive damage patterns tested. Recheck the rescue choice, roof panels and single stockade bay first with keys and film.
