# 05 Still Water

## First approach and waits

- **Shore.** The slip suggests driving off. Keep the wet tracks, bank lights and bell. Show the chain and trigger the dead engine and ballroom explanation from the dock. Shut boarding until the boat actually works. Walking out of the starting area advances play.
- **Coats.** The marker could send someone at the hill door back to the desk. The rack is now lit, with a wear prompt. The nailed side door is already blocked. One knock upstairs opens the way, quietly with a coat or into a fight without one. This still requires player action. The booth, cups, bread, ring, skiff, fourth bell and sounding line are optional. Hauling the line takes 1.5 seconds.
- **Hall.** Reach the key on the bandstand, by stealth or force. Being near the stand starts the collapse even if the key was missed. The key now names itself. The flooded exit and sinking beats have deadlines.
- **Lake.** Stop each bell by hand or eliminate its crew. The watch can be answered by ringing a stopped bell, or ignored for 21 seconds at the cost of a fight. The two opposite interactions now have separate verbs. The three bells still wait for the player.
- **Sky.** The light attracts boats. Previously sinking even the relief boat could stall the reversal. With no target left after 18 seconds the dive can still open. Once turned there is a 14 second limit.
- **House.** Dive under the light, crouch down, jump up, use the air boxes. The boat route and optional boxes give way to the swimmer after 15 seconds. Finding her immediately reveals the trident route even if the conversation is lost. Bubbles travel over the stage toward the lit tool, then back to her air pocket. Brush it underwater, surface inside her box, pry the lit grate for 1.5 seconds, then take the current. These actions can wait forever. Anyone can do them. A player remaining in a boat away from the current still needs to swim.
- **Reeds.** Get onto the boardwalk and reach the landing. The noisy strings are optional one-second cuts. The wave can recover a fallen swimmer. Reaching the bank requires movement.
- **Far.** Approach the keeper. If the conversation is blocked, showing the cabin starts the next act within ten seconds. His absence already bypasses the ride.
- **Ride.** Climb the tower, enter the lit cabin and use the brake. The lever can no longer invite an empty departure. Starting the ride waits for input, then friends on stairs get a bounded boarding window that renews on progress. The return is timed even without rescuers.
- **Call.** The same lamp now has a different task. Light guides the ferry, covering it on bells avoids a fight. The skipper eventually lands even in darkness. A missed last line can no longer stop the transition seven seconds after landing.
- **Lamp.** The shutter is replaced by an extinguish prompt at the lamp. Waits for one deliberate use.

## Scripted movement for the physics pass

Paths are under content/missions/05-still-water unless indicated.

- index.ts:63–66, 83, 113, 179–212, 325–327 and choir.ts:58–61 place choir, keeper, glass boat, guards and ushers. life.ts:86–116, 143–159, 230–268, 279–302 directs the clerk, guest, spectators, skipper and lesson.
- room.ts:61–104, 232–251, 289, 311–352, 370–428, 490–510. Keyframed room, barge and adrift boat, choir separation writes, glass and washed sweeps, big-moment stands and late arrivals. saved.ts:39–155 positions survivors relative to moving room then shore.
- quiet.ts:32–47 resets lost players. Lines 106–129, 164–171, 193–319, 359–401, 451–524 place boat crews on deck and steer or take patrols, pursuit, rescue and narrows boats. pulled.ts:15–50, 74–135, 137–184 directly shifts hulls, forces men below the beam and sinks boats off-map.
- house.ts:17–22, 70–85, 129–152, 175–184, 224–243. Current track, forced dismount and placement back in air box, patrol launch, student's swept route, boat removal and repeated player sweeps. pit.ts:87, 100–108 applies kick and spit velocities.
- reeds.ts:29–99, 101–145 moves swimmers and reedmen on the walk's coordinates and places pursuit. walk.ts:72–79, 111, 139–157, 180–218 places reedmen, kicks, sweeps ashore and positions the rescued swimmer.
- cable.ts:44–95, 149–178 scripts both cabin tracks and turns the exiting passengers into fixed soldiers. call.ts:53–106 moves the ferry and bell boat props and dispatches the lured patrol.
- src/client/stage/missions/05.ts:319–324, 440–453, 479–509, 572–608, 659–685 draws submerged faces, skiff, passengers, landing walks, sinking boat, bodies, student and cabin passengers moving to the platform. src/client/stage/film/scenes/still-water.ts:39–69 scripts the hand knocking under the glass. Its ending uses a pool of light, no moving actor.
