# How a level opens and closes in under 30 seconds → all 16 missions

Four games, timed on complete recordings without commentary. Watched without sound. Our own system is ready: `src/client/stage/film/film.ts` (a scene has `shots`, `control`, `home`, `facing`).

| Game, level | File in `refs/video/` | Sheets |
|---|---|---|
| Left 4 Dead 2, No Mercy and Dead Center | `left-4-dead/vkgK53KZnl0`, `nwzGlzWrxws` | `x-intro`, `x-rescue`, `x-dcend.jpg` |
| Modern Warfare 2, Cliffhanger | `openings/PvY7C0wdF_c` | `mw2-start`, `mw2-hand`, `mw2-end`, `mw2-jump.jpg` |
| Call of Duty 4, the ship | `openings/s5oHidEHeGs` | `cod-start`, `cod-end`, `cod-jump.jpg` |
| Uncharted 2, the train on the cliff | `openings/XteoJ-tzrpQ` | `u2-start.jpg` |

## Openings

**Left 4 Dead: 9 seconds, one take, no cut.** Black → grey city, a helicopter crosses (0:20). The camera follows it, tilts down and **lands behind the backs of the four** (0:26). They watch it go. Three seconds still. Then it slides into one head: control at 0:29. The table with the weapons is in the picture already, the door to go through is lit. At 0:35 the player is through it.
*Works because* one movement tells: where are we, where do we want to go (after it), who are we, what now. In four-player games everyone gets the same take and ends in his own head.

**Cliffhanger: control hidden in the scene.** White (1:04), out of the snow a man on a ledge, blowing into his hands (1:07). A jet passes, he does not even look for long. He gets up, waves, goes along the wall (1:19). **1:24: your own hand comes up**, small text: title, day, name, place. Now you can move, and he is already ahead of you. About 18 s, and there is no visible border between film and game.
*Works because* the first thing is an ordinary gesture in an extreme place. Then somebody to follow.

**The ship: ride in.** From white into the helicopter (0:44), faces, rain, the ship turning below in a searchlight. You can look around from the first second but not walk. First step on the deck after 32 s, first shot after 34.
*Works because* you see **the whole level from outside once** before you are lost in it.

**Uncharted 2: in the middle of the disaster.** A face, blood on a hand, a seat, a window, *the window is below* (0:52). He falls. Hanging from the last rail, he looks up: the player's turn (about 1:16). The chapter's name appears **now**, not at the beginning. Sixty seconds, so too long for us, but the order is right: **person → something is wrong → space → fall → you.**

**Together:** 9–20 s to control. Four things are told, in this order: *place, person, wish, danger.* Not one of them explains the task in a sentence. Text is small, at the edge, and comes *after* control.

## Endings

**The jump (ship).** The last 60 s are a run through the tilting ship, with the same people as at the beginning. The ramp is moving away. You jump (8:55), **slide back down the ramp**, a hand grabs you (8:59–9:01). Then 9 s of looking back: the ship lies down and goes under (9:03–9:12). Black. Last input to black: 17 s.

**The helicopter (No Mercy).** On board you can go on shooting for 25 s. It lifts at 27:35 the moment the last one is in. Then **one single take of 27 s**: outside, past the roof you defended, back and up, until it is one tower among hundreds. Black at 28:03.
*Works because* you see how small the place was, and that the others are still up there. Whoever did not make it is visible on the roof.

**The car (Dead Center).** Last can, in 6 s they are at the car, picture dark for a moment (37:57). Take one, 6 s: low, inside, the car starts far away behind pillars and comes. Take two, 8 s: **outside in front of the glass doors, in slow motion, through them** (38:04–38:11), black in the middle of the flight.
*Works because* it cuts **before** the landing. 15 s.

**The snowmobile (Cliffhanger).** Three seconds in the air over a gorge (14:04–14:06), landing, 7 s rolling to the helicopter, the men run past, black while you are still moving (14:17). No scene at all. The breath *is* the ending.

**Together:** **15–30 s from the last input to black.** The biggest moment is the last thing the *player* does, never something he watches. Then one look back at the place. Then black in the middle of a movement. No statistics before black, no "mission accomplished".

## Rules for ours

1. **Opening 9–18 s, 1–3 takes. Closing 12–22 s, 1–2 takes.** `control` ≤ 18. The last take ends in the shoulder camera without a cut (`home` 1.5–2 s).
2. The end of the opening looks **at the goal of act 1**, with the light on the way there. Test: a new player walks in the right direction within 5 s without text.
3. In each opening **one hand does something small** and **one thing is wrong**.
4. Name of the mission small, bottom left, 3 s, *after* control. Mission 1 alone keeps its title for the end.
5. Four players: same takes, all four in the picture, each lands in his own body. Whoever joins later skips it. Hold a key = straight in, as now.
6. The closing starts **on** the last action: the 0.6 s of impact are its first picture. Then look back, then black while something still moves.
7. Two missions in a row never end in the same way: *escape, look back, something small in a hand, somebody missing, silence.*
8. The first line in the next mission may refer to the last picture. That is all the connection we need.

## The 16, proposed

Entries marked ✓ stand in the mission's own PLAN and stay as they are. Mission 1's opening (waking up) exists too.

| | Opening | Closing |
|---|---|---|
| 1 Quiet Hours | *exists:* waking up | engine dies on the overpass; from the driver's eyes to the whole host at sunrise, title. 20 s, one take |
| 2 Toll Road | red hazard lights flash in fog, one goes out, a hand wipes the windscreen from inside. 10 s | from the bed of the pickup: gate and overpass get small, one rider follows a while and then stops. 15 s |
| 3 Dine In | soup poured into a paper cup, steam, a mail glove takes it and *says thank you*; behind it 60 men queue properly. 12 s | **net:** black from above, taillights on their sides, dragged over gravel. Black in the middle of a word. 9 s |
| 4 Gladiator | see [gladiator-arena.md](gladiator-arena.md): dark under the stands, dust falls to a beat, the grille opens white. 15 s | fireworks over the stadium, seen from the tunnel; the freed run past, one goes back for his shoes. 18 s |
| 5 Still Water | half under water, half above: a glass-bottom boat from below, somebody knocks on the glass. 11 s | lamp snuffed on the bank; the lake lies still; then a lamp under water comes on. 12 s |
| 6 Home Court | the scoreboard counts to zero, nobody is playing; pull back: prisoners in the free-throw circle. 12 s | everybody walks out, the last one looks round and **switches off the light**. 14 s |
| 7 High Water | rain on dry riverbed, a stranded turtle, a boot steps over it, then 270. 12 s | brown water, slow. A helmet turns in it, a kayak, a drum. Somebody laughs, stops. 18 s |
| 8 Command Performance | behind the curtain, a hand counts down on fingers, light, *four people in your clothes* on stage. 12 s | applause from dead silence, one man alone, then all; you go off through the pit. 16 s |
| 9 Top Down | roof edge, coffee cup, the surface trembles, trembles harder; look over the edge. 10 s | from the car park: the floor you began on passes your eye level, dust, black before the ground. 13 s |
| 10 Epiphany | snow on the courthouse star, a bulb is screwed in, a hand grabs the wrist. 11 s | forty people in the snow, someone reads names, one gets no answer. 20 s |
| 11 Last Mile | key in the ignition, fuel needle does not move, dogs in the mirror. 9 s | the boot opens, ice has melted, a hand presses yours. Cut while the bus is still blinking. 14 s |
| 12 Quiet Floor | a pen writes in the light of a candle; it stops; it has heard you. 12 s | last page turned; *your* name on it, ink still wet. 12 s |
| 13 Bus Loop | ✓ rain, three horn blasts, four people | ✓ the driver counts, one seat has a bag on it |
| 14 Office Hours | ✓ the printer in the dark | ✓ the firing pins, one is missing |
| 15 Open Gym | ✓ the broom on its hook | ✓ Holland Street, the red roof |
| 16 First Day | the hill at night, lamps come on along the Quad, 8 s, then they rise. See [war-films.md](war-films.md) | straight from above: helmets, one lays down his sword, a gap grows. Cut: **an ordinary corridor, morning, a door, a seat free beside you.** 28 s, the only long one |

**Shot list to copy** (Left 4 Dead's 9 seconds, for `Scene`): 0.0 lens 38°, eye 6 m above and 9 m behind the four, look at the moving thing in the sky · 3.5 follows it, tilt down 25° · 5.5 eye 2.2 m high, 3 m behind them, all four from behind, thing still in the sky · 8.0 still, only breathing · 8.0 → 9.5 `home` into the shoulder · hand 0.6 all the way, no cut.

**Test:** show each opening to somebody for the first time and stop at the last picture. Ask three things: *Where? Who? What do they want?* Two right answers are enough. For the closing only one: *Would you press "next"?*
