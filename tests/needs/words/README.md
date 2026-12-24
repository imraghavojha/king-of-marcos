# The words

Made with `tools/lab/words.ts`. The table of all sixteen missions, the thirty worst places, what is said twice and what is never said: [TABLE.md](TABLE.md).

## 1. The rule (`rule.patch`, for the owner of the engine)

`src/client/core/turns.ts`. Every line goes through it before the screen, the voices and the faces get it.

- One at a time. Nobody begins before the sentence before him is over and can have been read.
- Whoever shouts (his sentence ends with “!”) does not wait. The other one gets a second first. Nobody shouts into a shout.
- A line has a moment: 3 s, a shout 2 s, and 6 s if it was given in the same breath as the line before it. Then it is dropped. So it is when another act or another step of the big moment has begun.
- When the picture of a mission is there (`finish` in `src/client/audio/picture.ts`), nobody speaks for 4 s. What somebody has to say about the picture comes after that and is not lost.
- Nobody says the same words twice within 20 s, and then not within 40, 80 and so on. A hint is given every 45 s for as long as somebody is stuck, up to 19 times in one game.
- `must: true` in an action: he cannot go on without it. It is next, waits up to 10 s, and is said over the picture as well.

The rule itself is in build since fbde4cf. `rule.patch` is only what came after that: what somebody has to say about the picture waits until the four seconds are over. Before, exactly the sentences written for the biggest moment were lost in every game (“My ears. Whose idea was that?” in 14, “Again!” in 11, “Well. Now they know.” in 12).

The simulation is unchanged: it gives the same lines in the same ticks, so the tests of the missions do not notice. Test: `tests/client/turns.test.ts`.

### Before and after

96 games. The rule does not touch the simulation, so both columns are the same games, once as the lines went out before the rule and once through `turns.ts`. “After” is with the marks of part 2 and with the old sentences. I set its numbers by the first games of missions 1 to 8 and did not touch them for 9 to 16, where they hold as well. The marks came later, from all sixteen. In bold the four I looked at line by line.

| Mission | Cannot be read | Heard over 1 s late | Longest talk | Sentences a game |
|---|---|---|---|---|
| 01 quiet-hours | 6 % → 1 % | 3 % → 0 % | 15 s → 5 s | 42 → 40 |
| **02 toll-road** | 17 % → 6 % | 8 % → 0 % | 16 s → 12 s | 51 → 50 |
| **03 dine-in** | 2 % → 1 % | 1 % → 0 % | 28 s → 29 s | 87 → 86 |
| 04 new-year | 16 % → 2 % | 13 % → 0 % | 12 s → 11 s | 39 → 38 |
| 05 still-water | 1 % → 1 % | 1 % → 0 % | 6 s → 6 s | 45 → 45 |
| 06 home-court | 18 % → 0 % | 10 % → 0 % | 13 s → 12 s | 51 → 50 |
| 07 high-water | 6 % → 0 % | 2 % → 0 % | 6 s → 7 s | 48 → 47 |
| **08 command-performance** | 22 % → 4 % | 18 % → 0 % | 18 s → 11 s | 63 → 59 |
| 09 top-down | 28 % → 3 % | 18 % → 0 % | 15 s → 12 s | 65 → 61 |
| 10 epiphany | 32 % → 2 % | 27 % → 0 % | 57 s → 24 s | 111 → 101 |
| 11 last-mile | 16 % → 3 % | 5 % → 0 % | 5 s → 7 s | 43 → 39 |
| 12 quiet-floor | 16 % → 12 % | 2 % → 0 % | 7 s → 5 s | 28 → 27 |
| 13 bus-loop | 19 % → 1 % | 16 % → 0 % | 19 s → 17 s | 39 → 36 |
| **14 office-hours** | 1 % → 0 % | 0 % → 0 % | 16 s → 16 s | 34 → 34 |
| 15 open-gym | 2 % → 2 % | 2 % → 0 % | 6 s → 4 s | 29 → 29 |
| 16 first-day | 7 % → 0 % | 4 % → 0 % | 9 s → 10 s | 36 → 35 |
| **All** | 15 % → 2 % | 10 % → 0 % | 57 s → 29 s | 50 → 48 |

It keeps back 115 of 4846 sentences for good, and 84 repetitions. The first are listed at the end of TABLE.md. Lines that are given in one tick are still the author's: the rule puts them in a row, it does not make them shorter.

**Not cured by it:**
- What is still cut short is nearly always a sentence that somebody shouts into.
- Whoever joins a running game online has his stage clock set by the next line or signal (`anchor()` in `src/client/stage/score.ts`). A line that waited makes that clock up to 3 s late, once.
- Not seen and not heard: there is no picture and no sound here. The numbers are the rules of `ui/index.ts` and `cues.ts` worked out with the real length of each recording.

## 2. Who cannot go on without what (`must/NN.patch`, for the authors)

**These are missing in build, and the rule is in.** Until they are there, a question that waits for a nod can be dropped like any other remark.

Nine missions. Mission 14 has marked its own questions already. Questions he has to nod to (3), cues he has to follow (8), where to go or what to fetch (2, 3, 4, 6, 9, 10, 13, 15). They need, for the same mission, `lines/NN.patch`.

Order: `lines/*.patch`, then `must/*.patch`; `rule.patch` whenever you like. All of them together apply to this branch and compile.

## 3. Fifty sentences (`lines/NN.patch`, for the authors)

The new ones have no recording yet. `tools/audio/voice/script.py` finds them. They are held against build 05868b4. Five of my first fifty are settled: two for the cook in mission 3 and two for the student in mission 5 are in build (the author's own shorter form in three of them), and the one at the cart is gone with its scene. Five others from missions 5, 14 and 15 stand here instead.

### The four

`docs/PLAYBOOK.md` does not say who they are. This is read out of what they already say under their own names, about 90 sentences each:

- **Raghav** has family for everything (“My mom was a mermaid here”, “My dad would kill me for this”) and has the idea. Quiet when it is dangerous: “Walk. Like you work here.” Never gives reasons.
- **Aadin** asks. One sentence in four is a question, twice as many as with the others. Looks at people, not at things: “They’re praying. Leave them.” Never sure.
- **Dhruv** complains, and wants it written down: “I want it on record that I hate this.” Says the obvious as an insult.
- **Mohit** has a body: wet feet, weights on Tuesdays, a crown that is heavy. Short. Says a thing twice when it is a surprise.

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
| 04 `cart` | aadin | Get behind the cart. A horse won’t go through a cart. | A horse won’t run into a cart. Right? | A lesson. Aadin is not sure either. |
| 04 `wheels` | dhruv | That truck’s got keys in it. | Who leaves the keys in a truck? | Points at it. Dhruv complains, and one looks. |
| 04 `foot` | aadin | It’s only tied together. Look at the bottom of it. | So it’s just rope? All of it? | A lesson about the tower. |
| 05 `cable` | student | Three of them took the sky ride up. It won’t move till somebody gets in on this side. | It won’t move till somebody gets in. | The first half is the past, the second is the thing. |
| 05 `steers` | student | That’s the ferry guy. He took nine of us over. He’s going by this lamp. | The ferry guy. He steers by this lamp. | Three sentences. The second is about yesterday. |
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
| 13 `winch` | driver | I need that iron eye, and somebody’s winding it up! Get him off that winch! | Get him off that winch! | The whole plan first, and only then the shout. |
| 14 `idleSite` | mohit | Top floor. Two staircases, or the scaffold round the back. Pick one. | I’m taking the scaffold. You coming? | A menu, and “Pick one.” is said in missions 8, 9 and 10 already. |
| 14 `step` | raghav | Half a metre. It’s half a metre. Don’t look at the other thirty. | It’s two feet. It’s just two feet. | Nobody in Texas measures in metres. |
| 14 `store` | student | Yellow smoke, out of Supple. The aquarium hall. They’ve put the whole chemistry store in there. | They put the chemistry store in the aquarium. | Smoke and name of the hall are what one sees. This is what makes one duck. |
| 15 `jobs` | aadin | Okay. Saddles, somewhere. And that man on the climbing wall has a horn. | Saddles first? Or that guy’s horn? | A list of tasks, read out. Aadin asks. |
| 15 `saddles1` | dhruv | Four saddles. They’ve hung them on the treadmills. | Finally somebody uses the treadmills. | He has them in his hands. |
| 15 `banner` | raghav | That’s their banner. On the roof. As long as it’s up, they come back. | That flag’s up, they keep coming. | Explains the rule of the banner in three steps. |
| 15 `home` | mohit | Look at them run. All the same way. That’s where they live, isn’t it? | That’s where they live, isn’t it? | Three sentences, and the last one is Mohit’s. |
| 15 `plan` | aadin | It’s the whole hall on paper. The bell goes, and all of them run to the one staircase that’s loud. | So it rings, and they all run there? | Reads the trick out from a plan. Aadin works it out. |
| 15 `idleDoor` | dhruv | Blanco. Front door’s open. The rope’s on the roof, and the stairs are inside. | The rope’s on the roof. Of course. | A route in three stops. |
| 15 `idleStreet` | aadin | Front doors, the arcade, the yard round the back. It’s a gym. Everybody gets in somehow. | It’s a gym. Everybody gets in somehow. | Three ways in, listed. The end alone says there is one. |
| 15 `thrown` | raghav | He’s off! Get to his horse before he whistles! | Get his horse before he whistles! | “He’s off!” is what everybody sees. |
| 15 `idleHall` | raghav | Two staircases. They can’t sit on both of them. | They can’t sit on both staircases. | Counts the stairs first, and then has the idea. |
| 16 `fire` | raghav | That fire at the top of the steps. That’s the last thing they’ve got. | That fire’s all they’ve got left. | Two sentences for one thought. |


## 4. Before and after the authors have worked on it

Six games each of the ten missions that have been rewritten: build 1dad490 → 05868b4, both without the rule. So this is what the authors have done themselves.

| Mission | Sentences a game | Cannot be read | Heard over 1 s late | Said before | Longest talk |
|---|---|---|---|---|---|
| 01 quiet-hours | 37 → 42 | 8 % → 6 % | 4 % → 3 % | 17 % → 20 % | 10 s → 15 s |
| 03 dine-in | 101 → 87 | 31 % → 2 % | 23 % → 1 % | 3 % → 4 % | 55 s → 28 s |
| 04 new-year | 32 → 39 | 19 % → 16 % | 16 % → 13 % | 4 % → 3 % | 13 s → 12 s |
| 05 still-water | 48 → 45 | 19 % → 1 % | 7 % → 1 % | 1 % → 0 % | 14 s → 6 s |
| 09 top-down | 59 → 65 | 29 % → 28 % | 18 % → 18 % | 3 % → 4 % | 25 s → 15 s |
| 11 last-mile | 40 → 43 | 12 % → 16 % | 5 % → 5 % | 35 % → 23 % | 5 s → 5 s |
| 12 quiet-floor | 30 → 28 | 13 % → 16 % | 3 % → 2 % | 22 % → 13 % | 7 s → 7 s |
| 13 bus-loop | 35 → 39 | 12 % → 19 % | 8 % → 16 % | 28 % → 9 % | 12 s → 19 s |
| 14 office-hours | 35 → 34 | 20 % → 1 % | 23 % → 0 % | 7 % → 0 % | 27 s → 16 s |
| 15 open-gym | 33 → 29 | 12 % → 2 % | 12 % → 2 % | 19 % → 2 % | 16 s → 6 s |

- **3, 5, 14 and 15 have cured it themselves.** The rule has next to nothing left to do there.
- **1** talks into itself less, and nothing of it is among the thirty worst places any more. But “The interstate. Get up on the interstate.” now comes up to eleven times in a game.
- **4** says more than before, and the pile-ups are on `The road` with four (place 9 in the table) and at the herald's first words (place 22).
- **13** has got worse: `tower` is place 2, `queue` place 10. In both somebody talks while somebody else shouts what to do.
- **9, 11 and 12** are about where they were. With the rule 9 and 11 are at 3 %. 12 stays at 12 %, because most of it is given within a second or two.
