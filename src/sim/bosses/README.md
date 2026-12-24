# The people at the head of the army

`basis.ts` is what they have in common. `archivist.ts`, `rider.ts` and `herald.ts` are three of them, `champion.ts` is a study (see CHAMPION.md),
`ride.ts` is for whoever sits on a horse. Where the ideas come from, with all timings: STUDY.md. Changes elsewhere that would help: `hooks/`.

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
* **After the end** he stays where he is, on his knee or on his way out. Shooting him then is possible and sends `<name>/end/killed`. Remember it if it matters.
* **Do not** also move him yourself, pose him, or give him health.
* **His breastplate is the engine's**, the same as every knight's: a rifle bullet that hits it squarely glances off, from the front and from behind. Head, arms and legs count. If players stand there firing at his chest, tell them.
* **Do not put him on open ground with nothing round him.** See "How long they last".
* **Upstairs** the rider cannot follow. He sends dogs if you gave him a kennel.

## For sound, light and pictures

Everything is a signal `<name>/<what>` in the tick in which it happens. The ones a player must hear or see to have a chance are in **bold**.

* All: **`tell/<blow>`**, `blow/<blow>`, `open/<why>`, `ward` (something stopped the bullet), `hurt`, `wound/1`, `wound/2`, `phase/<name>`, `rule/<rule>`, `end/<how>`, `end/killed`, and for somebody who has just joined or restarted `now/<phase>`, `now/wound/<n>`.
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

What you get for it: no blow sooner than 14 ticks after its tell; a blow with a `rule` hurts nobody until it has been seen once; one wound at a time, whatever hit him;
the same health for one as for four; a wound that shows; giving up; save, restart and late joiner. Everything he remembers goes through `b.get/set/mark/since/put/place`, nothing into a variable.

* **`b.grip(p)`** before anything that takes control away. False means: not now, somebody or something held them less than 20 s ago. That counts for nets and hooks of the army as well.
* **`b.opens(ticks, why)`** whenever he cannot do anything. `ward` does not work then.
* `ward` is for something he visibly carries. From the side and from behind every gun does what it always does.
* `b.go` finds the way, also for 200 m. `b.step` is one straight step and says whether there was room.

## How long they last

`tests/sim/boss-fair.ts`: test players on flat, empty ground, who start near him, walk round to where he does not look, and aim at his legs once they have seen sparks.
Twelve fights each, everything won, nobody went down. Median seconds from the first tick to the end:

| | one | two | three | four |
|---|---|---|---|---|
| Archivist | 7 | 6 | 6 | 6 |
| Rider | 12 | 10 | 9 | 9 |
| Herald | 8 | 4 | 3 | 3 |
| Champion's study | 14 | 8 | 9 | 9 |

So on open ground a good shot sees hardly anything of what the phases ask. That follows from two rules together: guns stay as deadly as they are, and never more health. What protects the fight is the place:
shelves, the dark, the width of a field, a stage that is watched from the front. One wound at a time is the only brake in the code, and it is 40 ticks long.
A guard that turns every bullet until he has made his first move in each phase was tried and taken out again: nothing would have shown why the bullets do not count.

## Tests

`tests/sim/boss-*.test.ts`. `boss-ring.ts` is a flat place with keys instead of teleports, `boss-yard.ts` the same on the real map. If you add a boss, put him into the list `ALL` in
`boss-basis.test.ts`: he is then tried for saving, joining late, one to four people and the size of his memory.
