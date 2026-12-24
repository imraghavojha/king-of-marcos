# What is said in sixteen missions, and what arrives

`node --experimental-strip-types --no-warnings tools/lab/words.ts all --into <folder>`, then `… words.ts table <folder>`. Build 1dad490. People of `tools/lab/person.ts` play, not testers: they follow the marker, look at little and do not nod, so conversations that need an answer are heard less often here than by a real player.

- **Cannot be read:** the next line pushed it off the screen before 0.33 s and 17 letters a second had passed.
- **Heard late:** voices queue, so a sentence comes this long after it was given.
- **Lost** is in seconds per game: reading time that was missing, lateness beyond half a second, the whole length if a restart cut it off, and two seconds more if another act or another step had begun.
- **Alone: a friend who is not there:** a line under the name of one of the four, while nobody plays him. It is heard all the same, from the empty air in front of the player.

| Mission | Games | Lines a game | Cannot be read | Heard over 1 s late | Act or step over, or never heard | Said before | Alone: no voice | Alone: a friend who is not there | Longest talk |
|---|---|---|---|---|---|---|---|---|---|
| 01 quiet-hours | 6 | 37 | 8 % | 4 % | 1 % | 17 % | 31 % | 0 % | 10 s |
| 02 toll-road | 6 | 51 | 17 % | 8 % | 0 % | 7 % | 22 % | 0 % | 16 s |
| 03 dine-in | 6 | 101 | 31 % | 23 % | 5 % | 3 % | 19 % | 0 % | 55 s |
| 04 new-year | 6 | 32 | 19 % | 16 % | 0 % | 4 % | 0 % | 15 % | 13 s |
| 05 still-water | 6 | 42 | 20 % | 8 % | 0 % | 1 % | 0 % | 58 % | 14 s |
| 06 home-court | 6 | 51 | 18 % | 10 % | 0 % | 0 % | 1 % | 47 % | 13 s |
| 07 high-water | 6 | 48 | 6 % | 2 % | 0 % | 3 % | 0 % | 52 % | 6 s |
| 08 command-performance | 6 | 63 | 22 % | 18 % | 1 % | 15 % | 1 % | 9 % | 18 s |
| 09 top-down | 6 | 59 | 29 % | 18 % | 1 % | 3 % | 1 % | 38 % | 25 s |
| 10 epiphany | 6 | 111 | 32 % | 27 % | 3 % | 6 % | 0 % | 12 % | 57 s |
| 11 last-mile | 6 | 40 | 12 % | 5 % | 0 % | 35 % | 0 % | 26 % | 5 s |
| 12 quiet-floor | 6 | 30 | 13 % | 3 % | 1 % | 22 % | 1 % | 45 % | 7 s |
| 13 bus-loop | 6 | 35 | 12 % | 8 % | 0 % | 28 % | 4 % | 12 % | 12 s |
| 14 office-hours | 6 | 35 | 20 % | 23 % | 14 % | 7 % | 2 % | 29 % | 27 s |
| 15 open-gym | 6 | 33 | 12 % | 12 % | 0 % | 19 % | 1 % | 59 % | 16 s |
| 16 first-day | 6 | 36 | 7 % | 4 % | 0 % | 5 % | 0 % | 35 % | 9 s |
| **All** | 96 | 50 | 20 % | 14 % | 2 % | 9 % | 6 % | 24 % | 57 s |

Broken down: 12-quiet-floor seed 1, 1 (7:17: TypeError: Cannot read properties of undefined (reading 'self')     at hurt (src/sim/combat.ts:72:48)     at blind (content/missions/12-quiet-floor/blind.ts:98:60))

Not finished in the time: 05 s1 c4, 05 s2 c4, 05 s3 c4. Helped at least once: 15 of 96.

## The 30 worst places

|  | Mission, act | When | In | Lost | What is said there (read for, heard late) |
|---|---|---|---|---|---|
| 1 | 03 `house` | 4:04 (s2, four) | 6 of 6 | 122.8 s | “It’s bent! Pull up, then turn! Up, then turn!” 0.7 s · “…Four.” 0.6 s, 2.2 s late · “Keep going, keep going, it’s moving!” 1.4 s, 2.4 s late · “Three. …Where’s three?” 1.6 s, 3.3 s late · “Took you long enough. What have you done to my roof?” 2.0 s, 3.2 s late · “Mind the flour!” 0.0 s, 4.0 s late · “Not the book. Please. Everybody’s in it.” 0.7 s, 5.4 s late · “He’s still out there? Then I’m not. You go first.” 0.9 s, 7.5 s late · “Shields! Let them shoot. I’m counting.” 1.0 s, 9.5 s late · and 15 more |
| 2 | 10 `market` | 1:02 (s1, four) | 6 of 6 | 55.6 s | “Which one is it that reads?” 1.1 s · “I mean, yeah. It’s a car.” 1.3 s · “The thin one, with the book. The large one only sits.” 0.7 s · “Next.” 0.2 s, 2.9 s late · “He sits behind the judge and eats. Nobody ever looks behind the judge.” 1.5 s, 3.7 s late · “How many has he got?” 0.9 s, 5.9 s late · “What’s he eat?” 1.5 s, 6.4 s late · “Forty. Then he starts again with her.” 1.5 s, 5.9 s late · “June Abbott. A telephone, hidden in bread.” 3.1 s, 6.5 s late · and 7 more |
| 3 | 14 `forge` | 1:11 (s2, alone) | 6 of 6 | 45.6 s | “Come here. Slowly. Where I can see your hands.” 1.2 s · “You come through my door on a beam. Are you smiths?” 0.2 s, 1.5 s late · “Not the chain.” 0.8 s, 3.7 s late · “Enough. The scholar goes on the wagon. And ring the bell.” 0.7 s, 4.0 s late · “I told them it’s a water heater. It’s not a water heater. Run!” 0.7 s, 6.0 s late · “Okay. So they know.” 2.4 s, 8.8 s late · “Those are triggers. They’re printing triggers.” 4.0 s, 7.7 s late · “I’ve been wanting to do that since Tuesday.” 3.9 s, 4.4 s late · “Yellow smoke, out of Supple. The aquarium hall. They’ve put the whole chemistry store in there.” 6.7 s, 2.5 s late |
| 4 | 03 `lane` | 6:15 (s2, four) | 6 of 6 | 20.5 s | “It’s running! Oh, you beautiful wreck, it’s running!” 0.0 s · “They’ll come after me. They come after anything with a light on it.” 0.0 s, 2.9 s late · “Take the delivery car. Keep the sign lit. I’ll pick you up at the car wash.” 5.6 s, 6.4 s late · “Nobody ever tell anyone I drove this.” 0.0 s, 3.4 s late · “The light! After the light!” 3.0 s, 5.6 s late |
| 5 | 10 `list` | 3:16 (s2, four) | 6 of 6 | 16.8 s | “You came out of the courthouse? Then you walked right past them.” 0.0 s · “I told them you went south. They’ll be a while.” 0.0 s, 3.2 s late · “The others are in the waiting room. Not all of them. Five they kept for themselves.” 3.5 s, 5.6 s late · “The big star won’t light off my kettle. I need what those five did. Get me three.” 4.7 s, 6.6 s late · “Pull the cord. Hard. It’s cold.” 3.2 s, 6.3 s late · “It’s awake! It’s awake!” 1.9 s, 1.5 s late · “They said it had a demon in it. It’s a rental.” 4.0 s, 1.0 s late |
| 6 | 08 `storm` | 1:21 (s1, four) | 6 of 6 | 15.7 s | “That’s Mrs. Alvarado in your jacket.” 0.2 s · “And here they fell.” 0.4 s, 2.1 s late · “There’s a lever for that floor.” 0.3 s, 3.1 s late · “You there! New ones. Get in the light!” 0.0 s, 4.7 s late · “The first scene. They flee across the sea.” 3.8 s, 6.7 s late · “Psst. The light. Hold on to the mast.” 0.0 s, 3.9 s late · “Two of you! There’s a second light!” 3.4 s, 6.2 s late · “These are ours.” 2.3 s |
| 7 | 15 `ready` | 3:32 (s1, alone) | 5 of 6 | 13.4 s | “Okay. Saddles, somewhere. A way out that isn’t the front. And that man on the climbing wall has a horn.” 2.1 s · “Got his horn. Nobody’s calling anybody now.” 0.0 s, 3.5 s late · “That scoreboard’s got a horn. Shoot it.” 0.8 s, 6.3 s late · “That’s two hundred horses. On a maple floor.” 3.5 s, 7.7 s late · “Open a door. Then make a noise. Then don’t stand there.” 4.5 s, 6.7 s late |
| 8 | 10 `market` | 0:42 (s1, four) | 5 of 6 | 13.4 s | “Back a bit. Nobody goes up till they’re called.” 0.1 s · “They gave me six ropes for that canvas.” 0.2 s, 2.1 s late · “You. Waiting for a chair?” 2.2 s, 4.2 s late · “I see one.” 1.0 s, 3.5 s late · “It’s a nightlight. She’s four.” 1.4 s, 3.5 s late · “Five went round the firewood.” 0.4 s, 3.6 s late · “Deaf. Leave him, he’s deaf.” 0.2 s, 4.9 s late · “Next.” 1.8 s, 6.2 s late · “I’m not standing under that.” 3.0 s, 5.4 s late · and 2 more |
| 9 | 10 `one` | 4:26 (s1, four) | 4 of 6 | 11.9 s | “Do you have a helmet on? Say no if it’s no.” 2.2 s · “No.” 1.0 s · “Okay. Keep going. Past the crates. Don’t hang up on me.” 2.2 s · “I’m hanging up.” 0.5 s, 1.9 s late · “Left. Other left. I can see your shoes.” 1.6 s, 2.5 s late · “I have two bars. I’ve had two bars all week.” 0.6 s, 3.9 s late · “Phil?” 1.8 s, 6.5 s late · “Hi, it’s me again. Pick up. Okay. I’ll try tomorrow.” 4.4 s, 2.9 s late |
| 10 | 04 `The road` | 6:37 (s2, four) | 6 of 6 | 11.0 s | “Nobody’s even looking at us.” 0.1 s · “Hey. Where’s the fire?” 1.5 s, 1.7 s late · “Leave it. Leave it! What for?” 0.3 s, 1.7 s late · “Who’d tell them to?” 0.3 s, 3.3 s late · “Wait! We can’t go that fast!” 2.8 s, 4.4 s late · “Go on ahead. I’ll catch up.” 2.2 s, 3.4 s late · “No you won’t.” 0.2 s, 3.0 s late · “You. Get the other end of this.” 3.2 s, 3.9 s late |
| 11 | 09 `roof` | 0:09 (s1, four) | 6 of 6 | 10.2 s | “That’s the plant room. Somebody left a radio on.” 0.4 s · “They’re not aiming at us. They hit the flag.” 0.2 s, 2.2 s late · “Aerial’s gone over. It’s on top of the stairs, there’s a ladder.” 5.0 s, 4.5 s late |
| 12 | 09 `down` | 0:25 (s1, four) | 6 of 6 | 9.4 s | “It won’t stand on its own. Somebody has to hold it!” 2.5 s · “Three and three. That’s a person.” 0.0 s · “Hey! They’re walking off with our stuff!” 1.6 s, 2.5 s late · “Hello? Door’s fine. It’s the wall that’s moved.” 4.0 s, 2.5 s late · “There’s a wrecking bar on ten. It’s mine, they borrowed it. They’ll be asleep, they’ve sawed all night.” 0.4 s, 1.1 s late · “Stairs are blocked. And somebody’s boarded up the rest.” 4.5 s, 5.9 s late · “Nobody’s been on this floor. Why has nobody been on this floor?” 5.0 s, 2.5 s late |
| 13 | 09 `drive` | 7:16 (s1, four) | 5 of 6 | 9.3 s | “I think that was thank you.” 0.0 s · “That’s one of theirs. You’re bringing me one of theirs?” 2.8 s, 1.7 s late · “He’s been bleeding on my floor for two days, Lena. Open the back.” 3.3 s, 1.5 s late · “He’s got his hand up. Stop. Stop stop stop.” 1.1 s, 1.7 s late · “Their carts are on the other side of all that. Somebody drive. Slowly.” 5.4 s, 3.5 s late |
| 14 | 02 `ines` | 0:35 (s1, alone) | 6 of 6 | 8.3 s | “You’re not with them. Oh, thank God, you’re not with them.” 0.6 s · “The bridge! Everybody to the bridge! Leave the list!” 3.0 s, 3.0 s late · “Eight. Nine. Ten. Who’s missing?” 3.3 s, 2.6 s late · “Ines. She’s up on the interstate, locked in her car. Since yesterday.” 5.0 s · “They’re just knocking. Don’t give them a reason to stop just knocking.” 5.4 s |
| 15 | 08 `bridge` | 9:52 (s1, alone) | 5 of 6 | 7.9 s | “Crossbows. Something to throw would be nice.” 0.6 s · “That’s one.” 0.1 s, 2.0 s late · “Two. Mind the step.” 1.1 s, 2.9 s late · “Three. Who’s missing?” 0.2 s, 3.2 s late · “Four. Get in, get in!” 2.7 s, 4.4 s late |
| 16 | 03 `supper` | 3:26 (s3, four) | 6 of 6 | 7.3 s | “There’s a bowl getting cold. Washing hands, is that it?” 2.9 s · “Kitchen’s closed. Back to the table.” 1.2 s · “Then we’ve finished eating.” 1.2 s, 2.0 s late · “Let go! Let go of the rope!” 1.1 s, 2.9 s late · “Off the table! Get off the table!” 3.3 s, 3.3 s late |
| 17 | 06 `out` | 0:52 (s2, four) | 6 of 6 | 7.1 s | “Those are my dogs. They took my dogs.” 2.4 s · “I’ll lock the front. I’ve locked it nine thousand times.” 0.8 s · “They’re running. They’re going to go get everybody.” 2.0 s, 2.4 s late · “Eight of us, they’ll hear. Four. Then four.” 3.0 s, 2.5 s late · “You go look. Wave when he’s got his back to us.” 4.1 s, 1.9 s late |
| 18 | 01 `run` | 3:34 (s1, alone) | 3 of 6 | 7.1 s | “They’re all going into three. Through the courtyard. Come on!” 0.4 s · “Shut the door. Shut it!” 0.0 s, 2.6 s late · “They’ve got swords. Why do they have swords?” 1.8 s, 3.9 s late · “That was my kitchen.” 2.6 s, 4.4 s late |
| 19 | 13 `tower` | 8:37 (s2, alone) | 5 of 6 | 6.6 s | “I need that iron eye, and somebody’s winding it up! Get him off that winch!” 1.6 s · “Ladders! On the left! Push them off!” 0.9 s, 2.5 s late · “There’s the eye. Get my cable on it and I’ll do the rest!” 4.6 s, 3.5 s late |
| 20 | 10 `star` | 7:54 (s1, alone) | 6 of 6 | 6.4 s | “The rest of them are in the waiting room. Not by the front. There’s a plank off my balcony. I go over the roofs.” 3.0 s · “Can they see that? They can see that from Kyle.” 4.1 s, 3.0 s late |
| 21 | 13 `queue` | 2:49 (s2, four) | 4 of 6 | 4.6 s | “Ballroom. Jackson, second floor. And some genius on the garage roof.” 0.0 s · “Where are you? Don’t go off alone!” 1.7 s, 4.1 s late · “I’ve got room for eighteen and I count zero.” 3.9 s, 3.8 s late |
| 22 | 10 `shot` | 1:50 (s3, four) | 6 of 6 | 4.3 s | “Nobody’s looked up. Four hundred people.” 0.3 s · “Read that back to me.” 1.2 s, 2.3 s late · “You are not the clerk.” 2.7 s, 2.6 s late · “She ran for the bars. Why the bars?” 3.4 s |
| 23 | 08 `call` | 0:52 (s1, four) | 2 of 6 | 4.1 s | “Here the four of them ran.” 0.8 s · “Yes, sir. Gladly, sir.” 0.3 s · “Like this. Down. See?” 0.0 s, 2.2 s late · “That’ll do. He was worse.” 0.6 s, 3.6 s late · “Sire. Nobody told us. Sire.” 3.0 s, 4.7 s late · “Finally. Somewhere to hang this.” 3.3 s, 2.6 s late |
| 24 | 11 `run` | 1:26 (s1, alone) | 6 of 6 | 3.9 s | “Holland Street. That cooler is mine.” 0.0 s · “Horses. Both sides.” 2.5 s, 1.9 s late |
| 25 | 08 `call` | 0:52 (s1, alone) | 4 of 6 | 3.9 s | “Here the four of them ran.” 0.6 s · “Like this. Down. See?” 0.0 s, 1.1 s late · “Go on, then. Break a leg, or I will.” 1.0 s, 2.5 s late · “Don’t say anything. I’m a tree.” 3.2 s, 3.7 s late · “That’s Mrs. Alvarado in your jacket.” 2.3 s, 1.7 s late · “Oh, thank God. Stage left.” 2.9 s, 1.8 s late |
| 26 | 05 `sky` | 3:05 (s1, four) | 6 of 6 | 3.6 s | “It went for the bell. It doesn’t care who rings it.” 1.1 s · “Big breath. Head down, and kick.” 1.9 s, 1.3 s late · “Nobody touch anything. Nobody even breathe.” 3.9 s, 1.4 s late · “That’s not him. That’s somebody knocking.” 1.7 s · “Motor off. Off!” 2.3 s |
| 27 | 06 `ready` | 5:42 (s1, alone) | 6 of 6 | 3.5 s | “Okay. So now we just… sit here?” 0.0 s · “That chain held six dogs. It’ll hold them.” 3.8 s, 1.8 s late |
| 28 | 08 `herald` | 6:42 (s1, alone) | 4 of 6 | 3.5 s | “They were dead! I saw them dead!” 0.0 s · “Friends! They have come in person.” 1.1 s, 1.7 s late · “My light! At last.” 2.5 s, 2.4 s late |
| 29 | 04 `The bowl` | 1:17 (s2, four) | 4 of 6 | 3.3 s | “We go when you go. Get them looking at the grass.” 0.0 s · “Here! Take it!” 0.1 s, 2.5 s late · “Would whoever is lighting those torches put them out?” 4.4 s, 3.8 s late |
| 30 | 15 `ridge` | 7:29 (s3, four) | 6 of 6 | 3.3 s | “Up to Holland. I want to see it from there.” 0.6 s · “They’ve stopped. They’ve all just stopped.” 3.8 s, 1.5 s late |

## Said more than once in a game

- 11 “West, dear. Toward the sun.”: in 6 games, up to 21 times
- 12 “The stairs stop at four. After that it’s the corners.”: in 5 games, up to 18 times
- 01 “The interstate. Get up on the interstate.”: in 4 games, up to 12 times
- 10 “Next.”: in 6 games, up to 7 times
- 08 “Give them the real swords. I want to hear it!”: in 6 games, up to 6 times
- 13 “Tower Hall. Down Comanche, left on Woods.”: in 5 games, up to 7 times
- 13 “I can wait. That thing can’t.”: in 6 games, up to 5 times
- 15 “All the way up. Past the water tower.”: in 4 games, up to 7 times
- 13 “Top deck! It’s going to put that bridge down on the top deck!”: in 2 games, up to 13 times
- 15 “Okay. Saddles, somewhere. A way out that isn’t the front. And that man on the climbing wall has a horn.”: in 5 games, up to 5 times
- 03 “Two.”: in 6 games, up to 4 times
- 15 “It’s not him, it’s the horse. She’s scared of noise. They’re all scared of noise.”: in 5 games, up to 4 times
- 03 “One.”: in 6 games, up to 2 times
- 09 “Stairs are blocked. And somebody’s boarded up the rest.”: in 6 games, up to 2 times
- 10 “Grace Okafor. One lamp, lit after dark.”: in 6 games, up to 2 times
- 10 “Here.”: in 6 games, up to 2 times
- 02 “You could pull it. Or go round and crank it from their side.”: in 1 games, up to 10 times
- 08 “I look like I give orders.”: in 5 games, up to 2 times
- 08 “He made us do it eleven times.”: in 5 games, up to 2 times
- 07 “Not without a boat.”: in 3 games, up to 3 times
- 04 “Leave it. Leave it! What for?”: in 2 games, up to 4 times
- 08 “Here they begged for the bridge.”: in 4 games, up to 2 times
- 08 “Arrows! Down! Those are real, I think.”: in 4 games, up to 2 times
- 09 “They won’t stop for me. Cut the ropes, and there’s nothing to pull.”: in 4 games, up to 2 times
- 14 “The window that’s glowing. You can’t miss it.”: in 1 games, up to 8 times
- 02 “Put a truck across it. Nobody gets down here.”: in 1 games, up to 6 times
- 05 “He knocks, it’s on. They ring, it’s off. That’s the whole job.”: in 3 games, up to 2 times
- 08 “Again! From the storm! No, from here!”: in 3 games, up to 2 times
- 08 “Hold that door! I’ve got these!”: in 2 games, up to 3 times
- 11 “Left at the porch light.”: in 3 games, up to 2 times
- 16 “Up. The attic, then the ladder.”: in 2 games, up to 3 times
- 12 “North side. The stairs by the window.”: in 1 games, up to 5 times
- 02 “Now there’s just the gate under the bridge.”: in 2 games, up to 2 times
- 02 “My sister runs the motel on the other side. She’s got the lights on.”: in 2 games, up to 2 times
- 03 “Up here. I’m up here.”: in 2 games, up to 2 times
- 04 “It’s only tied together. Look at the bottom of it.”: in 2 games, up to 2 times
- 07 “Somebody has to get that horse.”: in 1 games, up to 4 times
- 08 “Down on your knees. He likes knees.”: in 2 games, up to 2 times
- 08 “And here they fell.”: in 2 games, up to 2 times
- 08 “Lanterns. Get down! There’s a rope behind you, if you’d rather.”: in 2 games, up to 2 times
- 08 “These are ours.”: in 2 games, up to 2 times
- 08 “There’s a lever for that floor.”: in 2 games, up to 2 times
- 08 “Who is on that rope?”: in 2 games, up to 2 times
- 10 “You. Waiting for a chair?”: in 2 games, up to 2 times
- 11 “Don’t be a hero. Be behind a wall.”: in 2 games, up to 2 times
- 11 “How many bullets? …That’s not a number I like.”: in 1 games, up to 4 times
- 13 “Eighteen. That’s everybody. Now somebody get up there and get that thing out of my way!”: in 2 games, up to 2 times
- 16 “That thing throws a piano. Turn it around.”: in 1 games, up to 4 times
- 01 “Take one of theirs if you have to.”: in 1 games, up to 3 times
- 10 “The generator. Grab an end and walk.”: in 1 games, up to 3 times
- 13 “You’re breathing weird. Get behind something.”: in 1 games, up to 3 times
- 13 “Don’t be a hero. Be behind a wall.”: in 1 games, up to 3 times
- 14 “I’m at the doors. I’d like not to be alone here.”: in 1 games, up to 3 times
- 16 “We can go round. Behind Comal, or down the trail.”: in 1 games, up to 3 times
- 01 “Is that… are they lighting a car?”: in 1 games, up to 2 times
- 01 “Don’t be a hero. Be behind a wall.”: in 1 games, up to 2 times
- 01 “Battery’s dead. I need a minute. Keep them off me!”: in 1 games, up to 2 times
- 01 “Hey! Hey! We’ve got a kid here!”: in 1 games, up to 2 times
- 01 “I’m not stopping.”: in 1 games, up to 2 times
- 02 “They’re coming down the new ramp. They’ll be at the motel before us.”: in 1 games, up to 2 times
- 02 “That’s my sister’s truck by the ramp. Keys are under the mat.”: in 1 games, up to 2 times
- 02 “Stay in front of us. Please stay in front of us.”: in 1 games, up to 2 times
- 03 “…Four.”: in 1 games, up to 2 times
- 03 “No fire in here! No fire, it’s flour!”: in 1 games, up to 2 times
- 04 “The Guild will build another.”: in 1 games, up to 2 times
- 07 “Oh, now they care.”: in 1 games, up to 2 times
- 07 “Get the one with the hammer!”: in 1 games, up to 2 times
- 08 “Now you creep. Slower. Stay in the light.”: in 1 games, up to 2 times
- 08 “Rope on the right. Wait till he’s in the light.”: in 1 games, up to 2 times
- 08 “The third. They dare to give us battle.”: in 1 games, up to 2 times
- 08 “They charge from the back. Other side, quick!”: in 1 games, up to 2 times
- 08 “Here the four of them ran.”: in 1 games, up to 2 times
- 08 “You’re taller than he is. Bow.”: in 1 games, up to 2 times
- 08 “That’ll do. He was worse.”: in 1 games, up to 2 times
- 08 “Smoke! They can’t see us either. Move!”: in 1 games, up to 2 times
- 10 “You are not the clerk.”: in 1 games, up to 2 times
- 10 “She ran for the bars. Why the bars?”: in 1 games, up to 2 times
- 10 “Somebody just turned a light on. Upstairs.”: in 1 games, up to 2 times
- 10 “South side! They ran out the south side!”: in 1 games, up to 2 times
- 10 “Thirty-nine names. I have read every one.”: in 1 games, up to 2 times
- 11 “I can hear birds. Is it over? Is it a little over?”: in 1 games, up to 2 times
- 11 “Again!”: in 1 games, up to 2 times
- 11 “Shake him off!”: in 1 games, up to 2 times
- 12 “Something’s tapping.”: in 1 games, up to 2 times
- 12 “Lamp down! They see the lamp!”: in 1 games, up to 2 times
- 12 “He doesn’t see. Look at him. He’s listening.”: in 1 games, up to 2 times
- 13 “They’re shutting us in. Hit that door!”: in 1 games, up to 2 times
- 13 “They’re coming out by themselves. Cover them!”: in 1 games, up to 2 times
- 13 “Ladders! On the left! Push them off!”: in 1 games, up to 2 times
- 13 “There’s the eye. Get my cable on it and I’ll do the rest!”: in 1 games, up to 2 times
- 13 “Sit down, hold on, don’t look left.”: in 1 games, up to 2 times
- 13 “I counted to a hundred. Say something.”: in 1 games, up to 2 times
- 14 “McCoy! Down Comanche, where the lamp is!”: in 1 games, up to 2 times
- 14 “Was that a gun? They’ve got guns?”: in 1 games, up to 2 times
- 14 “He had his eyes shut!”: in 1 games, up to 2 times
- 14 “That’s a cannon. That is an actual cannon, pointing at Old Main.”: in 1 games, up to 2 times
- 14 “It’s loaded. The chain hoist turns it. Start it and keep them off it!”: in 1 games, up to 2 times
- 14 “You’re breathing weird. Get behind something.”: in 1 games, up to 2 times
- 15 “Two staircases. They can’t sit on both of them.”: in 1 games, up to 2 times
- 16 “You coming in? She’s about to start.”: in 1 games, up to 2 times
- 16 “The rope. Hold it where it is tied.”: in 1 games, up to 2 times

## Never said

**01-quiet-hours**, 7 games, 12 of 47: mate “Was that us? That wasn’t us.” · player “Hey. Hey, buddy. Whose are you?” · dryer “There is nobody inside it. I looked.” · dryer “Please. When they blow the horn, do not be outside.” · homesick “They are on the roof of the next house. Do not go under them.” · looter “It is cold inside this box. Come and feel. It is winter in the box.” · mechanic “Put her down here. I’ve got her. Take what’s in the cabinet.” · player “That’s a wall of shields. Not that way.” · player “Everybody’s running into three.” · player “We can’t stay up here.” · player “The clubhouse. Behind the pool.” · mechanic “Hey! I can’t do this alone!”

**02-toll-road**, 7 games, 14 of 67: player “They’re behind us, too.” · player “Okay. So we walk.” · player “We can’t sit here. Through them or down the bank.” · player “Spikes. All over the road. Turn around.” · player “They open up to shoot. That’s when we go.” · clerk “One wagon, no horses. Write it down.” · player “The burger place. There’s people in there.” · keeper “This one is for the paper. And this one is for the pen.” · walt “Stay low. Or get a receipt off that table. They don’t bother you if you’ve paid.” · walt “You got a receipt? Then just walk up there. Walk. Don’t run.” · keeper “Ma’am. We can see you, ma’am. It is still eight dollars.” · walt “Behind the place, by the fence. The cart. It’s heavy, it’s nothing but batteries.” · walt “She’s boiling! Get the hood up, there’s a jug behind the seat!” · walt “Fine. I got it. I got it. Ow.”

**03-dine-in**, 7 games, 87 of 219: levy “God give you a dry bed.” · cobbler “Would you hold this?” · cobbler “Keep the awl.” · levy “Let the old one through. He’s got two to feed.” · student “Open. Wider. No, don’t bite.” · quartermaster “Nine pennies at my window, and now there are none. Sit.” · marshal “Just like that.” · marshal “That was the other one.” · quartermaster “Leave them! Leave them, they’re my guests. The soup’s getting cold.” · marshal “You were asked to supper. Nobody’s asked twice.” · marshal “Wrong way again. He’s laid four places.” · marshal “Not that door. Never mind. Kitchen. Hands!” · levy “Oh, well done. That was somebody’s supper. Here.” · levy “Walk! You’ve got legs, so walk!” · marshal “Leave it, leave it. Sit down. He’s waiting.” · spearman “Out the front! They went out the front!” · cook “He really bought that? It doesn’t run?” · quartermaster “You carry soup like soldiers. Sit, before my floor gets any of yours.” · quartermaster “Nine men, and the soup is still hot. Sit down.” · quartermaster “There’s a front door, you know. Sit.” · quartermaster “Good. A man who eats my bread isn’t my enemy yet.” · quartermaster “Both hands on the wood, please.” · marshal “Nobody’s said you may leave.” · quartermaster “One of you says one thing, one says the other. Which do I write down?” · quartermaster “A minute ago it was the other way round. I wrote it down.” · quartermaster “I’d like to believe you. I’ll have some men stand by it.” · quartermaster “Oh, don’t. Not in here.” · quartermaster “Good. Then nobody has to— Who’s still on the roof?” · quartermaster “No. No, I wouldn’t either. Finish your soup.” · quartermaster “What are they doing up there?” · quartermaster “Seven bowls. Where’s the eighth?” · marshal “He was nearly at the road. Sit him down.” · cook “My van’s by the road. I’m going, I’m going!” · quartermaster “You’re saving them. Sensible. Forward!” · player “That cooler. Somebody’s banging on the door.” · player “We’ve got to get out of here. Back door, roof, I don’t care.” · quartermaster “No. Three never lied to me.” · quartermaster “Is it? Somebody’s taken my book. I couldn’t say.” · quartermaster “Thirty-one. Don’t talk to me, I’m counting.” · marshal “Three. And I’d written you off. Stay there, somebody will fetch you.” · cook “Forget the keys! I’ll do it with a fork!” · player “Her keys. By the counter, where he’s sitting.” · player “There’s a gap between those two. Down.” · cook “Not in the van. It’s full of kids. Here, take the bag.” · cook “It really doesn’t run. He’ll steer. Get behind it and push!” · neighbour “Second gear! Push, push, now I let it go!” · cook “From behind! With your whole back!” · levy “Nobody home. Write it down anyway.” · player “The car. The one with the thing on the roof.” · cook “They’re behind me again. What happened to your light?” · player “West. Under the interstate, past the shops.” · player “Good boys. Follow the taco.” · cobbler “This way. I owe you.” · player “Those riders. They’re going to the hall. You told him.” · levy “It’s empty. It came out by itself, and it’s warm.” · cook “Where are you? I can’t see a thing out here!” · cook “I’m not stopping! I’m not stopping for anybody!” · player “We’re here! …She can’t see us.” · levy “It’s a cart. It’s one of ours.” · player “Where did everybody go?” · marshal “You broke bread, and then you broke his arm.” · quartermaster “Thank you. I heard you do it, by the third fire.” · quartermaster “I heard you do it. By the third fire.” · quartermaster “It’s on your sleeve.” · quartermaster “Small. I’ll cut the loaf smaller.” · quartermaster “I thought so. Nobody buys that much rice for four.” · quartermaster “Then I’ll need the bigger pot.” · quartermaster “That’s sad. I’ll write it down.” · quartermaster “Somebody always is.” · quartermaster “Every table has one.” · quartermaster “Nobody? God help you.” · quartermaster “Loyal. That’s expensive.” · quartermaster “And you. You give the orders?” · quartermaster “Then I’ll talk to you.” · quartermaster “Modest.” · quartermaster “Hm.” · quartermaster “Good. I worry about him.” · quartermaster “No. Not since the road.” · quartermaster “Thank you. I’ll have some men stand by it.” · quartermaster “Pity. I could use a van.” · quartermaster “My cooler does that. It’s a woman.” · quartermaster “Then you’re deaf. I’ve no bread for the deaf.” · quartermaster “Yours. Then he’ll have a name, and you’d know it. Never mind. Sit, boy, eat.” · quartermaster “Good. Most of mine don’t.” · quartermaster “No. Then somebody fetch.” · quartermaster “Leave the guns here, and I’ll feed every one of you until spring.” · quartermaster “You’d rather not say. That’s also an answer.”

**04-new-year**, 7 games, 33 of 75: raghav “What’s up there?” · oldhand “I’d keep the shoes on.” · oldhand “That edge is sharp. I cut myself on it.” · guard “All right. All right. You’re next anyway.” · guard “Give me your hands. No one fights tied.” · herald “These four broke a truce at supper. The king will watch them answer for it.” · herald “Go on. They have no weapons. Go on.” · herald “More horse. The dogs as well.” · herald “Horse!” · champion “No. Find him something to eat.” · king “Have you eaten?” · king “You never said.” · herald “He looks to the king. The king is thinking.” · herald “It has gone dark. Remain where you are.” · herald “It is not midnight. Who has done that?” · herald “The numbers are going down. Is that meant?” · herald “One of them has left the building.” · aadin “We can’t leave them in there.” · herald “One of them went for a walk. He is back.” · student “Don’t leave us! Hey! Don’t leave us!” · herald “The Guild asks you to mind the floor.” · mohit “It’s coming down. Move!” · student “Which way? Which way?” · aadin “Follow the people. They want out as much as we do.” · guard “That’s it. That’s the lot.” · guard “Them. There.” · rider “That one’s on the list.” · rider “Whose list is it now?” · rider “What’s under there?” · dhruv “Blankets.” · rider “I said ten.” · rider “Sir.” · champion “Go home, boys.”

**05-still-water**, 7 games, 15 of 69: dhruv “Who rings a bell at seven in the morning?” · aadin “Mohit, stop walking when I stop.” · mohit “I did stop.” · raghav “That’s the same ticket booth.” · mohit “Can we please not stand around in this.” · neighbour “We open at ten.” · raghav “No key, no boat. It’s up there with the band.” · mohit ““Wet coats at the desk.” So where’s your coat, man.” · dhruv “I can still hear one.” · neighbour “That’s my coat on the bell out there. Take it.” · raghav “It’s right under us. Under the light.” · raghav “There’s ground on the other side. Come on.” · aadin “There’s still people up on that wire.” · student “Up the back of the tower. The stairs fell off in like, June.” · dhruv “One lamp left. It’s that one.”

**06-home-court**, 7 games, 14 of 70: aadin “How many is that? No, don’t count.” · raghav “Bread goes in there. So can we.” · mohit “Any door. I don’t care which.” · neighbour “Don’t look at me. Look at your shoe. That’s it. Pull.” · mohit “The guy with the shoes. They’re on his belt.” · aadin “There’s still people in there.” · neighbour “She was right behind me at the pool.” · neighbour “Under, then pull. No. Your other left.” · neighbour “Weights go in front of the south gate. Come on, push.” · raghav “There’s a walkway over the court. Stairs are behind the top row.” · neighbour “They fold out, too. Wait till they’re right in front.” · mohit “Stay up here. Let them come to us.” · neighbour “Press it by hand. On the table. Just press it.” · neighbour “Hatch is over the west steps. I change the bulbs from there.”

**07-high-water**, 6 games, 22 of 75: ranger “It’s doors, mostly. Doors and my kayaks.” · ranger “They shut it at the road bridge. Took them three days.” · mohit “I can’t move my arms.” · aadin “Carry something. Nobody stops a guy who’s carrying something.” · dhruv “Just walk. Don’t run. Walk.” · levy “Where’s the fire?” · mate “You. Hold this.” · dhruv “Back up. Hit it with a run.” · aadin “We’re not getting that deposit back.” · dhruv “They’re putting it back in.” · dhruv “Slower. She can’t keep up.” · neighbour “Mind the rod.” · dhruv “It’s not stopping. Go after it.” · mohit “There’s still people out there.” · aadin “Is he swimming?” · mohit “He left his boot.” · mohit “I want to know what that drum is.” · raghav “Up there. The fires on the bridge.” · raghav “Someone has to go down there.” · dhruv “Three of them. One at a time.” · mohit “They’re waiting for you. Go on.” · raghav “The bus. Just drive it away.”

**08-command-performance**, 7 games, 14 of 82: herald “And the wind … was against them!” · herald “That is not in the text!” · neighbour “Your Majesty. We were just leaving.” · herald “Hear how they thundered!” · dhruv “We’re not getting past them dressed like this.” · neighbour “We’re coming out! Don’t shoot!” · driver “There’s another one round the corner.” · aadin “Shoot the bar over his head!” · aadin “The crank. Put him on the turntable.” · raghav “Those weights fall for us too. Back rope.” · dhruv “Three ties hold that curtain up.” · aadin “We can’t just leave them up there.” · dhruv “He can’t leave a light empty. Watch him.” · mohit “She’s going to sit on that horn all night.”

**09-top-down**, 6 games, 24 of 92: driver “If anybody’s got this radio, I’m on the hill road. Bring my brother.” · aadin “Can we answer that thing before we go?” · driver “—lam roof? You’re breaking up, I can’t—” · mohit “Why would they hit their own guy? Oh. Oh, it’s the red.” · neighbour “They were on the cake upstairs. Didn’t seem right to leave them.” · raghav “He’s still knocking. Listen at the stairs.” · caller “Oh, finally. I’ve been on hold since Wednesday. Is this Financial Aid?” · raghav “I’m not going across that first.” · mohit “They’ve pulled it in. Get another roll!” · aadin “I can see the rope on that one, up the hill. I could hit that.” · dhruv “That one won’t throw for a while.” · mohit “Grab some of that red. Hang it where you don’t want them.” · mohit “The lift. They’ve got it on a rope.” · raghav “Nobody talk. Nobody shoot.” · dhruv “Anything heavy. Those bales. On the roof with them.” · dhruv “He’s pulling. He’s still pulling.” · dhruv “Three ropes. Behind the shelves.” · raghav “He’s hurt. Can you open the back?” · dhruv “That’s his brother. That’s got to be his brother.” · driver “Well, that’s that. Floor it!” · driver “Keys are in it. I’m not driving through that.” · dhruv “Bridge, front door, or straight through the glass on the pond side. Pick.” · neighbour “Six days I kept that floor tidy.” · neighbour “Took the back stairs. I did knock, you know.”

**10-epiphany**, 6 games, 72 of 210: held “I said sorry about that.” · held “Can you say that again? I can’t hear you.” · held “We were going to take them down.” · sergeant “There. Wasn’t hard.” · sergeant “What have you got under there?” · mohit “Stand next to somebody. Look cold.” · guard “You’re early. It’s an hour yet.” · raghav “Pick one. Roof, back, front. I’m freezing.” · dhruv “One rope. That whole thing’s on one rope.” · mohit “Get higher. Or go round. I want to see who’s talking.” · mohit “Rope. Middle of the canvas. Just saying.” · aadin “So who’s going first? Somebody has to go first.” · pilgrimCaptain “Nobody does the lights.” · okafor “Then no.” · pilgrimCaptain “Take her in.” · aadin “Now. Whatever we’re doing. Now!” · guard “Get it off me! Get it off!” · pilgrimCaptain “There! Up there!” · pilgrimCaptain “There! That one!” · guard “Inside! Bring her inside!” · guard “She bit me!” · mohit “That’s a fuse. In the wall. Do we want the wall?” · cook “We just do the food! We just do the food!” · dhruv “They’ve got hooks! Get back from the edge!” · aadin “That whole lawn just turned round.” · okafor “You’re who that was.” · okafor “That awning was four hundred dollars. Good shot.” · okafor “You shot a judge. In Texas.” · okafor “I had a plan, you know. It wasn’t a good plan.” · okafor “I did that part myself, you know.” · levy “Those are my boots. Those are MY boots.” · dhruv “Wrong way. She’s back there.” · levy “Put it down! You put it down!” · oven “Preheating is complete. You may now go in.” · porter “I’m not going in! I’m not going in!” · raghav “Three out of five. Any three.” · raghav “The cord. On the generator. Pull it.” · mohit “His knee! Get behind him, get his knee!” · raghav “Somebody’s knocking. Down that hall.” · raghav “He got out. Last night, out of the window. We found his bag.” · reader “Walt Hanley. Fourteen batteries. Priya Raman.” · reader “Cody Marsh. He laughed.” · reader “Ruth Adler. A hearing device.” · reader “Benny Castillo. Christmas lights.” · reader “Nora Whitfield. Christmas lights.” · reader “Paul Whitfield. Christmas lights.” · reader “Imani Brooks. A generator.” · reader “Glenn Foster. He would not say.” · reader “Teresa Quintero. A candle with no flame in it.” · reader “Sam Oyelaran. A watch that glows.” · reader “Dottie Krause. An electric blanket.” · reader “Luis Herrera. A drill.” · reader “Amy Tran. She took a picture.” · reader “Roy Baxter. A fence that bites.” · reader “Carmen Duarte. A sewing machine.” · reader “Phil Nguyen. A telephone. Another telephone.” · reader “Edna Lowe. A bell at her door.” · reader “Marcus Reed. A torch without fire.” · reader “Lupe Zamora. An ice box.” · reader “Stan Kowalski. A chair that moves by itself.” · reader “Beth Ann Moody. Music.” · reader “Isaac Fields. Music.” · reader “Rosa Medrano. A lamp.” · reader “Tom Everett. No answer was given.” · reader “Kim Landry. A toy train.” · reader “Otis Greer. He asked what year it was.” · reader “Helen Cho. A kettle.” · reader “Diego Fuentes. A car, asleep.” · reader “Mary Pell. A screen the size of a door.” · reader “Andre Wilkes. A lamp on his head.” · reader “Sofia Lindqvist. She fed somebody on this list.” · reader “Earl Dobbs. He came to ask about the others.”

**11-last-mile**, 6 games, 2 of 23: dhruv “That was the last barrel!” · mohit “Holland Street needs this by dark.”

**12-quiet-floor**, 6 games, 12 of 38: aadin “Seventh floor. Somebody’s up late.” · raghav “They write everybody down. Who, and where to. That’s where it is.” · raghav “Two doors on this side. The one on the south has an alarm on it.” · student “Are you real? We’ve been reading them the tax code.” · student “Everybody stay together. And please, nobody sneeze.” · raghav “Don’t move. Don’t even—” · scribe “Take it. Mind the step. And quietly, please.” · dhruv ““Push until alarm sounds.” And then it opens. In seventy-five seconds.” · raghav “So we wait. Find something to stand behind!” · student “There’s a switch for it. Fourth floor, the lab!” · mohit “It’s open! Go, go!” · raghav “Down the south stairs. The green sign.”

**13-bus-loop**, 6 games, 2 of 26: raghav “It’s behind the building. Through, under, I don’t care.” · driver “My sister’s got a van. She’ll get the others. Go!”

**14-office-hours**, 6 games, 32 of 68: raghav “Every door on that place is barred. But look what’s hanging up there.” · aadin “You want to go in by crane.” · mohit “Top floor. Two staircases, or the scaffold round the back. Pick one.” · student “Don’t shoot the green tank. Seriously. Do not shoot the green tank.” · raghav “Somebody in there is giving them orders. In English. Follow the light.” · student “They’ve stopped the chain! Start it again!” · student “Fine. I’ll do it myself!” · master “Has somebody sent you for my scholar?” · student “Did anybody notice I was gone? At school, I mean.” · student “I could break all of it. Then I’m nobody again. You’re sure?” · student “He’s not looking. Listen. Whatever you do, don’t look left.” · student “Here I say something and thirty people write it down.” · student “And it’s for wolves. They told me it’s for wolves.” · raghav “On the right. Look at the handle on that thing. Show them that.” · student “If there’s something I should see, bring it here.” · student “Those are notches. Somebody’s been counting.” · master “What is there to see?” · master “Who has shut this valve? Scholar. Who has shut it?” · master “In here? In HERE?” · student “Then I’d rather stay where I’m useful. Sorry.” · master “Then I have seen better landings.” · master “No. A smith knocks.” · master “You have a head. Use it.” · master “Good. One who doesn’t lie to me.” · master “Nobody. You hear that, scholar?” · master “So I must guess.” · student “Who? No. You can’t nod a name.” · student “Okay. Thanks for not lying.” · student “Right.” · student “Okay. Okay. Stand back from it.” · student “Me neither. I’m doing it anyway.” · student “Say something!”

**15-open-gym**, 6 games, 20 of 48: dhruv “Is that… does the gym smell like a farm?” · raghav “They’re keeping the whole cavalry in there. On the courts.” · aadin “Front doors, the arcade, the yard round the back. It’s a gym. Everybody gets in somehow.” · groom “Not so loud. Please. They’ve been awake for two nights.” · mohit “They’re nervous already. One loud thing would do it.” · dhruv “There’s a line of them. At the far end. They’re just… standing there.” · aadin “Here they come. Here they come!” · mohit “Look at that. Knights, chasing their own horses.” · raghav “There’s a horse here that likes me. Or hates me. I’m getting on it.” · raghav “Across the field. Or round it. Not through the middle of them.” · dhruv “Up to the roof. It’s one rope at the bottom of the mast.” · dhruv “Somebody’s propped the back door open with a keg.” · aadin “Listen. Forks. They’re having dinner. They don’t know we’re in here.” · dhruv “He’s looking for the hammer. I’ve got his hammer.” · aadin “It’s the whole hall on paper. The bell goes, and all of them run to the one staircase that’s loud.” · mohit “Pots and pans. On a string. Slowly.” · raghav “Lights are out. Now somebody has to come down here and find the switch.” · mohit “There goes their staircase. And there they all go to look at it.” · dhruv “Blanco. Front door’s open. The rope’s on the roof, and the stairs are inside.” · dhruv “It’s one rope at the bottom of the mast.”

**16-first-day**, 6 games, 9 of 43: mohit “They’re coming over the top!” · mohit “Back! Get back from the wall!” · aadin “I can’t see. Can anybody see?” · mohit “Fire’s straight ahead. Up a bit. There.” · dhruv “Wrong building.” · raghav “Whatever that is, it’s over the roof. So is he.” · raghav “Give me the rope.” · surgeon “Then he goes with them. Somebody take the rope. Please.” · neighbour “Under, then pull. No. Your other left.”

## What the rule keeps back: 194 of 4808 sentences

And 124 times something that had been said already.

- 02 walt “Timber!”: in 6 games
- 08 herald “Keep the light on them!”: in 6 games
- 09 raghav “They’re not aiming at us. They hit the flag.”: in 6 games
- 10 mohit “Can they see that? They can see that from Kyle.”: in 6 games
- 10 dhruv “Is that a bridge? I’m calling it a bridge.”: in 6 games
- 11 ybarra “Again!”: in 6 games
- 12 raghav “Well. Now they know.”: in 6 games
- 14 aadin “My ears. Whose idea was that?”: in 6 games
- 03 quartermaster “Five left in that one.”: in 5 games
- 08 herald “My light! At last.”: in 5 games
- 10 pageBoy “Candle and a place, two pennies.”: in 5 games
- 10 okafor “I told them you went south. They’ll be a while.”: in 5 games
- 14 mohit “Those are triggers. They’re printing triggers.”: in 5 games
- 15 mohit “That’s two hundred horses. On a maple floor.”: in 4 games
- 01 mate “Shut the door. Shut it!”: in 3 games
- 03 quartermaster “Take the cook. Take the bread. Give it here.”: in 3 games
- 06 neighbour “It’s her coat. She’ll say she isn’t cold. She’s cold.”: in 3 games
- 06 aadin “They’re running. They’re going to go get everybody.”: in 3 games
- 09 mohit “Their carts are on the other side of all that. Somebody drive. Slowly.”: in 3 games
- 10 reader “June Abbott. A telephone, hidden in bread.”: in 3 games
- 10 aadin “That’s Mrs. Okafor. She does the lights.”: in 3 games
- 10 okafor “You came out of the courthouse? Then you walked right past them.”: in 3 games
- 10 phil “Left. Other left. I can see your shoes.”: in 3 games
- 14 master “Not the chain.”: in 3 games
- 03 quartermaster “Three. …Where’s three?”: in 2 games
- 03 cook “Took you long enough. What have you done to my roof?”: in 2 games
- 03 levy “For her in the cooler. Put it down by the door. Don’t talk to her.”: in 2 games
- 03 levy “…Four.”: in 2 games
- 03 cook “He’s still out there? Then I’m not. You go first.”: in 2 games
- 03 marshal “You. Sit down. Nobody’s sent for you.”: in 2 games
- 03 quartermaster “Then we’ve finished eating.”: in 2 games
- 04 aadin “Who’d tell them to?”: in 2 games
- 04 guard “Leave it. Leave it! What for?”: in 2 games
- 08 driver “Three. Who’s missing?”: in 2 games
- 09 driver “He’s got his hand up. Stop. Stop stop stop.”: in 2 games
- 10 held “It was in the bread because you people keep taking them.”: in 2 games
- 10 guard “I’m not standing under that.”: in 2 games
- 10 levy “What’s he eat?”: in 2 games
- 10 mohit “Phil?”: in 2 games
- 14 aadin “Okay. So they know.”: in 2 games
- 14 master “Careful. That one has been out.”: in 2 games
- 14 student “I’ve been wanting to do that since Tuesday.”: in 2 games
- 14 master “Down! Put it down, all of you! That shelf is powder.”: in 2 games
- 14 master “Come here. Slowly. Where I can see your hands.”: in 2 games
- 01 mate “They’ve got swords. Why do they have swords?”: in 1 games
- 01 player “Sorry, Dad.”: in 1 games
- 03 marshal “Kitchen’s closed. Back to the table.”: in 1 games
- 03 levy “Not now. It’ll burn.”: in 1 games
- 03 player “Hey! They’re walking off with our stuff!”: in 1 games
- 03 levy “It’s warm in there. It washes them by itself.”: in 1 games
- 03 quartermaster “Mind the flour!”: in 1 games
- 03 marshal “Anybody alive in here? Count off.”: in 1 games
- 04 herald “Would whoever is lighting those torches put them out?”: in 1 games
- 05 dhruv “Nobody touch anything. Nobody even breathe.”: in 1 games
- 06 mohit “They’re waiting for it too. Don’t wake them up.”: in 1 games
- 06 aadin “That was zero. That was zero, right?”: in 1 games
- 08 aadin “Don’t say anything. I’m a tree.”: in 1 games
- 08 driver “Two. Mind the step.”: in 1 games
- 08 sergeant “That’ll do. He was worse.”: in 1 games
- 08 sergeant “Sire. Nobody told us. Sire.”: in 1 games
- 08 herald “The first scene. They flee across the sea.”: in 1 games
- 08 dhruv “There’s a lever for that floor.”: in 1 games
- 08 raghav “These are ours.”: in 1 games
- 09 player “They’re watching the roofs. Nobody’s watching the street.”: in 1 games
- 09 dhruv “Three and three. That’s a person.”: in 1 games
- 09 dhruv “Stairs are blocked. And somebody’s boarded up the rest.”: in 1 games
- 09 aadin “Just keep walking.”: in 1 games
- 09 dhruv “There’s a basket of rocks on the other end. We don’t weigh enough.”: in 1 games
- 09 player “Hey! They’re walking off with our stuff!”: in 1 games
- 09 dhruv “It’s holding. Don’t look at it, just walk away.”: in 1 games
- 09 aadin “Is it still standing? I can’t look.”: in 1 games
- 09 neighbour “She’s here? She drove here? In the van?”: in 1 games
- 09 aadin “They didn’t even look who was down there.”: in 1 games
- 09 surgeon “Mind his leg.”: in 1 games
- 10 guard “I see one.”: in 1 games
- 10 sergeant “Deaf. Leave him, he’s deaf.”: in 1 games
- 10 guard “He sits behind the judge and eats. Nobody ever looks behind the judge.”: in 1 games
- 10 reader “Dale Pruitt. A radio.”: in 1 games
- 10 held “He stepped out.”: in 1 games
- 10 porter “Five went round the firewood.”: in 1 games
- 10 guard “Which one is it that reads?”: in 1 games
- 10 aadin “The rope, from a roof. Or behind the chair. Or third row.”: in 1 games
- 10 pilgrimCaptain “Read that back to me.”: in 1 games
- 12 raghav “That’s it. That’s all of them.”: in 1 games
- 13 driver “I’ve got room for eighteen and I count zero.”: in 1 games
- 14 student “Everybody out! Break! Ten minutes, leave it, go!”: in 1 games
- 14 phone “Still there? Good. Drink something.”: in 1 games
- 15 raghav “Got his horn. Nobody’s calling anybody now.”: in 1 games
- 15 player “Smoke! They can’t see us either. Move!”: in 1 games
- 15 dhruv “Four saddles. They’ve hung them on the treadmills.”: in 1 games
- 16 aadin “We can go round. Behind Comal, or down the trail.”: in 1 games
