# 08 · Command Performance

## First time through

- **Queue.** Guests and torches already cross the west bridge. The old target was the stage behind the walls. Now head through the west door into the lobby. The theatre radius must be entered.
- **Wardrobe and call.** The dressing room is behind brick. The rail and doorway light up and the next visible route corner leads there, then backstage. Any coat takes 0.7 s and outfits everyone. Going onstage or going loud bypasses dressing. Inspection ends on a bow, a costume response, an alarm, a missing inspector or the horn after 40 s.
- **Play.** Walking onto the boards was insufficient in costume. Stay near the lit actors to replace them. Time now accumulates across separations, taking 0.55–1.3 s per exchange. A stage accident, blackout or fight also works. Ignoring the cast indefinitely still leaves the act open.
- **Storm, wood, battle.** Standing in the pool seemed to work even when the prompter needed a crouch or stillness. The pool goes gold on the right pose. The cue distinguishes moving, standing still and ducking. Static poses last 2.4–3.4 s and moving paths 5–7 s. The second light is optional. Missed cues play out with the Herald. Leaving the hall deliberately pauses these scenes and the way now leads back in. **Swords** is a timed fight accelerated by kills. No more target at the lectern while fighting.
- **Death and fall.** Both need the hall to start, then use the existing bounded scenes. Death asks for a dodge, about a second in the light and movement after falling. Fall lights the safe gap. The lectern no longer competes with a dark stage between cues.
- **Herald.** Bullets alone cannot finish him. The lit handle calls him to its matching pool, then flares when he is vulnerable. The cue and local action now distinguish approach, waiting for the light, using the rig and fighting his company. Three distinct hits are required. The player can choose a different machine, shoot battens or cut all three ties. Optional ramp flap wedges after 2.5 s. Other optional interactions are applause 0.6 s, brush and sewing 2 s, buying and shoes 1.2 s, knife 2.5 s and net 1.5 s.
- **Bridge and page.** The horn used to compete with a target behind the player until four people started. They now answer within five seconds or on approach. Follow the lit turns to the south exit and bus, cover boarding, then the driver departs. A missing actor no longer stalls the ending after 35 s by a working bus. A person currently boarding gets their five seconds. The spare and retry rules still apply. The page runs 14 s.

## Physics follow-up

Relative to content/missions/08-command-performance, or src/client/stage for stage paths.

- index.ts:67–81, life.ts:146, scenes.ts:259–283 and fight.ts:194–210,281–294 place cast, audience, horses, work crews, extras, bus and reinforcements. life.ts:125–137 steps extras through rehearsal keys. call.ts:27–53 approaches and shoves the player. walk.ts:36–46 writes inspector and fleeing positions, including wardrobe.ts:166–179.
- show.ts:85–98 moves the four along lines, 118–146 lowers them through traps, 175–176 pins the Herald. scenes.ts:291–303 applies scripted knocks, 319–320 walks the reader. house.ts:57 moves the front row. turns.ts:90–91 sidesteps attackers. machines.ts:15–70 strikes and turns bodies.
- big.ts:33–45,78–87 specifies player marks, catch-up positions and moving scenery. 60–66 imposes knockdown and velocity, 109–110 puts a body above the fallen castle. fight.ts:241,257,277–280 places gantry men, 339,349 returns the Herald from the pit, 410 sidesteps scenery.
- show.ts:324 moves stalled actors between exit, bridge and bus. 345–365 seats players, moves passengers and sets the bus route. 402–411 writes audience exits and drops.
- Stage missions/08.ts:33–54,75–90 animates falls, bus boarding, seating and driver placement. 254,267,368–372,479,509–512 place the prompter, stagehand, regular, seamstress and waiting company. film/scenes/command-performance.ts:13 uses the live play, 28–52 anchors the reader's hands and closing shot to the bus.
