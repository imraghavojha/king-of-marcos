# The Housing Office (`c34856`)

The office that gives out the beds of the whole hill: a main block of three storeys over a basement of stores, a low hall of one storey at its side and a little tower
between them. It stands in a slope, so that the corner door is level with the first floor and the yard behind with the stores. It is the last week of December. Every hall
hands its keys in before the break, and here they hang. A few people are on duty for those who stayed; soldiers have found out that a list of all beds is useful.

`model.py` holds the outline, the parts and the measures; `frame.py` outer walls, floors, columns; `walls.py` inner walls, doors, both stairs; `roof.py` roofs, lantern, stair head,
tower stairs; `court.py` the court and the foyer; `rooms.py` the three office floors; `stores.py` the ground storey and the low hall; `yard.py` paving, yard, terrace, things on
walls and roofs; `places.py` lamps, soldiers, places, routes. Shared pieces come from `../west-kit`.

## Documented
- The outline with its cut corner, the height, the ground (`data/geo/buildings.json`, the survey's height map).
- From the public aerial picture: a flat roof behind a skirt of tiles, machines and a duct on it, the red roof of the low part, streets on two sides, a paved yard.

## Guessed
- Everything inside, all doors and windows, the storeys, the cream plaster, the arches, the corner portal, the name over it.
- The lantern over the court and the head of the east stair. They stand 1.4 m above the height in the survey.
- That the low part is a store. That the basement comes out level with the yard follows from the ground.
- The number of keys and their colours. The boards carry the names of the halls.

## What nobody else has
- **The court of keys**: three storeys under a glass lantern. One whole wall is keys, some 1,700 on fifteen boards, one board for every hall, a colour each, with catwalks and
  ladders before the upper two. Where a hook is bare, somebody stayed. Before it the counter KEYS AND ROOMS and a fir tree hung with keys nobody came back for.
- The foyer behind the corner door: a brass key 5 m long let into the floor, pointing at the counter, and a model of the hill.
- The hall of assignments: a card for every bed, and the brass drum from which room numbers are drawn.
- The model room, a student's room shown to parents, tidier than any on the hill.
- The inspectors' shelf NOT ALLOWED: what they carried out of rooms this year.
- The mattress hall: racks to the roof with every spare mattress, three aisles, a forklift. Mattresses are soft cover.
- Lost property, with a line of bears.

## Ways through
- From outside: the corner door (first floor), the yard door on the south side, the open roller door and a side door of the low hall, the street door of the little tower, the outer
  stair to the terrace.
- Up and down: the west stair from the stores to the third floor, the east stair from the stores to the roof, the little tower from the stores to the terrace. The terrace has a door
  into the staff kitchen, three steps down.
- The catwalks before the keys join the two sides of the court on the second and third floors.
- `walks.json` holds the routes. The model writes it, so it moves with the walls. What has only one way in is listed under "Tested" in STATUS.md.

## Sets and lamps
- `occupied`: sandbags at the corner door, in the court, in the yard and on the terrace, a map table in the hall of assignments, a radio in the board room, cots in the long room,
  boxes, a banner over the door, a standard at the street. About 10,000 triangles.
- Circuits: `lobby` (foyer and court), `tree`, `corridor`, `stair`, `offices`, `hr1`, `hr2`, `hr3` (rooms by floor), `stores`, `hall` (mattresses), `boiler`, `yard`, `terrace`,
  `walk`. For a power cut turn off all of them; the lantern still lets the moon into the court.

## For whoever changes it
- "52 panels still stand with the ground storey gone": the corner, the tower's landing and first-floor walls at the street rest in part on the ground there.
- Inside there are about 1,700 triangles left of 120,000. Whoever adds must take away; `../west-kit/weigh.py west-housing-office` shows where they are.
- A door on the lowest floor needs its pad to run through the thickness of the wall.
