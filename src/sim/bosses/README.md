# The people at the head of the army

`basis.ts` is what they have in common. `archivist.ts`, `rider.ts` and `herald.ts` are three of them, `champion.ts` is a study (see CHAMPION.md),
`ride.ts` is for whoever sits on a horse, `works.ts` for the timber and the riders round the captain, `escort.ts` for whoever stands round the Herald, `quiet.ts` for the director. Where the ideas come from, with all timings: STUDY.md. Changes elsewhere that would help: `hooks/`.

## For a mission

Call him once in every tick of the act he belongs to. He comes by himself the first time, or takes over the boss of that name if your setup has already put him there.

```ts
import { archivist } from '../../../src/sim/bosses/archivist.ts';
import { ended, strikes } from '../../../src/sim/bosses/basis.ts';

beats: [{ id: 'boss', when: (c) => { archivist(c, LIBRARY); return false; }, actions: [] }],
done: (c) => ended(c, 'archivist') !== null,     // 'dead' | 'yields' | 'talks' | 'leaves'
```

| | You give | Ends besides `dead` |
|---|---|---|
| `archivist(c, Library)` | floor height, his round, where the book falls, his desk; if wanted **nooks and lamps**, where it is stone instead of carpet, when the lesson may begin, and who with eyes tells him where somebody is | `talks` |
| `rider(c, Country)` | where he waits, the field, the way through the house **measured for a horse (2.4 m high)**, what counts as inside; if wanted **pens and company**, kennel, frights of your own, tag of the horse | `yields` |
| `herald(c, Stage)` | desk, marks, one empty mark, wings, radius, door; if wanted the id of a prop that carries the light | `leaves`, `yields` |

Examples with real places: `content/missions/yard/bosses.ts`. Mission 8 uses the Herald in its `fight.ts`. Wired into 12 and 15 and tried: `hooks/`.

* **Your own machines.** When something of yours has come down on him, `strikes(c, 'herald')`. One wound, whatever he holds in front of him.
* **Keep calling him as long as he is there**, in later acts too. In `acts`, whoever walks into the ground of the next act ends this one, beaten or not, unless the next act says `enter: 'done'`. Once nobody calls him any more, a wounded boss walks off like a patrol, straight ahead and for ever. To let him begin in one act only: `if (c.id === 'field' || phaseOf(c, 'rider') >= 0) rider(c, COUNTRY)`.
* **After the end** he stays where he is, on his knee or on his way out. Shooting him then is possible and sends `<name>/end/killed`. Remember it if it matters.
* **The director waits.** While somebody within 70 m fights him, the director sends nobody of his own and has no ideas for those who are there, and for 8 s after the end. Your own `send` and `encounter` come all the same, and so do whoever has been announced already and whoever a horn calls that is blown to its end. Nothing to switch on or off.
* **An escort** is a band, plan `escort`: `escort: true` in the Herald's `Stage`, or `escort(b)` in a boss of your own, on foot. Porters with tall shields stand between him and the nearest player, two for one player, up to four for four, and spearmen at the sides. The wall never strikes. It turns to one player only, slower than one walks round it, is shaken for 2.5 s whenever he is hurt, and goes to pieces with a grenade or a car. Signals `band/escort/form|guard|shaken|broken`.
* **Do not** also move him yourself, pose him, or give him health.
* **His breastplate and helmet are the engine's** (`armour.ts`): a rifle bullet that hits the breastplate squarely glances off, from the front and from behind. Arms, legs and hips count, and after the first wound the helmet is gone and his head counts too.
* **Do not put him on open ground with nothing round him.** See the next chapter and "How long they last".
* **Upstairs** the rider cannot follow. He sends dogs if you gave him a kennel.

## The place

Nobody gets more health, and no rule turns a bullet away. What makes a fight last is what stands there, and a player can see it, use it and take it away.

**The Archivist, among shelves.** `nooks`: six to ten places between the shelves with a way out on two sides. When a bullet hurts him he goes, without a sound, to the one that nobody can see and that is furthest from everybody,
says `gone`, and has to be found again: by the chain, by the tap a few seconds later, by the lamps. `lamps`: `[{ id, at }]`, props of the mission; once he is hurt, each one he passes goes out, so the dark shows where he has been. On the way he carries his book on
his back, so then it is his chest that is open. The shelves stop bullets until they break; his own staff breaks them in two blows, so every blow that misses makes the room more open for both. In the last phase he lays the book down and nothing protects him any more.

**The captain, on a field.** `pens`: four racks of lances with timber round them, 20 to 50 m apart. Put the same list into `structures: PENS.map(planks)`. A lance breaks in every ride and the next one is fetched from a pen, so the captain is out of sight between the rides. A wound is bound there too.
What a player can do about it: walk in at the side (the captain is driven on to another pen, twice, and then turns and fights), burn it (the horse shies at flames, the timber burns down), or shoot a hole (five rifle bullets a plank).
`company: true`: one to four riders at the captain's side, as many as there are players, who put themselves between captain and gun and strike nobody. While a wound is bound they are sent at the players and are ordinary cavalry, so there is something to do meanwhile. Against somebody who is alone the one rider stays a guard.

Both are optional. Without them everything is as it was before.

## For sound, light and pictures

Everything is a signal `<name>/<what>` in the tick in which it happens. The ones a player must hear or see to have a chance are in **bold**.

* All: **`first/<attack>`** (together with the first `tell/<attack>`: the same sign, larger, for longer), **`tell/<blow>`**, `blow/<blow>`, `open/<why>`, `ward` (something stopped the bullet), `hurt`, `wound/1`, `wound/2`, `phase/<name>`, `rule/<rule>`, `end/<how>`, `end/killed`, and for somebody who has just joined or restarted `now/<phase>`, `now/wound/<n>`.
* Archivist: **`chain`** (first phase only: its silence is the second), **`book`**, **`hears/thing`**, **`hears/somebody`**, **`raises`**, **`tap`**, `deaf`, `fooled`, `misses`, **`asks`**, `answers`, `flinches`. In his place: `slings` (book on his back, he runs), `gone` (he has reached a nook), `dark` (a lamp went out), `shelf` (his staff has hit one), **`lays`** (the book lies on the desk).
* Rider: **`tell/pass`**, **`line`** (from here on it does not follow you), `pass`, `struck`, **`rears`**, `thrown`, `falcon`, `falcon/shot`, `dogs`, `comes`, `inside`, **`hooves`**, `outside`, **`whistle`**, `ignored`, `mounts`, **`tell/cut`**. In the captain's place: `broken` (the lance), `fetches`, `rack`, `lance` (a new one), **`slings`** (shield on the back, riding away), `bound`, **`sends`** (the riders come), `flushed` (found in a pen), `left` (the riders are gone).
* Herald: **`writes/light`**, **`writes/army`**, **`writes/duel`**, `scene/…`, **`light/still`**, `light/his`, `weight`, `true/falls|bows|gift|sky`, `house/applause`, **`house/yawns`** (seen that already), **`knows/left|right`**, `pages`, `gone`.

## For another boss, the Quartermaster for one

```ts
const def = { name: 'quartermaster', boss: 'quartermaster', phases: ['a', 'b'], blows: [{ id: 'ladle', tell: 18, shape: 'arc', reach: 2.6, damage: 30, rest: 40, rule: 'ladle' }], spawn: { at } };
export function quartermaster(c, kitchen) {
  const b = body(c, def);                       // first, every tick. null: not here, or dead
  if (!b) return;
  if (b.end) return b.act('kneel');
  if (b.changing) { /* he has been hurt: away from there */ if (b.since('hurtAt') === CHANGE - 1) b.enter(1); return; }
  if (b.blow() || b.open) return;               // a blow, or the rest after it
  const p = b.pick(40);                         // not the same one three times, nobody who has only just joined
  if (p && b.go(p.position, 3.5, 2)) b.strike('ladle', p.position, p);
}
```

**The first time belongs to the player.** Every attack comes slower at first (1.8 times the warning, never under 40 ticks), with `first/<id>` as a larger sign and both arms thrown up, it leaves whoever it meets at least 25 health, and for 90 ticks
afterwards he begins nothing. Whoever was not there to see it, or joins later, is spared once as well. Blows get this by themselves. For an attack of your own that is not a blow: `b.slow(id, ticks)` for the warning (ask once, keep the answer), `b.announce(id)` when it begins, `b.hurts(id, p, damage, from)`
instead of `hurt`, `b.shown(id)` when it is over, and nothing new while `b.respite`.

What you get for it: no blow sooner than 14 ticks after its tell; a blow with a `rule` hurts nobody until it has been seen once; one wound at a time, whatever hit him;
the same health for one as for four; a wound that shows; giving up; save, restart and late joiner. Everything he remembers goes through `b.get/set/mark/since/put/place`, nothing into a variable.

* **Control** goes through `../control.ts`, for bosses and soldiers together: one thing at a time, 20 s apart. A blow with `push` does it by itself: it always wounds, and throws only
  when that is allowed. For a grab, a pull or a lamp of your own: `b.free(p)` may he, `b.grip(p, ticks)` he begins, `b.takes(p)` it happens (false: not now, so do nothing).
  `b.strike()` says false while somebody has the player in a net or on a hook. While he raises his arm (`b.aims(p)` for your own things) nobody else may seize that player.
* **`b.warned(ticks)`** for every warning: longer on easy, shorter on hard, by the same factors as for the army, and never under 14 ticks.
* **The way counts** (`way.ts`, `GAIT.md`): with the new way of moving every blow with a `reach` is announced longer, and he is open longer after it, by what the player needs more for that way. Nothing to do for a blow. For something of your own: `b.warned(ticks, metres)` or `b.slow(id, ticks, metres)`, where `metres` is the way out of it. Measure it with `tests/sim/boss-dodge.ts` and `boss-react.ts`: add it to `ATTACKS`.
* **`b.opens(ticks, why)`** whenever he cannot do anything. `ward` does not work then.
* `ward` is for something he visibly carries. From the side and from behind every gun does what it always does.
* `b.go` finds the way, also for 200 m. `b.step` is one straight step and says whether there was room.

## How long they last

`tests/sim/boss-fair.ts`: test players fight them, on empty ground or in the yard on the real map. `good` ones miss next to nothing. `plain` ones see late, aim 3 cm off for every metre, shoot at his shield now and then and miss every seventh warning. `poor` ones are worse at all of it.
They only shoot at what they can see, look for him where they last saw or heard him, and use none of the clever ways. Regular, seconds from his first lesson to the end, the middle one of 8 to 12 fights:

| | one | two | three | four |
|---|---|---|---|---|
| **Archivist among his shelves**, plain | 82 | 84 | 85 | 87 |
| the same, poor / good | 111 / 43 | | | 68 / 27 |
| the same room without nooks and lamps, plain | 18 | 11 | 11 | 13 |
| **Captain with pens and riders**, plain | 66 | 65 | 62 | 60 |
| the same, poor / good | 76 / 57 | | | 71 / 53 |
| the same field without them, plain | 31 | 22 | 18 | 19 |

Easy and hard, plain, one / four: Archivist 79/73 and 83/87, captain 78/63 and 73/57. Half of the plain fights with the Archivist are between 50 and 130 s, with the captain between 64 and 97 s alone and 55 and 70 s with friends.
Nobody or next to nobody goes down, except whoever is poor and alone against the captain: 4 of 12 lost, and 3 of 12 on the same field without pens and riders; plain and alone on hard it is 2 of 8. 3 of 96 fights with the Archivist ran out of the 240 s, because a test player did not find him.
The Archivist hardly hurts anybody (0 to 5 health a fight): test players creep. That says nothing about people who run.

The others, on empty ground, good players of an older kind, not measured again: Herald 7/4/3/3, with an escort 12/6/5/4, the Champion's study 14/13/10/10. The Herald has no such place yet: his stage has scenery that could do it.

What was learnt on the way: **distance is what counts.** A nook that is merely out of sight is found in seconds; the one furthest from everybody makes the same fight twice as long. And one wall is nothing against four people, they stand on both sides of it.
A guard that turns every bullet until he has made his first move in each phase was tried and taken out again: nothing would have shown why the bullets do not count.

## Tests

`tests/sim/boss-*.test.ts`. `boss-ring.ts` is a flat place with keys instead of teleports, `boss-yard.ts` the same on the real map. If you add a boss, put him into the list `ALL` in
`boss-basis.test.ts`: he is then tried for saving, joining late, one to four people and the size of his memory.
