# Fifteen mechanics, ranked by fun per effort for our game

Rank = fun per effort **for the simulation as it is today**: deterministic, 30 ticks per second, 1 to 4 players, breakable panels, hundreds of soldiers. Read together with [left-4-dead-flow.md](left-4-dead-flow.md).

The models are named so you can look at the scene. **Numbers marked ° come from our code. All others are my proposals to start tuning from**, not measurements of those games.

**Cost:** S = one or two functions in `src/sim`, existing animations. M = new state in the snapshot, one new animation or model, HUD. L = several systems. **Everything needs:** a counter or event for the tests, `chance(g)` instead of free random numbers, a solo answer, a visible warning of at least 0.4 s before the player loses control.

Already there and therefore not listed: net, hook, falcon, duel ring, smoke, gas tanks, ladders to topple, captured engines, sliding into a crowd, carrying the wounded.

## The first five: build these

**1. The kick that uses the world** · Dark Messiah, Kingmakers · **S**
Sprint + `melee`, as now: 2.2 m°, 55 damage°, 0.7 s°, the man flies 1.9 m° and only he is hit. New: (a) while he flies, each man within 0.7 m of him gets 60% of the push and 0.4 s of stagger, up to four in a chain. (b) If he meets a panel at more than 5 m/s: glass, shutter or railing breaks (`world.damage`, 60) and he goes through. (c) A fall of 4 m kills already°; add 2.5 m = 70 damage and 1.5 s on the ground. (d) Within 1.5 m of an edge or stairs the push is ×1.4. *Soldiers:* those who saw it keep 2 m from the edge for 5 s. *Friends:* one lures men to the rail, one kicks. **Missions 9, 6, 10, 13.** Do it first: every balcony, bridge and flight of stairs in town becomes a weapon.

**2. Bottle and brick** · The Last of Us · **S–M**
One slot next to the grenades, max 1 (brick or bottle). `use` picks up, `throwItem` throws, holding it shows the arc. 17 m/s, 25 m. **Hits nobody:** noise at the landing place, 14 m bottle, 9 m brick. Whoever has not noticed anyone turns after 0.3–0.8 s, and *one or two* of the squad walk there, look for 5 s, and return. **Hits a man:** he staggers 1.0 s (bottle) or 1.5 s (brick, shield falls). A `melee` in that time finishes him. A helmet halves it. Sim: a new missile kind, `startle()` at the place of impact, a squad with a temporary target. *Friends:* one throws, one takes the open way. **Missions 1, 12, 3, 5.** Put 6–10 in each act, where people would leave them.

**3. The ringing phone** · the pipe bomb of Left 4 Dead · **S, after 2**
A phone taped to dynamite. `throwItem`; it rings and flashes for 5 s, then bursts (6 m). Men within 22 m who are charging or searching run **to it** and crowd round it. Not: knights, sergeants, crossbows. In the last second those closest try to get away. Max 1, one or two per mission. Valve had the same trouble with a plain bomb: at 2–3 m nobody can aim one. The smoke alarm on it solved that: it pulls a crowd off somebody, so it **saves a friend** and is never wasted. **Missions 6, 7, 11, 16.**

**4. Drag a friend out** · Gears of War, Army of Two · **S**
`use` on somebody who is down still starts the revive (1.4 s°). Hold `use` **and walk backwards**: you drag at 1.6 m/s and only fire a pistol. He can still shoot, sees behind you, and does not bleed meanwhile. Let go = stops; stand still for 0.3 s = revive begins. *Soldiers:* two at most go for a dragging pair, the rest shout. Solo: the same for wounded neighbours. **All missions.** Four seconds everybody remembers.

**5. The hook only a friend can open** · smoker and hunter of Left 4 Dead · **S–M**
The hookman° today pulls once by up to 3.5 m. New: he **holds on and drags** at 2.2 m/s towards his own line, warning 0.8 s with a raised hook. The victim can turn and fire a pistol, badly, but not get free alone. A friend frees him by hitting the hookman, cutting the rope (`melee` within 1.5 m of it) or `use` on him for 0.4 s. After 6 s he is in the line and loses 20 health per second. **Solo:** the victim hammers `melee`, five times, 2.5 s. Never two at once, never within 40 s, only when a friend stands further than 6 m away. So nobody has to be *told* to stay together. Friends see an orange outline and a direction. **Missions 2, 10, 14.**

## Six to ten: strong, a little more work

**6. The red banner** · calling a strike, Kingmakers · **M**
Their engines fire where a red banner stands. A sergeant carries one. Kill him, `use` takes it (in the hand, pistol only), `throwItem` plants it up to 12 m away. A horn answers after 1.5 s, shadows on the ground at 4 s, **three boulders at 5, 6 and 7 s** within 5 m. Each breaks panels as usual. Works only while an engine is alive, which gives a reason to leave one alive. *Soldiers* know: within 8 m they run after the horn. *Friends:* shoot whoever tries to pull it out. **Missions 9, 14, 16.** The host's own power in your hand beats any aircraft.

**7. The driverless truck** · Far Cry, Just Cause · **S–M**
With a brick (2) in the slot, `use` at the driver's door for 0.8 s: the pedal is stuck, the truck drives straight on, up to 14 m/s, up to 8 s. The driver has 1 s to get out. A propane tank in the bed explodes on impact. Ramming, damage and explosion exist. *Soldiers* jump aside when it is closer than 12 m, spears stop it°. *Friends:* one drops the tank in, one opens the gate. **Missions 2, 13, 15.**

**8. Cans: carry, heap, pour, light** · Dead Center's finale · **M**
A can is an object. `use` lifts it, no weapon, 85% speed, no sprint; `throwItem` throws it 6 m; it stays where it lands. At the target hold `use` for 2.0 s to pour. Let go = progress stays. Shooting it: fire of 2 m. **Hold `fire` while carrying: pours a trail** of up to 10 m, any shot lights it, it runs at 5 m/s. Rule for authors: 6 cans for one player, 8 for two, 10 for four, 15–45 m away, on three levels, fetchable in any order. **Missions 13, 11, 2.** Technically: `carrying` for things, pickups with a state.

**9. Their shield** · Resident Evil 5, Dark Messiah · **M**
`use` takes a big shield (after a kick or a death). Pistol or blade only, 80% speed. It covers the front 100°, stops bolts and blades, **six hits**, a heavy axe counts as three. `melee` = shove forward 2.5 m, bowls over up to three. *Friends* walk behind it in a file; two shields next to each other close a corridor. Shots in the back count as ever. **Missions 6, 12, 14.** Medieval things must be fun to use, not only to shoot.

**10. "Drop it!"** · Red Dead Redemption 2, Ready or Not · **S–M**
Aim at a man whose courage is broken (`morale` below 16, pilgrims 25°) from within 8 m for 0.6 s: he drops his weapon and kneels. Levies easily, knights never. Then choose: leave him, or `use` 0.5 s and he points to supplies or to the next squad (marked for 10 s). A shot at a kneeling man: everybody within 15 m gets +20 courage and nobody else gives up in this act. No text needed, they learn it. *Friends:* one covers, one asks. Fits a story in which the soldiers are frightened too. **Missions 3, 10, 14, 16.**

## Eleven to fifteen: bigger, or for one mission

**11. The tow chain** · Teardown · **L**
A hook at the back of the pickup. `use` takes the end (12 m), `use` hangs it on a marked panel, gate, post or siege tower. The driver pulls: above 3 m/s for 1 s the piece comes out, and what rested on it follows (our support lists do the rest). A chain under load knocks men off their feet. *One drives, one hangs it, two cover him*: the best four-player job in this list. **Missions 2, 7, 13.** If L is too much: marked places only, no free physics.

**12. Hold the door** · Left 4 Dead, Resident Evil 4 · **M**
`use` on an open door: closed. Hold `use`: you lean on it. Each blow from outside takes 12% of the door, 4% with one person leaning, 1.5% with two. Cupboards next to it: `use` 1.2 s pushes one in front (+40%). Blades come through the wood, whoever leans may be hit for 8. Doors never hold for ever, 20–60 s. **Missions 1, 6, 12, 14.**

**13. A leg up** · The Last of Us, Army of Two · **M**
`crouch` + looking away from a wall of 2.4–3.6 m: hands are offered. A friend jumps at you and is up in 0.7 s. From above he pulls you with `use`. Solo and as an equal way: a bin on wheels to push there. Opens roofs and first floors without a ladder. **Missions 10, 14, 15.**

**14. Knocking behind the door** · the rescue closet of Left 4 Dead · **M**
Today a dead player waits for the next act. New: after 45 s he sits **tied up in a side room on the way**, 25–60 m ahead, one guard. He can look round and knock (`use`), the others hear it and see the light under the door. `use` for 1 s: he is back with a pistol and 57 health°. The Director chooses the room from 3–5 per act. **All missions with friends.** Rescuing is more fun than waiting, for both sides.

**15. Shoot the pot in his hand** · Dead Space, Far Cry · **S, small**
The fire-pot thrower raises his arm for 0.9 s°. A hit on the hand or the pot (sphere of 0.18 m) in that time: it bursts **above his own men**, 3 m, and they burn. The pot glows, so it can be seen at 25 m. The same rule for powder carriers and lantern men. **Missions 7, 13, 16.**

## Order of building, and what not to build

1 → 4 → 15 → 2 → 3 → 7 → 5, then play for a week, then 6, 10, 8. Nine, 12, 14, 13 and 11 after that, one at a time.

**Two buttons do it all:** `use` near something and `throwItem` for what is in the hand. No new key. The prompt names the thing and the verb, once per player.

**Per mission at most two new ones**, the first time in a safe place: the brick lies in front of one lone man with his back to you, the banner stands next to an empty square.

**Left out on purpose:** wall running, slow motion, skill trees, crafting, takedown films (they take the camera away from a player in a crowd), and a second bar of any kind.
