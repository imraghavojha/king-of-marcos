# The people at the head of the army

`basis.ts` is what they have in common. `archivist.ts`, `rider.ts` and `herald.ts` are three of them, `champion.ts` is a study (see CHAMPION.md),
`ride.ts` is for whoever sits on a horse, `escort.ts` for whoever stands round him, `quiet.ts` for the director. Where the ideas come from, with all timings: STUDY.md. Changes elsewhere that would help: `hooks/`.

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
| `archivist(c, Library)` | floor height, his round, where the book falls, his desk; if wanted where it is stone instead of carpet, and when the lesson may begin | `talks` |
| `rider(c, Country)` | where he waits, the field, the way through the house **measured for a horse (2.4 m high)**, what counts as inside; if wanted kennel, frights of your own, tag of the horse | `yields` |
| `herald(c, Stage)` | desk, marks, one empty mark, wings, radius, door; if wanted the id of a prop that carries the light | `leaves`, `yields` |

Examples with real places: `content/missions/yard/bosses.ts`. Wired into missions 12, 15 and 8 and tried: `hooks/`.

* **Your own machines.** When something of yours has come down on him, `strikes(c, 'herald')`. One wound, whatever he holds in front of him.
* **Keep calling him as long as he is there**, in later acts too. In `acts`, whoever walks into the ground of the next act ends this one, beaten or not, unless the next act says `enter: 'done'`. Once nobody calls him any more, a wounded boss walks off like a patrol, straight ahead and for ever. To let him begin in one act only: `if (c.id === 'field' || phaseOf(c, 'rider') >= 0) rider(c, COUNTRY)`.
* **After the end** he stays where he is, on his knee or on his way out. Shooting him then is possible and sends `<name>/end/killed`. Remember it if it matters.
* **The director waits.** While somebody within 70 m fights him, the director sends nobody of his own and has no ideas for those who are there, and for 8 s after the end. Your own `send` and `encounter` come all the same, and so do whoever has been announced already and whoever a horn calls that is blown to its end. Nothing to switch on or off.
* **An escort** is a band, plan `escort`: `escort: true` in the Herald's `Stage`, or `escort(b)` in a boss of your own, on foot. Porters with tall shields stand between him and the nearest player, two for one player, up to four for four, and spearmen at the sides. The wall never strikes. It turns to one player only, slower than one walks round it, is shaken for 2.5 s whenever he is hurt, and goes to pieces with a grenade or a car. Signals `band/escort/form|guard|shaken|broken`.
* **Do not** also move him yourself, pose him, or give him health.
* **His breastplate and helmet are the engine's** (`armour.ts`): a rifle bullet that hits the breastplate squarely glances off, from the front and from behind. Arms, legs and hips count, and after the first wound the helmet is gone and his head counts too.
* **Do not put him on open ground with nothing round him.** See "How long they last".
* **Upstairs** the rider cannot follow. He sends dogs if you gave him a kennel.

## For sound, light and pictures

Everything is a signal `<name>/<what>` in the tick in which it happens. The ones a player must hear or see to have a chance are in **bold**.

* All: **`first/<attack>`** (together with the first `tell/<attack>`: the same sign, larger, for longer), **`tell/<blow>`**, `blow/<blow>`, `open/<why>`, `ward` (something stopped the bullet), `hurt`, `wound/1`, `wound/2`, `phase/<name>`, `rule/<rule>`, `end/<how>`, `end/killed`, and for somebody who has just joined or restarted `now/<phase>`, `now/wound/<n>`.
* Archivist: **`chain`** (first phase only: its silence is the second), **`book`**, **`hears/thing`**, **`hears/somebody`**, **`raises`**, **`tap`**, `deaf`, `fooled`, `misses`, **`asks`**, `answers`, `flinches`.
* Rider: **`tell/pass`**, **`line`** (from here on it does not follow you), `pass`, `struck`, **`rears`**, `thrown`, `falcon`, `falcon/shot`, `dogs`, `comes`, `inside`, **`hooves`**, `outside`, **`whistle`**, `ignored`, `mounts`, **`tell/cut`**.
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
* **`b.opens(ticks, why)`** whenever he cannot do anything. `ward` does not work then.
* `ward` is for something he visibly carries. From the side and from behind every gun does what it always does.
* `b.go` finds the way, also for 200 m. `b.step` is one straight step and says whether there was room.

## How long they last

`tests/sim/boss-fair.ts`: test players on flat, empty ground, who start near him, walk round to where he does not look, and aim at his legs once they have seen sparks.
Regular, six fights each, twelve with the escort. Everything won, nobody went down. Median seconds from the first tick to the end:

| | one | two | three | four |
|---|---|---|---|---|
| Archivist | 7 | 7 | 6 | 6 |
| Rider | 12 | 10 | 9 | 9 |
| Herald | 7 | 4 | 3 | 3 |
| Herald with an escort | 12 | 6 | 5 | 4 |
| Champion's study | 14 | 13 | 10 | 10 |

The escort is what players can see that stops bullets. It helps against one. Two or more simply stand on different sides of him, and then it makes no difference worth the name.
So on open ground a good shot sees hardly anything of what the phases ask. That follows from two rules together: guns stay as deadly as they are, and never more health. What protects the fight is the place:
shelves, the dark, the width of a field, a stage that is watched from the front. One wound at a time is the only brake in the code, and it is 40 ticks long.
A guard that turns every bullet until he has made his first move in each phase was tried and taken out again: nothing would have shown why the bullets do not count.

## Tests

`tests/sim/boss-*.test.ts`. `boss-ring.ts` is a flat place with keys instead of teleports, `boss-yard.ts` the same on the real map. If you add a boss, put him into the list `ALL` in
`boss-basis.test.ts`: he is then tried for saving, joining late, one to four people and the size of his memory.
