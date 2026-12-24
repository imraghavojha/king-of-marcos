# What the simulation tells about bodies

For whoever draws them ([client/characters/physical](../client/characters/physical)). Here is the truth: where somebody is, whether he is hit, down or dead. How it looks is theirs. Changes to this page are agreed by both sides.

## The event `body`

`{ type: 'body', who, player?, what, part?, push, ticks, metres, at?, cause?, by? }`, in the tick in which it happens, after `soldierHit`, `soldierDeath`, `kick`, `tumble` and `explosion`, which are as they were.

| `what` | Means | Ends with |
|---|---|---|
| `stagger` | hit or a blast: for `ticks` he is not his own master, and goes `metres` along `push` | by itself |
| `shove` | the same from hands or another body. `ticks` 0: only seen, nothing is taken from him | by itself |
| `fall` | lost his balance: he flies or rolls, `tumble` tells `over` and `landed`; `push` is the speed he has at that moment | `up` |
| `limp` | a leg; lasts | – |
| `kneel` | a leg; on one knee for some seconds, still strikes and throws | `up` |
| `drop` | an arm: `armR` his weapon is gone, `armL` his shield | – |
| `yield` | gives up | he leaves |
| `dead` | plays dead | `up` |
| `up` | his own master again | |

* `who`: soldier id, or player id with `player: true`. `by`: the soldier who shoved him, or ran or fell into him.
* `part`: `head`, `torso`, `armL`, `armR`, `legL`, `legR`, his own left and right. `at`: where he was touched. For a blast: where it was.
* A car that brushes a player on foot is a `shove` with cause `vehicle` and `ticks` 0, at most twice a second. The car itself still goes through him: that is for whoever owns vehicles.
* `push`: metres per second at the moment of contact, world axes, with its upward part for a blast.
* `cause`: `bullet`, `blast`, `vehicle`, `hands`, `body`, `kerb` (the ground fell away).
* A stagger loses 21% of its speed with every tick, so `metres` is about 0.159 × speed. A man in a pose or a herd is told with `metres` 0.
* One `stagger` per man and tick, the last one with the whole speed. At most 24 events per tick, those nearest to a player. None further than 60 m away.

## `snapshot.maimed`

`[{ id, what }]`, only men with something that lasts, so that a late joiner needs no event. Bits of `what`: 1 left leg, 2 right leg, 4 weapon gone, 8 shield gone, 16 on one knee, 32 has given up, 64 plays dead.

## Not told yet

Men who slide or cling on tipping floors (heave.ts).

## The other side promises

It only reads. While a man can act he is drawn at most 25 cm from his place; during `stagger` and `fall` he follows it with a spring and is back on it at `up`.
