# 16 First Day, seen for the first time

Four games alone (8:48 with no down, 11:32 with 4, 14:07 with 3, 8:38 with none), three with four (7:52 with 4 downs, 8:50 with 1, 7:16 with none). Bots played, I read what they had on the screen and in their ears. No picture, no sound, and no proof that it is fun. This page was written before I opened PLAN.md and NOTES.md.

**What somebody will say:** "You put your gun down and walk through the whole army, and they kneel, and then you're late for class."

**The three best moments** (fourth game alone)
1. 3:49 to 4:14, the hill. "They're not looking at us." "Guns down. Just walk." Twelve hundred men, and the only thing one can do wrong is what one has done for fifteen missions. Nothing in 13 to 16 is braver.
2. 8:25 to 8:34. "Is anybody sitting here?" "No. Go ahead." "All right. Who did the reading?" The right end, and not a word too many.
3. 2:11 to 2:24. "The one with the light. Stop him!" One man, one clear thing to do, and both ways it can go are good.

## Five changes, the biggest gain first

1. **Act `king`, from `rope/out`. The last thing the campaign asks of the player, and he is not told that he must do it.** The king says "I have one rope and no hands left." The goal on the screen stays "The king", the marker goes to the rope, and only 45 s into the act does the surgeon say "Hold it where it is tied." I tried three ways: whoever **holds** the key is through after 34 s. Whoever **taps** it, as one does everywhere else, hears "Give me the rope.", and then nothing happens for forty seconds. That takes 70 s. Whoever just stands beside him gets there in 69 s: the king's men do it by themselves. So the act of kindness this whole game leads to makes no difference, and looks like waiting. In the six games whose lines I have nobody held it. (Those were bots. A person may well try. Nothing tells them to.)
   What to do: from `asked` on the goal **"Hold the rope"** (`host(c).s.objective!.goal`, next to `progress`, which `king.ts` already writes there). The surgeon's sentence after 6 s without a hand on it, not after 45. And without any hand it does not go on by itself before 60 s (`since(c, 'asked') > 25` to 60): somebody should have to decide not to help.
2. **Act `quad`, at the stockade. One stands in front of a gate, and nobody says how it opens.** The goal is "Their signal fire". There are three ways in, a beam across the gate, the engine, powder, and only the engine has a sentence. After 50 s nearby (`counters.before`) the marker jumps to the far side of the wall, **also while somebody is lifting the beam** (in my test at 78 % of it). In the third game that happened, and the player then wandered in the north for 3½ minutes and heard "We can go round. Behind Comal, or down the trail." seven times. To do: a sentence the first time one is within 12 m: **"There's a beam across it. Cover me."** It gives two of the four something to do as well. The marker stays while `c.work('bar') > 0`, and moves after 90 s, not 50. "We can go round." twice at most.
3. **Act `wall`. The people you have saved are standing there and say nothing.** Eight of them, each from another mission, and only the cook and the mechanic speak, about soup and matches. It is the one thing that no other mission can have. There is room: between 0:18 and 0:44 nothing happens at all, and the first enemy comes after a minute. Give two of those who are there (`here(f, freed)`) one sentence each in that half minute, and only those one has freed: the swimmer, "You pulled me out of a river. I can hold a wall.", the forward, "You got me off that court. Where do you want me?" Not longer, since the time is empty today.
4. **Act `wall`, `nudge`. "The rack's by the steps. It only needs a match."** still came after both towers were burning (2:07), and again at 2:52, when the wall had already been blown open. Add `&& c.counters.seen === undefined`. And at 1:58 three sentences came at once: "It's wet hide.", "I saved these from New Year's." and "Oh my God. Look how many." The last one is the picture of the mission. Let it stand alone: no other line for 4 s after `quad/seen`.
5. **15 and 16 are the same act twice, one after the other.** 15: "As long as it's up, they come back", the banner, 230 m away, through camps, work at a prop. 16: "That's the last thing they've got", the signal fire, 165 m away, through camps, work at a prop. If 15 lets its rope hang by the door (critique 15, 1), that one is gone. If not, one of the two has to be something else, and it should be 15. The towers with bridges come from 13 as well, but here they burn, so they are a different game. Keep "They're coming over the top!" for the case in which one of them gets there.

**With four:** the class and the way to the king have nothing for the second, third and fourth: 88 to 100 % of their time in `class` and 55 to 93 % in `king` they stand or walk behind. In a last act that is right. But the rope could take two pairs of hands and go twice as fast, and there should be a free seat for each of them.

**What another game does better:** Red Dead Redemption 2, the last ride home. There the music, the road and the voices of everybody one has helped do the work, and what they say depends on what one did. Here the same people stand behind the player in silence.

## Minute by minute, alone (third game)

- **0:00** Soup. Faces. A black hill. I am calm and afraid. Good.
- **0:18** "When you're ready, light the basket." I like that it waits for me. **0:20 to 0:44** I stand there. Who are all these people? Do I know them?
- **0:45** "Look at the hill." **0:52** "Why are some of them going up?" Cold. **0:58** Fire from the sky. This is the best beginning of the four.
- **1:52** "Those trees are moving." **1:58** Everybody talks. **2:07** Which rack? They are burning already.
- **2:21** The man with the light. I miss him. **2:37** The wall is gone. I should have.
- **2:55** Out. Now we attack. I want the fire. **4:54** I am at the gate. **5:25** Dead. **7:00 to 7:42** At the gate again. How does it open? **8:03** The marker says behind it. **8:03 to 11:12** Lost in the dark behind some buildings.
- **11:15** "They're not looking at us." I stop shooting before anybody tells me to.
- **11:35 to 12:31** Stairs, stairs, attic, ladder. He is standing there. "You took your time. So did we."
- **12:34** One rope. I press it. Nothing. **13:13** "Is that a horse?"
- **13:55** "Is anybody sitting here?" I tell this to somebody tomorrow, and I will not be able to say why it got me.

## Meant, and not arrived (PLAN.md and NOTES.md, read after the page above)

- "Never touch the rope: the king's men take it, it takes three times as long." It takes twice as long, nobody notices the difference, and most of all nobody is told that it is a question.
- "People you know" at the wall. They stand there, they even shoot. Nobody introduces them, and the marker leads away from them.
- "In that light you see the host for the first time. Nobody shoots for 4 s." The silence is there and three people talk into it, see 4.
- "Ten things, eight are echoes" of earlier missions: the shirts, the laces, the dog. Lovely, and in the camp there are 26 empty seconds to see two of them. The marker on the basket takes them away: leave it out until the mechanic has spoken (0:18).
- The breach as one big moment (thrown off the wall, carried through the gap by the crowd) is not built. I do not miss it. The mission needs nothing more that is loud.
