# Writing a mission

Read [the playbook](../../docs/PLAYBOOK.md) first: it says what a mission should feel like. This file says how to write one. Details of single actions, props, people, bosses and vehicles are in [the reference](MISSIONS-REFERENCE.md). The big moment, with ground that moves, edges to hang from and hands to hold, is in [SETPIECES.md](SETPIECES.md).

A mission is three to five **acts**. An act is a place with a goal you can see. You say what is there and what is true at the end. The engine fills the place with people, sends enemies, saves, restarts, and follows the players wherever they go.

**Crowds need officers.** One sergeant or standard-bearer for every 20 to 30 men. When he falls, his men break: that is how four people beat a hundred. A crowd without one can only be shot man by man. Place him where the players can see him. If you forget, the engine makes one man in about 25 an officer in every group of twelve or more, but it does not know where he would look best.

## A complete example

`content/missions/<id>/index.ts`. This one is [a real file](../../tests/sim/example-mission.ts), and a test plays it.

```ts
import type { Mission } from '../../src/sim/mission.ts';
import { polygon } from '../../src/sim/region.ts';

export default {
  id: 'example',
  start: [0, 0.2, 0],
  weapons: [],
  contingent: 'pilgrims',
  objectives: [],
  areas: {
    house: { center: [0, 1.5, 0], radius: 9, height: 2 },
    yard: polygon([[-60, -110], [60, -110], [60, 12], [-60, 12]], 1.5, 4),
    field: polygon([[-60, -230], [60, -230], [60, -110], [-60, -110]], 1.5, 4),
    door: { center: [0, 0.2, 5], radius: 1.5 },
    shed: { center: [-30, 0, -50], radius: 3 },
    gate: { center: [0, 0, -106], radius: 6 },
    chapel: { center: [20, 0, -215], radius: 6 },
  },
  setup: [{ weather: 'fog', hour: 6.7 }, { reward: 'huntingRifle', at: 'shed' }],
  props: [{ id: 'winch', at: 'gate', via: 'use', radius: 3, work: 20, actions: [{ signal: 'gate/open' }] }],
  acts: [
    {
      id: 'home',
      region: ['house'],
      beacon: 'door',
      quiet: true,
      pace: 'walk',
      beats: [
        { id: 'bell', when: (c) => c.elapsed > 20, actions: [{ signal: 'bell' }] },
        { id: 'riders', gap: 3, when: (c) => !!c.looks('gate', 130), actions: [{ line: 'riders', speaker: 'aadin' }] },
      ],
      settle: [{ weather: 'overcast', hour: 7 }],
      done: (c) => c.inside('door'),
    },
    {
      id: 'yard',
      goal: 'Open the gate',
      region: ['yard'],
      beacon: 'gate',
      arrive: [{ weather: 'overcast', hour: 7 }],
      population: [
        { id: 'fire', kind: 'camp', at: [10, 0, -70], count: [5, 7, 9, 11] },
        { id: 'post', kind: 'guard', at: 'gate' },
        { kind: 'patrol', groups: 2 },
        { kind: 'prisoners', at: 'shed', count: 3 },
      ],
      pressure: { limit: 12 },
      beats: [
        { id: 'half', when: (c) => c.work('winch') > 0.5, actions: [{ send: ['cavalry', 'cavalry'], from: 'field', horn: true }] },
      ],
      nudge: (c) => (c.near('gate', 25) ? [{ line: 'winch', speaker: 'mohit' }] : [{ line: 'gate', speaker: 'mohit' }]),
      settle: [{ setProp: 'winch', active: false }],
      done: (c) => c.used('winch'),
    },
    {
      id: 'field',
      goal: 'The chapel',
      region: ['field'],
      beacon: 'chapel',
      breath: 35,
      population: [{ id: 'last', kind: 'guard', at: 'chapel', count: 4 }],
      done: (c) => c.inside('chapel'),
    },
  ],
} satisfies Mission;
```

## Acts

| Field | |
|---|---|
| `region` | Names from `areas`. Together they are all the ground of the act. Use `polygon(corners, y, height)` or discs. `height` is half the height range around `y`; give it wherever floors lie above each other |
| `goal` | At most four words, shown once |
| `beacon` | The thing in the world that is the goal: an area, a point, or a function if it moves. `null` for none |
| `arrive` | Runs once when the act becomes current, from any state |
| `done` | True when the goal is reached. A fact about the world, asked every tick, also for acts ahead. It must not change anything |
| `settle` | What this act would have left behind. Runs only when players skip the rest of it, so repeat lasting changes in the next `arrive` |
| `population`, `pressure` | Who lives there, and settings for the director |
| `beats` | Things that can happen, in any order |
| `big` | The big moment, step by step. See [SETPIECES.md](SETPIECES.md) |
| `nudge` | Called after 45 s without progress. Returns actions, usually one spoken line |
| `quiet: true` | Nobody is added and nobody is sent until `{ director: true }` |
| `quiet: 'no waves'` | Between the two: nobody new comes, no phone, no gifts, but the groups you have put there do more than wait. They join a fight in turns with pauses in between, get ideas of their own, the nearest one comes to look after 25 s without a fight, and in a pause nobody shoots at somebody who is nearly down. Men with `calm`, or `steady` for good, stay in their scene, bosses and big moments are untouched. Also `{ director: 'no waves' }` in the middle of an act |
| `pace: 'walk'` | Everybody walks unless he sprints. Ends with the act or with `{ pace: 'run' }` |
| `breath: 35` | So many seconds of real silence at the start: nobody is sent, whatever asks for it. For the act after a big moment |
| `enter: 'done'` | Only the end of the act before leads here, not walking in. For acts that share their ground |
| `cars` | Vehicles that stand about in the streets, ready to be driven. The first one near the players |
| `refill` | For acts without an end: cleared streets fill up again out of sight, and calm moments are saved |

**The mission follows the players.** The act ends when `done` is true. One living player who stands in a later act's region, and not in the current one, takes everybody's mission there. So does a later `done` that turns true. Shared ground belongs to the current act. The mission never goes back. No act ends while everybody is on the ground.

**Leaving.** The ground of the mission is every `region`, 40 m around every road in `roads: { river: [[x, z], ...] }`, and wherever a player comes closer to the marker (or did in the last 20 s) or has a companion or a friend on that ground within 25 m. Whoever is elsewhere for 4 s first hears a horn and sees one rider far off. If he has not turned round 10 s later he is hunted, by more riders each time. This goes for quiet acts too. A mission that drives between its places should name its roads.

## Beats

`{ id, when, actions, once?, gap? }`. `when` is called every tick until the beat has run, also in quiet acts, and may write `c.counters`. `once: false` runs it again each time the condition turns true again. `gap` is the number of seconds since any other beat. Beats stop with their act.

Useful in `when` and `done`:

| | |
|---|---|
| `c.near(at, r)`, `c.looks(at, d)`, `c.inside(area)` | A living player close by, looking at it with a clear line, in an area |
| `c.alive('fire')` | Living men of a group, awake or not. Not `c.remaining()`, which leaves out everybody who has not noticed a player |
| `c.seen`, `c.noise`, `c.intensity`, `c.elapsed` | Noticed in this act, loudness now, 0 to 1 how hard pressed, seconds in the act |
| `c.used(prop)`, `c.work(prop)` | Prop used, work done from 0 to 1 |
| `c.vehicle(tag)`, `c.person(id)`, `c.counters` | |

Everything is deterministic: no clocks, no `Math.random`, no variables outside `c.counters`.

## Population

`{ kind, id?, at?, groups?, count?, units?, contingent?, pose?, route?, yaw?, calm? }`. Kinds: patrol, camp, guard, looters, stragglers, prisoners, horses. `at` is a point, an area to be somewhere in, or nothing for anywhere. `count` is per group, or a list for one to four players.

- Write down only what matters to your story. The engine fills the rest, so that nobody walks down an empty street.
- Everybody stands on ground that can be walked to, and out of sight. Only an exact `at` may be in view, and only at load.
- Acts are filled at load, except on ground that an earlier act uses too. That follows when the act begins, one group per tick.
- `perch: true` puts men on a roof or a wall where nobody can walk to, exactly `at` a point, side by side across `yaw`.
- Patrols follow `route` in a circle, or make rounds that like to cross the way between players and beacon.
- Men join the fight when they see a player, are hurt, or a shot falls within 14 m. A shot within 60 m alerts the others. They come one group at a time, the nearest first, while `pressure.limit` has room.
- `{ alert: true }` alerts the whole act like that. `calm` men fight only when hurt, on that alert, or on `{ group: id, pose: 'join' }`.
- **Until they notice somebody they have something to do** ([pastime.ts](pastime.ts)): a camp makes a fire, looters drag a chest, a patrol looks into a parked car or kneels beside one of their own who fell, two quarrel, pilgrims pray. That goes for groups without an `id`. A group with one is yours and stands as you put it: write `pastime: true` if it may. For men you have lined up with `spawn` there is `restless(g, groups, yaw)`, and `perform(g, squad, 'fire')` asks for one thing now. They notice as before, but whoever has his hands full is up to a second and a half later at his weapon.
- `{ group: id, pose: 'flee' }` and later `pose: 'resume'` is how a group reacts and carries on. `join` wakes all of them, however far away. `flee` runs from the nearest player and along walls, and never stops by itself: retire them, or let the act end.
- `problems(game)` from [population.ts](population.ts) lists places nobody can walk to.

## The director

It needs nothing from you. **Build:** three or four men every 15 to 25 s, and every 90 to 150 s a crowd of 14, six more per extra player, announced and mostly from behind. **Peak**, when somebody is hard pressed: it holds for 4 s. **Fade:** nobody is sent until they have fought themselves free. **Rest:** 25 to 45 s, or until they have walked 60 m towards the goal. Specials are heard before they come. Hurt players and those short of ammunition find something on their way. Standing still brings more.

`pressure: { limit, rest, mix }`. `limit` is how many may hunt one player at once (14). It grows by 25 % per living friend. A restart makes them clumsier first and only then fewer. `rest` is a range in seconds. `mix` is a list of groups to draw from. `every` is the pause between small groups in seconds. `mobs: false` and `specials: false` leave out crowds and announced enemies. The menu's difficulty changes `limit` a little (0.85 on easy, 1.1 on hard) and coordination a lot: see [difficulty.ts](difficulty.ts).

**What comes** is chosen by [choice.ts](choice.ts): a group, a goal (`kill`, `hold`, `cut`, `burn`, `door`, `steal`, `free`, `leave`), a direction. None of the three comes twice in three encounters, as far as the act allows. An act with a beacon, a car with a tag and somebody who follows gives it more to choose from. To steer it: `goals: ['burn', 'hold']`, `bands: ['shields', 'vigil']` (ids of `mix` or of `BANDS`), `things: { burn: 'truck', free: 'marshal', hold: 'gate' }` for what a goal is about, and the action `{ encounter: { band: 'shields', goal: 'hold', from: 'gate' } }` for one of your own, now. The design is in [DIRECTOR.md](../../docs/DIRECTOR.md).

**A second side.** `second: { pause: 6, men: 3, every: 9 }` of a mission, or `pressure.second` of one act, which goes before it. Default none. While two men strike at a player or hold his eye, somebody at least 60 degrees beside them shoots, or throws what he has, with 0.9 s of warning. It goes where the player will be if he goes on as before the call: whoever steps aside, stops, turns, takes cover or shoots the man first is not hit. Then at least `pause` seconds nothing of the kind for him. From three players on up to `men` of those who wait in front go round to such a place, every `every` seconds at most, towards him whom nobody covers. Nobody new comes for it. `lean: 3` lets them lean in three times as fast on somebody who loses no health (1.5 s until it begins and 4 s until it is complete, instead of 4 and 13): closer, more of them, with shorter breaks. It fades as fast as ever when he bleeds. `press: 3` lets so many more of those who stand there already come in at once: five press in on four players, which is hardly more than one each. Still never more than two blows at one of them, and none harder. With one or two players nothing changes, unless `from` names a smaller crew than 3. See [second.ts](second.ts).

**A fight that goes on.** `feed: { when, units }` inside `second`, from three players on. Four guns kill a group before it arrives, and then the road is empty. While they fight, the next group leaves when half of those within 24 m are down: up to eight men with four players, or as many as the act has room for, at least three; one of them a hookman or a crossbowman in turn, never a second hookman. They come out of a square nobody sees, 12 to 18 m of the way from the player with the least to do. Crossbows and hooks wait five seconds after they came, and a friend calls out if they come from behind. Six or more, or any group if the team stands within 12 m, come in two halves at least 90 degrees apart. After three groups there are 24 s of rest, and an act has nine at most (`groups`, `rest`, `men`, `most`). Never more men than `pressure.limit`, nobody while a friend lies there, their health is under 45 on average or a boss is within 30 m, nobody after a second restart, in a `breath` or a big moment, and nobody where nothing has happened for ten seconds: it keeps a fight going and never begins one. `when: (c) => c.id === 'yard'` says where. Leave out truces, scenes and places where they sneak. While it holds and fewer than eight are near them, a group a beat sends with `send` comes through such a door as well, except riders, climbers, sappers and engineers.

**What they remember.** `ctx.habit('roof')` is 0 to 1 for the strongest player, and from about 0.5 it is a habit: `roof`, `blast`, `far`, `still`, `run`, `officer`, `wheels`, `indoors`. It is there from the first tick, because everybody brings his two strongest from the mission before at half strength. What the army does about each is in [answers.ts](answers.ts); `answers: false` or a list limits it. Signals: `answer/<habit>/seen` and `over`, `goal/<goal>/work`, `done`, `stopped` and `gone`. `learn: false` in `pressure` notes nothing in an act that asks for one way of playing.

**Breathing.** In `fade` and `rest` the men who live here do not join on sight any more, nobody comes from behind on somebody who is busy, and nobody shoots at whoever is badly hurt. Men sent with `send` or by the director do not stop for shots on their way.

## One player and four

[crew.ts](crew.ts) does this in every act without a word from you:

- **Together.** From three on, the second group wants something at another place. Whoever is over 40 m from everybody for 12 s gets a pack of his own, which everybody hears, at most every 90 s. Whoever has nobody near him while friends fight is the next one they come for. Two at a prop with `work` need 0.6 of the time, four a third; one can always do it alone. A friend's hand brings somebody back with 78 health, gives the helper 12, and nobody falls upon the two for two seconds. Whoever is left lying comes back with 45.
- **Alone.** One group with a plan at a time. Specials half as often, heard a second earlier. A fifth more rest. A friend on the phone, each line once. `phone: false` on the mission where that makes no sense: no phone, or a quiet place.

What only you can do: a job at two places at once, two ways that meet again. Give it a reward, never make it a condition: every goal must be possible alone. `count: [3, 5, 6, 8]` in a population is for one to four players.

### Reasons to help each other

Four building blocks ([blocks.ts](blocks.ts)). You only place them. Each works alone, only slower or with a trick, and nobody is told to help: it is simply better.

**Something heavy.** Whoever holds use pulls it along at 1.6 m/s and can fire a pistol. Two on it make 2.8 m/s, three 3.4. Meanwhile somebody has to cover them. `actions` run when it has arrived.

```ts
{ id: 'generator', at: 'shed', via: 'use', radius: 2, heavy: { to: 'gate', within: 2 }, actions: [{ signal: 'generator/runs' }, { setProp: 'gateLamp', active: true }] }
```

Good for 15 to 30 m with a bend in it. The model has to follow `props[].position`.

**A door, a rope, a valve that somebody holds.** Open while use is held and `lasts` seconds longer (4), enough for the friend to come after. Whoever is alone jams it: after `wedge` seconds of holding in all (8) it stays open and `actions` run. Signals: `<id>/open`, `/shut`, `/wedged`.

```ts
{ id: 'winch', at: 'gatehouse', via: 'use', hold: { open: [{ setProp: 'bars', active: false }], shut: [{ setProp: 'bars', active: true }], lasts: 4, wedge: 8 }, actions: [] }
```

Put the winch where one can see the gate, and something on the other side that is worth being first.

**A post that looks at whoever makes noise.** Crossbows behind something solid. They see and shoot only at whoever fired last, for three and a half seconds, even if his friend is closer. Whoever comes within 4 m from the side breaks it. Alone a bottle, a brick or a telephone turns their heads for a second and a half.

```ts
population: [{ id: 'post', kind: 'guard', at: 'steps', count: [3, 4, 5, 6], units: ['crossbowman', 'pavise', 'crossbowman', 'pavise'], yaw: 0 }],
arrive: [{ band: 'post', plan: 'nest' }],
```

It needs a second way in, at least 60 degrees off their front, and bottles or bricks nearby (`{ reward: 'bottle', at }`).

**One on the truck.** The driver cannot shoot, whoever sits beside him or on the bed can. So put something across the road that opens when it is hit, and that one alone can also open on foot.

```ts
{ id: 'chain', at: [410, -30.2, 88], via: 'shot', radius: 0.7, actions: [{ setProp: 'barrier', active: false }, { signal: 'chain/falls' }] },
{ id: 'pin', at: 'barrier', via: 'use', work: 4, actions: [{ setProp: 'barrier', active: false }] },
```

One switches the other off with `setProp`, so that nothing happens twice. A spear nearly stops a car and costs it 55 health, once: another reason to have somebody who shoots.

`{ send: ['cavalry', 'cavalry'], from: 'gate', horn: true }` calls one group from a direction. It counts towards the limit and waits up to 20 s for room.

## Dying and saving

The engine saves when an act begins and at the start of a rest, never in mid-air. Alone, a player can help himself up once per save. In a crew the dead are back beside a friend after 2 s with 45 health, as long as one still stands. When all are down, everybody restarts after 2 s: on their feet, pursuers out of sight, 9 s of peace, tagged vehicles repaired to 60 %. `sidearm: false`: no pistol out of nowhere for those who go down.

## More tools

- **Empty hands:** `weapons: []`. Guns are `{ reward: 'huntingRifle', at }`.
- **Time:** `clock: 0.6` on the mission lets 0.6 hours pass per minute of play.
- **Places of their own:** `starts`, one per player.
- **Work:** a prop with `work: 20` takes 20 s of holding use, by anybody, with breaks. Switched on again with `setProp`, it starts from nothing.
- **Cars left standing:** `cars: [{ model: 'estate', at, yaw, seed }]` on the mission puts parked cars like those of the town on a road or a bridge. They give way, dent, burn and cover, and draw themselves. With `staged: true` the score draws one, at `f.car(k)`.
- **People:** `{ person: 'lee', to: 'gate', pace: 'run' }` sends somebody any distance by a real way.
- **Your own men:** `{ spawn: { ..., pose: 'sit', wakes: 'hurt' } }` wake together when one is hurt, with `'seen'` also when they notice a player.

**Ranks that stand.** Men with `steady` set for good react to a death beside them without leaving the scene: they flinch, raise shields, close the gap, and fall back for a while where several die in one place. Nothing to call. Where a scene must not move at all, name its groups in the mission: `unmoved: ['company', 'seats*']`.

**Something big strikes.** `shock(host(c), { at, reach: 12, captain: 'group', not: ['life/*'] })` from [shock.ts](shock.ts), once in the tick of the blow: three seconds of confusion among the men around `at`, which is a point on the floor. `captain` is whom somebody pulls down (else the highest rank, else one who sits close to another), `not` are groups that keep to their scene, `still` those that only start and turn, because they sit where a player has to look or walk. Call it again for a second blow, nobody gets a new part then. Mission 3 uses it for the sign.

## Explore

[explore.ts](../../content/missions/explore.ts) makes a mission without an end from an id such as `explore:hill,14.5,fog`: one act with `refill`, `cars`, `clock` and light pressure. A new area is one line there.

## For the client

`snapshot.objective` is `{ id: act id, act: number, goal, target: beacon, progress }`, and null at the end. Show `goal`, never `id`. `player.unarmed` means empty hands, `player.stroll` a quiet scene.

The engine signals `director/<mood>`, `encounter/<band>/<goal>` with its place in `at`, `horn`, and 3 to 3.5 s before somebody arrives `special/horn`, `dogs`, `falcon`, `drum`, `bell`, `fuse` or `mob`. The event of a special has `at`, the place to hear it from.

## Before you hand it over

`npm run lab -- 01` plays your mission with a dozen disobedient players in about a minute. `npm run lab -- curve 01` draws its danger, noise, talk and quiet over the minutes and names the stretches that are too long: more than a minute of nothing, more than three of the same fight. A wrong name, two acts with one id, or a goal of five words throw at load.
