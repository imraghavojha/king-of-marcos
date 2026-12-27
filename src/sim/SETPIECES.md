# Building a big moment

What it should feel like is in [docs/SETPIECES.md](../../docs/SETPIECES.md). This file says how to write one. Everything here is ready to build on. The steps are in [big.ts](big.ts), the pieces in [course.ts](../shared/course.ts).

A complete example to copy from: [the leaning tower](../../content/missions/yard/tower.ts), `?mission=yard-tower`. Record it without sound with `node tests/stage/heave.mjs --play tower --seconds 33`.

## The moment as part of an act

```ts
{ id: 'tower', region: ['floor'], beacon: 'window', quiet: true, done: (c) => c.big === 'over',
  big: {
    place: 'desks',                              // it waits until somebody stands here and looks at the first `matters`
    late: [[1451, -13, -231]],                   // where somebody comes in who is missing
    steps: [
      { id: 'warning', matters: { on: 'tower', at: [0, 25, 0] }, stand: [...], actions: [{ piece: 'tower', do: 'start' }], men: 'busy' },
      { id: 'hit', after: 10, matters: { on: 'tower', at: [0, 25, 0] }, stand: [...] },
      { id: 'leap', after: 5, matters: { on: 'next', at: [0, 21, 8] }, behind: 'stairs' },
      { id: 'fall', when: (c) => c.inside('ledge'), atMost: 9, matters: { on: 'tower', at: [0, 25, 0], half: [8, 4, 2] }, stand: [...] },
      { id: 'look back', after: 5, matters: { at: 'hole', half: [8, 10, 8] }, lasts: 8 },
    ],
  } }
```

| Step | |
|---|---|
| `matters` | What the picture is about: a point in the world, or with `on` in the metres of a piece. Give `half` if it is less than the whole piece. The view leans towards it (`pull`, `wider`, `back`, and `low`: metres the lens stands lower), and the lab checks that every player sees it large and clear |
| `after`, `place`, `faces`, `when` | All must be true: seconds since the last step (4), somebody there, somebody facing it, your condition. A `place` may ride along: `{ on: 'truck', at }`, within 3 m of that point and not on the ground beside it. `atMost` seconds and it comes anyway |
| `actions` | Start pieces, open edges, send water, drop a gate |
| `stand` | One place per player, also on a piece: `{ on: 'tower', at }`. It makes the step a checkpoint. Whoever dies starts this step again there, on his feet. Leave it out where no safe place exists, and the last checkpoint counts |
| `behind` | An area that is closed from now on, for good. Close it for the eye with an action. Whoever is still in it is brought along |
| `late`, `lost` | Where a missing player comes in, and from how many metres he is missing (24) |
| `men` | `busy`: soldiers hit nobody. `look`: one after another they stop and stare at what matters. `flee`. Default: they fight, except in the last step |
| `play`, `onlyDrawn` | Something to win, see [below](#when-nothing-collapses) |
| `lasts` | Last step: seconds until it is over (8) |

What you get without asking: it never begins behind a player's back. It waits 7 s for the crew, then brings in who is missing, facing the right way. A quarter of a second of black hides it, for him and for everybody whose picture shows him go or arrive (`client/core/seen.ts`). Whoever is down gets up at the next step. The director sends nobody, soldiers' smoke pots do nothing (your own smoke stays), and there is 10 s of peace afterwards. The act does not end, and nobody walks into the next one, before it is over. So the way on must lead through `place`. `c.big` is the current step, `''` before it begins, `'over'` at the end. Every step sends the signal `big/<id>`.

### A moment one may walk out of

`pass: true` on the `big` itself: nobody who is missing is brought in or back, not even from behind a closed `behind`, and walking on to the ground of another act leads there as usual. The act's own `done` counts from the first tick too, so write what really ends it, for example `c.big === 'over'`. Truce, gaze, checkpoints and `drawn` stay as they are. Whoever leaves gets his weapon back when the next act begins, not before, so let a step end by itself (`atMost`, or a `when` that asks for `c.near`) if somebody can walk far without reaching one. The lab leaves such a moment out when it asks whether anybody can miss the big one.

### Weapons down

`truce: true` lowers all weapons for a step. Name the step that answers with `drawn: 'blood'`. When a player presses fire, aim, strike or throw, his hand starts to move, and `player.reaching` goes from 0 to 1 in half a second for everybody to see. If he lets go, nothing has happened. At 1 the scene goes to that step at once. `onlyDrawn: true` on it means that it is skipped when nobody draws. Write `truce` on every step that should stay quiet.

## When nothing collapses

Give a step a `play`: something that has to be won before the next step comes. Checkpoints, the pull of the view and the lab are the same as for any other step.

```ts
{ id: 'run', play: { kind: 'chase', group: 'hunters', to: 'inside', gap: [1.7, 4.5] }, matters: { at: door }, stand: [...] },
{ id: 'quiet', play: { kind: 'hide', group: 'seekers', place: 'inside', path: [...] }, after: 0, matters: { at: shelf }, stand: [...] },
```

| `kind` | What they do |
|---|---|
| `chase` | The men of `group` are right behind them until everybody is at `to`. Whoever sprints keeps the lead, whoever stops is hit. They come closer and drop back within `gap`, whatever the players do, so it is close for everybody |
| `hide` | The group searches along `path` and stops at each place. In `place`, keep still, stay behind something and hold use to hold your breath, 11 s at most. A friend beside him who holds use does it for him. They see whoever is in front of their eyes with nothing between, also crouching. `dark: true`: they only hear |
| `hold` | A piece with a `hinge` wants to open for `seconds`. Lean on it or hold use. Blows come faster and harder. It waits up to 6 s for the first hand on it. The men of `group` throw themselves against the other side |
| `carried` | The first four of `group` carry him off along a `sweep` line. He kicks himself loose with melee, use or jump, or a friend knocks one of them down |
| `ring` | Shields in a circle that gets smaller, from the first `radius` to the second. Inside it is the group `against`, to be beaten |
| `burden` | Somebody has to be carried to `to`. They circle, and one after another dares. A friend who aims at them keeps them off |

- They are behind the camera in a `chase`. Show them first, in a step of 3 s with no `beacon` yet, or it turns him away from them, and keep the near end of `gap` under 2 m, or nobody ever sees who is after him.
- In `hide` he must see them: a gap beside what he hides behind, on the side of the camera (his right), with nothing standing behind his back. Best is a low corner of 1.2 m: he looks over it, they do not see in. Film it. The lab only knows that the place can be seen, and forgets that his own body stands in the way.
- `lost: 'id'` names the step that follows when it goes wrong. Mark that one `onlyDrawn: true`. Without `lost` the step begins again at its `stand`, so give it one. The third time it goes wrong the story goes on all the same, or a friend who has left his keyboard would hold up everybody.
- Give the next step `after: 0`, or it comes 4 s after the play is won.
- The men walk straight to where the story wants them and look at no walls. Keep the ways between the places of a `path` clear, and wide enough for players too.
- When the play is over they are soldiers again and fight. Send them off: `{ group: 'seekers', pose: 'flee' }`.
- `player.play` is `{ kind, value, danger }`, for picture and sound. `value` is breath left, hands on the door or how loose he is, `danger` how near it is to being lost, both 0 to 1. Signals: `play/done`, `found`, `listen`, `blow`, `dares`, `open`, `loose`, `taken`, `shoved`.

Example: [run, hide, hold the door](../../content/missions/yard/hunted.ts), `?mission=yard-hunted`. Record it with `node tests/stage/heave.mjs --mission yard-hunted --play hunted --seconds 62`.

## The course

Everything else belongs to the mission's `course`, defined in [course.ts](../shared/course.ts). Where a piece is follows from its definition and the tick it started, so nothing about its motion is sent, and the player's own machine predicts all of it.

```ts
course: {
  pit: -60,                                    // whoever falls below this height is dead
  pieces: [{
    id: 'floor', at: [0, 20, 0], yaw: 0,       // the pivot, in the world
    blocks: [{ at: [0, -0.2, 0], half: [5, 0.2, 8], surface: 'concrete' }], // metres from the pivot
    keys: [                                    // seconds after the start, measured from where it was built
      { t: 1.5, turn: [0, -0.25, 0] },         // yaw, pitch (+ lifts the -z end), roll (+ lifts the +x end)
      { t: 3, turn: [0, -0.62, 0], ease: 'fall' }, // smooth (default), linear, fall, stop, slam
    ],
    loose: [{ model: 'desk', at: [2, 0, 2], half: [0.8, 0.4, 0.4] }],
  }],
  edges: [{ id: 'lip', on: 'floor', a: [-5, 0, -8], b: [5, 0, -8], out: [0, -1], hand: 'aadin' }],
  lines: [
    { id: 'pipe', kind: 'climb', out: [0, 1], points: [[0, 0, -5.6], [0, 5.9, -5.6], [0, 6, -6.6]] },
    { id: 'gap', kind: 'squeeze', points: [[0, 0, -2], [0, 0, -5]] },
    { id: 'wave', kind: 'sweep', points: [[0, 0, 0], [0, 0, -20]], speed: 8, width: 1.5 },
  ],
}
```

With `on`, an edge or line is given in the metres of that piece and moves with it.

| Action | |
|---|---|
| `{ piece: 'floor', do: 'start', in?: 2 }` | It begins to move 0.4 s later (the least, so that every machine knows in time), or after `in` seconds |
| `{ piece: 'floor', do: 'then', in? }` | It goes over to its `then: { keys, cues }`, from wherever it is at that moment. Use it for a finish that waits for the player |
| `{ piece: 'floor', do: 'remove', in? }` | It is gone 0.4 s later, or after `in` seconds, for the same reason. So a piece that takes its place is started in the same tick. Without `blocks`, as a truck that was taken, it goes at once |
| `{ piece: 'door', do: 'open' }`, `'shut'` | A piece with a `hinge` stands wide open, or is shut |
| `{ course: 'lip', open: false }` | An edge or line can no longer be used. `shut: true` in the definition starts it that way |
| `{ sweep: 'wave', near?, radius? }` | Carries off everybody on foot, or those within `radius` (8 m) of `near` |
| `{ gaze: { on?, at, pull?, wider?, back?, low? } }` | The view of everybody leans gently towards a place, or a point of the piece `on`, while he neither aims nor moves the mouse. `pull` 0 to 1 (0.5), `wider` in degrees, `back` in metres. `{ gaze: null }` ends it. Off for players who asked their system for less motion |
| `{ person: 'lee', hang: 'lip' }` | Somebody of the story hangs from the middle of the edge until a player holds use beside it. After 30 s he climbs up alone |

`c.piece('floor')` in a beat is the number of seconds since it began to move, 0 before.

## Edges

- Only edges you write down can be caught. A lip nobody named is a fall.
- He catches it when he falls or jumps past within `reach` (0.85 m) and does not hold crouch. Give a lip that *must* be caught a `reach` of 2 to 2.5, also behind somebody who runs off it.
- Hanging: sideways moves along and round corners. Forward or jump pulls him up. Away and jump leaps to the next edge in that direction, up to 4.4 m far, 1.3 m higher or 4 m lower. Jump with an edge 0.5 to 1.8 m above leaps up to it. Crouch lets go. Pistol only, and the aim swings.
- `hand: 'aadin'` catches from 2.2 m away. The person comes running from up to 25 m, holds his wrist and pulls him up. He must exist: `{ person: 'aadin', kind: 'neighbour', at }`. If something stands above the edge they go along it to the nearest free spot. Without any, he does not take the hand.
- A friend beside a hanging player holds use and pulls him up, at any edge. `alone: false`: he needs a hand, and manages alone only after 8 s.

`climbs: 0.9` on an edge: after so many seconds he pulls himself up unasked. Use it on every edge that only catches somebody during a big moment. Whoever hangs sees a wall, and in the tower some players hung there for fifteen seconds while half the house went down behind them.

`up: 17.5` instead: he comes up unasked so many seconds after the piece of the edge has started, and nobody can before. For a fall in which everybody hangs until the jerk is over. `holds: true`, on an edge or a climbing line: he neither lets go nor jumps off. `apart: true`, on an edge, a climbing line or a sweep: each of the four has a place or a lane of his own, half a metre or more from the next. Use it on everything that catches all four at once, or they end inside each other.

A sweep can end at a hold: `next: 'west'` names an edge or a climbing line, and he is on it where the sweep has left him along it. `foot: true`: he goes there on his own feet, bent low, and is not tossed about. A climbing line with `speed: 0` is a place to hold on to; its last point only says how high the hand finds something. Mission 6 has all of them (`catch`, `grabs`, `rail`).

## Ground that tips

Up to 12° people walk normally. From there they lose their footing, and from 25° they slide: 4 to 8 m/s, steering, with any weapon. Walking uphill barely holds at 35°, sprinting climbs. Over 60° it is a wall. Soldiers go down between 15 and 18° and slide off. Things in `loose` go at 17° unless you give them `grip`, stop at blocks, and knock people over. Nobody loses the ground under a piece that sinks slower than 16 m/s. Jumping off, he keeps its speed.

Where only the head is in the way, people duck by themselves and go on bent double: under a slab, a beam or a low door that leaves at least 1.3 m. A piece pushes people out of its way. Between two that leave less than 1.3 m he is crushed: 30 damage every 0.13 s.

## Pieces on pieces, and a truck that is taken over

`on: 'span'` puts a piece on another one, listed before it. All its numbers are then in that piece's metres.

`vehicle: 'truck'` makes the vehicle with that tag the body of the piece. When the piece starts, it glides in 0.7 s from where the truck was driving to where the story wants it, and from then on nobody can drive it. Give it `blocks: []`. Whoever sits in it is on the line `aboard` from that moment, holding on, the driver first.

`next` on a line leads to another line or an edge without touching the ground: seat, over the bed, up the slab, into somebody's hand. In a step, `stand: [{ line: 'slab', u: 2 }]` puts people back onto a line, two metres along it.

Example: [the broken deck](../../content/missions/yard/deck.ts), `?mission=yard-deck`.

## Vehicles

Whatever stands on a piece is carried and turned with it. It rolls along the slope, slides sideways from about 17°, and falls off the end with everybody in it. The driver's own machine predicts all of it. Below the `pit` it is a wreck.

## Soldiers

They ride and stumble at every `crack` and `hit` of 0.3 or more. When it tips, two in three slide and fall, and every third holds on until about 24°. On a slab in the air nobody walks off the edge: they stand there and fight, and marksmen shoot from slab to slab. They find no way from one slab to the next.

### Everybody knows that it comes down

`src/shared/blow.ts` works out from the keys and cues of the pieces what comes down, where, in how many ticks, how large and how hard: `blows(course, tick)`. No mission writes anything for it, nothing of it is sent, and it is the same on every machine. Its moments come from `hit` and `break` cues with an energy of 0.3 or more, and from a piece that stops dead. So give the blow its cue in the moment in which it is seen to strike.

By itself (`src/sim/heed.ts`, and `src/client/stage/shock.ts` for neighbours and friends): whoever stands under it runs aside, one in four too late. Further off they look up, and some point. The blow kills at most six, throws over whoever is next to it and staggers the others. Two seconds later they are back at what they did. Whoever has a player within 7 m goes on fighting, unless it comes down on him.

- `unmoved: ['choir']`: this group knows the play and does nothing of all that.
- `letsGo: ['choir']`: the scene holds this group in a pose until the first warning near it. From then on they run, fall and hold on, and do not kneel down again.
- `{ dread: 'heed' | 'breaks' | 'hold' | 'over', at, reach?, groups?, to?, holds? }`: a scene that lasts longer than three seconds, in the mission's own time. `at`, `to` and `holds` may lie on a piece: `{ on: 'room', at: [1, 0, 2] }`. From the first word until `over` nothing else leads these men (`src/sim/dread.ts`).
- `{ blow: at, in: 2, radius: 3, force: 0.8 }`: something that is no piece, such as water or a wall of the town. `kind: 'wave'` with `far` and `speed` runs out along the ground.

## Part of a real building

```ts
{ id: 'corner', at: [3583.4, -27.7, -264.4], yaw: -3,
  from: { building: 100, boxes: [{ at: [3583, -21.5, -267.7], half: [4.2, 6.2, 4.2], yaw: 0.77 }] },
  blocks: [{ at: [0, 5.5, 3.5], half: [3, 5.5, 2.5], look: 'none' }], keys, cues }
```

Every panel whose centre lies in one of the boxes goes with the piece: siding, windows, rooms and all. Boxes are in the world, `yaw` as for panels, and are worked out at load, so panel numbers may change. At the tick it starts the panels leave the building without a sound, for bullets, feet, prediction and the eye alike. The piece and its `blocks` are not there before that. What hung on the panels does not fall by itself: take it along, or `{ collapse }` it. What had been shot away before stays away. `break` turns the piece into the rubble of those panels. A checkpoint before the start puts everything back. A panel can go with one piece only, the first that asks. A box that finds nothing throws at load.

Example: [the corner of Arba Building 3](../../content/missions/yard/corner.ts), `?mission=yard-corner`, 93 panels, no picture over 10 ms on the main thread.

## Look, dust and sound

`look` of a block: `floor` (carpet, rubble, ceiling tiles below), `road`, `wall`, `window` (broken panes, along its x), `facade` (storeys of 3.6 m with windows all round, for the mass of a building), `brick`, `steel`, `wood`, `none` (only to stand on), otherwise plain concrete. `torn: ['z0']` gives a side broken teeth and bent bars. Always do that where a slab ends in the air. `loose` models: desk, chair, cabinet, copier, sofa, barrel, crate. For `dress` there is also what a wooden house shows where it breaks, origin at the cut, out towards +z: `joists` (2 m of floor edge), `studs` (2 m of wall, seen from the front), `wallend` (the end of a wall), `wool`, `wires`, `halfwindow`, `bulb`. Each place gets another one. `dress` comes with its piece, so the side that stays needs a `late` piece of its own with nothing but `dress`.

Small things say how far the ground has tipped, and cost little: `litter: true` on a `floor` block (paper, tiles and rubble slide, and rain over its torn sides), `swings` (lamps on cables, open doors), `jets` (a burst pipe), `dress` (furniture that stays put, for rooms one only sees going past). `cling: [{ at, until }]`: soldiers near these places hold on to them, however steep it gets, until that second, and then lose their grip.

`signs: [{ t, ... }]` are what one sees first, seconds after the start: `dust: [from, to]` falls in a line from the ceiling, `crack: [points]` runs along the floor, let it come towards the player, and `model, at, to, floor` slides off something and drops. A `swings` of model `water` stands level in a tank or cup and slops. Together with `men: 'look'` that fills the quiet before the first hit.

`{ signal: 'dust/wave' }` puts everybody inside the cloud for two seconds, then it thins, with wind in the papers. Something always stays readable: the shapes of the people, a phone lamp and light from the open side.

`late: true` on a piece: it is not there before it starts. Start the ruin inside the cloud, and it lies there when the air clears. Build it from what came down: a `floor` slab on its side with `torn` edges, a beam, a pillar, crushed desks as `dress`, one lamp that still swings.

Look back for 3 to 4 seconds, no longer, and with the town in the picture. Then play goes on.

`cues: [{ t, what, at?, energy? }]` on a piece: `creak` (warning, dust trickles), `crack`, `hit`, and `break`, after which the piece is gone and becomes rubble. Each sends the event `heave` for dust, sound and shaking. `dust` sets the dust apart from the force: indoors 0 to 0.3, or nobody sees the men slide.

`fronts: [{ t, at, far, speed, high, push }]` on a piece: a wall of dust that starts at `at` in second `t`, when the piece strikes. `at` is in metres from the pivot as the piece lies then, and has to be on the ground: if the pivot has gone down 3.4 m, write `[0, 3.4, 0]`. It runs out `far` metres, first with `speed` (default 10 m/s), at its end with a third of it. It is `high` metres high (4). Whoever it reaches sees nothing for a second and a half, and it shoves him `push` metres (1.5, less further out, 0 for none), soldiers too. It harms nobody, turns no view, pushes nobody over an edge, and stops at walls. A yard of 18 x 16 m: `{ far: 14, speed: 9, high: 5, push: 2.15 }`, which moves a player 1.5 to 2 m there. One metre is only wind. Outside: `{ far: 25, speed: 11, high: 4, push: 1.8 }`. Both can be tried: `?mission=yard-gust-court` and `?mission=yard-gust-lot`. `tongues: true` is for a house one sees from forty metres or more: the edge is torn into low tongues with high heads between them, one of them comes to whoever looks, the foot is brown, and it hangs longer. Only for the eye, so with `push: 0`. `side: [x, z]`, in the piece's metres: it runs out to that side and along both others, not the other way, where a stand or a slope lies that no wall stands for.

`blows: [{ t, a, b, out, force? }]` on a piece: dust that is pressed out of a gap along the line from `a` to `b` in second `t`, towards `out` (x and z of the piece). Fast, flat, gone in two seconds. Between two decks as one strikes the other: it is what shows from far away that it is storeys that fall.

**A house that falls has to be understood first** (`ruin` in `content/missions/11-last-mile/garage.ts`). Not one lump but the floors one by one, each in two halves that fold in the middle, over pillars that go over in a row. Start when he stands and has had it before him for a moment (`when`, with `atMost`, and a step before it that only turns him). A crack and a sag for half a second without any dust in front, the roof breaks, then storey after storey from the top in three to four seconds with `blows` between them, and the climbing cloud (`fronts`) only when the last one is down.

### Where it lands

A piece of 4 m or more with a `hit` or `break` cue of 0.5 or more breaks across at one to three places where it comes to lie, by itself (`src/client/stage/landing.ts`). Blocks fall out of the breaks first, then dust, half a second later crumbs. Only the picture: feet and bullets meet the whole piece, so its parts sink 35 cm at most. At a jolt on the way nothing breaks, and vehicles never do.

- `whole: true`: it does not break. For a piece with torn ends of its own, or a thing that is made of several pieces already.
- `stands: true`, with `from`: its blocks, `loose` and `swings` are drawn before it starts, so they do not appear out of nothing. They are not solid until then.
- `light: true`, with `from`: its panels break into boards, laths and plaster and not into concrete.

## Rhythm, from what works in the tower

Ten seconds in which only small things are wrong: a ball rolls by itself, lamps hang crooked, a door swings, dust, a groan. Then hits of 0.4 to 0.7 s with `ease: 'slam'`, each clearly bigger than the last, a jerk that stops dead. Between them two to three seconds in which it creeps on (`linear`), never standing still. The way out must be in view *before* the floor makes you go there. The finish waits for the player (`then`) and passes close to him.

## Lines

The first and last points are places to stand, on the ground of the world. A climb goes up to the lip and then a step inwards. Pressing towards the line at either end begins it. On a climb: into the wall is up, crouch lets go, jump leaps away. A line does not look at walls, so walk it once.

## Limits today

- The course is fixed for the whole mission. Pieces that are not started simply stand there.

## People on a floor that moves

They are told by themselves, you need not do anything: at every jolt they catch themselves, from about 6 degrees on they sway, between 15 and 18 the soldiers slide, one after another. So give a floor time between those two. In the tower of mission 9 it goes to 8 degrees with one jolt, creeps for three seconds in which everybody is busy with his feet, and then they go.

To draw or decide something of your own, ask `footing(course, feet, tick, out, reach?)` in [footing.ts](../shared/footing.ts):

| | |
|---|---|
| `v`, `a` | Speed and acceleration of the floor right under him. In a body that rides along, `-a` pushes at its weight |
| `up`, `slip` | The way out of the floor, and how much footing is gone, 0 to 1 |
| `jolt` | By how much the floor's speed has changed in the last 0.13 s: over 0.5 one notices, over 1.5 one needs a step or a hand |
| `edge`, `hold` | With `reach` in metres: the nearest lip to hang from, the nearest upright thing of the course for a hand |

It gives false for somebody who stands on nothing of the course. `joltNow()` beside it says in which one tick a jolt begins.

## For the renderer

`player.stunt` is `{ kind, on, t, u, n, face, with? }`, see [stunts.ts](../shared/stunts.ts). `n` is how many ticks it takes, 0 when open-ended. A person who holds somebody has `grip`, one who hangs has `hang`. Every beginning sends the event `stunt`. `carried` is the newest kind: on his back on the shoulders of four men, and he struggles. In a play of kind `hide` a hand on his mouth, in `hold` his back against the door: read them from `player.play` and the button use. These three have no animation of their own yet. The place of a piece is `world.course.poseAt(i, tick)` and its loose things `world.course.loose(i, tick)`, with the tick of `player.clock`, not `snapshot.tick`, which a room never turns back.
