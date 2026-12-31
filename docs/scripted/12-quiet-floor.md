# 12 · Quiet Floor

## First time through

- **Candles.** The window above the quad is a landmark, not an entrance. Instead of targeting it for 22 seconds, follow the lit steps around the buttress and through the north door. Entering either wing still works.
- **Quiet.** The bell stairs end on four. Warm lights lead across to the next stair while the candles burn. The route skips landings below a player arriving by another stair. Going upstairs remains necessary. The bell can be cut in 0.6 s or shot from below. Previously shooting removed the rope but left both kinds of ringer able to use it. A cut during a pull now also stops it. The horn can still sound later. The optional alarm cable takes 0.8 s on the way up. Readers join if approached without a guard nearby. They are never required.
- **Dark.** The blind listener is a hazard, not a kill objective. Cross the unlit fifth floor to the north stair. The list used to blend into the desks. A brighter reading light and a 0.5 s interaction identify it. The act can wait indefinitely for the book. Optional side stories include a 1.5 s chest strap, exam, blanket, book, returns slot, shoes, microphone, chessboard, lookout and plug.
- **Fire.** Follow the running people, banner, cane and sheet. Short cues replace the generic exit goal at the two drops and the line. The fire can start with players apart. Head into the opening to take the banner or sheet. The stairs remain an option.
- **Door.** The fire extinguished the descent lights, and after a jump to four the route could send a player back to six. Battery lights and the route now lead down from the current floor. Push once under the green sign. Shoot the flashing red lock to release the door immediately, or survive the 75 s alarm (45 on retry), cut power earlier or use the fourth-floor switch (0.5 s). Barricades take 0.7 s. A destroyed door also clears stale prompts. Exit through the opening and down the steps, clear of the undercroft. Nobody else has to arrive. Nearby threats can delay the bench for up to 25 s.
- **Names.** Use the list on the lit bench or let it read itself after 38 s.

## Physics follow-up

Relative to content/missions/12-quiet-floor. Stage paths start at src/client/stage.

- ears.ts:95–109 samples fixed paths and writes feet, 128–132 places monks and scribes, 170 resets the listener, 231,251,325 moves patrols, relighting and bell runs. blind.ts:24,50 spawns novices and archivist, 119,130 steps him to sounds and along his patrol.
- life.ts:158–165,241,258,316,345–398,452,497–501,601 moves or places side characters. Chest bearers use direct positions at 357,381. The returner at 483 and lookout at 572 use prescribed routes. door.ts:57–79 separates followers directly, 83–109 orders the exit and readers() places students. hold.ts:59–63 sends columns.
- well.ts:86 onward defines the lines, 176–177 sweeps the player down cloth and onto the sheet. fire.ts:94–121,140–175 places and resets players, forces cloth and jump stunts and catches early falls. 375,396 gathers missing players on seven.
- fire.ts:207–214 places actors, 237–278 drives scribes and the cane procession along waypoints, 295 moves carriers, 315–333 sets outside seats and slot attendants, 349–353 puts readers and lookout in the lobby. index.ts:35–47 switches survivors to stage doubles.
- Stage missions/12-fire.ts:239–240 places the seated doubles. missions/12-life.ts:164–185 poses the waiting people. film/scenes/quiet-floor.ts:14–38 uses the live scribe and bench with camera paths and a page insert.

## Rapier pass

- The entrance lights stop drawing the party outside. The active stair turn and the south aisle lead upward. The north stair throws a narrow pool of emergency light into the listening room. The pen close-up and the following shot share the last copyist's writing desk.
- The fire starts within 12 seconds. Living players keep their positions and motion through each change of scene. Only a moving player at a lip can trigger a descent. Starting directly at the fire now places the party by the list. Starting at the door puts them near the sheet landing.
- Patrols, the archivist and chest bearers use bounded strides. The carriers wait for each other. The lookout and readers get individual errands. The shared body solver keeps followers apart. Camp seats are exchanged when both marks are out of sight.
- The real-library movement test runs the banner and sheet after the six floor panels have fallen and checks that neither line forced a tick. The paired fire replay showed the descending banner, people in the smoke, landing on four and the illuminated descent to the door. The follow-through test reached the reading with the readers and lookout outside.
- The first stranger timed out at the door. With the revised stair lights it finished in 1,117 simulated seconds, still needing route assistance on Quiet, Dark and Door. It followed entrance lights from the wrong wing and firelight instead of the south stair. The porch lights now shut off at either entrance, and emergency lighting continues through the fourth- and fifth-floor aisles.
- At the reading, the old mark could put the reader's knees through the page. The bench now has a solid seat and the mark stands beside it. The second paired replay showed the lamp, page turn and library without the player covering them.
- With the integrated solver the stair rail stopped the readers, even following the centre of the stairs. Their route now ends on the upper terrace outside the door, with a separate mark for each reader and the lookout. They leave the stairs clear for the party. The lobby and exit tests check their actual waiting and exit routes, including the final body solve.
