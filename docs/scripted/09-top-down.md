# 09 Top Down

## Reading the descent

- **Roof.** Follow the handset light, use the radio for 1.4 s, climb the lit ladder and raise the antenna (3.6 s to keep the shoulder animation), answer below (0.8 s), brace again after it slips (2 s). The last wait now expires 16 seconds after answering. Earlier actions can wait for player input. Descending also works.
- **Knocking.** Follow lit landings through eleven and ten. The visible bar used to be inert on the first pass. Take it now or later. Approach the knocking door on nine to advance.
- **Door.** Pry for 1.2 s or shoot through the partition. He pushes through after 20 seconds instead of two minutes. Enter the room to meet him. Dropping past eight still has a bypass.
- **Down.** He walks to the pane and book. Either can be done for him in one second. His stops time out, and leaving the floor ends the round. Reaching the eighth-floor room still needs movement. The chest lamp is optional (0.5 s).
- **Lean.** An impossible 60-second hold at the boards vanished as soon as the jolt hit. Removed the prompt and prop. The boards break on impact. The gap, catch and gathering of stragglers still use scripted recovery.
- **Cloth.** Aiming at the loom sent players between pickups. Warm light now identifies the rolls, daylight picks out a usable window and the goal changes as hands fill or empty. Take a roll, hang for 0.8 s, clear the window. Second volley turns in 6 s instead of 26. Two volleys suffice, a third is optional. The guard can help once. Standing on the stairs prevents their collapse, so the goal now asks people to clear them. The sixth-floor pile is an optional 1.5 s pull. Descending directly is possible.
- **Lift.** Drag two lit bales to the opening (one for 3–4 players), or the slant loads them over time. Board the roof and release the lit brake (1.2 s). Those actions wait for players. The party has nine seconds to join, the guard can miss it. Free the hook in 1.5 s or let it break free. The goal now follows the load, boarding, brake and jam.
- **Ward.** Approach the surgeon and light the lamp for two seconds. The light moves from each casualty to the matching bed on pickup. Carry two or three out of danger, with an optional two-second brace at the post. A shot breaks the truce. The ward has a 130-second limit once asked.
- **Saws.** Reach two, cut the three lit knots for one second each or stop the crew. Raise the beam (1.5 s), or leave it to the existing timeout. The optional shore takes one second. Reaching the archive still needs a player.
- **Last.** Carry the last man over the bridge. The litter takes him on approach. Hostility or departure opens the escape route. Without that the rescue waits for input.
- **Drive.** The goal used to jump past the nearby van to distant carts before boarding. Light the cab and keep the target at its door. Hold boarding during loading, allow the guard to miss it, bound inspection after stopping, open the wagon if the inspector is gone. Stop near the carts to unload. Leaving the van after inspection lets the sister take over. Wreck or abandonment can lead to Out.
- **Out.** A fixed van target led through walls from the lobby. Follow the front steps, pond side, or lit hill bridge according to the player still inside. The exit test still protects everyone inside the collapse footprint. Once someone is out, a teammate safely beyond it but short of the old distance cannot block progress after eight seconds. A teammate actually inside must still leave. Turning back, stopping by the van or waiting reveals the end.
- **Look.** The tower falls on a timer only while clear. If someone returns, the exit target comes back until the footprint is clear.

## Motion for part two

Relative paths are in content/missions/09-top-down. Include the visual doubles as well as simulation writes.

- index.ts:116–119, 184–190 fixed ranks, engines, guard, sister and van. places.ts:18–22 moves people linearly. tower.ts:89–101, siege.ts:28–31, 93, 126–129, cloth.ts:125 and people.ts:336 script engine launches, blast throws, rope climbers and the player's shoulder climb.
- above.ts:103 sleeper shifts. crate.ts:97 bearer positions. people.ts:75–77, 168, 205–215, 236–265, 397–403, 437–439, 471 net climbers, table and stair corrections, guard errands and hidden resets, fleeing rows, sidesteps and placement. cloth.ts:173–182 guard's window run.
- lean.ts:102–110, 136, 175–216, 236–246, 266–267, 304, 331–346, 389–392, 405–444. Falling and absent player recovery, landing, across and below sweeps, half-floor transfers, mason hang and rise, guard over the lip, unseen replacement and direct act starts.
- shaft.ts:158, 178–205, 223–232, 277–303, 326–332, 366, 392. Sliding ballast, guard boarding, pulling the party on, cabin clamps, guard riding, time jump for the jam and loader placement. places.ts:216 onward defines shaft and ride tracks.
- below.ts:55–75, 88–96, 188, 262, 287–307. Patients on beds and litter, plaster knockdown, saw crew and surgeon placement. bridge.ts:115 relocates a soldier out of sight. life.ts:135, 163, 307–317, 332–335 moves workers, cleaner and copier.
- drive.ts:67–152 passenger boarding, rear door, van stop and seat writes, unseen guard catch-up, greeting and re-entry. Lines 155–195 post placements, automatic driving and unloading. Lines 200–278 inspector, forced stop, engine shot, speed cap and soldier steps. Lines 286–334 kneeling relative and ranks clearing.
- src/client/stage/missions/09.ts:36–39, 88–115, 135–172, 258–270, 327–353. Office extras, siblings, seats, door, vault and guard through the wall. src/client/stage/film/scenes/top-down.ts:19–32, 77–100 stages roof and final cameras and flying debris. The moving people in those views are mission actors.
