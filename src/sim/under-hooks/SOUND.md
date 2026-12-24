# What sound needs to do under water

For whoever owns `src/client/audio`. Nothing there has been touched. Everything it needs to know is there already; the numbers in dB are a proposal, the rest is not.

## What to read

| Where | What |
|---|---|
| `ctx.local.depth` | metres of water above the lens. Below 0 in the air, `-Infinity` in a mission without `under`: then nothing here applies |
| `heart` from `src/client/render/heart.ts` (no three.js in it) | `air` 1 to 0; `strain` 0 to 1, what he feels of it, smoothed; `beats` counts up on every beat of the heart, `since` seconds since the last |
| `p.under` on every player | he is under water. `p.swimming` alone: his head is out |
| events of type `mission`, place in `at` | `under/lost` they have lost him; `under/stone` a stone hits the water; `under/found` one has seen him; `under/given` they give up |

## 1. First of all, a fault

Somebody under water has the stance `crouch` now. `Players.follow` in `body.ts` therefore plays **footsteps** for him, and `lungs()` and the breath of a hurt man go on. Please leave all three out while `p.under`.

## 2. The world goes dull

- Lens under water (`depth > 0`): the filter that is there for the moment after a blast (`hearing`, `OP.set`) at about 0.2, taken together with it as the smaller of the two. Everything but speech, the interface and what is listed below. The world 6 dB quieter, the score 9.
- In 80 ms on the way down and 250 ms on the way up. Not with the depth: one is in or out. Only the loudness of what comes from above goes on falling, 1.5 dB a metre, down to -12.
- What is under water itself (his own arms, a friend who dives, stones, a hull) stays clear, and from all sides rather than from one.
- Voices of friends over the radio stay as they are.

## 3. One hears oneself

| When | What |
|---|---|
| `depth` goes above 0 | `splash.big`, short and close, cut off by the dullness, then half a second of bubbles |
| `depth` goes below 0 | water runs off, and a deep breath in: the lower `air`, the longer and rougher. Under 0.25 it is a gasp |
| under water | a quiet low tone that never stops, and one pull of the arms per stroke while he moves |
| every 2.7 s, below `air` 0.55 every 1.1 s | he lets bubbles go. The picture does the same: `Underwater.release` |
| `heart.beats` goes up and `strain > 0.05` | one beat, not a loop, so that it falls together with the picture. -16 dB at `strain` 0.05, 0 dB at 1. Second half of the beat 0.24 s later |
| `air` 0 | no breath, only the heart; every hit from drowning is a cough in water |

If the health of the player already plays the loop `heart`, please only one of the two: the beat from `heart.beats` goes first while he is under.

## 4. Those who search

- `under/lost`: one calls a question from `at`. Then nobody shouts, and the score holds its breath.
- `under/stone`: a splash at `at`. For somebody under water it is the clearest sound there is: a knock and a streak of bubbles, not dulled.
- `under/found`: the shout of the one who sees him, urgent, never dulled. It is the only warning before they shoot.
- `under/given`: a few low words, steps that go away.

`src/client/audio/signals.ts` still has `dive/down` and `dive/through`. They belong to a big moment of mission 5, not to this.
