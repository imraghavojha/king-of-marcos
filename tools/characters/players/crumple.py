"""Folds for the cloth shader, from a real simulation: a sheet pushed together and left to buckle. blender -b --factory-startup --python crumple.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cloth import *  # noqa: E402,F401,F403

n, size = 150, 0.5; u = np.linspace(-size / 2, size / 2, n); X, Z = np.meshgrid(u, u); g = np.random.default_rng(5); f = np.fft.fft2(g.standard_normal((n, n))); q = np.hypot(np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None]); bump = np.real(np.fft.ifft2(f * np.exp(-((q * 26 - 1) ** 2) * 3))); bump = bump / bump.std() * 0.004
v = np.stack([X, bump, Z], 2).reshape(-1, 3); faces = [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(n - 1) for j in range(n - 1)]
# The spare cloth has nowhere to go but up and down, between two boards.
pin = np.maximum(np.maximum(smooth(size / 2 - 0.004, size / 2, np.abs(v[:, 0])), smooth(size / 2 - 0.004, size / 2, np.abs(v[:, 2]))), 0)
s = bpy.context.scene; s.gravity = (0, 0, 0); ob = _object("sheet", v, faces) if "_object" in globals() else None
if ob is None:
    import kitlib; ob = kitlib._object("sheet", v, faces)
m = ob.modifiers.new("cloth", "CLOTH"); st = m.settings; st.quality = 5; st.mass = 0.2; st.tension_stiffness = st.compression_stiffness = 14; st.shear_stiffness = 6; st.bending_stiffness = 0.35; st.air_damping = 4; st.shrink_min = -0.085; vg = ob.vertex_groups.new(name="pin"); [vg.add([int(i)], 1.0, "REPLACE") for i in np.flatnonzero(pin > 0.5)]; st.vertex_group_mass = "pin"; m.collision_settings.use_collision = False; m.point_cache.frame_start, m.point_cache.frame_end = 1, 34
for fr in range(1, 35):
    s.frame_set(fr)
ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh(); out = np.array([p.co for p in em.vertices]); print("height", np.ptp(out[:, 1]), "std", out[:, 1].std()); (B.WORK / "built").mkdir(exist_ok=True, parents=True); np.save(B.WORK / "built/crumple.npy", out.reshape(n, n, 3))
