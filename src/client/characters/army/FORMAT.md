# Army asset handoff

The runtime now uses the characters pack at `characters/army/`. The duplicate `army/` tree can be retired by the pack owner. No binary change is required for the current human parts or clips.

Please keep the current 40-joint order, 256-byte motion frames, material slots and local indices below 16,384. Please document animal joints, saddle offsets, bind orientations and new clip names in PACK.md as they become available. A seated hip reference and shield strap clearance would help with crew seating and sleeve intersections. The current human shader moves the shield outward by 10.5 cm in chest space to reduce clipping.

## Animals and second pass

Mail normals and reflectance are present. The runtime is prepared for horse_body, horse_mane, horse_tack, horse_barding_{cloth,mail,plate}, dog_body, dog_collar and dog_coat with the joint indices in beasts.py. Please append horse and dog to motion.json skeletons after the human (indices 1 and 2 respectively), use clip.skeleton and include a gait or idle in each clip name. The shader can also use a procedural gait with the published rest frame. Please document the hide texture name and channels when ready.
