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
| `up` | a player: his own master again. A soldier who was down: he begins to get up, over one knee and one hand, for `ticks` (36, from one knee 20), and is his own master after that | |

* `who`: soldier id, or player id with `player: true`. `by`: the soldier who shoved him, or ran or fell into him.
* `part`: `head`, `torso`, `armL`, `armR`, `legL`, `legR`, his own left and right. `at`: where he was touched. For a blast: where it was.
* A car that brushes a player on foot is a `shove` with cause `vehicle` and `ticks` 0, at most twice a second, and no more once its middle has passed him. The car is solid for him: from 2.5 m/s it is a `stagger` (11 ticks), from 15 km/h a `fall` (36 ticks), both with cause `vehicle` and the speed he is thrown with in `push`. See "Cars and players on foot" in [README.md](README.md).
* `push`: metres per second at the moment of contact, world axes, with its upward part for a blast.
* `cause`: `bullet`, `blast`, `vehicle`, `hands`, `body`, `kerb` (the ground fell away), `floor` (the ground under him moves, see below).
* A stagger loses 21% of its speed with every tick, so `metres` is about 0.159 × speed. A man in a pose or a herd is told with `metres` 0.
* One `stagger` per man and tick, the last one with the whole speed. At most 24 events per tick, those nearest to a player. None further than 60 m away.

## What takes a player off his feet

[felled.ts](felled.ts), one rule for three things, only with the new walk. Each is a `fall` with `ticks` 36, `metres` as far as he flies, and the speed he is thrown with in `push`:

| What | When | `cause` | Tally |
| --- | --- | --- | --- |
| A car | it meets him at 15 km/h or more with its front or back ([cars.ts](cars.ts)) | `vehicle` | `fall/car` |
| A horse | it meets him at more than 5 m/s with its chest ([hoof.ts](hoof.ts)); with its flank it only knocks him aside. Or its rider strikes in passing at 6 m/s and more ([lance.ts](lance.ts)): the blow lands as the nose of the horse reaches him (1.6 m, `POINT`) and takes him the way it rides, outwards; slower it is a push | `body`, `by` | `fall/horse` |
| A blast | within 3 m, in the open ([combat.ts](combat.ts)): nearer than 1.6 m (`THROWS`) it throws him, further off he reels and folds; to 6 m he staggers | `blast`, `at` | `fall/blast` |

It costs no health beyond what the thing itself does. While he lies and for 0.7 s after he stands nobody strikes him and no blast wounds him (`resting()` in [control.ts](control.ts)). Within 8 s he falls once at most: a second car, horse or blast only pushes him. A horse or a rider also waits for the twenty seconds the king's men leave him between two losses of control ([control.ts](control.ts)). He is not thrown over an edge deeper than 1.2 m. All of it stands in `s.counters` (`fall/last/`, `fall/rest/`), so a replay from a checkpoint is exact.

**How he flies and lands.** In the air he keeps his speed, 60 % of it is left as he comes down, and that runs out at 4 m/s² (`TUMBLE` in [gait.ts](../shared/gait.ts)): 0.3 m along the ground after a car at 25 km/h, 0.6 to 0.9 at 40. How far depends on the speed and on where on the bonnet it takes him; on top comes ±14 % and ±7°, from the tick and his number, so every machine has the same.

**His last health.** What takes it throws him as well (`lastThrow` in [felled.ts](felled.ts)): he lies, and waits for his friends, where it threw him.

**Horses and people on foot.** A horse is solid from its nose to its tail, also one that stands or is stunned. A horse bends away from 2.6 m before him and shies beside him, so it does not run through him; soldiers make room and get a `shove`. One that a mission leads keeps its way and the man gives way. A boss's horse goes the same way: nobody is in it, it pushes him out, and the charge keeps its own warning and blow. A horse that is led and comes from behind, where he cannot see it, never takes him off his feet.

## Who pushes a player

[jostle.ts](jostle.ts), only with the new walk (`gait.on`). A shield or two hands, a man who runs for his life, the flank of a horse, a heaving crowd, the wave of a blast: mass and speed decide how much of it he gets, 0.7 to 5.5 m/s. He is told `stagger` with `ticks` (at most 18) and the real `metres`, keeps his feet and can walk and shoot; above 2.4 m/s his aim waits until he has his balance (`REEL` in [gait.ts](../shared/gait.ts)). At most one push in 30 ticks, one hard one in 60, and after a hard one nobody begins a blow at him for 21 ticks (`spareHim`). It never sends him into a wall or over an edge, and it hurts nobody. Behind a wall, on the floor or held, a blast is still only a `shove`.

* **Two friends who run into each other** get a `shove` with cause `body`, `ticks` 0: seen, never felt in speed or aim.
* **A player who runs into a soldier** (1.5 m/s or more) is told nothing; that he is slower among people is pressure.ts. The soldier gives way to the side he stands on, about 6 cm a tick, and is told a `shove` with cause `body`; a blow he has begun goes on (`into()` in jostle.ts).

## `snapshot.maimed`

`[{ id, what }]`, only men with something that lasts, so that a late joiner needs no event. Bits of `what`: 1 left leg, 2 right leg, 4 weapon gone, 8 shield gone, 16 on one knee, 32 has given up, 64 plays dead.

## A floor that moves

Everybody on a moving piece of the course is told with cause `floor`, from `heave.ts`:

* **Sliding:** a soldier who loses his footing gets a `fall` with `push` along the slope, once, and an `up` when he is on his feet again: he has found a hold, the floor is level, or he has landed alive. `slips()` in `body.ts` tells it. Players tell the same with the event `stunt`, kind `skid`.
* **A jolt:** the floor stops, starts or turns suddenly, by 0.5 m/s or more at the height of his weight. Told once, in the first tick of it, with the strength it is going to have. `push` is the way he is thrown, against the change.
* **Swaying:** from about 6 degrees on, as long as the piece still moves, once in one to two seconds, one man now and another then. `push` points downhill.
* A soldier gets a `stagger`: he is really not his own master for 8 ticks or more and moves a little, never over a brink. A player gets a `shove` with `ticks` 0 and `metres` 0: nothing is taken from him, it is only to be seen.

What happens between these events, frame by frame, is asked with one call, [`footing()`](../shared/footing.ts): speed and acceleration under his feet, the way up, how much footing is left, the last jolt, the nearest lip and the nearest thing to hold. It needs no event, costs nothing on the line and may be asked for the moment between two ticks.

## Not told yet

That somebody clings to something on a tipping floor. `footing().slip` says how near people are to sliding: soldiers go down between 0.3 and 0.5, each at his own, players from 0.6 on.

## The other side promises

It only reads. While a man can act he is drawn at most 25 cm from his place; during `stagger` and `fall` he follows it with a spring and is back on it at `up`.
