# The words

Made with `tools/lab/words.ts`. The table of all sixteen missions, the thirty worst places, what is said twice and what is never said: [TABLE.md](TABLE.md).

## 1. The rule (`rule.patch`, for the owner of the engine)

`src/client/core/turns.ts`, new, 70 lines. Every line goes through it before the screen, the voices and the faces get it.

- One at a time. Nobody begins before the sentence before him is over and can have been read.
- Whoever shouts (his sentence ends with “!”) does not wait. The other one gets a second first. Nobody shouts into a shout.
- A line has a moment: 3 s, a shout 2 s, and 6 s if it was given in the same breath as the line before it. Then it is dropped. So it is when another act or another step of the big moment has begun.
- When the picture of a mission is there (`finish` in `src/client/audio/picture.ts`), nobody speaks for 4 s.
- Nobody says the same words twice within 20 s, and then not within 40, 80 and so on. Today a hint comes every 45 s for as long as somebody is stuck, up to 19 times in one game.
- `must: true` in an action: he cannot go on without it. It is next, waits up to 10 s, and is said over the picture as well.

The simulation is unchanged: it gives the same lines in the same ticks, so the tests of the missions do not notice. Other changes in the patch: `game.ts` (four lines), `cues.ts` and `army/speech.ts` (a shout does not wait for a voice), `must` in `mission.ts`, `types.ts`, `runtime.ts`. Test: `tests/client/turns.test.ts`.

### Before and after

57 games. The rule does not touch the simulation, so both columns are the same games, once as the lines go out today and once through `turns.ts`. “After” is with the marks of part 2 and with the old sentences. I set its numbers by the first games of missions 1 to 8 and did not touch them for 9 to 16, where they hold as well. The marks came later, from all sixteen. In bold the four I looked at line by line.

| Mission | Cannot be read | Heard over 1 s late | Longest talk | Sentences a game |
|---|---|---|---|---|
| 01 quiet-hours | 10 % → 2 % | 6 % → 0 % | 10 s → 9 s | 36 → 35 |
| **02 toll-road** | 17 % → 6 % | 8 % → 0 % | 16 s → 12 s | 53 → 50 |
| **03 dine-in** | 28 % → 8 % | 18 % → 0 % | 49 s → 30 s | 98 → 94 |
| 04 new-year | 17 % → 3 % | 13 % → 0 % | 11 s → 11 s | 34 → 34 |
| 05 still-water | 18 % → 2 % | 8 % → 0 % | 14 s → 8 s | 49 → 49 |
| 06 home-court | 17 % → 0 % | 9 % → 0 % | 13 s → 12 s | 51 → 50 |
| 07 high-water | 3 % → 0 % | 1 % → 0 % | 5 s → 5 s | 47 → 47 |
| **08 command-performance** | 23 % → 4 % | 19 % → 0 % | 18 s → 11 s | 64 → 58 |
| 09 top-down | 26 % → 2 % | 16 % → 0 % | 25 s → 12 s | 59 → 55 |
| 10 epiphany | 33 % → 3 % | 26 % → 0 % | 57 s → 24 s | 112 → 100 |
| 11 last-mile | 11 % → 3 % | 5 % → 0 % | 5 s → 5 s | 46 → 43 |
| 12 quiet-floor | 10 % → 11 % | 1 % → 0 % | 5 s → 5 s | 30 → 24 |
| 13 bus-loop | 10 % → 2 % | 6 % → 0 % | 12 s → 13 s | 37 → 36 |
| **14 office-hours** | 20 % → 5 % | 22 % → 0 % | 27 s → 15 s | 41 → 35 |
| 15 open-gym | 13 % → 0 % | 12 % → 0 % | 16 s → 12 s | 33 → 31 |
| 16 first-day | 6 % → 0 % | 5 % → 0 % | 8 s → 8 s | 37 → 37 |
| **All** | 20 % → 3 % | 13 % → 0 % | 57 s → 30 s | 53 → 50 |

It keeps back 111 of 3034 sentences for good, and 69 repetitions. The first are listed at the end of TABLE.md. Lines that are given in one tick are still the author's: the rule puts them in a row, it does not make them shorter.

**Not cured by it:**
- What is still cut short is nearly always a sentence that somebody shouts into.
- Whoever joins a running game online has his stage clock set by the next line or signal (`anchor()` in `src/client/stage/score.ts`). A line that waited makes that clock up to 3 s late, once.
- Not seen and not heard: there is no picture and no sound here. The numbers are the rules of `ui/index.ts` and `cues.ts` worked out with the real length of each recording.

## 2. Who cannot go on without what (`must/NN.patch`, for the authors)

Nine missions. Questions he has to nod to (3, 14), cues he has to follow (8), where to go or what to fetch (2, 3, 6, 9, 10, 13, 15). They need `rule.patch` and, for the same mission, `lines/NN.patch`.

Order: `rule.patch`, then `lines/*.patch`, then `must/*.patch`. All of them together apply to this branch and compile.

## 3. Fifty sentences (`lines/NN.patch`, for the authors)

The new ones have no recording yet. `tools/audio/voice/script.py` finds them, except those in `content/missions/15-open-gym/blanco.ts`: it does not know the word `line(` that file uses, so nothing in it has a voice today.

### The four

`docs/PLAYBOOK.md` does not say who they are. This is read out of what they already say under their own names, about 90 sentences each:

- **Raghav** has family for everything (“My mom was a mermaid here”, “My dad would kill me for this”) and has the idea. Quiet when it is dangerous: “Walk. Like you work here.” He does not give reasons.
- **Aadin** asks. One in four of his sentences is a question, twice as many as with the others. He looks at people, not at things: “They’re praying. Leave them.” He is never sure.
- **Dhruv** complains, and wants it written down: “I want it on record that I hate this.” He says the obvious as an insult.
- **Mohit** has a body: wet feet, weights on Tuesdays, a crown that is heavy. Short. He says a thing twice when it surprises him.

In missions 1 to 3 the friends speak as `player`, which is whoever stands nearest, so those lines have to fit all four. They are only made shorter here, not more like one of them.

| | Who | Now | Better | Why |
|---|---|---|---|---|
| 01 `shutNorth` | a friend | That’s a wall of shields. Not that way. | Yeah, no. Not through that. | Says what stands in front of him. |
| 01 `idleBack` | a friend | Back to the truck. Come on. | He’s still waiting by that truck. | A command. This is why one goes back. |
| 01 `idleRoad` | a friend | The interstate. Get up on the interstate. | I’d take the interstate. If it’s there. | An order, twice in one breath, and in one game ten times. |
| 02 `tires` | a friend | Spikes. All over the road. Turn around. | We’re not driving over that. | Says what lies on the road, and then what to do about it. |
| 02 `gap` | a friend | They open up to shoot. That’s when we go. | Wait till they open. Now. Now! | Explains the rule of the fight. This one says it while it happens. |
| 02 `idleLine` | a friend | We can’t sit here. Through them or down the bank. | I’m going down the bank. You coming? | A menu with two dishes. |
| 02 `hammers` | a friend | You hear hammering? | *nothing* | He hears the hammering himself. |
| 02 `ramp` | walt | They’re coming down the new ramp. They’ll be at the motel before us. | They’ll be at the motel before us. | The first half is what one sees. The second is why it matters. |
| 02 `idleRamp` | a friend | Put a truck across it. Nobody gets down here. | Nobody gets past a parked truck. | An instruction and its reason. |
| 02 `idleGate` | walt | You could pull it. Or go round and crank it from their side. | That crank turns from their side, too. | A menu. Walt would know the gate. |
| 02 `receiptHint` | walt | Stay low. Or get a receipt off that table. They don’t bother you if you’ve paid. | They don’t bother you if you’ve paid. | Three sentences, and only the last is his. |
| 02 `idleCart` | walt | Behind the place, by the fence. The cart. It’s heavy, it’s nothing but batteries. | That cart out back? All batteries. | Four hints for one cart. |
| 03 `hatch2` | cook | Listen. My van’s out by the road, and it’s full of kids. If he asks, it doesn’t run. | If he asks, my van doesn’t run. | She has nine seconds and whispers. The children come up later, at the van. |
| 03 `idleOut` | a friend | We’ve got to get out of here. Back door, roof, I don’t care. | I’d take the roof, honestly. | A menu, and the same words as in missions 13 and 14. |
| 03 `idlePlug` | a friend | It’s the plug. In the boot, it’s always the plug. | It’s the plug. It’s always the plug. | Nobody from Texas says boot. |
| 03 `idleDrive` | a friend | West. Under the interstate, past the shops. | Car wash is under the interstate, right? | A route, read from a map. |
| 03 `van2` | cook | They’ll come after me. They come after anything with a light on it. | They chase lights. Take the taco car. | Three speeches in the same tick. This one and the next are one thought. |
| 03 `van3` | cook | Take the delivery car. Keep the sign lit. I’ll pick you up at the car wash. | Meet me at the car wash. | See above. The last thing she says has to be the place. |
| 03 `idleCart` | a friend | Pull. It only has to get to the brushes. | The brushes do the rest. Pull. | Explains the trick after he has understood it. |
| 04 `cart` | aadin | Get behind the cart. A horse won’t go through a cart. | A horse won’t run into a cart. Right? | A lesson. Aadin is not sure either. |
| 04 `wheels` | dhruv | That truck’s got keys in it. | Who leaves the keys in a truck? | Points at it. Dhruv complains, and one looks. |
| 04 `foot` | aadin | It’s only tied together. Look at the bottom of it. | So it’s just rope? All of it? | A lesson about the tower. |
| 05 `turns` | student | Hold on to each other. When he turns round, the whole lake goes with him. | When he turns, the whole lake turns. | An order first. The second sentence is the one that frightens. |
| 05 `iron` | student | It won’t bend. There’s a trident on the stage. Real iron, they never cheaped out on those. | There’s a trident on the stage. Real iron. | Four sentences, one of them useful. |
| 05 `cable` | student | Three of them took the sky ride up. It won’t move till somebody gets in on this side. | It won’t move till somebody gets in. | The first half is the past, the second is the thing. |
| 06 `plan` | raghav | One more hole. Drop the scoreboard on that tunnel. | What if the scoreboard just… fell? | A mission briefing. This is how somebody has an idea. |
| 07 `skin` | dhruv | They go wherever that drum tells them. | All those guys, and the drum decides. | Explains the rule of the drum. |
| 07 `idleDrum` | dhruv | The big drum. On their wagon. | Somebody should steal that drum. | Two labels, no person. |
| 08 `hintDeck` | aadin | The crank. Put him on the turntable. | Wait. Does that floor still turn? | An instruction for a machine. Aadin asks. |
| 08 `hintCurtain` | dhruv | Three ties hold that curtain up. | Three knots. That’s all that’s holding it. | A fact from a manual. |
| 09 `heavy` | dhruv | There’s a basket of rocks on the other end. We don’t weigh enough. | We’re too light. Somebody write that down. | Explains the lift. Dhruv keeps a record of everything. |
| 09 `saws` | raghav | They’re sawing through the columns. With us in here. | They know we’re in here, right? | Says what one sees and hears. |
| 09 `red` | mohit | They throw at red. That’s a whole floor of red. | That’s a whole floor of red. | The rule has been said before, by Mohit himself. |
| 09 `idleOut` | dhruv | Bridge, front door, or straight through the glass on the pond side. Pick. | Worst case, there’s always the pond. | A menu of three exits, and then “Pick.”, as in missions 8, 10 and 14. |
| 10 `forty` | okafor | The rest of them are in the waiting room. Not by the front. There’s a plank off my balcony. I go over the roofs. | There’s a plank off my balcony. Come on. | Four sentences. The waiting room she has named before. |
| 10 `gen` | okafor | My end’s fine. It wants more than this house has got. There’s a generator in the taproom. | There’s a generator in the taproom. | The first two sentences explain why. Nobody asked. |
| 11 `beside` | dhruv | Get beside them and jump. | Somebody has to jump. Not it. | An instruction. |
| 11 `riders` | aadin | Horses. Both sides. | *nothing* | There are horses on both sides, and he sees them. |
| 11 `rival` | raghav | They got another truck. | How many trucks do they have now? | Says what drives beside him. |
| 12 `blind` | dhruv | He doesn’t see. Look at him. He’s listening. | He’s not looking. He’s listening. | The same, said three times. |
| 13 `winch` | driver | I need that iron eye, and somebody’s winding it up! Get him off that winch! | Get him off that winch! | She explains the whole plan before she gets to the shout. |
| 14 `idleSite` | mohit | Top floor. Two staircases, or the scaffold round the back. Pick one. | I’m taking the scaffold. You coming? | A menu, and “Pick one.” is said in missions 8, 9 and 10 already. |
| 14 `step` | raghav | Half a metre. It’s half a metre. Don’t look at the other thirty. | It’s two feet. It’s just two feet. | Nobody in Texas measures in metres. |
| 15 `jobs` | aadin | Okay. Saddles, somewhere. A way out that isn’t the front. And that man on the climbing wall has a horn. | Why’s there a horn on the climbing wall? | A list of tasks, read out. |
| 15 `saddles1` | dhruv | Four saddles. They’ve hung them on the treadmills. | Finally somebody uses the treadmills. | He has them in his hands. |
| 15 `banner` | raghav | That’s their banner. On the roof. As long as it’s up, they come back. | That flag’s up, they keep coming. | Explains the rule of the banner in three steps. |
| 15 `home` | mohit | Look at them run. All the same way. That’s where they live, isn’t it? | That’s where they live, isn’t it? | Three sentences, and the last one is Mohit’s. |
| 15 `plan` | aadin | It’s the whole hall on paper. The bell goes, and all of them run to the one staircase that’s loud. | So it rings, and they all run there? | Reads the trick out from a plan. Aadin works it out. |
| 15 `idleDoor` | dhruv | Blanco. Front door’s open. The rope’s on the roof, and the stairs are inside. | The rope’s on the roof. Of course. | A route in three stops. |
| 16 `fire` | raghav | That fire at the top of the steps. That’s the last thing they’ve got. | That fire’s all they’ve got left. | Two sentences for one thought. |

## 4. The game breaks down in mission 12 (`crash-12.patch`)

Found on the way. Whoever is struck down by the blind man while something louder covers his steps, or while he runs barefoot, ends the program (`src/sim/combat.ts:72`). `hushed()` in `life.ts` hands out copies of the players, and a copy is not in the list. With the patch the same game (seed 1, alone) goes on to its end.
