"""The sheet of prints: notices, control panels, screens, plates and scratched panes, one layer of the building textures.

Drawn here, not photographed. A model names a print and lays it on a flat face (kit.py `spots`, landmark-ingram/shop).
prints.json beside this file says where each one lies: x, y, width, height in pixels of 1024. Real makers' names are
changed by one letter, as in content/names.ts.

    tools/geo/.venv/bin/python -I tools/city/buildings/prints.py out.png     writes the sheet to look at, and prints.json
"""

import json
import math
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
SIZE, S, PAD, FINER = 1024, 4, 3, 1.4  # FINER: how much larger than its w x h a print lies on the sheet
BOLD, PLAIN, MONO = (
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/System/Library/Fonts/Menlo.ttc",
)
INK, PAPER, RED, YEL, GRN, BLU, GREY = "#16171a", "#e6e2d6", "#b3231c", "#e0b02a", "#1f7a46", "#24528c", "#8d9192"


def font_at(name, size):
    # Build machines without macOS use the system's metric-compatible faces.
    try:
        return ImageFont.truetype(name, size)
    except OSError:
        fallback = {BOLD: "LiberationSans-Bold.ttf", PLAIN: "LiberationSans-Regular.ttf", MONO: "LiberationMono-Regular.ttf"}
        try:
            return ImageFont.truetype(fallback[name], size)
        except OSError:
            return ImageFont.load_default(size=size)


class Tile:
    """One print, drawn four times too large. `rough` 0..1 is its shine: glass 0.08, paper 0.9."""

    def __init__(self, w, h, ground, rough=0.55):
        self.w, self.h, self.rough = w, h, rough
        self.im = Image.new("RGB", (w * S, h * S), ground)
        self.d = ImageDraw.Draw(self.im)
        self.gloss = Image.new("L", (w * S, h * S), int(rough * 255))
        self.g = ImageDraw.Draw(self.gloss)

    def box(self, x, y, w, h, fill, r=0, line=None, gloss=None):
        a = [x * S, y * S, (x + w) * S - 1, (y + h) * S - 1]
        self.d.rounded_rectangle(a, r * S, fill=fill, outline=line, width=S // 2 if line else 0)
        if gloss is not None:
            self.g.rectangle(a, fill=int(gloss * 255))

    def text(self, x, y, s, size, fill=INK, font=BOLD, at="la", wide=None):
        f = font_at(font, max(4, round(size * S)))
        if wide:
            while f.getlength(s) > wide * S and size > 2:
                size *= 0.96
                f = font_at(font, max(4, round(size * S)))
        self.d.text((x * S, y * S), s, fill, f, anchor=at)

    def line(self, pts, fill, w=1.0):
        self.d.line([(x * S, y * S) for x, y in pts], fill=fill, width=max(1, round(w * S)), joint="curve")

    def disc(self, x, y, r, fill, line=None, w=1.0):
        self.d.ellipse(
            [(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=fill, outline=line, width=round(w * S) if line else 0
        )

    def poly(self, pts, fill):
        self.d.polygon([(x * S, y * S) for x, y in pts], fill=fill)

    def worn(self, r, much=1.0, dark=(70, 62, 50)):
        """Finger marks, stains and thin scratches."""
        a = np.asarray(self.im, np.float32)
        h, w = a.shape[:2]
        n = (
            np.asarray(
                Image.fromarray(
                    (np.random.default_rng(r.randrange(1 << 30)).random((max(3, h // 48), max(3, w // 48))) * 255).astype(np.uint8)
                ).resize((w, h), Image.BICUBIC),
                np.float32,
            )
            / 255
        )
        k = np.clip((n - 0.45) * 0.5, 0, 0.3)[..., None] * much
        self.im = Image.fromarray((a * (1 - k) + np.array(dark) * k).clip(0, 255).astype(np.uint8))
        self.d = ImageDraw.Draw(self.im)
        for _ in range(int(5 * much)):
            x, y = r.uniform(0, self.w), r.uniform(0, self.h)
            a = r.uniform(-0.6, 0.6)
            l = r.uniform(4, 18)
            self.d.line([x * S, y * S, (x + l * math.cos(a)) * S, (y + l * math.sin(a)) * S], fill=(168, 164, 154), width=1)


def triangle(t, x, y, s, fill=YEL):
    t.poly([(x, y - s), (x + s, y + s * 0.8), (x - s, y + s * 0.8)], INK)
    t.poly([(x, y - s * 0.72), (x + s * 0.76, y + s * 0.66), (x - s * 0.76, y + s * 0.66)], fill)
    t.text(x, y + s * 0.18, "!", s * 1.15, at="mm")


def keys(t, x, y, w, h, cols, rows, r, dark=True, gap=1.4):
    cw, ch = w / cols, h / rows
    for j in range(rows):
        for i in range(cols):
            c = r.choice(("#d9d9d2", "#d9d9d2", "#c9c9c2", "#e6e4da")) if dark else r.choice(("#25272a", "#2b2d31"))
            if dark and r.random() < 0.12:
                c = r.choice((GRN, RED, YEL, BLU))
            t.box(x + i * cw + gap / 2, y + j * ch + gap / 2, cw - gap, ch - gap, c, 0.8)
            t.text(
                x + (i + 0.5) * cw,
                y + (j + 0.5) * ch,
                r.choice("0123456789XYZABCFGMNST+-."),
                ch * 0.5,
                INK if dark else "#a7a9ab",
                at="mm",
            )


def code(t, x, y, w, h, r, fill="#8fe0a0", size=5.0):
    n = int(h / size / 1.25)
    for i in range(n):
        t.text(
            x,
            y + i * size * 1.25,
            f"N{(i + 1) * 10} "
            + r.choice(
                ("G01 X{0:.3f} Y{1:.3f} F800", "G00 Z{0:.2f}", "G02 X{0:.2f} I{1:.2f}", "M08", "T{2} M06", "G43 H{2} Z{0:.1f}")
            ).format(r.uniform(-9, 9), r.uniform(-9, 9), r.randrange(1, 9)),
            size,
            fill,
            MONO,
            wide=w,
        )


def panel(r):
    t = Tile(152, 234, "#3b3f42", 0.45)
    t.box(10, 8, 132, 92, "#17191b", 3)
    t.box(15, 13, 122, 82, "#10231c", 1, gloss=0.12)
    code(t, 19, 17, 62, 70, r)
    t.box(86, 17, 46, 36, "#1b3b30", 0)
    t.box(86, 57, 46, 32, "#16302a", 0)
    for i, a in enumerate("XYZ"):
        t.text(89, 19 + i * 11, f"{a} {r.uniform(-400, 400):8.3f}", 6.4, "#ffd36a", MONO)
    t.line([(89, 84), (97, 70), (106, 76), (118, 62), (128, 66)], "#7fd0ff", 1)
    keys(t, 10, 106, 92, 74, 7, 6, r)
    keys(t, 106, 106, 36, 48, 3, 4, r)
    for i in range(2):
        t.disc(28 + i * 36, 204, 13, "#16181a")
        t.disc(28 + i * 36, 204, 9, "#2b2e31")
        t.line([(28 + i * 36, 204), (28 + i * 36 + 7, 197)], "#e8e8e2", 1.6)
        [
            t.line(
                [
                    (28 + i * 36 + 14 * math.cos(a), 204 + 14 * math.sin(a)),
                    (28 + i * 36 + 16 * math.cos(a), 204 + 16 * math.sin(a)),
                ],
                "#c9c9c2",
                0.7,
            )
            for a in [2.4 + k * 0.48 for k in range(10)]
        ]
    t.box(88, 186, 14, 14, GRN, 2)
    t.text(95, 193, "START", 3.6, "#fff", at="mm")
    t.box(88, 204, 14, 14, RED, 2)
    t.text(95, 211, "HOLD", 3.6, "#fff", at="mm")
    t.text(126, 226, "STOP", 5, "#e8e8e2", at="mm")
    t.worn(r, 0.9)
    return t


def small_panel(r):
    t = Tile(96, 40, "#2a2d30", 0.45)
    t.box(5, 5, 34, 18, "#0f1512", 1, gloss=0.12)
    t.text(36, 20, "1240", 12, "#ff7a50", MONO, "rs")
    t.text(22, 27, "RPM", 5, "#c9c9c2", at="ma")
    for i in range(3):
        t.disc(52 + i * 16, 14, 6, "#141517", "#8b8d8f", 0.6)
        t.line([(52 + i * 16, 14), (52 + i * 16 + 3, 10)], "#e8e8e2", 1)
    t.text(52, 27, "FEED", 5, "#c9c9c2", at="ma")
    t.text(68, 27, "SPEED", 5, "#c9c9c2", at="ma")
    t.text(84, 27, "DIR", 5, "#c9c9c2", at="ma")
    t.worn(r)
    return t


def dro(r):
    t = Tile(72, 48, "#cfcabb", 0.5)
    for i, a in enumerate("XYZ"):
        t.box(12, 4 + i * 14, 42, 11, "#141210", 1, gloss=0.12)
        t.text(52, 13 + i * 14, f"{r.uniform(-200, 200):.2f}", 9.5, "#58e07a", MONO, "rs")
        t.text(3, 5 + i * 14, a, 8)
        t.box(57, 4 + i * 14, 11, 11, "#3b3e41", 1)
    return t


def screen(r):
    t = Tile(108, 66, "#0d1117", 0.1)
    t.box(3, 3, 102, 5, "#24324a")
    code(t, 5, 11, 46, 50, r, "#9fb6c9", 4.2)
    t.box(55, 11, 49, 38, "#1a2230")
    for i in range(5):
        t.line(
            [(60 + i * 3, 44 - i * 3), (78 + i * 2, 16 + i * 2), (98 - i * 3, 40 - i * 3), (60 + i * 3, 44 - i * 3)],
            "#e0953a" if i % 2 else "#58b0e0",
            0.6,
        )
    t.box(55, 53, 30, 4, "#2f7a4a")
    t.text(88, 52, "62%", 5, "#c9d2da")
    return t


def plate(name, small, ground, ink, w=112, h=34, bar=RED):
    def make(r):
        t = Tile(w, h, ground, 0.4)
        t.box(0, 0, w, h, ground, 0, "#6d7072")
        t.box(3, 3, h - 6, h - 6, bar, 2)
        t.text(3 + (h - 6) / 2, h / 2, name[0], h * 0.55, "#fff", at="mm")
        t.text(h + 1, h * (0.08 if small else 0.2), name, h * 0.52, ink, wide=w - h - 5)
        if small:
            t.text(h + 1, h * 0.64, small, h * 0.22, ink, wide=w - h - 5)
        t.worn(r, 0.8)
        return t

    return make


def notice(head, lines, colour, w, h, ink="#fff", ground=PAPER, mark=False):
    def make(r):
        t = Tile(w, h, ground, 0.6)
        t.box(0, 0, w, h, ground, 2, INK)
        t.box(2, 2, w - 4, h * 0.3, colour, 2)
        t.text(w / 2, 2 + h * 0.15, head, h * 0.21, ink, at="mm", wide=w - 10)
        x = w / 2 + (w * 0.14 if mark else 0)
        n = len(lines)
        if mark:
            triangle(t, w * 0.17, h * 0.64, h * 0.17)
        for i, l in enumerate(lines):
            t.text(
                x,
                h * (0.34 + 0.6 * (i + 0.5) / n),
                l,
                min(h * 0.6 / n * 0.72, h * 0.16),
                at="mm",
                wide=(w - 8) * (0.62 if mark else 1),
            )
        t.worn(r, 0.8)
        return t

    return make


def rules(r):
    t = Tile(112, 164, "#f0ede2", 0.7)
    t.box(0, 0, 112, 164, "#f0ede2", 0, INK)
    t.box(0, 0, 112, 26, "#501214")
    t.text(56, 9, "MAKERSPACE", 12, "#eee8da", at="mm")
    t.text(56, 20, "SHOP RULES", 7, "#eee8da", at="mm")
    for i, l in enumerate(
        (
            "Eye protection at all times",
            "Closed shoes. Long hair tied",
            "No gloves near a turning spindle",
            "No loose sleeves, no jewelry",
            "Never work alone after 10 pm",
            "Ask before you use a machine",
            "Know where the stop button is",
            "Clean up. Then clean up again",
        )
    ):
        y = 34 + i * 15.6
        t.disc(11, y + 5, 5, "#24528c")
        t.text(11, y + 5, str(i + 1), 6.5, "#fff", at="mm")
        t.text(20, y + 1.5, l, 6.4, INK, PLAIN, wide=88)
    t.worn(r)
    return t


def eyes(r):
    t = Tile(80, 104, "#f0ede2", 0.6)
    t.box(0, 0, 80, 104, "#f0ede2", 2, INK)
    t.disc(40, 38, 31, BLU)
    t.disc(40, 38, 19, "#f2f2ee")
    t.box(18, 29, 44, 4, "#16171a")
    t.box(22, 25, 17, 13, "#16171a", 5)
    t.box(41, 25, 17, 13, "#16171a", 5)
    t.box(25, 28, 11, 7, "#6d93b8", 3)
    t.box(44, 28, 11, 7, "#6d93b8", 3)
    t.text(40, 80, "WEAR EYE", 11.5, at="mm")
    t.text(40, 93, "PROTECTION", 11.5, at="mm", wide=74)
    t.worn(r)
    return t


def extinguisher(r):
    t = Tile(34, 124, "#b3231c", 0.45)
    t.box(1.5, 1.5, 31, 121, "#b3231c", 1, "#f0ede2")
    for i, c in enumerate("FIRE"):
        t.text(17, 9 + i * 7.5, c, 7.6, "#fff", at="mm")
    for i, c in enumerate("EXTINGUISHER"[:12]):
        t.text(17, 41 + i * 5.1, c, 5.6, "#fff", at="mm")
    t.poly([(17, 121), (7, 109), (13.5, 109), (13.5, 103), (20.5, 103), (20.5, 109), (27, 109)], "#fff")
    return t


def sheet(r):
    t = Tile(72, 96, "#e9e5d8", 0.85)
    t.text(36, 7, "MACHINE LOG", 7.5, at="mm")
    for i in range(13):
        y = 15 + i * 6
        t.line([(4, y), (68, y)], "#8b887c", 0.4)
        if i < 10:
            t.text(6, y + 1.2, r.choice(("J. Ortiz", "M. Lee", "R. Banks", "T. Vo", "S. Hart", "A. Cruz")), 4.4, "#2b3a78", PLAIN)
            t.text(40, y + 1.2, f"12/{r.randrange(1, 22):02d}  {r.randrange(8, 22)}:{r.randrange(6)}0", 4.0, "#2b3a78", PLAIN)
    for x in (4, 38, 68):
        t.line([(x, 15), (x, 87)], "#8b887c", 0.4)
    t.worn(r, 1.3)
    return t


def plan(r):
    t = Tile(128, 92, "#dfe3e2", 0.85)
    t.box(3, 3, 122, 86, "#dfe3e2", 0, "#3b4048")
    c = "#2a3444"
    t.disc(40, 42, 24, None, c, 0.7)
    t.disc(40, 42, 9, None, c, 0.7)
    t.line([(10, 42), (70, 42)], c, 0.35)
    t.line([(40, 12), (40, 72)], c, 0.35)
    for i in range(6):
        a = i * math.pi / 3
        t.disc(40 + 17 * math.cos(a), 42 + 17 * math.sin(a), 2.6, None, c, 0.6)
    t.box(80, 18, 34, 48, None, 0, c)
    t.line([(80, 33), (114, 33)], c, 0.4)
    t.line([(97, 14), (97, 70)], c, 0.35)
    t.line([(16, 76), (64, 76)], c, 0.4)
    t.text(40, 75, "48.00", 5, c, PLAIN, "mb")
    t.box(82, 74, 43, 15, None, 0, c)
    t.text(85, 76, "FIXTURE PLATE", 4.4, c)
    t.text(85, 82, "ENGR 3315  SHT 1", 4, c, PLAIN)
    t.worn(r, 1.2)
    return t


def pane(seed):
    def make(r):
        """A door's window from outside: the dark inside of the machine, coolant run down, thousands of scratches from chips."""
        w, h = 168, 152
        t = Tile(w, h, "#15191b", 0.1)
        t.poly([(0, h), (0, h * 0.72), (w * 0.3, h * 0.6), (w, h * 0.66), (w, h)], "#23292b")
        t.box(w * 0.42, 0, w * 0.2, h * 0.42, "#2c3336")
        t.box(w * 0.46, h * 0.42, w * 0.12, h * 0.1, "#454c4f")
        t.box(w * 0.22, h * 0.68, w * 0.58, h * 0.07, "#3a4144")
        t.im = t.im.filter(ImageFilter.GaussianBlur(9))
        t.d = ImageDraw.Draw(t.im)
        over = Image.new("L", t.im.size, 0)
        o = ImageDraw.Draw(over)
        for _ in range(420):
            x, y, a, l = r.uniform(0, w), h * (1 - r.random() ** 1.4), r.gauss(0.5 if seed else -0.4, 0.8), r.uniform(1, 9)
            o.line([x * S, y * S, (x + l * math.cos(a)) * S, (y + l * math.sin(a)) * S], fill=r.randrange(18, 95), width=1)
        for _ in range(26):
            x, y, l = r.uniform(0, w), r.uniform(0, h * 0.7), r.uniform(15, 70)
            for k in range(12):
                q = x + math.sin(k * 0.8 + x) * 1.2
                o.line(
                    [q * S, (y + l * k / 12) * S, q * S, (y + l * (k + 1) / 12) * S],
                    fill=int(30 * (1 - k / 14)),
                    width=r.choice((3, 4, 6)),
                )
        for _ in range(170):
            x, y, q = r.uniform(0, w), r.uniform(0, h), r.uniform(0.2, 0.8)
            o.ellipse([(x - q) * S, (y - q) * S, (x + q) * S, (y + q) * S], fill=r.randrange(30, 90))
        haze = Image.new("L", t.im.size, 0)
        q = ImageDraw.Draw(haze)
        q.ellipse([w * 0.1 * S, h * 0.25 * S, w * 0.85 * S, h * 1.05 * S], fill=46)
        q.polygon([(w * 0.12 * S, 0), (w * 0.3 * S, 0), (w * 0.08 * S, h * S), (-w * 0.1 * S, h * S)], fill=60 if seed else 20)
        haze = haze.filter(ImageFilter.GaussianBlur(46))
        t.im.paste((150, 156, 150), (0, 0), over)
        t.im.paste((112, 122, 120), (0, 0), haze)
        t.gloss = Image.eval(over, lambda v: min(255, 24 + v * 2))
        return t

    return make


def lid(r):
    t = Tile(160, 76, "#1c1b22", 0.08)
    o = Image.new("L", t.im.size, 0)
    q = ImageDraw.Draw(o)
    q.polygon([(20 * S, 0), (52 * S, 0), (30 * S, 76 * S), (-4 * S, 76 * S)], fill=70)
    q.polygon([(96 * S, 0), (106 * S, 0), (84 * S, 76 * S), (74 * S, 76 * S)], fill=40)
    t.im.paste((120, 120, 132), (0, 0), o.filter(ImageFilter.GaussianBlur(22)))
    t.d = ImageDraw.Draw(t.im)
    for i in range(9):
        t.line([(8, 8 + i * 7.5), (152, 8 + i * 7.5)], "#2c2b33", 0.6)
    t.box(58, 26, 40, 24, "#5a452e")
    t.worn(r, 0.7)
    return t


def swarf(r):
    t = Tile(100, 100, "#2c2d2c", 0.4)
    for _ in range(900):
        x, y, q, a = r.uniform(-4, 104), r.uniform(-4, 104), r.uniform(1, 4.2), r.uniform(0, 360)
        g = r.randrange(70, 215)
        c = (g, int(g * r.uniform(0.94, 1)), int(g * r.uniform(0.82, 0.98)))
        t.d.arc([(x - q) * S, (y - q) * S, (x + q) * S, (y + q) * S], a, a + r.uniform(80, 270), fill=c, width=r.choice((2, 3, 5)))
    return t


def dust(r):
    t = Tile(100, 80, "#a3a19a", 0.8)
    for _ in range(2600):
        x, y = r.gauss(50, 22), r.gauss(40, 17)
        q = r.uniform(0.3, 1.3)
        g = r.uniform(0.75, 1.15)
        t.d.polygon(
            [((x + q * math.cos(a)) * S, (y + q * 0.6 * math.sin(a)) * S) for a in (r.random(), 2 + r.random(), 4 + r.random())],
            fill=(int(176 * g), int(146 * g), int(102 * g)),
        )
    return t


def hazard(r):
    t = Tile(256, 20, YEL, 0.5)
    [t.poly([(i * 20, 20), (i * 20 + 10, 20), (i * 20 + 22, 0), (i * 20 + 12, 0)], INK) for i in range(-2, 14)]
    t.worn(r, 1.3)
    return t


def label(r):
    t = Tile(56, 40, "#efece2", 0.7)
    x = 5
    while x < 50:
        w = r.choice((0.7, 1.2, 2))
        t.box(x, 5, w, 13, INK)
        x += w + r.choice((0.8, 1.4))
    for i, w in enumerate((44, 36, 40, 24)):
        t.box(5, 22 + i * 4, w, 1.6, "#55564f")
    return t


def fragile(r):
    t = Tile(96, 48, "#c9a779", 0.85)
    t.box(0, 0, 96, 48, "#a88457")
    t.text(48, 16, "THIS SIDE UP", 12.5, "#6b1a12", at="mm", wide=88)
    for x in (22, 48, 74):
        t.poly([(x, 25), (x - 7, 34), (x + 7, 34)], "#6b1a12")
        t.box(x - 2, 33, 4, 11, "#6b1a12")
    return t


def wet(r):
    t = Tile(56, 112, YEL, 0.5)
    t.text(28, 12, "CAUTION", 11, at="mm", wide=50)
    t.text(28, 100, "WET FLOOR", 9, at="mm", wide=50)
    t.poly([(28, 26), (50, 66), (6, 66)], INK)
    t.poly([(28, 33), (45, 63), (11, 63)], YEL)
    t.disc(31, 45, 3, INK)
    t.line([(29, 48), (24, 56), (31, 59)], INK, 2.4)
    t.line([(28, 50), (36, 53)], INK, 1.8)
    t.line([(24, 56), (17, 55)], INK, 1.8)
    t.text(28, 82, "!", 24, at="mm")
    t.worn(r)
    return t


def outlet(r):
    t = Tile(28, 44, "#c9c8c0", 0.4)
    for y in (12, 32):
        t.box(6, y - 8, 16, 16, "#e4e2d8", 5)
        t.box(10, y - 5, 1.6, 6, INK)
        t.box(16.4, y - 5, 1.6, 6, INK)
        t.disc(14, y + 4, 1.7, INK)
    t.disc(14, 22, 1.2, "#8b8d8f")
    return t


def breaker(r):
    t = Tile(64, 60, "#a3a6a5", 0.5)
    t.box(2, 2, 60, 56, "#a3a6a5", 1, "#6d7072")
    t.box(22, 8, 20, 22, "#1b1c1e", 1)
    t.box(28, 11, 8, 9, "#3a3c3f")
    t.text(32, 25, "ON", 5, "#e0e0da", at="mm")
    t.box(12, 36, 40, 9, "#e9e5d8")
    t.text(32, 40.5, f"LP-{r.randrange(1, 5)}  208V", 6.5, at="mm")
    [t.disc(x, y, 1.4, "#6d7072") for x in (6, 58) for y in (6, 54)]
    t.worn(r)
    return t


def keyboard(r):
    t = Tile(88, 34, "#17181a", 0.6)
    keys(t, 2, 2, 84, 30, 14, 5, r, False, 0.9)
    return t


def clock(r):
    t = Tile(84, 84, "#17181a", 0.3)
    t.disc(42, 42, 41, "#17181a")
    t.disc(42, 42, 37, "#ecebe4")
    for i in range(60):
        a = i * math.pi / 30
        q = 31 if i % 5 else 28
        t.line(
            [(42 + q * math.sin(a), 42 - q * math.cos(a)), (42 + 34 * math.sin(a), 42 - 34 * math.cos(a))],
            INK,
            0.6 if i % 5 else 1.8,
        )
    for i in range(1, 13):
        a = i * math.pi / 6
        t.text(42 + 22 * math.sin(a), 42 - 22 * math.cos(a), str(i), 8.5, at="mm")
    for a, l, w in ((4.02, 15, 2.4), (2.62, 26, 1.7)):
        t.line([(42 - 5 * math.sin(a), 42 + 5 * math.cos(a)), (42 + l * math.sin(a), 42 - l * math.cos(a))], INK, w)
    t.disc(42, 42, 2.4, RED)
    return t


def exit_(r):
    t = Tile(96, 48, "#e9e6da", 0.4)
    t.text(48, 25, "EXIT", 34, "#c01d15", at="mm", wide=70)
    t.poly([(4, 24), (11, 17), (11, 31)], "#c01d15")
    t.box(0, 0, 96, 48, None, 0, "#8b8d8f")
    return t


def exhaust(r):
    t = Tile(116, 14, "#e9e6da", 0.6)
    t.text(58, 7, "LAB EXHAUST AIR", 9.6, at="mm", wide=110)
    return t


def air(r):
    t = Tile(116, 14, "#24528c", 0.5)
    t.text(58, 7, "COMPRESSED AIR  90 PSI", 9.4, "#fff", at="mm", wide=110)
    return t


def board(r):
    """The whiteboard: a class nobody finished."""
    t = Tile(248, 118, "#e9ebe8", 0.2)
    for _ in range(26):
        x, y = r.uniform(0, 240), r.uniform(0, 110)
        t.line([(x, y), (x + r.uniform(10, 50), y + r.uniform(-6, 6))], "#dfe2df", r.uniform(3, 8))
    B, R_, G = "#263a78", "#a5302a", "#2c7048"
    t.text(10, 8, "ENGR 3315 - finals: Fri 10-12", 11, B, PLAIN)
    t.line([(10, 22), (150, 22)], B, 0.8)
    for i, l in enumerate(("1. face top   0.5 mm", "2. pocket   T4  6000 rpm", "3. drill  8x  5 mm", "4. deburr !!")):
        t.text(12, 30 + i * 14, l, 9.5, INK if i < 3 else R_, PLAIN)
    t.line([(150, 88), (150, 40), (210, 40), (232, 62), (232, 88), (150, 88)], B, 1.2)
    t.disc(172, 64, 9, None, B, 1)
    t.disc(210, 70, 6, None, B, 1)
    t.line([(150, 96), (232, 96)], G, 0.8)
    t.text(191, 104, "120", 8, G, PLAIN, "mm")
    t.text(12, 96, "SPINDLE 2 IS DOWN  ask Ray", 9, R_, PLAIN)
    return t


def cork(r):
    t = Tile(150, 100, "#a57c4c", 0.95)
    a = np.asarray(t.im, np.int16) + np.random.default_rng(5).normal(0, 16, (100 * S, 150 * S, 1)).astype(np.int16)
    t.im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    t.d = ImageDraw.Draw(t.im)
    for x, y, w, h, c in (
        (8, 8, 34, 44, "#ece8dc"),
        (48, 6, 40, 28, "#e8d9a0"),
        (50, 40, 30, 40, "#ece8dc"),
        (94, 10, 46, 34, "#d8e2e6"),
        (90, 52, 26, 36, "#e6c9c0"),
        (122, 50, 22, 28, "#ece8dc"),
        (12, 60, 30, 30, "#cfe0c8"),
    ):
        t.box(x + 0.8, y + 1, w, h, "#6d5030")
        t.box(x, y, w, h, c)
        t.box(x + 3, y + 5, w - 6, 3, "#3a3d44")
        [t.box(x + 3, y + 11 + i * 3.6, (w - 6) * r.uniform(0.5, 1), 1.1, "#7a7b78") for i in range(int((h - 14) / 3.6))]
        t.disc(x + w / 2, y + 2.4, 1.6, r.choice((RED, BLU, YEL, GRN)))
    return t


PRINTS = {
    "panel": panel,
    "pane_a": pane(0),
    "pane_b": pane(1),
    "rules": rules,
    "board": board,
    "cork": cork,
    "extinguisher": extinguisher,
    "wet": wet,
    "eyes": eyes,
    "sheet": sheet,
    "plan": plan,
    "swarf": swarf,
    "dust": dust,
    "clock": clock,
    "lid": lid,
    "screen": screen,
    "warn": notice("WARNING", ("Moving parts can cut.", "Keep hands clear."), "#d9782a", 96, 64, INK, mark=True),
    "danger": notice("DANGER", ("HIGH VOLTAGE", "480 V"), RED, 96, 64, mark=True),
    "caution": notice("CAUTION", ("EYE PROTECTION", "REQUIRED BEYOND", "THIS LINE"), YEL, 112, 72, INK),
    "nofire": notice("NOTICE", ("NO OPEN FLAME", "IN THIS ROOM"), BLU, 112, 72),
    "first": notice("FIRST AID", ("Kit under the clock",), GRN, 88, 44),
    "breaker": breaker,
    "dro": dro,
    "exit": exit_,
    "fragile": fragile,
    "outlet": outlet,
    "label": label,
    "small": small_panel,
    "keys": keyboard,
    "plate_vh2": plate("VH-2YT", "HAAZ", "#d2d3ce", INK),
    "plate_tor": plate("TORMACK", "", "#d2d3ce", INK, 112, 28, "#2b2d30"),
    "plate_mill": plate("BRIDGEPORD", "SERIES 1", "#23262a", "#d9d6c8", 96, 34, "#8b1f1a"),
    "plate_jet": plate("OMAK", "WATER JET 55100", "#e4e2d6", BLU, 128, 40, BLU),
    "plate_hoist": plate("1 TON", "DO NOT STAND UNDER LOAD", "#d2a322", INK, 112, 35, INK),
    "hazard": hazard,
    "exhaust": exhaust,
    "air": air,
}
ALIAS = {"panel_small": "small"}


def sheet_of():
    """The whole sheet: linear colour is not touched here. Returns RGB and shine, 1024 square, and the places."""
    im, gloss, places = Image.new("RGB", (SIZE, SIZE), "#8b8d8f"), Image.new("L", (SIZE, SIZE), 128), {}
    tiles = {n: f(random.Random(n)) for n, f in PRINTS.items()}
    x = y = row = 0
    for t in tiles.values():
        t.w, t.h = round(t.w * FINER), round(t.h * FINER)
    for n, t in sorted(tiles.items(), key=lambda q: (-q[1].h, q[0])):
        w, h = t.w + 2 * PAD, t.h + 2 * PAD
        if x + w > SIZE:
            x, y, row = 0, y + row, 0
        if y + h > SIZE:
            raise SystemExit(f"no room for {n}")
        a, g = t.im.resize((t.w, t.h), Image.LANCZOS), t.gloss.resize((t.w, t.h), Image.LANCZOS)
        im.paste(a.resize((w, h), Image.NEAREST), (x, y))
        gloss.paste(g.resize((w, h), Image.NEAREST), (x, y))
        im.paste(a, (x + PAD, y + PAD))
        gloss.paste(g, (x + PAD, y + PAD))
        places[n] = [x + PAD, y + PAD, t.w, t.h]
        x += w
        row = max(row, h)
    for a, b in ALIAS.items():
        places[a] = places[b]
    return im, gloss, places, y + row


if __name__ == "__main__":
    im, _, places, used = sheet_of()
    im.save(sys.argv[1])
    (HERE / "prints.json").write_text(json.dumps(places, separators=(",", ":")).replace("],", "],\n ") + "\n")
    print(f"{len(places)} prints, {used} of {SIZE} rows used")
