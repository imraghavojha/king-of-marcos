# Groups with an idea

Each file here is one plan of the frame in [bands.ts](../bands.ts), and registers itself. How plans work is in [BANDS.md](../BANDS.md), what the director wants from them in [DIRECTOR.md](../../../docs/DIRECTOR.md), section 4. Where the ideas come from: [SOURCES.md](SOURCES.md).

| File | |
|---|---|
| `index.ts` | one import line for each plan, nothing else |
| `shields.ts` and the others | the plans |
| `ground.ts` | geometry they share: the middle of a formation, a step of it, free ground. It gives no orders and remembers nothing |
| `types.ts`, `list.ts` | a card for each plan: how dangerous, what it needs, what helps against it. `men(id, players)`: who comes, taken from `BANDS` |
| `fits.ts` | `fits(g, id, at, player)`: 0 to 1, how well a place suits a plan. About 40 looks at the ground |
| `patches/` | what a plan cannot do in the frame as it is. Each works without the others and brings its test |
| `missions.patch` | the lines of the yard for `content/missions/index.ts` |

## Who chooses

The director does, in [choice.ts](../choice.ts): `BANDS` there says who comes, for whom they fight and what they want. A plan is only chosen under the name it has there, so the two lists must agree (`tests/sim/groups-director.test.ts`). By hand:

```ts
{ encounter: { band: 'shields', goal: 'hold' } }
{ band: 'wall', plan: 'shields', goal: 'hold', about: { at: [16, 0, -26] } }
```

What the cards know and the director does not ask yet: whether the ground suits a plan (`fits`, over 0.4, for the place where they will fight), what it is worth as danger, how long it should stay away (`again`), and `takes`: two groups that both want to take control away get in each other's way.

## Goals

`kill`: at the player. `hold`: they keep the place `about`, or where they formed. With any other goal they go to the thing it is about, say `band/<plan>/there` once, and stay. What becomes of the door, the captive or the cargo is up to the mission that hears it.

| Plan | Goals | Beyond that |
|---|---|---|
| `shields` | hold, kill, door | |
| `drum` | kill, hold, free | with one other group: nobody within 45 m wavers while it beats |
| `riders` | kill, cut | cut: the spears stand between two players more than 12 m apart |
| `engineers` | hold, burn, door | burn: they pile wood round the car, step back, light it. It burns seven seconds; driving off saves it |
| `hooks` | steal, cut | cut: as above. They take nothing away themselves |
| `archers` | hold, kill | on a roof the bows stay on it |
| `falcon` | cut, kill | cut: the dogs come from where his friend is |
| `smoke` | kill, burn, door | they run to the thing, not to him. They light nothing themselves |

## Phases

The sound and the picture hang on `band/<plan>/<phase>`, and `band/<plan>/broken` when it is over. `loose` means nobody has beaten them: the ground is not made for it, and they come on as ordinary men.

| Plan | Phases | The sign to notice |
|---|---|---|
| `shields` | walk, volley, open | volley |
| `drum` | walk, roll, rush, rest. Every beat: `band/drum/beat` | roll |
| `riders` | close, line, charge, turn | line |
| `engineers` | go, build, wait, volley, open, light, burn. Every wall: `band/engineers/built` | build, light |
| `hooks` | near, swing, haul, blades, rest | swing |
| `archers` | near, nock, rain, rush, open | nock |
| `falcon` | search, drive, rest | drive |
| `smoke` | near, gather, quiet, cry, rush, open | quiet, cry |

Three existing signals are used where they fit: `horses/line/group`, `garage/picks/group`, `hunt/whistle/group`.

## Patches

`git apply src/sim/groups/patches/<name>.patch`, in any order.

| | Why |
|---|---|
| `hears` | A plan thinks every fifth tick and misses four bangs in five. With this it is told by `explode()`. The riders already have their answer to it: **without this patch a loud noise does not scare the horses** |
| `unseen` | **The most important one.** A group walks on out of sight until it stands in front of the player, and only then forms, often at 3 to 14 m. With this it gets ready round the corner from 34 m on, keeps its order and waits for him up to 25 s, and those with something to do (hold, burn) do it. The plans know this already (`patient()`) and do without it as before |
| `men` | Who comes, in `choice.ts`: big shields for those the idea depends on. Without them most groups are shot before they have done anything (numbers in its test, `groups-shown`) |
| `ride` | A horse stops for half a second in the middle of a charge so that its rider can strike |

## If you write another plan

- `least` in a role means: without them it is over. Only for those the idea depends on, never for those who stand in front.
- Call `carry()` in `begin` when there are big shields. Otherwise they plant them where they are and stay behind.
- A shield covers its bearer and whoever stands straight behind him. Between two of them there is a gap: `behind()`.
- Under fire men with shields fall behind. A front waits for them: `abreast()`. None of this shows as long as nobody shoots.
