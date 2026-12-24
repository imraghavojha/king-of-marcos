state: ready
step: mission 11, the wagons on foot: playable and measured. Two things before it are for its author: a bug in guest.ts and `run` (Needs from others)
## Take over
Everything on this branch. New: `content/missions/11-last-mile/wagons.ts`, `src/client/stage/missions/11-wagons.ts`, `src/client/stage/missions/11-wagons-kit.ts`, `tests/missions/wagons-11.test.ts`. How it works and what was studied: NOTES.md, "The wagons".

Lines of mine in files of the author: `index.ts` (the act `wagons`, then `bed` and `ride`, their areas, props, structures, setup; `handed(c)` in the first tick of `gold`), `places.ts` (road `round`, one more single wagon in front of the wall, the wall's five at 1e7 instead of 130 and ten centimetres lower, so that one can climb them everywhere), `wall.ts` (the guards look out and wake by themselves, `wall/up` is gone), `lines.ts` ("Chained double. We walk."), `11.ts` and `last-mile-kit.ts` (three calls). `guest.ts`, `crew.ts`, `bed.ts` and `riders.ts` are untouched.
## Tested
`shape.ts 11`, one player of the lab, with the kinds of play I propose below. "After" is this branch with `build` of 24 December (b6152d50) in it:

| | before (f295c93c), seeds 1 / 2 | after, seeds 1 / 2 / 3 |
|---|---|---|
| length | 16:36 / not through in 20:00 | 15:47 / 7:55 / 14:12, and 3 was helped on twice in `gold` |
| acts | 6 | 8 |
| kinds of play | 2 | 6: driving, rescue, sneaking, sabotage, escaping, holding |
| longest at the wheel | 16:20 / 19:47 | 11:17 / 4:49 / 8:18, all of it in `chase`, `run` and `gold` |
| longest silence | 0:19 | 0:19 |
| big moment | none | none, the author's comes in `run` |

- The tool as it is in the repository does not know `bed` and `ride` and counts 2 kinds.
- **Not reached:** 10 to 14 minutes. The length hangs on `run`: 225 s when it goes well, 603 s with three defeats. And `gold` can take eight minutes when the truck breaks down in it. Both below. On the build before, seed 2 did not get through at all, because of `run`.
- My three acts: the wall 51 to 153 s, getting on 14 to 42 s, her minute 41 s. Two players 13:30, four 10:17, nobody helped on (one game each, on the build before).
- `lab -- 11 --seeds 3`: 33 of 34 games finished, nobody by accident, quiet for 15 s at most, no soldiers inside each other. **Not clean:** one game (trespasser, seed 1) hangs in `run`, on the bug in `guest.ts` below. With the lines there, it finishes.
- `lab -- moments 11`: "no big moment yet", as expected.
- wagons-11.test.ts 23 of 23: each way in, alone and with four, two far apart, somebody left behind on foot, late joiner and leaver, save and restore, she at the wheel. last-mile.test.ts 19 of 19, life-11.test.ts 21 of 21, b-game, things and speakers green.
- Red, and red in `build` without me too: stage.test.ts:301 (one of 44, line 333: 1 instead of 0). Red for other missions: c-signals.test.ts (01, 02, 04, 12, 16). Type errors in tools/lab/arrow.ts (`dive`).
- **Nobody has seen it.** There is no graphics chip here. Everything drawn is only checked by its types and tests.
## Pictures, please
Stills, High, from the eyes of a player: (1) behind the single wagon in front of the wall, looking up the street at the five wagons, the chains and the stakes; (2) from the gardens on the right, crouched, over the tents to the fire; (3) the three men on the beam and the two oxen in their yoke; (4) the pin with its red rag, close; (5) Mrs. Ybarra at the wheel, through the windscreen and from the bed.
Films: (6) the oxen, from the slap until the wagon has come apart, 6 s; (7) the truck through the loose wagon, seen from inside the camp, 6 s; (8) getting on while it rolls, 10 s; (9) from the wrong turn to the brake with a man on the bed, 20 s, the mare beside it.
To look at: do her hands and head sit right in the cab (`wheel()` in 11-wagons.ts), does the ox look like an ox, and do the tents cut into the lawn on the right?
## Needs from others
**The author, `guest.ts`:** line 246, `lines.drives` ("My husband drove worse. Not much."), 26 s after the trunk has opened. The same joke now belongs to the moment she takes the wheel. Please take it out there or give her another sentence. I only keep it quiet from `wagons` on.
**The author, `guest.ts`, a real bug, players can hang on it:** when the truck is wrecked, she gets out beside it, and the wreck or the next car can roll against her. Then every way is shut, she stands there "following" and does not move, and the goal goes back and forth between her and the next car. The lab hung for eight minutes on it (trespasser, seed 1, at the corner of the square). `kerb()` puts her back on the same spot, because she is on the street already. These lines, in front of "She has tried a door that does not open", free her. Tried in a copy: that game then finishes, and so does its neighbour.
```ts
  // A wreck has rolled against her and every way is shut. A second later she is out on the side where you are.
  const { world } = g, shut = (x: number, y: number, z: number) => world.blocked(x, y + 0.05, z, 0.3, 1.6);
  counters['her/shut'] = shut(...p.position) ? (counters['her/shut'] ?? 0) + 1 : 0;
  if (counters['her/shut'] > 30) {
    const [x, y, z] = p.position, to = c.players.find((q) => q.health > 0)?.position ?? p.position, out: Vec3[] = [];
    for (const r of [1.2, 2, 3, 4.5]) for (let k = 0; k < 12 && !out.length; k++) {
      const a = Math.atan2(to[0] - x, to[2] - z) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.52, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, Y = world.groundHeight(X, Z, y + 1);
      if (Math.abs(Y - y) < 1 && !shut(X, Y, Z)) out.push([X, Y, Z]);
    }
    if (out[0]) p.position = out[0];
    counters['her/shut'] = 0;
  }
```
**The author, `index.ts`, act `run`, the most important one:** the lab's player never drives through `run`. In all three games they get to the wall only because they go down: the engine then sets everybody on the ground of its `region`, and that is `before`, at the wall. Mrs. Ybarra stays behind in the street. If they are set down within 34 m, `run` is over, and my act picks her up. If it is 35 m, as in seed 2, they have to walk back half a kilometre for her, with riders after them, and the game hangs. Two things tried in a copy, neither of them is in:
- `c.near('before', 50)` instead of 34 in `done`: `run` ended in all three games, after 188, 348 and 310 s. One number, and I recommend it for now. (Seed 2 then hung in `gold`, see Lab.)
- ground along the street in `region` as well: worse. Two of three games were not through in 20 minutes. So the street itself is too hard for one alone on foot. That is the real thing to look at, together with your big moment.
**`crew.ts`, `bed.ts`, `riders.ts`:** nothing.
**`tools/lab/shape.ts`, KINDS['11-last-mile']:** `load -, chase driving, run driving+rescue, wagons sneaking+sabotage, bed escaping, ride holding, gold driving, porch -`.
**`src/client/vehicles/specs.ts`:** with four on the truck and her at the wheel there are five. The fifth is drawn on the same place as the fourth. A place `bedBack` in the middle of the tailgate would do.
**Lab:** when the truck breaks down in `gold`, its people stand beside the next car and shoot for minutes, as long as riders come. The goal points to the car and "drive" is offered. I broke the truck on purpose, seeds 1 to 3, and that is what happened in two of them. The eight minutes of seed 3 are probably the same; that very game I have not traced. Its people also never shoot from the bed, so `ride` is only measured as a ride. How hard the riders are there a person has to say.
**Voices:** thirteen new lines, `says` in `wagons.ts`, and "Chained double. We walk." **Sounds:** the rows from `wall/aims` to `hers/yours` in section 11 of SIGNALS.md.
## Open
Two men of the group `street` were once seen inside each other in `chase` (pacifist, seed 3), not in the last run. Not mine.
The wagon the oxen pull away is only drawn. Nobody can be hit by it. It is planks after two seconds, so there is nothing one could walk through.
