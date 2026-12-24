# What players put on

One garment fits all four players. `build.sh` sews, packs and measures; it needs no network and gives the same result every time.

| Garment | Mission | Seen from behind at 20 m |
| --- | --- | --- |
| `brother` | 5 | dark violet coat to the knee, hood on the back |
| `vest` | 7 | orange block with a light band |
| `king` | 8 | red mantle, white collar and hem, crown |
| `sergeant` | 8 | red stripe across the back, gold on both shoulders, two red ends at the hip |
| `tree` | 8 | a bush with branches above the shoulders |
| `coats` | 8 | blue quilted jacket, one light band across back and sleeves |

- `dressed.py` pads the army's base body out to the players' clothes, so every offset counts from the clothes.
- `kit.py` holds the garments, `piece.py` turns them into the players' weaves and 76 bones, `run.py` is what Blender runs.
- `pack.mjs` makes four levels of detail, occlusion, and a map of what lies below. The game leaves that part of the clothes out.
- `fit.ts` measures in the game's own animator: 14 poses, three throws of the dice. Limits: 3 % comes through, no edge longer than 32 cm that was half as long, 10 points before the face. `--bad` prints only what is over, `--where` says where. A bare arm that leaves an open mantle is not counted, an arm with cloth inside it is.
- `hooked.ts` puts garments on and off in the real players module. It needs `../army/hooks/wear-players.patch` in the code.

Who wears what is decided in `src/client/characters/players/wear.ts`, from the snapshot alone. `?wear=king` puts one garment on everybody.
Everything here is made by these scripts. Nothing comes from outside.
