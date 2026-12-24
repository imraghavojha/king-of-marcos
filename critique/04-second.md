# Gladiator, the bowl: the second critique

**The best sentence of the evening is "It is over when it is lying down." The worst place is thirty seconds before the end of the fight: a man kneels in front of me, I am meant to decide whether he lives, and the herald tells me that the king is thinking about it.**

## Your four questions

### 1. Do I understand what ends each round?

| Round | What I hear | Do I know when it is over? |
|---|---|---|
| 1 | "The levy first, and after them Sir Anselm." | Who comes, yes. When it ends, no. With friends the duel broke in both games, after 1 and 4 seconds, and nobody told us that this was wrong, or that it no longer mattered |
| 2 | "Horse! Until the last saddle is empty." | **Yes.** But I count three, and then more come, twice. After the second wave I stop believing him |
| 3 | "It is over when it is lying down." – "It's only tied together. Look at the bottom of it." | **Yes, and how.** The best of the four |
| 4 | "Stand up. Stand up for him." | No. Only that he is important |

Above it stands *Last until midnight* the whole time. I looked for a clock. There is none, and time is not what it is about either.

### 2. Do I get to the Champion's end, and do I notice that there is something to decide?

**I get there. I do not notice.** Six evenings:

| Evening | What became of him | Who decided it |
|---|---|---|
| Alone, seed 1 | spared | chance: I happened to walk past him |
| Alone, seed 2 | dead | a blow three seconds after "Go on, then.", **one second before** the herald says that there is anything to decide |
| Four, seed 6 | nothing | the clock. Round 4 stops after 300 seconds. He had been on foot for 27, stood there open, and the herald called the marshals |
| Your fighter, seeds 1 and 2 | taken away | nobody. It did something else for 21 seconds |
| Your four | spared | probably your duellist, who knows it |

"He looks to the king. The king is thinking." sends my eyes *away* from him, up to the box. There the king stands up; I found nothing that lets a hand fall, though CHAMPION.md wants one. And if somebody has shot at the box earlier ("Enough. I have seen enough."), he is not even sitting there, and the herald says it all the same.

### 3. Do I read the lanes of fire in time, and do I think of the carts?

**The lanes: yes.** They are the best idea in the bowl. Somebody who reacts half a second after the fire and only walks sideways was hit by 5 of 112 lances. Somebody who stands still: 16 of 73.

**The carts: I think of them, because Aadin says so, and then they do not work.** "A horse won't go through a cart." is true, but not as it is meant: **it goes round it.** The rider leaves his own line of fire by up to four metres and passes the cart at 1.8 to 2.4 metres. He falls only within 1.75. And whoever has been down twice, or comes from a checkpoint, is ridden past at 2.7 metres out of mercy, and the cart with him. So the trick fails exactly for the one who needs it.

| Riders that fall | Today | With the change below |
|---|---|---|
| I stand right at a cart | 16 of 24 | 10 of 10 (one game) |
| the same, after two falls or a checkpoint | 2 of 27 | included above |
| I always try to have it between us | 11 of 39 | 18 of 27 |
| I do not think of carts and step aside | 20 of 112 | 10 of 26 (one game) |

Also: he says it a second before the first fire, and from the middle of the ring it is 8 metres to the nearest cart. If I run there when the fire is lit, the line already lies across the place where I was: 3 of 27.

### 4. Where do I get bored?

1. **On the road home.** 3:30 to 4:40, a fifth to more than a third of the evening. After "Have you seen Thomas?" your fighter hears nothing for 113 to 117 seconds, in all three games, at 0.8 metres a second.
2. **In round 2, from the third wave.** 101 to 188 seconds for somebody who does not know the game, 70 for your fighter.
3. **While the tower rolls.** 36 seconds in which it can do nothing to me and I hardly anything to it.
4. **The fifteen seconds after each round are not boring.** Leave them.

## What I would change

Sorted by what a player gains.

1. **Tell *me* that it is up to me.** One sentence instead of `ask`: **"He looks to the king. The king is looking at them."** And it comes too late: `beaten()` protects him for 2.5 seconds, the sentence comes at 4. *Do:* sentence at 2.5, protection until 5. Whoever strikes then has meant it.
2. **Never end round 4 with the clock while he is on foot.** *Do:* `LONGEST[4]` does not count from "The horse has done nothing." on. If it has to end, then with him kneeling, not with the marshals.
3. **Make the sentence about the cart true.** In `riders.ts`: `trips()` within 2.4 instead of 1.75, and if somebody stands within 3 metres of a cart, the line goes through the cart, without the 2.7 metres of mercy. Tried in a copy, see the table; your 15 tests in `gladiator.test.ts` pass with it. It is ready as `tests/needs/cart.patch`. Look at whether 2.4 metres still looks like a cart that is hit.
4. **Aadin a little earlier.** `said/cart` in the pause before round 2 instead of 3 seconds into it. The fifteen seconds are empty anyway, and then I am standing there when the horn sounds.
5. **Do not boo somebody who dodges.** Whoever walks out of every line is booed after 20 seconds and gets bottles from 40 on, for minutes. "They are standing still." came in all three of the lab person's games, in round 2 or 3. The same code already gives applause for a near miss (`please(ctx, 'blow', 0.5)`). *Do:* set `c.busy` there as well.
6. **Shorten the road by the stretch after Thomas.** From there to the foot of the bank nothing comes any more. *Do:* let him ask at the foot of the bank, or begin the bank where he sits. Nothing new to put in: one minute less.
7. **The breaker, in the first two rounds, only for a while.** One of us found it at 2:05, during round 1, and pressed, because one can press there. "It has gone dark. Remain where you are." Then horses, tower and Champion came at once, and nobody said who or why. 1:45 later the evening was over. Nobody had understood anything, and rounds 2 to 4 were gone. *Do:* as before the first round: 18 seconds of darkness, then men with lanterns. From round 3 on it may break the evening.
8. ***Last until midnight* only until round 1 begins.** Then the herald's own words: *The levy, then Sir Anselm* · *Until the last saddle is empty* · *Until it is lying down* · and for round 4 nothing. Nothing would be honest there.
9. **On the road, the prompt at the cart that has to be lifted** goes on and off several times a second as soon as men nearby are uneasy (four players, 15:01 to 16:39). Let it stay for two seconds at least.

**Leave alone:** "That was Walter. Thank you, Walter." The bucket and the pause. The tower and how it is told. "No. That's enough. You let me up twice.": the only time that the game tells me I did something right without knowing it.

## How I know this

Six whole evenings on build 5a86579a: the lab's person alone (seeds 1, 2) and as four (seed 6), your fighter alone (seeds 1, 2) and your party of fighter, driver, fighter and duellist. Four more before that with my old recorder, which pushed the lab's person on after three minutes; I use only the evening with the breaker from those. For the lanes and carts, 20 more games up to the end of round 2, each with a player who does one single thing there. Read as a log: no picture, no sound.

- **Your numbers hold.** Your fighter alone: 14:49 and 15:12, never down. The lab's person: 18:30 and 18:54, down 8 and 13 times, one and two checkpoints; as four 18:49, down 15 times. Your party of four: 12:22.
- **But look at your fighter in round 3.** In both games it runs against the foot of the tower for more than a minute, between the first rope and the second. I think that is the fighter, which does not know that the tower is in the way. It makes your round 3 look longer than it is.
- **How fresh I am:** not quite. I have read the road and the last ninety seconds before, for `endings.md`. The answers above stood before I opened code, notes or CHAMPION.md. The first critique I have not seen at all; it is not on this branch. So something here may already have been decided between you two.
