state: ready
step: the whole brief is built: four pieces of cloth, four commanders. Waiting for what the Mac sees in the game
## Take over
- `helmet_hood` 6399/1499/260/55 triangles, `helmet_leatherHood` 6393/1514/260/56 (from `pack.mjs`). Build with `run.py -- wear helmet_hood helmet_leatherHood` (25 s each: the cape really falls on a standing man).
  - From behind: no neck any more. The cloth leaves the skull at the ears and slopes to the shoulders like a tent; the edge of the cape is thick and turned in. The hood's point is drawn out into a tail that lies on the back.
  - From the side: folds run from the temple to the nape and gather where the slope ends. The face opening is a smooth egg with a sewn band.
  - From the front: chin, neck and collar are covered, the cape lies round the arms instead of standing out over them.
  - The leather hood has the same cut, stiffer, with a riveted seam, a strap and the eyepieces lying on it.
- New helpers, only for modelling: `posing.py` (a part in any pose), `fit.py` (what comes through what), `cloth.py` (cloth that falls on a standing man and is carried back to the rest pose).
- The hole at the armpit is closed, and with it the torn-looking armholes and the collar that floated above every trunk. All trunks and sleeves are cut the same way, so please pack all of these: `body_tunic` 7000/1810/339/80, `body_gambeson` 6999/1700/339/79, `body_mail` 6999/1700/333/79, `body_robe` 7000/1870/340/80, `body_coatOfPlates` 7000/1700/329/80, `body_plate` 7999/1699/312/79, `over_surcoat` 7000/2077/330/75, `over_hoodie` 7000/1699/329/75, `arms_cloth` 2799/699/170/48, `arms_padded` 2800/901/169/47, `arms_mail` 2800/700/170/48, `arms_hoodie` 2799/700/170/47, `arms_plate` 7000/1497/230/56.
  - Cause: trunk and sleeve were picked vertex by vertex before they were subdivided, so their edges ended in teeth and did not overlap under the arm. Now both are cut through the faces along one line (`trim` in `cloth.py`), the edge of the armhole is turned down on to the sleeve, and the collar is sewn on that very edge.
  - From behind: one level line at the nape. The gambeson has a low standing collar. From the side: the armhole is a seam. From the front: no gap at the arm in a raised blow.
  - Some second levels are over budget (surcoat 2077 of 1700): the simplifier stops at its error limit.
- `cloak` 3598/999/239/56. A half circle of heavy wool that really falls over a standing man with hanging arms.
  - From behind: a turned-down collar with an edge of its own, a clean slope over both shoulders, four or five large folds that open towards a thick, uneven hem. It no longer sinks into the back when he leans: the part that lies on the back goes with the spine, the free part with the cloak bones, the hem partly with `skirtB`, so the coat below does not swing through it.
  - From the side: it lies on the shoulder and falls behind the arm. From the front: two bosses at the collar bones with a double cord carry it.
  - What is left: when an elbow goes far out or back (a pole carried on the shoulder, a run) it comes through the edge of the cloak by up to 5 cm.
- `over_apron` 4199/1000/202/52, and `helmet_leatherHood` again (6393/1499/260/53, its cape is wider now so that it lies over the bib).
  - From behind: a strap round the nape, a thong that has gone twice round the waist, a bow with two loops and two hanging ends in the small of the back, and the two wings of the hide left and right of the coat.
  - From the side: the hide stands off the legs in one curve and has a thick cut edge. From the front: bib, two brass rivets, thong, one heavy sheet to below the knee.
  - Below the thong it hangs on `skirtF` as much as on the thighs. In a full run the raised thigh still shows at the front for a moment.
- **The Champion**, in `champion.py` (notes on what was taken from what are at its top). Build: `run.py -- boss helmet_champion helmet_championCap body_plateChampion arms_plateChampion arms_plateChampionBare pack_champion pack_championFoot`.
  - On the horse: `helmet_champion` 3400/799/184/47, `body_plateChampion` 7999/1694/323/80, `arms_plateChampion` 6999/1485/235/55, `pack_champion` 3682/2600/417/90, `legs_plate`, `feet_sabatons`, `hands_gauntlet`. No surcoat: the harness is the picture.
  - When he has lost: `helmet_championCap` 2392/799/174/48 and `arms_plateChampionBare` 6999/1494/237/55 in place of helm and arms, `pack_championFoot` 4310/2599/420/89. The left shoulder leaves a torn padded sleeve, cut laces and a dangling strap; the broken antler hangs in his belt.
  - From behind: fan of flutes over the back, a plackart that climbs to a point with a brass edge, five hoops over the hips, the sash across it all, and the rags of the mantling on the shoulder blades. From the side: the jutting lip of the helm and the left neck guard. From the front: one whole antler, one snapped and capped with brass; the tear on his left breast with a plate riveted over it.
  - As a black shape: lip and uneven antlers are his alone. Without the helm he is a big man in a cap, on purpose.
  - His colour is verdigris in slot `cloth`: roll and mantling, sash, edge of the cap.
  - `pack_champion` no longer has the antlers; they belong to the helm and go with it.
- `body_plate` again (7999/1698/326/80): the lower collar plate now lies on the shoulders and covers the mail at the nape, which came through as a dark lens before.
- **The king**, in `king.py`. Build: `run.py -- boss body_king arms_king cloak_king helmet_crown pack_king`. Triangles: `body_king` 6999/1700/333/79, `arms_king` 2800/695/170/48, `cloak_king` 3599/997/240/56, `helmet_crown` 2840/800/158/48, `pack_king` 1638/1638/418/89. No plate anywhere.
  - From behind: a broad black fur collar with a soft edge, a heavy brown cloak with three or four large folds and a torn, uneven hem, straw in the wool, grey hair under a thin hoop. With the cloak off: a patch on each elbow, in long white stitches.
  - From the side: the cloak closes over the arm, the hand comes out from under it. From the front: a long madder gown with moulted fur down the opening, a belt that has become too long, his ring on a chain, bread in a cloth at his belt, one gold clasp and one knot.
  - `helmet_crown` is now a hoop to travel with, crooked, one leaf gone, and it lies on `hair_receding`. Without it (`helmet: 'none'`) nothing is missing below. It moved from `kit_wear.py` to `king.py`, so it is built with `boss`, no longer with `wear`.
- **The Herald**, in `herald.py`. Build: `run.py -- boss helmet_herald over_tabardHerald pack_herald cloak_herald`. Triangles: `helmet_herald` 3400/774/190/48, `over_tabardHerald` 2999/1006/190/48, `pack_herald` 9000/2598/412/86, `cloak_herald` 3600/979/240/56. Worn over `body_gambeson`, `arms_padded`, `legs_hose`, `feet_boots`, `hands_leather`.
  - From behind: a red stage curtain in regular folds with a broad gold fringe, brass rings and a gold cord at the neck, the label of the costume store hanging on a string, a blue chaperon with a broken ostrich feather. The two white sleeves show left and right.
  - From the side: the bell sleeve reaches to the thigh, its edge cut into leaves, lined green. With an arm over his head it stands up like a wing; that is his picture.
  - From the front: a green tabard with a plain white chair on it (invented, somebody else's arms), a ruff that somebody sat on, the curtain's tasselled cord, a half open zip at the throat.
- **The Archivist**, in `archivist.py`. Build: `run.py -- boss helmet_archivist body_archivist arms_archivist over_scapularArchivist feet_felt pack_archivist`. Triangles: `helmet_archivist` 3400/800/190/48, `body_archivist` 7000/1699/340/80, `arms_archivist` 2800/699/169/48, `over_scapularArchivist` 2999/799/190/47, `feet_felt` 2400/462/90/22, `pack_archivist` 8987/2293/420/90.
  - From behind: a linen knot with two hanging ends on a bald head, the hood lying on his back in a long point, a great locked book on bound chains, a black scapular down to the ankle.
  - From the side: the book stands off his back, a ring of keys in felt sleeves, two girdle books, felt shoes. From the front: the band over the eyes, the long beard, chains wrapped in rag, and on the end of his knotted cord a brass bell, the only thing on him that may ring.
  - The hood is down on purpose: he hears everything, so his ears are free.
  - `body_robe`, `over_scapular` and `helmet_hood` are no longer his.
- As black shapes the four are told apart from in front and from behind: uneven antlers; feather and tent; hoop and long cloak; bare head and long narrow gown.
## Tested
- `tools/cloud/setup.sh --army` on an untouched `origin/build` (8e9ab0e): NOT READY. `tsc`: three errors in `tests/missions/c-pilot.ts:5` and `c-places.ts:6,36`. `tests/sim`: 587 of 592 pass, 5 fail. None of it is in my folders.
- Blender 5.3.1 with numpy builds `helmet_hood` in 4 s.
- `fit.py` over tunic and sleeves, 30 poses: on average 0.5 % of what lies under the hood comes through it, 6.5 % in the worst pose; leather hood 0.15 % and 2 %.
- The trunks' bind pose stayed: median distance old to new between 0 and 1.2 mm, 95 % within 5 to 13 mm (the folds fall a little differently, the biggest on the surcoat).
- `fit.py` cloak over mail, 30 poses: 0.9 % comes through on average, 5.6 % in the worst pose (before: 6 % and 25 %).
- `fit.py` apron over gambeson and hose, 30 poses: 0.3 % on average, 2.7 % worst (before 1.2 % and 4.5 %, and it had no back).
- `fit.py` Champion's arms over his breastplate, 25 poses: 15 % of the covered points come through on average, 30 % in the worst (axe raised), up to 4 cm. The ordinary harness has 6 % and 16 %. The two are not quite comparable, his breastplate is a single sheet and has fewer points below; but it is more, because his shoulders are larger. In the pictures it is steel going under steel at the edge of the armhole, no hole.
- `fit.py`, 25 poses, mean and worst: king's gown over the hose 0.6 % and 5.2 % (the ordinary robe: 9 % and 28 %), sleeves over the gown 12 % and 30 % (ordinary sleeves over the robe: 18 % and 47 %), cloak over both 1.7 % and 5 %. In a run the rear foot still comes through the hem.
- `fit.py` counts many stretched edges on the long garments (king's gown 18984 over 25 poses, the ordinary robe 5771). I looked at its worst poses, kneeling, crouching and running: it is cloth that spreads over a raised knee, no spike. I did not look at all 25.
- `fit.py`, 25 poses, mean and worst. Herald: curtain over tabard and sleeves 2.7 % and 6.8 %, tabard over gambeson 0.1 % and 0.5 %, sleeves over the padded arms 1.1 % and 1.8 %. Archivist: habit over hose 0.8 % and 7.5 %, scapular over the habit 0.2 % and 0.5 %, sleeves over the habit 11 % and 25 %.
- In a long stride the Archivist's rear foot comes through the hem of habit and scapular, as with the king.
- Built twice from nothing: every part of the four commanders, `body_plate`, `helmet_leatherHood` and `cloak` come out identical, `helmet_hood` within 0.002 mm. The packs of the quartermaster and the five captains are identical to what the code made before I touched it.
- Not run: `clash.py` (its clips need the motion capture files, which are not in the cache), the game, the packed clips, the sound of the bell. No TypeScript was touched, so I did not repeat the test suite.
## Pictures, please
The four commanders in their own light, each from behind, from the side and from the front at 2 and 4 m: the Champion against the stadium's torches (is the helm a black shape one knows?), with and without helm and left shoulder; the king with and without cloak and crown; the Herald with an arm over his head; the Archivist walking towards the camera, for the bell. I could not judge: steel, wool and fur in the real shader, the colours next to the army's, the pendulum bones, the cloth in motion.
Both hoods in the game, from behind and from the side at 1 to 4 m, standing and in a blow with the arms over the head. In that blow the cape still pinches a little behind the left armpit.
## Needs from others
- `tools/cloud/inputs.json` still names the release `cloud-inputs-1224-0026`, which has no army archive, and has no `army` entry at all. `setup.sh --army` then skips the soldiers' cache without a word (`have` compares two empty strings). The archive is in `cloud-inputs-1224-0334`; I fetched it by hand and checked it against GitHub's digest (sha256 f63e825e...). Please commit the new `inputs.json`.
- `look.ts`: please no cloak together with `helmet_hood` or `leatherHood` (lantern unit, 25 %). The cape of a hood and the cloak want the same place on the shoulders and cut each other.
- `look.ts`, the Champion: `helmet:'champion'`, `body:'plateChampion'`, `arms:'plateChampion'`, `over:'none'`, pack `champion`, and `cloth` verdigris, about 0x2c8f7f, which nobody else should get. On foot and beaten: `helmet:'championCap'`, `arms:'plateChampionBare'`, pack `championFoot`. Until then the game shows him in the army's great helm and without antlers.
- `look.ts`, the king: `body:'king'`, `arms:'king'`, `over:'none'`, `hands:'bare'`, `legs:'hose'`, `feet:'shoes'`, `helmet:'crown'`, `cloth` a madder red gone brown (about 0x6b2a24), pack `king`, and `cloak_king` in place of `cloak`. `outfit.ts` only knows one `cloak`: a boss needs a way to name his own.
- `look.ts`, the Herald: `helmet:'herald'`, `over:'tabardHerald'`, pack `herald`, `cloak_herald` for his cloak, `cloth` a blue (about 0x24386b).
- `look.ts`, the Archivist: `helmet:'archivist'`, `body:'archivist'`, `arms:'archivist'`, `over:'scapularArchivist'`, `feet:'felt'`, pack `archivist`; please no `beltLamp` and no `mirrorLamp`: he is blind, and a staff or an empty hand is stronger. A small bell at every step of his, and no other sound of kit, would finish him.
- A runtime bone for hanging sleeves would help the Herald: his bells are stiff on the forearm now and do not swing.
## Open
- Kneeling, a little of the Archivist's habit shows through his scapular at the raised thigh.
- The cache has no `motion.bin`, so I test the clothes in poses made with `rig.py` and `poses.py`, not in the packed clips.
