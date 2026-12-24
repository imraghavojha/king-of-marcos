# The players' truck: what a real one looks like

A half-ton pickup of about 1995 with a short bed, thirty years on. The maker is `Chevrolot`; no part is copied from a real brand.

**Looked up**
- The common half-ton of 1988 to 1998 is 1.95 m wide and 1.79 m high, with beds of 6.5 or 8 feet. Ours is 2.00 m and 1.83 m, because two heads have to fit under the roof.
- Rust starts where thrown mud stays wet: the corners of the cab behind the doors, then the sills, the lips of the wheel arches and the feet of the front wings. It comes from inside, so it shows as blisters before it shows as holes.
- Sources: vehiclesizes.com (sizes), offroadtents.com (bed lengths), slashgear.com, raybuck.com, holley.com and fatfender.com (where trucks rust). Facts only, no pictures or text taken.

**From general knowledge, not measured**
- A tailgate is 5 to 6 cm thick: a pressed skin with a raised rim, an inner skin with ribs, two straps, a latch in the middle of the top edge.
- Clear coat dies on the bonnet and roof first, in patches with a hard edge. Doors keep their colour for decades.
- Mud leaves the tyre at its back and flies in a fan up to the height of the door handle. Dust stays on the windscreen outside the two arcs of the wipers.
- Car parks leave long level scrapes on corners and doors; tow hooks fold number plates; one hub cap is always missing.
- On the dash: receipts against the glass, a map, sunglasses, a paper cup, somebody's cap.

**Where things are in the code** (`pickup.py`)
- The bed keeps its flat floor at 0.70 m. Cargo stands only where a standing body cannot reach: beyond 0.66 m to either side, in front of z 1.10 and in the back corners. Measured against the boxes in `specs.ts`.
- Seat backs end at 1.36 m and have no headrests, and the back window reaches from 1.17 to 1.70 m, so that the people in the cab are seen from the chase camera.
- Wear is a skin of its own, 2 mm above the paint (`wear()`, pictures in `decals.mjs`). It is never simplified. The paint below it keeps its shape to 1.8 mm for the same reason.
- `edge` on lamps tells two lamps of the same material apart: 1 on the high beam and on the brake lamp, 0 on the dipped beam and the tail lamp. The game ignores it until `hooks/` is in.
