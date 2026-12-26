"""Where everything lies on the one picture all things share: 2048 pixels square, 1024 to a metre. Strips repeat to the side, prints do not."""
SIZE, METRE = 2048, 1024
#        name      top  height
STRIPS = dict(pine=(0, 384), paint=(384, 256), steel=(640, 96), zinc=(736, 192), cloth=(928, 224), rope=(1152, 32), vinyl=(1184, 128), card=(1312, 64), pages=(1376, 48), webbing=(1424, 48))
#        name        left  top   wide high
PRINTS = {f'wrap{i}': (4 + 341 * i, 1476, 332, 248) for i in range(6)}
PRINTS.update(page=(4, 1732, 238, 312), sale=(254, 1732, 162, 312), ammo=(428, 1732, 420, 228), badge=(428, 1968, 200, 76), patch=(636, 1968, 124, 76), cross=(856, 1732, 160, 160), lid=(856, 1900, 160, 144),
              label=(1024, 1732, 320, 200), stamp=(1024, 1940, 200, 100), box0=(1352, 1732, 118, 152), box1=(1352, 1892, 118, 152), tissue=(1848, 1732, 192, 200), burnt=(1848, 1940, 192, 104))
PRINTS.update(beer=(1236, 1948, 104, 92), letter=(1478, 1732, 362, 248), address=(1478, 1988, 140, 56), stencil=(1626, 1988, 214, 56), record=(768, 1968, 80, 38), rust=(768, 2012, 80, 32))
# The falcon has a picture of its own, 2048 pixels to a metre: only who meets one needs it.
FEATHERS = (2048, 344)
PLUMAGE = dict(plumage=(4, 4, 740, 330), primary=(752, 4, 400, 60), secondary=(752, 72, 400, 60), tailfeather=(752, 140, 400, 60), under=(752, 208, 400, 60), undertail=(752, 276, 400, 58), covert=(1160, 4, 480, 160),
               undercovert=(1160, 172, 480, 160), horn=(1648, 4, 128, 64), talon=(1648, 76, 128, 128), leather=(1784, 4, 256, 64), brass=(1784, 76, 64, 64), eye=(1856, 76, 64, 64))
