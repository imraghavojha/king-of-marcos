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
| `matters` | What the picture is about: a point in the world, or with `on` in the metres of a piece. Give `half` if it is less than the whole piece. The view leans towards it (`pull`, `wider`, `back`), and the lab checks that every player sees it large and clear |
| `after`, `place`, `faces`, `when` | All must be true: seconds since the last step (4), somebody there, somebody facing it, your condition. `atMost` seconds and it comes anyway |
| `actions` | Start pieces, open edges, send water, drop a gate |
| `stand` | One place per player, also on a piece: `{ on: 'tower', at }`. It makes the step a checkpoint. Whoever dies starts this step again there, on his feet. Leave it out where no safe place exists, and the last checkpoint counts |
| `behind` | An area that is closed from now on, for good. Close it for the eye with an action. Whoever is still in it is brought along |
| `late`, `lost` | Where a missing player comes in, and from how many metres he is missing (24) |
| `men` | `busy`: soldiers hit nobody. `flee`. Default: they fight, except in the last step |
| `lasts` | Last step: seconds until it is over (8) |

What you get without asking: it never begins behind a player's back. It waits 7 s for the crew, then brings in who is missing, facing the right way, in the blink of an eye. Whoever is down gets up at the next step. The director sends nobody, soldiers' smoke pots do nothing (your own smoke stays), and there is 10 s of peace afterwards. The act does not end, and nobody walks into the next one, before it is over. So the way on must lead through `place`. `c.big` is the current step, `''` before it begins, `'over'` at the end. Every step sends the signal `big/<id>`.

### Weapons down

`truce: true` lowers all weapons for a step. Name the step that answers with `drawn: 'blood'`. When a player presses fire, aim, strike or throw, his hand starts to move, and `player.reaching` goes from 0 to 1 in half a second for everybody to see. If he lets go, nothing has happened. At 1 the scene goes to that step at once. `onlyDrawn: true` on it means that it is skipped when nobody draws. Write `truce` on every step that should stay quiet.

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
| `{ piece: 'floor', do: 'remove' }` | It is gone |
| `{ course: 'lip', open: false }` | An edge or line can no longer be used. `shut: true` in the definition starts it that way |
| `{ sweep: 'wave', near?, radius? }` | Carries off everybody on foot, or those within `radius` (8 m) of `near` |
| `{ gaze: { on?, at, pull?, wider?, back? } }` | The view of everybody leans gently towards a place, or a point of the piece `on`, while he neither aims nor moves the mouse. `pull` 0 to 1 (0.5), `wider` in degrees, `back` in metres. `{ gaze: null }` ends it. Off for players who asked their system for less motion |
| `{ person: 'lee', hang: 'lip' }` | Somebody of the story hangs from the middle of the edge until a player holds use beside it. After 30 s he climbs up alone |

`c.piece('floor')` in a beat is the number of seconds since it began to move, 0 before.

## Edges

- Only edges you write down can be caught. A lip nobody named is a fall.
- He catches it when he falls or jumps past within `reach` (0.85 m) and does not hold crouch. Give a lip that *must* be caught a `reach` of 2 to 2.5, also behind somebody who runs off it.
- Hanging: sideways moves along and round corners. Forward or jump pulls him up. Away and jump leaps to the next edge in that direction, up to 4.4 m far, 1.3 m higher or 4 m lower. Jump with an edge 0.5 to 1.8 m above leaps up to it. Crouch lets go. Pistol only, and the aim swings.
- `hand: 'aadin'` catches from 2.2 m away. The person comes running from up to 25 m, holds his wrist and pulls him up. He must exist: `{ person: 'aadin', kind: 'neighbour', at }`.
- A friend beside a hanging player holds use and pulls him up, at any edge. `alone: false`: he needs a hand, and manages alone only after 8 s.

## Ground that tips

Up to 12° people walk normally. From there they lose their footing, and from 25° they slide: 4 to 8 m/s, steering, with any weapon. Walking uphill barely holds at 35°, sprinting climbs. Over 60° it is a wall. Soldiers go down at about 16° and slide off. Things in `loose` go at 17° unless you give them `grip`, stop at blocks, and knock people over. Nobody loses the ground under a piece that sinks slower than 16 m/s. Jumping off, he keeps its speed.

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

## Part of a real building

```ts
{ id: 'corner', at: [3583.4, -27.7, -264.4], yaw: -3,
  from: { building: 100, boxes: [{ at: [3583, -21.5, -267.7], half: [4.2, 6.2, 4.2], yaw: 0.77 }] },
  blocks: [{ at: [0, 5.5, 3.5], half: [3, 5.5, 2.5], look: 'none' }], keys, cues }
```

Every panel whose centre lies in one of the boxes goes with the piece: siding, windows, rooms and all. Boxes are in the world, `yaw` as for panels, and are worked out at load, so panel numbers may change. At the tick it starts the panels leave the building without a sound, for bullets, feet, prediction and the eye alike. The piece and its `blocks` are not there before that. What hung on the panels does not fall by itself: take it along, or `{ collapse }` it. What had been shot away before stays away. `break` turns the piece into the rubble of those panels. A checkpoint before the start puts everything back. A panel can go with one piece only, the first that asks. A box that finds nothing throws at load.

Example: [the corner of Arba Building 3](../../content/missions/yard/corner.ts), `?mission=yard-corner`, 93 panels, no picture over 10 ms on the main thread.

## Look, dust and sound

`look` of a block: `floor` (carpet, rubble, ceiling tiles below), `road`, `wall`, `window` (broken panes, along its x), `facade` (storeys of 3.6 m with windows all round, for the mass of a building), `brick`, `steel`, `wood`, `none` (only to stand on), otherwise plain concrete. `torn: ['z0']` gives a side broken teeth and bent bars. Always do that where a slab ends in the air. `loose` models: desk, chair, cabinet, copier, sofa, barrel, crate.

Small things say how far the ground has tipped, and cost little: `litter: true` on a `floor` block (paper, tiles and rubble slide, and rain over its torn sides), `swings` (lamps on cables, open doors), `jets` (a burst pipe), `dress` (furniture that stays put, for rooms one only sees going past). `cling: [{ at, until }]`: soldiers near these places hold on to them, however steep it gets, until that second, and then lose their grip.

`{ signal: 'dust/wave' }` puts everybody inside the cloud: brown and nothing else for two seconds, then it thins. Sound can go quiet on the same signal.

`cues: [{ t, what, at?, energy? }]` on a piece: `creak` (warning, dust trickles), `crack`, `hit`, and `break`, after which the piece is gone and becomes rubble. Each sends the event `heave` for dust, sound and shaking. `dust` sets the dust apart from the force: indoors 0 to 0.3, or nobody sees the men slide.

## Rhythm, from what works in the tower

Ten seconds in which only small things are wrong: a ball rolls by itself, lamps hang crooked, a door swings, dust, a groan. Then hits of 0.4 to 0.7 s with `ease: 'slam'`, each clearly bigger than the last, a jerk that stops dead. Between them two to three seconds in which it creeps on (`linear`), never standing still. The way out must be in view *before* the floor makes you go there. The finish waits for the player (`then`) and passes close to him.

## Lines

The first and last points are places to stand, on the ground of the world. A climb goes up to the lip and then a step inwards. Pressing towards the line at either end begins it. On a climb: into the wall is up, crouch lets go, jump leaps away. A line does not look at walls, so walk it once.

## Limits today

- The course is fixed for the whole mission. Pieces that are not started simply stand there.

## For the renderer

`player.stunt` is `{ kind, on, t, u, n, face, with? }`, see [stunts.ts](../shared/stunts.ts). `n` is how many ticks it takes, 0 when open-ended. A person who holds somebody has `grip`, one who hangs has `hang`. Every beginning sends the event `stunt`. The place of a piece is `world.course.poseAt(i, tick)` and its loose things `world.course.loose(i, tick)`, with the tick of `player.clock`, not `snapshot.tick`, which a room never turns back.
