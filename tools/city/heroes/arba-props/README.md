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

## Things in the open, for one mission

A folder `arba-<name>` with nothing but a `props.live.json` is enough. Without `panels`, `origin` and `rooms` it belongs to no building and is judged by distance alone:

```json
{ "slug": "arba-run", "shows": { "run": "run/dressed" }, "props": [["shopping_cart", 3580.1, -32.6, -350.2, 1.2, 0, 0, 1, 0, null, "lane 1", 0, "run"]] }
```

A row is name, x, y, z, turn, rx, ry (radians), scale, tone (0 or three factors), panel, cell, depth, set. One cell and depth is one draw, so give a stretch of about 15 m one cell. A set named in `shows` appears once the mission has given that signal. After adding a kind of piece run `build.sh pack`.
