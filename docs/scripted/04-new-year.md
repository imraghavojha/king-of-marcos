# 04 · New Year

## First time through

- **Below.** The brightest door has a rattle and the boards a shove. They used to need three and four tries or 38 and 21 seconds. One try now opens either. The lit escort and the release of bound hands at the tunnel already worked. The edge (0.6 s), back door (1 s) and second cell (0.8 s) are optional. Staying under the seats still waits for a player to reach the field or break the evening.
- **The bowl.** Empty grass was marked until Anselm arrived and between rounds. The first levy, then Anselm, riders and Champion now get the field light and the target. The moving siege tower used to ask for cuts before either rope was active, then pointed into solid timber. The two lamps now brighten at the stop, the last one gets brighter, a crossbow bolt, a strike or 0.6 s of use cuts one, and the route goes round the wheel. A timeout extinguishes unused interactions. The Champion's foot phase asks for a counterattack and stops asking on surrender. Rounds still have safety clocks. Raising pads, sprinklers, the truck, gifts, feeding dogs and getting to the king are alternatives. The breaker (0.6 s), firework wire (0.8 s), mast (1 s) and riot grilles (1 s) are optional. Early riots can still last 105 s. Local side stories use string 1.2 s, hidden cache and scraps 1 s, girth 1.4 s and tape 2 s.
- **The tower.** The other tower, beyond the ring. The west gap and rungs light up, the way goes through the posts, and the climb prompt ends at midnight even for someone who stayed below. The fall and crowd crossing have time limits.
- **Out.** People under the stands call and follow within 15 m. The guides stopped looking for people at eight followers while escape needed seven plus a hidden delay. Seven suffice now. Going outside alone starts a ten-second grace period to double back. There is no deadline to actually leave.
- **The road.** The camp lift (0.8 s) is optional. The group can pause or lose someone during pursuit. The bank and torches already lead to town. Reaching town used to wait forever for every member and nearby enemies. At town the player can leave immediately (0.6 s) or let the others catch up. If the group stops advancing for 24 s the ending counts those present, with a three-minute cap for a party still moving. A player must reach town.

## Physics follow-up

Paths below are relative to content/missions/04-new-year unless marked as stage (src/client/stage). Numbers locate the sequence or direct write.

- index.ts setup, crowd.ts:17–26, waits.ts:101–111,130–183 and life.ts:553 place the prisoners, posts, animals, vehicles, waiting waves and off-camera replacements. crowd.ts:317–343 retires marshals for the stampede.
- king.ts:31–101 holds the player by coordinates, steps guards, puts the player back on the field and resets guards. evening.ts:184–193,608–639 resets prone bodies, 308–331 bounds dogs and raises them through the turf, 845–851 returns captives from outside.
- siege.ts:58–85 drives and grounds the engine on two segments, 156–170 pushes players and soldiers out by position. riders.ts:85–207 directs horse lines through movement orders. champion.ts:132–144,238–335 directs mounted circuits and charges, 364–389 dismounts, 454,539–545,598,668 steps feet directly, 632–678 applies shoves and rushes, 784–785 locks kneeling coordinates.
- moment.ts:111–164 prescribes the watchtower, mast, stream and ladder. 238–265,324–338,344 apply deck impulses, falling ranks, release hanging players and scatter. runners.ts:51–100,169 drives the crowd paths and shoulder contacts.
- life.ts:34–46,64–123,147–198,235–283,312–408,426–444,451–531 uses fixed exits, animated falls and direct steps for the painter, trainer, clerk and prisoners.
- road.ts:243–262,335–350,386–463 draws a trail, places walkers and transfers the sleeper. 493–567 boards and lowers passengers, 600 relocates the Champion, 638–659,670–788 drives riders and the abducted walker. hunt.ts:60,95,140–141 places pursuers and 193 puts the sleeper down.
- Stage film/scenes/gladiator.ts:13–55 captors and dragged body, 57–90 cell placements, 91 tunnel walk, gladiator-acting.ts:19 player rising. bowl/concourse.ts:27–110 sentries and lantern. missions/04.ts:41–81 old hand and queue, 102–179 king, herald and squire routes. missions/04-horse.ts:19,43 freed horse. missions/04-life.ts:33–234 side-story doubles and missions/04-road.ts:25–59,98–120 guides, riders and walkers.
- Stage stand.ts:47–56,89–173,229–240,294 onward sets seats, posts, patrol, crowd flight and runner doubles. bowl/marshal.ts:8 handles the patrol path.

## Rapier pass

- The arena entrance starts on the field. With two standing fighters within five metres the camera rises and widens without turning the player. Aiming retains the normal view. A dead fighter, spectators above the field and equipment flags no longer affect that decision.
- The siege hull is a moving course piece. It no longer pushes by setting positions. A visit to the royal box, a missed exit or falling behind on the road no longer triggers a player reset. The west watchtower retains its ladder, moving deck and fall.
- The cell washstands no longer cross the standing prisoners. Prisoners take the yard route on foot. A short timber ramp crosses the bank kerb on the escape road.
- The stranger completed the mission without requesting a route. It spent 555 simulated seconds in Out before the yard changes. The paired field replay showed the opening fight and clear sight of the next opponent. The sampled tower player watched from the field and missed the climb.
