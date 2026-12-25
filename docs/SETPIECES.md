# The big moments

The owner's words: "Big set pieces must be impossible to miss. Keep missions semi-open between them, but when one starts, guide the player into a tight, structured path for 1 to 10 minutes, like Uncharted. The game is a combination of open and semi-open fights and really cool set pieces inspired by movies and shows. I want them to actually feel good and have a wow factor. I want good cinema."

So a mission breathes: **open → the big moment → open → an ending.** Inside the big moment the rule of the open level is turned round: here there is one way, and it is a thrilling one.

## The five rules

1. **It starts with you in the right place, facing it.** Either it waits until you stand there and look, or the way turns you towards it: a door you must push open, a corner, a ladder that ends at the view, a hand that pulls you round. Nothing big ever starts behind a player or while somebody is busy with something else.
2. **You are in it, not in front of it.** It happens around, under and ahead of you and changes how you move and fight: the floor tips and you slide while shooting, you hang by one hand with a pistol in the other, you jump from slab to slab, you run ahead of it, somebody holds your wrist. A building never simply falls over there.
3. **It builds:** warning (a sound, dust, a crack, somebody stops talking) → first hit → worse → a second, different worse → the huge finish → **a quiet moment to look back** at what is left, with the air still full of dust. Each step is bigger than the last and closer.
4. **Everybody is pulled in.** It waits for the crew for a few seconds; whoever is far off arrives in a natural way (runs in, is dragged in, drops in). Each player has something to do at the same time, and at least once they need each other's hand. Nobody watches from outside, and nobody who is down misses it.
5. **It is large and clear on every player's screen.** The test below fails the build otherwise.

## How the path gets tight

By the world, not by walls of nothing: a corridor fills with fire behind you, the stairs fall, a gate drops, the crowd carries you along, water rises, the truck only goes one way. The player keeps control, and inside the path still has choices of a second (left slab or right slab, shoot or run). The camera helps: a soft pull of the view towards what matters when the player isn't aiming (never a fight against the mouse; can be switched off with reduced motion), lens a little wider, distance chosen for the moment.

**Dying here costs 5 seconds, not the whole moment:** a checkpoint at each step.

## When weapons are down

Some of the best moments are the ones in which you may not shoot: a supper, a trial, a play. Then hands are empty, the camera comes closer, people talk and look at you, and you can do small things: sit, drink, nod, kneel, stand up. If somebody draws anyway, the scene answers at once and in the story: everybody dies, or everything breaks loose too early and it is worse. In co-op the others see the hand move before it happens. Use this at least in 3, 8, 10 and 16.

## One for every mission

Each author may improve on theirs, never make it smaller. Model first, then ours.

| | The moment | Model |
|---|---|---|
| 1 | **The run.** The horn; a stone takes the corner off Building 3; through the breezeway while the stairs above come down, across the car park between riders, neighbours beside you, no weapon | the street in The Last of Us |
| 2 | **The deck.** The overpass breaks under the truck; it hangs over the edge, you climb out through the back window and up the hanging slab under fire, the truck falls | the train in Uncharted 2 |
| 3 | **Supper.** Weapons down at the warlord's table, one guard after another stops eating, somebody counts your friends; then the neon sign comes through the roof | the tavern in Inglourious Basterds |
| 4 | **The tower and the mast.** The siege tower falls towards you, midnight, the light mast comes down across the stand and thousands run through you | Gladiator |
| 5 | **The hall goes under.** The old hotel by the spring breaks and slides into the lake with you in the ballroom; out through the skylight, and something vast passes below | the cruise ship in Uncharted 3 |
| 6 | **The roof.** On the catwalk above the court when the scoreboard's cables go; hanging, swinging, landing on the folding stands as they close behind you | Uncharted 4, the clock tower |
| 7 | **The water.** You pull the last pin and run in the river bed with an army and a wave behind you, are swept off, and climb out over a bridge that breaks | The Two Towers; Uncharted 3 |
| 8 | **The play.** You must act your own death in front of them; later the fly tower burns and the whole stage falls in, set by set | Hamlet's play; The Prestige |
| 9 | **The tower leans.** Floors tip, desks and men slide past you to the windows, you slide and shoot, jump across the gap, and look back when it falls | the collapsing building in Uncharted 2 |
| 10 | **The trial and the dome.** You hold your breath on the roof while she answers for the lamp; the first shot; over the roofs as the dome is hit, down with it into the hall | Kingdom of Heaven; Robin Hood |
| 11 | **The chase.** The whole campus at 70 km/h, riders jumping onto the bed, the garage spiral falling in behind you, the leap at the end | the convoy in Uncharted 4; Mad Max |
| 12 | **The fire climbs.** Shelves fall floor after floor through the open middle of the library; down on a banner, pages burning in the air | The Name of the Rose |
| 13 | **The bridge of the siege tower** drops onto the garage; you fight across it as it is pulled over, the last bus drives through what is left | Helm's Deep; Children of Men |
| 14 | **The crane.** From the open floors of the building site onto the hook, swinging over the workshops while they fire at you, into the forge | Uncharted 4, the winch |
| 15 | **The ride.** A cavalry charge through the glass of the recreation centre; you take a horse and ride through the building, over the pool, out onto the fields into the sun | The Return of the King, seen from the saddle |
| 16 | **The breach, and the stairs.** The wall by the Quad goes, thousands meet in it, the crush, then silence and the climb to the king with weapons down | Kingdom of Heaven |

## The test

In the lab, for every step of a big moment and every player: project the thing that matters (its box, over time) into that player's camera. It must be seen (at least 60% of rays from the eye reach it), large (at its peak at least a quarter of the picture's height, or around the player on two sides) and not at the edge (its middle inside the central 70%) for most of the step. The player must be moving or fighting *because* of it. The disobedient players try to miss it: they look away, stop, run back, shoot at something else. **If any of them can miss it, the build fails**, with a picture of what they saw instead.

**How long a step has to be.** Whoever looks elsewhere when it begins has turned to it after 1.9 seconds in half of all cases, and after 2.3 in nine of ten (59 cases in five missions, three seeds: a player who has turned right round and then leaves the mouse alone). It counts as seen if it was in sight for more than half of its time. So:

- **5 seconds** from its first sound to its end, if it begins somewhere else than where the step before has led the eye.
- **3.5 seconds** are enough if it begins where he is looking already, or if its warning (a sound, dust, a groan) has drawn the view there before. Below 2.5 seconds hardly anybody who looked away sees any of it: join it to its neighbour, or let it wait with `faces`.

It passes if six of the seven kinds of player see it in two of three seeds; only the impatient one may miss it: `npm run lab -- moments 09`.

**The first hit and the finish may never be missed by anybody, and every player must have seen at least two thirds of the whole.** Only somebody who runs back or aims elsewhere on purpose, with a hand on the mouse, may pay with one step in the middle each time.
