# The whole campus, building by building

What stands on the San Marcos campus in the last week of December 2026, and what the game has there. Checked on 23 December 2026 against the 2024 aerial photo (`data/geo/ortho`), the university's closure maps of autumn 2026, its construction reports of 2025 and 2026, and its register of buildings older than 50 years. Those papers are private, in `refs/places/campus`.

**Kept current by the three campus builders.** Change your own rows when a building goes live in the city, not when you start on it. West: *Science* (Ingram, Mitte, Supple, McCoy) and *Rec* (Rec Center, Blanco, Harris, Holland). *Centre*: everything else up to the river.

| Word | Meaning |
|---|---|
| **right** | Modelled by hand from photos. It stands where it should, at the right size, and can be entered where that matters |
| **shell** | Right outline and height, modelled outside from the survey, with little or nothing inside |
| **box** | Still a house from the city generator, on the right outline |
| **missing** | Stands in reality, not in the game |
| **gone** | Torn down in reality. It must not stand in the game |

"Right" and "shell" say what kind of model it is. They are not a verdict on its quality. That needs a look at eye level next to a photo, noted in the last column where it was done.

## Count

| | right | shell | box | missing | gone, still standing in the game |
|---|---:|---:|---:|---:|---:|
| Centre | 25 | 15 | 32 | 0 | 2 |
| West | 2 | 12 | 10 | 1 | 2 |

Counted in rows of the tables below. A row can hold several buildings that belong together, such as the eight of the Physical Plant.

## What the check changed

1. **Do not build Arnold or Smith.** They were torn down from October 2024. Juniper and Verbena halls ("Hilltop 2") are going up on that ground until August 2027. The game already has this right: two unfinished towers, a dining hall and two cranes.
2. **Do not build the President's House or Medina.** Neither stands on the 2024 aerial. Bobcat Trail now runs across the plot of the first, and the second is grass between trees. Neither is in the university's register, although both would be old enough.
3. **Aqua Sports is gone too.** The aerial shows a parking lot, and the 2025 report closes its demolition. The Swinney houses are also a parking lot.
4. **One big building is missing: Sima Hall** (called the STEM building until this year), 602 Academy Street, between Castro and the greenhouses. Eight storeys and 168,000 square feet, almost finished. In our map a one-storey shop stands on its plot. Photos of July and November 2026 are in `refs/places/campus/photos`: tan panels on the upper floors, grey and bright green sheathing below, a curved terrace, a wooden formwork wall, blue skips.
5. **The university is under construction this winter,** which is worth using: the fences around Hilltop 2 and Sima Hall, and Pickard Street behind Derrick, closed from 23 November to 12 March.

## Centre: Old Main and the Quad

| Building | Id | x, z | State | Model | What is left |
|---|---|---|---|---|---|
| Old Main | c21159 | -4, -11 | right | `old-main` | see "Looked at" |
| Lampasas | c41152 | -44, 21 | right | `quad-lampasas` | |
| Centennial | c34018 | -112, -49 | right | `quad-centennial` | |
| Flowers | c28175 | -136, 41 | right | `quad-flowers` | |
| Comal | c30078 | -174, -18 | right | `quad-comal` | |
| Taylor-Murphy | c26720 | -244, -11 | right | `quad-taylor-murphy` | |
| Evans, with the snack kiosk | c38129 c62093 | -272, 59 | right | `quad-evans` | |
| Derrick | c37714 | -315, 1 | right | `quad-derrick` | its Pickard Street side is a closed site this winter |
| Math Computer Science | c27091 | -360, -24 | right | `quad-math` | second floor closed since October 2026 |
| Trauth-Huffman, with the arch | c39534 | -319, 134 | right | `quad-trauth-huffman` | |
| The walk, statues, kiosk shed | c39896 | -300..-35, 10 | right | `quad-grounds` | |
| Chemistry | c23509 | -68, -51 | shell | `landmark-chem` | inside |
| Alkek Library | c27444 | -398, 28 | right | `alkek` | |
| LBJ Student Center and shop | c25155 c23683 | -550, 5 | right | `lbj-center` | |
| LBJ garage | c37669 | -627, -41 | right | `lbj-garage` | |
| Alkek garage, under the west plaza | c27715 | -537, 74 | right | none | under the plaza. Not drawn. Check from the McCoy side whether an open flank shows in reality |

## Centre: between Bobcat Trail and the Square

| Building | Id | x, z | State | Model | What is left |
|---|---|---|---|---|---|
| Academic Services North | c39320 | -24, 53 | right | `quad-academic` | the plaza with its glass roof lies between the halves. Food hall, writing center and two floors open; the rest closed |
| Academic Services South | c38214 | -21, 84 | right | `quad-academic` | south front is guessed |
| Education | c23402 | -12, 123 | shell | `landmark-education` | inside |
| Nueces | c22602 | -230, 123 | right | `quad-nueces` | east and south fronts are guessed |
| Commons | c23587 | -133, 139 | shell | `landmark-commons` | inside |
| Brazos | c33053 | -91, 170 | right | `quad-brazos` | the oak in the court |
| Jones Dining | c39687 | -399, 164 | shell | `landmark-jones` | inside, terrace |
| Retama, Mesquite, Laurel, Brogdon | | -223..-98, 111..171 | shell | `dorm-*` | |
| Lantana, Butler, Sterry | | -108..11, 230..335 | shell | `dorm-*` | |
| Tower Hall | c24985 | -405, 261 | right | `dorm-tower` | |
| San Jacinto | c28955 | -480, 283 | shell | `dorm-san-jacinto` | common room is modelled |
| McCarty Student Center | c35553 | -263, 266 | **box** | | |
| Baptist Student Center, north half | c41234 | -162, 224 | **box** | | the south half is a shell |
| Undergraduate Admissions and annex | c39932 c27014 | -353, 331 | **box** | | register of October 2024: being torn down. Check for a photo first |
| South Chill Plant and cooling towers | c29478 c40160 | -120, 385 | **box** | | |
| Info booth | c61291 | 66, 129 | **box** | | |
| J.C. Kellam | c32979 | 142, 60 | right | `jc-kellam` | |
| Theatre Center and Performing Arts | c25905 c25695 | 147, 260 | right | `theatre-center` | |
| Woods Street, Tower and Gary garages | | | shell | `landmark-*` | |

## Centre: north of the Quad

| Building | Id | x, z | State | Model | What is left |
|---|---|---|---|---|---|
| Music | c39312 | -173, -168 | **box** | | 1956. Two white wings around a court to the south. A new music building is only planned |
| Pecos | c34424 | -122, -184 | **box** | | 1959, two storeys |
| Pedernales | c29462 | -113, -158 | **box** | | 1959 |
| Trinity | c27783 | -86, -194 | **box** | | 1959, a dozen skylights |
| Sabinal | c33133 | -57, -204 | **box** | | 1977 |
| Colorado | c23851 | -24, -212 | **box** | | 1970 |
| Medina | c29096 | -93, -120 | **gone** | | take it out: grass, trees, a strip of parking |
| Agriculture, yard shed, pavilion | c37363 c32794 c32205 | -9, -157 | **box** | | 1972, a long wing with glasshouses on the north-east |
| Old Boiler Plant | c26313 c64513 | -28, -100 | **box** | | 1915, the oldest brick on this side |
| Hines | c27566 | 49, -97 | shell | `landmark-hines` | inside |
| Hill House | c26407 | 96, -33 | **box** | | 1956 |
| Centennial chiller | c62091 | -127, -88 | **box** | | |
| Pleasant Street garage | c22732 | -182, -83 | shell | `landmark-pleasant` | |
| Alamito, Cibolo | c249100 c249099 | -312, -130 | shell | `dorm-*` | the aerial shows the roofs up to 15 m west of our outline. Part of that is the lean of tall buildings in the photo. Check against the closure map |
| Hilltop 2: two towers, dining hall, cranes | | -430, -110 | shell | `landmark-hill-*` | site fence, mud, huts |
| Bus stops on North LBJ (four), guard booth | c37020 c21075 c27709 c25915 c38704 | -240, -84..-191 | **box** | | |
| Bus stop, Woods Street | c20829 | -287, 200 | **box** | | |

## Centre: the west plaza and the hill

| Building | Id | x, z | State | Model | What is left |
|---|---|---|---|---|---|
| Elliott A, B, C | c24629 c28581 c38358 | -515, 104 | **box** | | 1963 halls, now offices. C, the low one in the middle, was renovated in 2025 |
| Encino | c21082 | -659, 29 | **box** | | large, nobody's until now. A round bite out of its south side |
| Student Health Center | c33813 | -700, -170 | shell | `landmark-health` | inside |
| Jackson Hall | c37073 | -550, -74 | right | `dorm-jackson` | |
| Jackson pump house, well, plant | c61292 c21935 c30679 | -597, -90 | **box** | | |
| Jackson water tank | c28036 | -587, -96 | **box** | | 20 m high, seen from everywhere |
| Matthews garage | c38942 | -476, -174 | shell | `landmark-matthews` | |
| Parking Services | c64500 | -492, -122 | **box** | | joined to the garage, two tile towers |
| Central Plant and annex | c26880 c31895 | -531, -213 | **box** | | four big fans on the roof |
| Chautauqua and Gaillardia, College Inn | c29639 c20975 | -745, -50 | shell | `dorm-*` | |
| Housing office | c34856 | -576, 285 | **box** | | |

## Centre: Sessom Drive and the river

| Building | Id | x, z | State | Model | What is left |
|---|---|---|---|---|---|
| Live Oak | c227228 | 178, -180 | **box** | | 2022, film studios. 9.5 m high |
| Tennis hall, changing rooms, courts | c25480 c28277 | 322, -143 | **box** | | eight purple courts beside it, check the ground too |
| Freeman Aquatic Biology | c30591 c61302 | 300, -44 | **box** | | fish ponds and raceways to the south |
| East Chill Plant | c28958 c36934 | 172, -47 | **box** | | |
| Aqua Sports | c24838 | 120, -123 | **gone** | | take it out: a parking lot |
| Physical Plant, eight buildings | c61294 c25894 c26294 c61299 c61300 ... | 16..125, -240..-347 | **box** | | a yard behind a fence |
| Pump house and river sheds | c27453 c64517 | 383, -178 | **box** | | |
| Round water tank | c23197 | 333, -277 | **box** | | |
| Sewell outdoor center, boat hire | c28484 c64092 | 499, 211 | right | `river-center` `river-hire` | |
| Strahan, Jowers | c38384 c64496 | 635, 84 | right | `strahan` `jowers` | |
| Jowers annexes, boiler | c64511 c64512 c23814 | 535, 270 | **box** | | |

## West

Proposed owners. The two west builders agree on them here.

| Building | Id | x, z | State | Model | Builder |
|---|---|---|---|---|---|
| Ingram | c60091 | -648, 200 | shell | `landmark-ingram` | Science, in work |
| McCoy | c37961 | -559, 136 | shell | `landmark-mccoy` | Science |
| Supple | c39992 | -742, 146 | shell | `landmark-supple` | Science |
| Roy F. Mitte | c64495 | -775, 57 | shell | `landmark-roy` | Science |
| Joann Cole Mitte and wing | c40699 c23875 | -847, 0 | shell | `landmark-joann` | Science |
| **Sima Hall** | on c289924 | -795, 280 | **missing** | | Science. Take out c289924 |
| Bridge for walkers over Comanche Street | | -695..-657, 85 | right | terrain | Science. Deck 6 m above the road. The rails were not looked at. A second bridge was planned for December 2026: find a photo before building it |
| Building site buildings 870 and Science Greenhouse | c36234 c20641 | -774, 0 | **box** | | Science |
| Thornton House and garage | c23881 c32966 | -733, 248 | **box** | | Science. A house of 1907 |
| Greenhouses | c64502 c64503 c23273 c30460 c36008 | -770, 320 | **box** | | Science |
| Swinney houses | c36753 c62096 | -696, 311 | **gone** | | Science. A parking lot |
| Castro | w1545597207 | -866, 196 | shell | `dorm-castro` | Science |
| Rec Center | c28120 | -1118, 90 | right | `landmark-rec` | Rec. Inside and out, with the set `cavalry`. No outdoor pool: neither the aerial nor the university shows one |
| Harris Dining | c37106 | -1194, 129 | shell | `landmark-harris` | Rec |
| Blanco Hall and garage | c31604 c38110 | -1300, 218 | shell | `landmark-blanco*` | Rec |
| Falls and Sayers, Freedom and O'Shea | c33447 c64508 | -1194, 307 | shell | `landmark-falls` `landmark-freedom` | Rec |
| San Marcos Hall, Bexar | c33915 c21510 | -947, 263 | shell | `dorm-*` | Rec |
| Court pavilions of San Marcos Hall | c40653 c31952 | -958, 255 | **box** | | Rec |
| Academy and Speck garages | c33613 c21186 | -871, 370 | shell | `landmark-*` | Rec |
| Family and Consumer Sciences, two halves | c24880 c64093 c38683 | -995, 55 | **box** | | Rec |
| President's House | c23669 | -905, 104 | **gone** | | Rec. Take it out: Bobcat Trail |
| Child Development Center and play roofs | c30293 and six more | -1042, 174 | **box** | | Rec |
| ROTC | c26905 | -1088, 207 | **box** | | Rec |
| Glade Theatre | c21943 | -1083, 301 | **box** | | Rec. An open-air stage, not a building with a roof |
| Soccer stands and field sheds | c38485 c38155 c64509 | -1285, -30 | **box** | | Rec |
| West water tower | c31735 | | shell | `landmark-water-tower` | Rec. Being repaired from November to February |
| Low tank and hipped tower beside it | c27212 c22008 | -896, -200 | **box** | | Rec |

## Changes needed in the city's own list

Done on 23 December 2026, with ground and plants: `c23669` President's House, `c29096` Medina, `c24838` Aqua Sports, `c36753` and `c62096` Swinney, and the sheds `c22427` and `c24731` in the Swinney lot, which are gone in the aerial too. The ground and plant tools now read `remove` in `tools/city/buildings/overrides.json` themselves.

Still to do: `c289924` once Sima Hall has a model. After adding an id: `compile.ts`, `ground/rebuild.sh` and `publish.py`, then the plants of that place only, with `tools/models/vegetation/patch.mjs`.

## Order for the centre

In the order in which missions pass them. Nueces, Academic Services and Brazos are done.

1. Around the Quad, Alkek, Commons and Education (missions 12 and 16).
2. Bobcat Trail and the roads through campus: Elliott, Encino, Music, the bus stops, the guard booth on North LBJ and the stone gate below Education (mission 11).
3. Jackson with its tank, the Tower, Jones, Parking Services (mission 13).
4. Insides: Education, Commons, Jones, Health Center, then Hines and Chemistry. Old Main's rooms, because the finale is fought there.
5. The northern halls, Agriculture, and the river side: Live Oak, tennis, Freeman, the plants.
6. The ground between them, together with each group and not at the end.

## Winter 2026 on the ground

| Place | What is there | From, to |
|---|---|---|
| Hilltop 2, Matthews and Elm Street | site fence and gates, both streets closed | August 2025 to August 2027 |
| Pickard Street behind Derrick, up to the bus loop | street and walk closed, detour over the Quad | 23 November 2026 to 12 March 2027 |
| Sima Hall, Academy Street | site fence along the street | to January 2027 |
| Old Main Drive, north of Old Main | a disabled parking space moved across the street | to 15 January 2027 |
| Student Center Drive at Jackson | pavement and steam line dug up | from 6 January 2027 |
| Guadalupe Street at the Tower garage | walk and parking closed | 14 December 2026 to 15 January 2027 |

## Looked at

| Date | Place | Result |
|---|---|---|
| 23 Dec 2026 | Old Main, foyer | Plaque and signs fit and read. The blank stand now says the offices are closed for the break |
| 23 Dec 2026 | Old Main, Advising Center and south hall | The hedges are gone. Plants grew inside 149 hero buildings, 950 in all, because plants only knew the survey's outlines (`tools/models/vegetation/settle.mjs`). Book spines were wide blocks in clear colours, now narrow and muted. The rooms are still thin for a slow look at 2 m: bare walls, clear desks |
| 23 Dec 2026 | Quad, lamp banners | Letters sat level with the cloth on one face and flickered. Fixed in `quad-kit`, for every sign made with it. Ingram gets the fix with its next build |
| 23 Dec 2026 | Quad, Fighting Stallions | Metal instead of paint, the rider's head clear of his arm, the far horse's head higher. Still weaker than the photo: from close up the near neck covers most of that head, and muscles, hooves and mane are simpler |
| 23 Dec 2026 | Quad, student statue | The new figure in a suit is in, on a red-brown block |
| 23 Dec 2026 | Quad, bobcat | Reads well. The picture tool never reported this spot as fully loaded: look again |
| 23 Dec 2026 | Academic Services | Compared with photos from the same spots. The survey and our first check took the glass roof for solar panels; below it lies an open plaza with two bridges. The concrete tower in front was missing from every list. All its ways walked, seven routes; steps added at the west end, where the walk lies up to 0.7 m below the deck |
| 23 Dec 2026 | Nueces | Terrace, porches and bay match the photos. The walk from Bobcat Trail now meets two steps instead of a wall. Five routes walked |
| 23 Dec 2026 | Brazos | Gable, balcony and court match the photos. Four routes walked; the balcony stair now starts on the ground |
| 23 Dec 2026 | All trees | `settle.mjs` run twice gave 60,802 of 67,549 trees another tree's trunk, for bullets and collisions. It was live from 16:06 to 17:12. Fixed: it now works out each trunk from the plant |
| 23 Dec 2026 | Doors around the Quad | Ten doors and windows in Evans, Flowers, Nueces, Brazos and Taylor-Murphy were partly solid wall, because the hole ran past its panel. The kit now moves the joint. Pictures do not show this: walk every way with `quad-kit/walk.ts` |
| 23 Dec 2026 | Rec Center, all rooms, day and night | Next to the architect's and the university's photos. Lobby piers are dark now as in the newest photo, terrazzo and pool mosaic instead of stone tiles, rougher climbing rock, soil no longer comes through the lower floors. Baked light taken out: its boxes overlapped and turned ceilings red. Still plainer than the photos: gym machines are simple shapes, and mirrors do not reflect |
