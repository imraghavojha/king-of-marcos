"""The figure as capsules from behind, without browser and graphics chip: measure.ts --sticks file, then
python3 sticks.py file out.jpg "walk off:1.5:0.09" "sprint:1.6:0.05" ...   leg of the course : seconds into it : seconds between pictures   [--side]"""
import json, math, sys
from PIL import Image, ImageDraw, ImageFont
rows, out = json.load(open(sys.argv[1])), sys.argv[2]; asks = [a for a in sys.argv[3:] if a != "--side"]; side = "--side" in sys.argv
W, H, N = 170, 300, 12; im = Image.new("RGB", (W * N, H * len(asks)), (150, 146, 140)); d = ImageDraw.Draw(im); font = ImageFont.load_default()
L = (60, 110, 200); R = (220, 120, 50); T = (70, 95, 70); S = (225, 190, 160)
BONES = [(20, 21, .075, L), (21, 22, .055, L), (22, 23, .04, (30, 50, 100)), (24, 25, .075, R), (25, 26, .055, R), (26, 27, .04, (110, 55, 20)), (0, 2, .12, T), (2, 3, .14, T), (7, 14, .07, T), (3, 4, .06, S), (4, 5, .06, S), (7, 8, .048, L), (8, 9, .036, L), (14, 15, .048, R), (15, 16, .036, R)]
for k, a in enumerate(asks):
    leg, at, step = a.split(":"); first = next(i for i, r in enumerate(rows) if r["leg"] == leg)
    for n in range(N):
        r = rows[min(len(rows) - 1, first + round((float(at) + n * float(step)) * 60))]; yaw = r["w"] + (math.pi / 2 if side else 0); c, s = math.cos(yaw), math.sin(yaw); b = r["body"]
        def put(p):
            x, y, z = p[0] - b[0], p[1] - b[1], p[2] - b[2]; X = x * c - z * s; Z = x * s + z * c; far = 3.1 - Z; f = 330 / far; return W * n + W / 2 + X * f, H * k + 235 - (y - 1.0) * f, f, far
        J = r["j"]; P = [put(J[i * 3:i * 3 + 3]) for i in range(28)]; q = r["g"][3:]; g = r["g"][:3]; fwd = [-2 * (q[0] * q[2] + q[3] * q[1]), -2 * (q[1] * q[2] - q[3] * q[0]), -(1 - 2 * (q[0] ** 2 + q[1] ** 2))]
        gun = [put([g[i] + fwd[i] * t for i in range(3)]) for t in (-.3, .55)]
        things = [(max(P[i][3], P[j][3]) - (0 if i != 0 and i != 2 else .05), P[i], P[j], w, col) for i, j, w, col in BONES] + [(max(gun[0][3], gun[1][3]), gun[0], gun[1], .025, (20, 20, 20))]
        for _, p, e, w, col in sorted(things, key=lambda t: -t[0]):
            r0 = w * (p[2] + e[2]) / 2; d.line((p[0], p[1], e[0], e[1]), fill=col, width=max(2, round(r0 * 2)))
            for z in (p, e): d.ellipse((z[0] - r0, z[1] - r0, z[0] + r0, z[1] + r0), fill=col)
        h = P[5]; d.ellipse((h[0] - .1 * h[2], h[1] - .2 * h[2], h[0] + .1 * h[2], h[1] + .03 * h[2]), fill=S)
    d.text((4, H * k + 3), leg, fill=(255, 255, 255), font=font)
im.save(out, quality=88)
