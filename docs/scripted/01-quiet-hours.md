# 01 Quiet Hours

## What advances play

- **Home.** The balcony looks like a required inspection. Leaving by either stair also works. The kitchen guide, crossing neighbours and lit arch already lead there. Noise, discovery, departure and a bounded fallback start the horn. The parcel buzzer is optional, now two seconds to wedge. The family door (about three seconds), chalk (1.2 s), garage lamp (1.5 s), other life interactions and carrying Ana never gate the story.
- **Run.** Finding the court, crossing the breach and leaving under the slab are unbounded player actions. The apparent dead end opens in stages. Keep the guide, fleeing crowd, breach light, shutter light and calls. The leader can be late at the shutter, but the shout has a fallback. The wing and last quiet beat have limits.
- **Armed.** Fighting at the shutter never completes this. Follow the neighbour through four or past the pool, enter through the glass doors, take the lit cables in the lounge, then use the street doors. Both the pickup and return can wait forever for player action. The case now disappears on use and the street lights and amber beacon take over. No invisible chain of custody. Any teammate at the truck counts.
- **Truck.** A solo player could sit in either car with no throttle. The hood offered work before anyone had leads. The mechanic asked for an 18 s hold even though it only saved 15 s of a 90 s defense. Both cars now stay shut. Cover him for 36 s, or connect for one second to save ten. The clamps light up and the starter responds. No requirement for the mechanic or crew to reach a point. The headlights, horn, retreat and boarding call mark ignition.
- **Drive.** A running pickup waited up to a minute for passengers. Anyone can drive immediately. Nearby crew still board at the doors, others can take the spare. The red taillights lead through the gate and around wrecks. Reaching the deck is unbounded, also possible on foot.
- **Overpass.** The engine dies by design. The title reveals the host. Looking, approaching or firing advances the ending, with a 26 s fallback.

## Motion to revisit with Rapier

Paths without a prefix are in content/missions/01-quiet-hours. These are authored movements or placements, including visual doubles and paths that already consult the old movement solver.

- index.ts:133–150, 182–212, 222–257, 289–290, 377–444, 483–519, 589, 669, 715. Parked vehicles, fixed army rows and lantern rider, neighbour and mate starts, crossing and scattering runners, parent, helper, mechanic, Ana, crowd destinations and hides.
- guide.ts:160–184, 257–294, 310–334. Guide errands, shortcuts and direct sideways steps. run.ts:479–499, 512–591, 629–654, 678–684, 727–800. Set-piece stands, unseen guide reset, helper placement, party catch-up, wing throws, lost-player reset including position, velocity and facing.
- dropped.ts:121–195, 217–249, 275–301. Parked cars, runner starts, getaway steering and stop, skittish horse route, idle interruptions and unstick orders. riders.ts:31–95 and flow.ts:55–94. Mounted pairs, fence pass and searcher run on authored lanes, reinforcements placed along the route.
- crowd.ts:63–141, 199–290, 303–379. Timed runners, falls, separation and exit errands. life.ts:71–94, 109–177, 192–214, 255–319 and src/client/stage/missions/01-life.ts:12–20, 183. Residents on leg tracks including the chair, carriers, nurse and garage dweller.
- drive.ts:100–122, 164–189, 195–223, 232–272, 287–341, 349–355, 371–410. Door assistance via enter, horse lanes including ditch hop, ballistic wreck pose, lead sedan position/rotation/velocity, tipped patrol car, bus and family placements, crossing and marching lines. The old late-boarding teleport was removed along with the waiting rule.
- src/client/stage/missions/01.ts:77–124, 261–277, 296–308, 523–563, 626–737, 791, 840. Commuter interpolation, mechanic, starter, dragging and helping pairs, guide, parents, crowd offset and visual runners. Check these against simulation bodies.
- src/client/stage/film/scenes/wake-acting.ts:28–41 and wake.ts:58–79. Bed rise, phone, grips and body keys. src/client/stage/film/morning.ts:21–43, 75–88. Fixed neighbour, interpolated flight and hedge horse drawn on a timed path. film/lanterns.ts:20–29 represents distant walkers only as lights. film/scenes/overpass.ts:27–39, 50–64 stages the abandoned car and dashboard view.
