"""Names and places of everything on the 2048 px decal atlas. decals.mjs draws it from the same numbers."""
import json, os
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'atlas.json')))
S = 2048
rect = lambda x, y, w, h: (x / S, y / S, (x + w) / S, (y + h) / S)
PLATE = rect(0, 0, 256, 128)
def badge(n): i = [b[0] for b in D['badges']].index(n); return rect(i % 8 * 256, 256 + i // 8 * 128, 256, 128)
GAUGE = [rect(i * 512, 768, 512, 180) for i in range(4)]
RADIO = rect(0, 960, 256, 80)
def sticker(n): i = [b[0] for b in D['stickers']].index(n); return rect(i % 8 * 256, 1152 + i // 8 * 160, 256, 160)
def sign(n): i = [b[0] for b in D['signs']].index(n); return rect(i % 2 * 1024, 1536 + i // 2 * 128, 1024, 128)
def wear(n): return rect(*D['wear'][n])
