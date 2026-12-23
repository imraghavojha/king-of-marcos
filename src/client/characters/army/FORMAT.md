# Army asset handoff

The renderer reads the [published layout](../../../../tools/characters/army/PACK.md) from the characters pack. No new binary fields are required. The asset order is significant for the six expression channels, 40 joints, 256-byte frames, material slots and local indices below 16,384.

The coat shader samples hide and coverage separately from the 20 detail layers. The coat multiplier uses linear RGB, and the fur layer supplies close surface detail. Mane and tail coverage uses the cutout pass. A barded horse wears the tail alone. The rider follows the cached track of horse joint 30 through its parent chain, with the origin 86 cm below the saddle. The extra shield offset has been removed.

Animation selection checks the unit tag first, then the common stance. Animal clips never enter the human lookup. The runtime also maps the simulation's operate, kneel, carry, attackHigh and cheer actions to the relevant signature clips. The Champion's dismounted appearance still requires the on-foot seed from the simulation.

The stage supplies dialogue metadata and cancellation through onStageLine. The runtime decodes the corresponding voice clip offline and samples a 60 Hz amplitude envelope. No audio device or new sound asset is required. The cue starts the visual clock, so a stalled audio decoder or a change to the audio module's queue timing can affect synchronization.
