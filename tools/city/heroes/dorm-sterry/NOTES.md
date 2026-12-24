# Sterry Hall (dorm-sterry)

`python3 tools/city/heroes/dorm-sterry/model.py` writes `model.glb`, `lights.json`, `PLACES.md`, `walks.json`. Needs `../dorm-lantana` (shared parts, see the notes there) and `../landmark-joann`.

## Sure (survey, brief)
Outline and ground from the survey (the walls are set straight, at most 17 cm off), four floors, a lower block between two wings, plain grey render, paired windows with arched tops, a long brick stair under a dark flat canopy toward the lawn. In the lobby: white coffered ceiling, pierced white blocks, red brick, pale terrazzo, curved bench of orange leather, the red letters TXSL on the floor. Bathrooms with pink tiles.

## Guessed
- The lobby lies on level 2, 20 steps above the lawn, and is two storeys high under the coffers, with a gallery on level 3. The hill rises to the south, so the wings have doors to the ground on level 1 at the low end and on level 2 at the high end.
- Level 1 under the lobby: games, bicycles, trunks, boilers. The roof of the block can be walked on, with milky domes between the coffers.
- An iron stair from the roof of the block to the roof of the west wing. It is there for the game.
- Rooms are 3.3 by 3.5 m. The door to the neighbour beside the closet is there for the game: it gives every open room its second way.
- Each storey has its own colour along the corridor: green, orange, yellow, plum.

## Doors
All nine under "Ways in" stand open. Closed rooms are shut and bare.

## The set `occupied`
The king's bed, in the middle of the curved bench: twenty layers of the hall's own mattresses, three metres high, a maroon heaven on four pikes, a gangplank from the gallery, and under the lowest mattress a cannon ball. The board before it: SILENCE. THE KING SLEPT BADLY. REWARD FOR THE PEA. Nobody else has it. Also banners at the canopy, sandbags, pikes, soldiers in some rooms.

The letters are concrete: 1.2 m high, half a metre thick, one hides behind them or sits on the low ones.

## Ground
Three `cuts` in `hero.json`: the outline, and a strip before each uphill door, because the survey has a point only every 2 m and the lawn would else slope into the corridor. Beds cover the edge of it.

## Supports, measured with furniture and set
One panel gone: at most 20 others fall (a post under the landing of the lobby stair). A row of columns in the hall: 8 to 36. All columns of level 1: 246, of level 2: 209.

## Ways
Every open room has two ways (`flood.ts --ways`, in full). One reaches the roof of the block from level 4 of either wing, and from there the west roof by the iron stair. The east roof has only the lobby stair: a dead end on purpose.
