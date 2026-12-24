# Gladiator: plan

December 31, about 23:40 to 00:03. One evening in one building. The building is worse off every ten minutes.

## The bowl

Local metres of the stadium model: x across the field, z towards the south end, midfield at (0, 27).
`bowl(x, z, y)` in places.ts turns them into world metres.

```
                         z -77  NORTH GATE (arcade) ---- way out B
                 -72 ___________________________________________ +72
                    |        north stand, goalpost z -29         |
        LANTERN     |  tower comes in here (31,-27)              |  mast (73,-15)
   -40  z -12 ......|............................................|...... east tunnel A  z -6
        GUILD  z 0  |   valve (34,-4)                            |       BREAKER (65,-8)
  west tunnel z 7   |                 30-yard line  z 8.7        |
        BOAR   z 13 |                                            |  aisle z 20 -> firing box (70,20,+13)
   ROYAL BOX  z 27  |   lists x 0       MIDFIELD                 |  CELL (65,14)
        ORSOLA z 39 |                         rockets (26,37)    |  far cell (65,32)
        PILGRIM 52  |                                            |...... east tunnel B  z 46  <- entrance
  west tunnel z 59  |   sleds, pickup, cart (22..30, 60..72)     |
        PILGRIM 65  |        horse line (26,66)                  |  mast (73,68)
                    |____________goalpost z +83__________________|
                              SOUTH TUNNEL x 0, z 87..141 ---- way out A
```

West is the full stand and the king. The player comes out of the east side, so the first thing in the light is the whole of it.

**The ring.** Nobody fights on the whole pitch. In front of the king the army has built its own ground out of what it had: an oval of hurdles, wagons, bales and stadium fences, centre (12, 31), 40 by 50 m, with a gate on each side. Outside it are the tents, pens, fires and drums. `camp.ts` has all of it.

**The watch tower** stands at (-30, 40), 14 m high, between the ring and the west stand. From its deck the south-west mast (-73, 68), the rows it comes down over and the king's box are in one picture.

**Routes from the cells to the field:** tunnel B (escorted), tunnel A (past the breaker), up the east aisle and down over the seats, round the outside and in by the south tunnel or a west tunnel.
**Routes out:** south tunnel, both east tunnels, both west tunnels, and any hole the evening has made. The north gate is behind the north stand. It leads outside, never to the grass.

**Sight lines.** From tunnel B the royal box is 85 m away, dead ahead and a little right. From midfield both goalposts, both boards and all four masts are in view. The stands hide the breaker, the cells and the firing box from everybody on the field, which is why two people below are worth more than two more on the grass.

## Four acts

Acts are places. Where the players are decides which one is running.

| Act | Ground | Goal | Done when |
|---|---|---|---|
| Below | under the east stand | the light at the end of tunnel B | somebody stands on the field |
| The bowl | field and seats | the king | the evening has broken |
| The tower | the ladder and the deck | up | they are back at the cells, on their feet |
| Out | tunnels, gates, outside | whichever way out is nearest | somebody is outside and the prisoners are moving |

### Below, about 2 minutes, quiet
Feet above. Dust falls from the seats in time with them, light comes through in bars. Eight people and an old hand who has done this before. Hands are tied; a torn partition cuts the rope, or the marshals cut it at the tunnel mouth. The awl from mission 3 is still in the sleeve. After a while the herald calls and the gate opens. Nobody has to wait for him: the back door is wood.

### The bowl, 6 to 10 minutes
A round is a kind of fight, not a wave. It ends when its *thing* is over, by any means.

| Round | What it is | What else ends it | What breaks |
|---|---|---|---|
| Hands | three frightened levies, two penitents, a duelist who asks properly | winning the crowd, walking off | nothing yet |
| Riders | they circle and hurt nobody there. A horn, a lane of torches, 2.3 s, then one of them rides it. In the last wave two at once | a cart, stakes or a pad in the lane; the pickup; sprinklers; or reach him while he is stopping the horse | lists, pavilions, a goalpost |
| The tower | rolls through the north gate to its place at (13, 17.5) and stays there, with crew and bows | cutting its two lashings (3.5 s each), ramming, rockets, propane, or enough blows against its wall | whatever it falls on. It lies there for the rest of the evening, and horses fall over it |
| The Champion | mounted, then on foot. He stops when he is beaten and waits for the king's hand | leave him alone and he lives | the king's evening |

**The crowd** is five contingents in seven blocks. Each has its own liking for you, kept in counters.
Pilgrims like whoever is losing. The Boar has money on it. Orsola minds about horses. The Guild likes a thing to fall down. The Lantern Brothers do not make a sound, and stand up when they approve.
They boo idleness, throw bread, then bottles, then weapons. A block that is won stands. When three are won they take their own marshals by the belt and pull them down between the seats, and that begins the break-out.

### The break-out, whenever
Anything here starts it, in any order, at any minute. Rounds not yet fought are not cancelled: their men are at the doors.

| Cause | Where | What the bowl does |
|---|---|---|
| breaker | below, z -8 | lights out, Lantern Brothers walk in |
| firing box | top of the east aisle | the midnight show goes up early and low |
| the king's box | royal stairs, or a rocket near it | he gets up and goes; a very quiet crowd |
| prisoners let out | either cell | they come up tunnel B behind you |
| crowd won | anywhere | marshals go under |
| the Champion | field | countdown, midnight |

An early break is the most dangerous version of the evening: every fight that has not been fought comes at once, and the fire takes 105 s to reach the tower instead of 5.

### The tower and the mast, about 50 seconds
The one thing nobody can miss. The engine runs its steps (`Act.big`, src/sim/big.ts): it waits for the crew and for somebody who looks, and brings in whoever is missing. `moment.ts` has the steps and everything that is special here; `BEAT` has the clock of what moves.

1. The ring burns, a prisoner shouts from the ladder, everybody goes up. Friends who are late are pulled up after 7 s.
2. Midnight. The salvo goes up behind the stand, and one of them goes into the foot of the mast.
3. The mast turns about itself as it falls, so its light swings over the deck. It comes down **across** the picture, over the rows.
4. It bounces, rolls down the seats and takes the legs of the tower.
5. The tower goes over towards the stand with everybody on it.
6. Thousands run down the rows, over the grass and through the tunnel, and take the players with them.
7. They are run over. When they open their eyes they are lying a few steps inside the tunnel, it is quiet, and the ring burns in front of them. For five seconds nobody gets up.

The view aims beside the mast and not at it, because the player's back covers whatever the player looks at. On the stand side the deck has a rail, not boards. Nobody dies in here.

### Out, two to three minutes
It is won by getting people out, not by crossing a line: seven of the ten who were locked up have to be outside or close behind you, and not before 80 s after midnight. They follow whoever comes for them.
Smoke, one bank of lights left, thousands going the same way as you. Riders who no longer have orders. Out through the south tunnel, the north gate, or the hole.

## A bad player
- **Will not fight.** The levies come anyway, but nobody mobs somebody who has been down twice. The Champion rides at them twice and then refuses. After 15 s the blocks boo, after 30 s bottles, and favour drains. Nothing waits for him.
- **Climbs the west stand at once.** That block gets out of his way, its marshals do not. The top of the stairs is the king's box.
- **Goes to the king.** Twenty seconds, once: held by both arms, one question, and back in the ring (`king.ts`). An arrow at him ends it as before: he leaves, and from round three on that breaks the evening.
- **Hides in the tunnel.** Dogs, every 25 s, from the end he came from.
- **Leaves.** Riders and dogs, more every time. Once down among them, he is dropped at the tunnel mouth and the evening goes on. Getting away alone never wins it.
- **Dies.** Alone, they stand back and let him get up. In a party somebody from the front row pulls one of them up before the two seconds are over. A restart begins with at least 80 health and a moment to look.
- **Dies again and again after midnight.** After the third time the men who did it have seen enough and go home. Others still come.

## Co-op
Nobody is locked anywhere. Hands can be untied below while others are on the field, and the breaker, the far cell and the firing box are all below or behind the stand. Counts follow the engine's scaling.
