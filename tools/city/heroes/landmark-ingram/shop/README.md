# Shared workshop parts

The local axes are x to the right, negative y toward the operator and z up. Distances are metres. Put this folder on the Python import path before importing the modules. Importing them does not generate any models.

- Build a part with `from forge_kit import Model`. Use `Model("name", seed=41, folder=your_folder)`, add boxes, turned profiles and tubes, then call `finish()`. The result is a compressed part in your folder. Set `floor=False` for ceiling and wall fixtures.
- Use `from shop import stamp, poster` in a quad-kit building. Pass `folder=your_folder` to stamp your own part. Leave that argument out to reuse the shop's `light0`, `light1`, `tray`, `clamp`, `sprinkler`, `socket`, `switchgear`, `bench` or `reel`. The light is 1.2 m long along x, attached at 0.10 m above the diffuser. The bench top is 0.92 m above the origin. The back of the socket is y = 0.
- To put an exit sign on the front of a wall, use `poster(mesh, "exit", (0, -depth / 2, 1.2), 0.45, (1, 0, 0))`. See `tools/city/buildings/prints.json` for the other names. Use `Model.print_` for a sign on a machine. U goes right and V goes down.
- Rebuild the parts with the project's NumPy Python and `tools/city/heroes/landmark-ingram/shop/models.py`. Pass one or more model names to replace only those parts. The building script reads the resulting files with the Python standard library. Keep the generated parts alongside the script when building without NumPy.
- Rebuild the signs with `tools/city/buildings/prints.py /tmp/workshop-prints.png` and the building texture arrays with `textures.py`. Rebuild all houses using these signs if their positions change. No reference photographs are used as textures.

A minimal independent model can be built from a second house with the following pattern.

```python
from forge_kit import Model
from shop import stamp

wheel = Model("wheel", folder=parts)
wheel.disc((-0.02, 0, 0.08), (0.02, 0, 0.08), 0.08, "paint#212225@0.3")
wheel.finish()
stamp(panel.mesh(None, True), "wheel", at=(0, 0, -height / 2), folder=parts)
```

Here `parts` is the second house's existing output directory and `height` is the height of its panel. Run the first three lines of model creation in the part builder, then call `stamp` during building assembly.
