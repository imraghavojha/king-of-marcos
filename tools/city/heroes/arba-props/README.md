# The small and soft things of Arba

About 290 pieces for homes, corridors and yards: CC0 scans from [Poly Haven](https://polyhaven.com/license) cut to two levels of detail, and our own models with simulated cloth. All printed matter is drawn by `cards.py`; every product, band and notice is invented.

| File | What it does |
|---|---|
| `models.txt`, `textures.txt`, `fetch.py` | Which scans to use, and their download into `refs/`, which is not published |
| `scans.json`, `scan.py` | Which part of a scan to keep, and the cut to near and far detail |
| `kit.py`, `soft.py`, `hard.py`, `yard.py`, `made.py` | Our own pieces. A piece has its back at y = 0, faces +y and stands on z = 0 |
| `cards.py` | Labels, posters, notices, screens |
| `pack.py` | Everything that is placed somewhere → `library.bin`, `library.json`, `colour.bin`, `surface.bin` |
| `client.mjs` | Draws them: one merged mesh per room and depth |
| `look.py` | A contact sheet without the game |

```sh
python3 tools/city/heroes/arba-props/fetch.py            # once
tools/city/heroes/arba-props/build.sh scan made          # under a minute; unchanged pieces are kept
tools/city/heroes/arba/try.sh                            # models, library and a private copy of the game, about 20 s
```

## Placing something

`arba/dress.py`, from a block's model:

```python
d = Dress(b, "my room", floor=2).room()
desk = d.put("desk_oak", x, y, turn, solid=(1.25, 0.64, 0.75))   # solid makes a breakable panel; loose=True only a collision box
desk.add("mug", 0.3, 0.2, 0.745, tint="#b0463c", depth="small")  # right, forward and up from the desk
d.wall("poster_space", x, y, turn, 1.3)
```

`depth` decides who sees it: `big` furniture from far and on every tier, `home` closer by, `small` only next to it and never on Low. What stands on a panel or hangs from it goes when the panel breaks.
`Dress(..., set="after")` puts pieces into a set, which `props.show("after", true)` switches.

Indoor walls get a smooth coat of paint (`dress.paint`), because the shared plaster texture is made for old houses.
