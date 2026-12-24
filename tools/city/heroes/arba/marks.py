"""Soft marks on the ground: road paint, stains, tyre tracks, silt. Each area is one draped sheet of cards, blended over the paving.

    k = Marks(d, on="hedge.island")
    k.add("mark_oil_0", x, y, 1.2, 1.4, turn)      middle, width, length, turn; the card's upper edge points along +y before the turn
    k.done("lot west")
"""
import hashlib
import json
import math
from pathlib import Path

LIFT = 0.012


class Marks:
    def __init__(self, d, on):
        self.d, self.b, self.on, self.P, self.U, self.M, self.cards = d, d.b, on, [], [], [], []

    def add(self, card, x, y, w, h, turn=0.0, flip=False, lift=LIFT):
        """Follows the ground in steps of about a metre."""
        if card not in self.cards:
            self.cards.append(card)
        k = self.cards.index(card)
        nx, ny = max(1, math.ceil(w / 1.1)), max(1, math.ceil(h / 1.1))
        c, s = math.cos(turn), math.sin(turn)

        def at(i, j):
            u, v = (i / nx - 0.5) * w, (j / ny - 0.5) * h
            X, Y = x + u * c - v * s, y + u * s + v * c
            return (X, Y, self.b.ground(X, Y) + lift), ((1 - i / nx) if flip else i / nx, j / ny)
        for i in range(nx):
            for j in range(ny):
                q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
                for a in (0, 1, 2, 0, 2, 3):
                    self.P.append(q[a][0])
                    self.U.append(q[a][1])
                self.M += [k, k]

    def number(self, n, x, y, turn, size=0.42):
        s = str(n)
        for i, ch in enumerate(s):
            u = (i - (len(s) - 1) / 2) * size * 0.66
            self.add(f"mark_digit_{ch}", x + u * math.cos(turn), y + u * math.sin(turn), size * 0.66, size, turn)

    def done(self, depth="big"):
        import numpy as np
        if not self.P:
            return
        cx, cy = (sum(p[i] for p in self.P) / len(self.P) for i in (0, 1))
        cz = self.b.ground(cx, cy)
        P = np.round(np.array(self.P, np.float32) - np.array([cx, cy, cz], np.float32), 4)
        key = "skin-" + hashlib.sha1(P.tobytes() + repr(self.cards).encode()).hexdigest()[:12]
        n, data = len(P), {}
        for lod in (0, 1):
            data.update({f"p{lod}": P, f"n{lod}": np.tile(np.array([0, 0, 1], np.float32), (n, 1)), f"u{lod}": np.array(self.U, np.float32), f"m{lod}": np.array(self.M, np.int32), f"a{lod}": np.ones(n, np.float32)})
        np.savez(Path("/tmp/arba/props") / f"{key}.npz", specs=json.dumps([f"card:{c}" for c in self.cards]), size=P.max(0) - P.min(0), **data)
        self.d.raw(key, cx, cy, cz, 0.0, self.on, depth=depth)
        print(f"marks: {n // 3} triangles, {len(self.cards)} cards")
