# Groups with an idea

Section 2 of [GAMEPLAY.md](../../docs/GAMEPLAY.md). The base is [bands.ts](bands.ts), owned with the rest of the soldiers. **Each idea is one file of its own, `src/sim/groups/<name>.ts`,** that calls `registerPlan()`, plus one import line in `src/sim/groups/index.ts`. A plan never edits army.ts, squad.ts or front.ts. If it needs something the base cannot do, ask for it. What the director wants from each band is in [DIRECTOR.md](../../docs/DIRECTOR.md), section 4. The smallest complete example is at the top of [bands.test.ts](../../tests/sim/bands.test.ts).

| Part of a plan | |
|---|---|
| `roles` | In order of importance: `{ id, units, least, most }`. Everybody gets the first role that still wants him. Under `least` the band cannot form, and breaks if it falls below later. Men without a role stay ordinary |
| `begin(c)` | Returns the plan's state: plain numbers, strings and arrays only, because it is saved with checkpoints. No variables of the file's own, no `Math.random` |
| `think(c, state)` | Every fifth tick. Moves the plan on and changes phases with `c.enter('volley')` |
| `place(c, i, state, out)` | Where this man goes: `out.x`, `z`, `pace`, and if wanted `yaw` and `anim`. Return false and he does what he would do without a band |
| `strikes(c, i, state)` | May he begin a blow or a shot now? |
| `notices(c, state, at)` | A bottle, a brick or a telephone, in the moment it makes a noise. Explosions come through `hears` |
| `aims(c, state)` | The id of the player they all mean, however close another one is. Left out: everybody means whoever is closest to him |
| `broken(c, state)` | Is the idea lost? This is the weak point of GAMEPLAY.md: the drum is silent, the horse is down, the rope is cut |
| `after` | `waver` (default, as if an officer had fallen), `run`, or `hold` |

`c` is the band as it is now: `c.men`, `c.in('shield')`, `c.is(i, 'shield')`, `c.player`, `c.far(i)`, `c.centre()`, `c.phase`, `c.age` in ticks, `c.goal`, `c.about()`, `c.g`. A place is only arithmetic: [rank.ts](rank.ts) finds the way there, round whatever stands between. `c.cannot(i)` says that there is none: go on without him, or wait. `c.spoils(i, n)` says whether this man gets it wrong on occasion `n`, more often on easy: let him leave early, take the wrong side, drop it.

**Who may attack.** A plan can only forbid. Everything for the player's protection stays with the base and holds for bands too: men striking at once, 45 damage in any second, length of warnings, one marksman at a time. `c.send(i)` lets a man go in and fight on his own, up to the limit for one player, and says false when there are enough. `c.call(i)` brings him back. For a volley give the marksmen a phase of their own of about two seconds.

**Control.** Net, hook, dogs, lamp and grabs go through [control.ts](control.ts): one at a time, 20 s apart, never while somebody strikes, and nobody strikes while it lasts. Two nets in a mission. A plan must work when its hook or its dogs are refused, so give those men something else to do.

**How it is announced.** A band forms when most of its men are awake and within 60 m, and does not strike for two seconds after that. Forming, every `c.enter()` and breaking send the event `mission` with the phase `band/<plan>/<phase>` and the place in `at`. Sound and looks hang on these. A phase that is dangerous needs its own name, a shape one can read from 40 m, and at least 0.4 s (one second for a volley or a charge) before the first blow.

**What the base does by itself.** A man whom the player has reached (6.5 m) defends himself like anybody. Out of sight of the player he takes the ordinary way towards him, `place` counts only in sight. Fear, stagger, fire, falling floors and the death of an officer come before any plan.

**Bringing one in.** `{ send: [...], from, plan: 'shields' }`, `{ band: 'group', plan: 'shields', goal: 'hold', about: { car: 'truck' } }` for men who are there already, or `plan` in one of the director's encounters. Orders for any group, in a band or not: `{ orders: 'group', apart: true, lookUp: 2 }`.

**Done means:** a test with a plan that works and one for every way to break it, the same after a checkpoint, `tests/sim/tick-cost.ts` under 1.5 ms at the 95th percentile, one player alone can beat it in two ways, and a film in which one sees the idea without being told.
