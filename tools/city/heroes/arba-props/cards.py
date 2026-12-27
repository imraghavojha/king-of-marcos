"""Everything printed or shown on a screen, drawn here. Names and products are invented. draw() gives {name: RGBA image}."""
import math
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

S = 3  # drawn larger, then reduced
F = "/System/Library/Fonts/"
FONTS = dict(bold=(F + "Supplemental/Arial Bold.ttf", 0), sans=(F + "Supplemental/Arial.ttf", 0), black=(F + "Supplemental/Arial Black.ttf", 0), impact=(F + "Supplemental/Impact.ttf", 0),
             din=(F + "Supplemental/DIN Condensed Bold.ttf", 0), hand=(F + "Noteworthy.ttc", 1), marker=(F + "MarkerFelt.ttc", 0), serif=(F + "Supplemental/Georgia Bold.ttf", 0),
             mono=(F + "Menlo.ttc", 0), round=(F + "Supplemental/Arial Rounded Bold.ttf", 0), rock=(F + "Supplemental/Rockwell.ttc", 0), futura=(F + "Supplemental/Futura.ttc", 0), body=(F + "Supplemental/Georgia.ttf", 0))
CARDS = {}


def card(w, h):
    def wrap(f):
        CARDS[f.__name__] = (w, h, f)
        return f
    return wrap


class C:
    """A canvas in final pixels, y down."""

    def __init__(self, w, h, bg="#f2efe6"):
        self.w, self.h = w, h
        self.im = Image.new("RGBA", (w * S, h * S), bg)
        self.d = ImageDraw.Draw(self.im)

    def box(self, x, y, w, h, fill, r=0, line=None, lw=1):
        self.d.rounded_rectangle([x * S, y * S, (x + w) * S, (y + h) * S], r * S, fill, line, round(lw * S))

    def oval(self, x, y, rx, ry, fill, line=None, lw=1):
        self.d.ellipse([(x - rx) * S, (y - ry) * S, (x + rx) * S, (y + ry) * S], fill, line, round(lw * S))

    def poly(self, pts, fill):
        self.d.polygon([(x * S, y * S) for x, y in pts], fill)

    def line(self, pts, fill, w=1):
        self.d.line([(x * S, y * S) for x, y in pts], fill, max(1, round(w * S)), joint="curve")

    def text(self, s, x, y, size, fill="#1a1a1a", font="bold", anchor="mm", fit=None):
        path, i = FONTS[font]
        f = ImageFont.truetype(path, round(size * S), index=i)
        if fit:
            n = f.getlength(s)
            if n > fit * S:
                f = ImageFont.truetype(path, max(6, round(size * S * fit * S / n)), index=i)
        self.d.text((x * S, y * S), s, fill, f, anchor)

    def lines(self, text, x, y, size, fill="#1a1a1a", font="sans", gap=1.35, anchor="lm", fit=None):
        for i, s in enumerate(text):
            self.text(s, x, y + i * size * gap, size, fill, font, anchor, fit)

    def fade(self, x, y, w, h, a, b):
        a, b = (Image.new("RGB", (1, 1), c).getpixel((0, 0)) for c in (a, b))
        for j in range(h * S):
            t = j / (h * S)
            self.d.line([x * S, y * S + j, (x + w) * S, y * S + j], tuple(int(p + (q - p) * t) for p, q in zip(a, b)))

    def scribble(self, x, y, w, n, fill, size=3, seed=0, lw=1):
        """Handwriting too small to read."""
        r = random.Random(seed)
        for i in range(n):
            px, pts = x, []
            end = x + w * r.uniform(0.55, 1)
            while px < end:
                pts.append((px, y + i * size * 2.6 + r.uniform(-size, size) * 0.6))
                px += size * r.uniform(0.25, 0.6)
            self.line(pts, fill, lw)

    def out(self, wear=0.0, seed=1):
        im = self.im.resize((self.w, self.h), Image.LANCZOS)
        if wear:
            r = random.Random(seed)
            veil = Image.new("RGBA", im.size, (0, 0, 0, 0))
            d = ImageDraw.Draw(veil)
            for _ in range(int(14 * wear) + 2):
                x, y = r.uniform(0, self.w), r.uniform(0, self.h)
                q = r.uniform(4, self.w * 0.3)
                d.ellipse([x - q, y - q, x + q, y + q], (90, 70, 40, int(16 * wear)))
            for _ in range(3):
                x = r.uniform(0, self.w)
                d.line([x, 0, x + r.uniform(-12, 12), self.h], (255, 255, 255, int(40 * wear)))
            im = Image.alpha_composite(im, veil.filter(ImageFilter.GaussianBlur(3)))
        return im


# Appliances
@card(420, 62)
def range_panel(c):
    c.box(0, 0, 420, 62, "#1a1b1e")
    for x in (42, 104, 316, 378):
        c.oval(x, 31, 19, 19, "#0a0a0b", "#8c8c8c", 1)
        c.line([(x, 31), (x, 15)], "#e8e8e8", 2)
    c.box(150, 12, 120, 38, "#050607", 4)
    c.text("6:41", 210, 32, 30, "#4df0b0", "din")


@card(96, 226)
def microwave_panel(c):
    c.box(0, 0, 96, 226, "#1b1c1f")
    c.box(10, 10, 76, 34, "#050607", 3)
    c.text("6:41", 48, 29, 25, "#4df0b0", "din")
    for j in range(5):
        for i in range(3):
            c.box(11 + i * 26, 56 + j * 26, 22, 20, "#2c2e32", 3)
            c.text(str((j * 3 + i + 1)) if j < 3 else "", 22 + i * 26, 66 + j * 26, 11, "#d8d8d8")
    c.box(11, 190, 48, 26, "#345c3e", 3)
    c.text("START", 35, 203, 11, "#f0f0f0")


@card(80, 58)
def cooker_panel(c):
    c.box(0, 0, 80, 58, "#dedbd2")
    c.box(20, 8, 40, 20, "#22301f", 3)
    c.text("WARM", 40, 18, 11, "#a6ff7a", "din")
    c.box(16, 36, 20, 13, "#c96a2a", 4)
    c.box(44, 36, 20, 13, "#8c8c88", 4)


@card(380, 74)
def washer_panel(c):
    c.box(0, 0, 380, 74, "#343a42")
    c.oval(60, 37, 25, 25, "#d6d8da", "#8f9398", 2)
    c.line([(60, 37), (75, 20)], "#2a2c30", 4)
    for i, s in enumerate(("HOT", "WARM", "COLD", "DELICATE")):
        c.box(112, 9 + i * 15, 9, 9, "#ff8a3a" if i == 1 else "#5b626b", 2)
        c.text(s, 128, 14 + i * 15, 10, "#e6e8ea", "sans", "lm")
    c.box(230, 14, 92, 46, "#0c0f12", 4)
    c.text("$ 1.50", 276, 38, 24, "#ff6a3a", "din")
    c.box(336, 20, 30, 34, "#151719", 3)


@card(380, 74)
def dryer_panel(c):
    c.box(0, 0, 380, 74, "#343a42")
    for i, s in enumerate(("HIGH", "MEDIUM", "LOW")):
        c.box(30, 14 + i * 18, 12, 11, "#ff8a3a" if i == 0 else "#5b626b", 2)
        c.text(s, 50, 20 + i * 18, 11, "#e6e8ea", "sans", "lm")
    c.box(200, 14, 122, 46, "#0c0f12", 4)
    c.text("38 MIN", 261, 38, 26, "#ff6a3a", "din")
    c.box(336, 20, 30, 34, "#151719", 3)


@card(380, 74)
def dryer_idle(c):
    c.box(0, 0, 380, 74, "#343a42")
    for i, s in enumerate(("HIGH", "MEDIUM", "LOW")):
        c.box(30, 14 + i * 18, 12, 11, "#5b626b", 2)
        c.text(s, 50, 20 + i * 18, 11, "#e6e8ea", "sans", "lm")
    c.box(200, 14, 122, 46, "#0c0f12", 4)
    c.text("$ 1.50", 261, 38, 22, "#7a3018", "din")
    c.box(336, 20, 30, 34, "#151719", 3)


@card(360, 96)
def sign_stairs(c):
    c.box(0, 0, 360, 96, "#26343a")
    c.text("STAIRS", 100, 34, 34, "#f0eee6", "futura")
    c.text("LAUNDRY  1st floor", 122, 72, 19, "#c9d2d2", "sans")
    c.poly([(262, 48), (306, 18), (306, 36), (340, 36), (340, 60), (306, 60), (306, 78)], "#f0eee6")


@card(70, 42)
def thermostat(c):
    c.box(0, 0, 70, 42, "#9fb08c")
    c.text("68°", 36, 23, 30, "#1c241a", "din")


@card(200, 512)
def vending(c):
    c.fade(0, 0, 200, 512, "#dff2ff", "#a9cfe6")
    r = random.Random(3)
    tones = ["#c0282c", "#2a6fb0", "#e08a1e", "#3d8f4f", "#6b3f94", "#e9e4d6", "#23262b"]
    for j in range(7):
        y = 62 + j * 62
        c.box(0, y, 200, 5, "#5b6872")
        for i in range(7):
            t = r.choice(tones)
            x = 8 + i * 27
            c.box(x, y - 46, 20, 45, t, 4)
            c.box(x, y - 33, 20, 14, "#f6f3ea" if t != "#e9e4d6" else "#2a6fb0")
            c.box(x + 3, y - 46, 3, 45, "#ffffff40", 1)
        c.box(0, y + 5, 200, 7, "#20262c")
        for i in range(7):
            c.text(f"{'ABCDEFG'[j]}{i + 1}", 18 + i * 27, y + 9, 7, "#ffffff")


@card(70, 148)
def vending_keys(c):
    c.box(0, 0, 70, 148, "#1e2024")
    c.box(6, 6, 58, 22, "#04130a", 2)
    c.text("$ 1.75", 35, 18, 17, "#54ff9a", "din")
    for j in range(5):
        for i in range(3):
            c.box(7 + i * 20, 36 + j * 20, 16, 16, "#c8ccd0", 2)
            c.text("ABCDEF123456789"[j * 3 + i], 15 + i * 20, 44 + j * 20, 10)


# Food
def product(name, bg, ink, title, sub, art, w=130, h=198):
    def f(c):
        c.fade(0, 0, w, h, *bg)
        art(c)
        c.text(title, w / 2, h * 0.17, h * 0.15, ink, "impact", fit=w * 0.9)
        c.text(sub, w / 2, h * 0.29, h * 0.05, ink, "bold", fit=w * 0.86)
        c.text("NET WT 14 OZ", w / 2, h * 0.955, h * 0.036, ink, "sans")
    CARDS[name] = (w, h, f)


def loops(c):
    r = random.Random(1)
    c.oval(65, 150, 52, 30, "#f4f0e6")
    for _ in range(34):
        x, y = 65 + r.gauss(0, 20), 143 + r.gauss(0, 8)
        c.oval(x, y, 7, 6, None, r.choice(["#e2a13a", "#d2642c", "#b8842f"]), 3)


def flakes(c):
    r = random.Random(2)
    c.oval(65, 152, 54, 30, "#dfe8ee")
    for _ in range(40):
        x, y = 65 + r.gauss(0, 21), 144 + r.gauss(0, 9)
        c.poly([(x + 7 * math.cos(a) * r.uniform(.6, 1), y + 5 * math.sin(a) * r.uniform(.6, 1)) for a in range(6)], r.choice(["#e0a94e", "#cf8c34", "#edc06a"]))


product("cereal_0", ("#c93a2a", "#8f1f1c"), "#fff2d0", "HOOPS!", "HONEY OAT RINGS", loops)
product("cereal_1", ("#3b78a8", "#1f4a72"), "#ffffff", "MORNING", "BRAN FLAKES", flakes)
product("cereal_2", ("#e6b13a", "#c5832a"), "#5a2410", "CRUNCHERS", "PEANUT BUTTER", loops)
product("cereal_3", ("#7fa06a", "#41683d"), "#fffbe8", "OATS", "OLD FASHIONED", flakes)


def wrap_label(name, w, h, bg, ink, title, sub, stripe):
    def f(c):
        c.box(0, 0, w, h, bg)
        for x in (w * 0.25, w * 0.75):
            c.poly([(x - w * .22, h * 0.78), (x + w * .22, h * 0.52), (x + w * .22, h * 0.70), (x - w * .22, h * 0.96)], stripe)
            c.text(title, x, h * 0.36, h * 0.34, ink, "impact", fit=w * 0.42)
            c.text(sub, x, h * 0.62, h * 0.10, ink, "bold", fit=w * 0.36)
    CARDS[name] = (w, h, f)


wrap_label("can_0", 256, 112, "#b3202a", "#fff6e2", "RIO COLA", "SINCE 1934", "#e9d9b0")
wrap_label("can_1", 256, 112, "#15171b", "#a6ff2e", "WATTAGE", "NIGHT ENERGY", "#4a7a10")
wrap_label("can_2", 256, 112, "#dfe6e8", "#1d5c86", "SPRING", "LIME SELTZER", "#8fc45a")
wrap_label("can_3", 256, 112, "#e08a1e", "#40170a", "ORANGEADE", "REAL PEEL", "#fbe0a0")
wrap_label("tin_0", 256, 110, "#a42a20", "#fff4d8", "CHILI", "WITH BEANS", "#e0a030")
wrap_label("tin_1", 256, 110, "#2f6a3c", "#fdfbe8", "PEAS", "GARDEN SWEET", "#c8d870")
wrap_label("tin_2", 256, 110, "#e8dfc2", "#8a2a20", "TOMATO", "DICED", "#c23a28")
wrap_label("ramen", 300, 108, "#f2e6c8", "#b3201c", "NOODLE CUP", "SPICY BEEF", "#d8502a")
wrap_label("water", 200, 50, "#2a6fae", "#ffffff", "AQUIFER", "SPRING WATER", "#5aa0d0")
wrap_label("beer", 200, 82, "#e6d3a0", "#3a1c0c", "BLIND MULE", "AMBER LAGER", "#a4622a")


@card(256, 256)
def pizza_lid(c):
    c.box(0, 0, 256, 256, "#c99f6c")
    c.oval(128, 128, 92, 92, "#a3251c")
    c.oval(128, 128, 82, 82, "#c99f6c")
    c.poly([(128, 200), (84, 82), (172, 82)], "#a3251c")
    for x, y in ((118, 104), (142, 118), (126, 146)):
        c.oval(x, y, 9, 9, "#c99f6c")
    c.text("RIVER ROAD PIZZA", 128, 24, 21, "#a3251c", "impact")
    c.text("HOT · LATE · CLOSE", 128, 236, 14, "#a3251c")


@card(160, 160)
def pizza(c):
    c.box(0, 0, 160, 160, "#d99a3c")
    r = random.Random(4)
    for _ in range(240):
        x, y = r.uniform(0, 160), r.uniform(0, 160)
        q = r.uniform(2, 8)
        c.oval(x, y, q, q * 0.8, r.choice(["#e8b757", "#d88a30", "#c4541f", "#edc873"]))
    for a in (20, 50, 78, 100, 130, 44, 115):
        q = r.uniform(26, 62)
        x, y = 80 + q * math.cos(math.radians(a)), 80 - q * math.sin(math.radians(a))
        c.oval(x, y, 10, 10, "#8a2417", "#6a180f", 1)
        c.oval(x - 2, y - 2, 5, 5, "#a5392a")


def simple(name, w, h, bg, ink, rows, font="impact"):
    def f(c):
        c.box(0, 0, w, h, bg)
        for i, (s, q) in enumerate(rows):
            c.text(s, w / 2, h * (0.25 + 0.5 * i / max(1, len(rows) - 1)) if len(rows) > 1 else h / 2, h * q, ink, font, fit=w * 0.88)
    CARDS[name] = (w, h, f)


simple("milk", 120, 98, "#2f6db0", "#ffffff", (("HILL", 0.34), ("COUNTRY", 0.26), ("WHOLE MILK", 0.16)))
simple("eggs", 180, 26, "#3f6b3a", "#fff8dc", (("TWELVE LARGE EGGS", 0.7),))
simple("sauce_0", 60, 76, "#f2ede0", "#a42318", (("PICO", 0.3), ("ROJO", 0.3), ("EXTRA HOT", 0.12)))
simple("sauce_1", 60, 76, "#d8c79a", "#2a1208", (("SOY", 0.34), ("SAUCE", 0.22)))
simple("sauce_2", 60, 76, "#a2281c", "#ffe58a", (("YELLOW", 0.2), ("MUSTARD", 0.2)))
simple("sauce_3", 60, 76, "#f6f2e6", "#7b1d14", (("KETCH", 0.26), ("UP", 0.34)))
simple("dishsoap", 60, 84, "#f0f4e4", "#1f6a42", (("LEMON", 0.2), ("LIFT", 0.3), ("DISH SOAP", 0.1)))
simple("bath_0", 60, 110, "#dfe9ee", "#23566e", (("HARBOR", 0.2), ("SHAMPOO", 0.13), ("MEN", 0.12)))
simple("bath_1", 60, 100, "#8a6a3c", "#f8efd8", (("OAT", 0.24), ("BODY WASH", 0.12)))
simple("bath_2", 60, 114, "#f2dfe6", "#6a2340", (("CURL", 0.24), ("CONDITIONER", 0.12)))
simple("bath_3", 60, 84, "#3d8a6a", "#ffffff", (("ALOE", 0.24), ("LOTION", 0.16)))
simple("toothpaste", 130, 34, "#d8322c", "#ffffff", (("MINT FRONT", 0.6),))
simple("detergent", 150, 130, "#f4d23a", "#1f4c8c", (("BLAST", 0.36), ("LAUNDRY", 0.16), ("96 LOADS", 0.13)))
simple("crate", 130, 80, "#c98a35", "#5a200f", (("RUBY RED", 0.3), ("TEXAS GRAPEFRUIT", 0.15)))


wrap_label("powder", 256, 70, "#17181b", "#f2f2f2", "MASS", "CHOCOLATE", "#b3202a")
simple("fragile", 180, 98, "#a97f50", "#7a1a14", (("FRAGILE", 0.42), ("THIS SIDE UP", 0.2)))


@card(100, 68)
def parcel(c):
    c.box(0, 0, 100, 68, "#f6f5f0")
    r = random.Random(4)
    x = 8
    while x < 92:
        w = r.choice((1, 1, 2, 3))
        c.box(x, 36, w, 24, "#111111")
        x += w + r.choice((1, 2, 3))
    c.scribble(8, 10, 50, 2, "#333333", 2, 2)
    c.text("2-DAY", 78, 14, 13, "#111111", "black")


@card(64, 108)
def deer_tag(c):
    c.box(0, 0, 64, 108, "#e0672a")
    c.oval(32, 10, 5, 5, "#5a2a12")
    c.text("DEER", 32, 32, 20, "#1a1a1a", "impact")
    c.text("BUCK", 32, 52, 12)
    c.scribble(8, 70, 46, 3, "#22304a", 3, 4)


# Screens
@card(512, 298)
def screen_game(c):
    """A game left on its menu: hills, a fort, a party waiting."""
    c.fade(0, 0, 512, 190, "#1b2a55", "#e0834a")
    c.oval(350, 170, 34, 34, "#ffe0a0")
    for k, (y, col) in enumerate(((150, "#5a3d5c"), (180, "#3c2d4c"), (214, "#221d38"))):
        r = random.Random(k)
        p = [(0, 298)] + [(x, y + 18 * math.sin(x * 0.02 + k * 2) + r.uniform(-5, 5)) for x in range(0, 540, 20)] + [(512, 298)]
        c.poly(p, col)
    for x, h in ((96, 60), (120, 84), (146, 52)):
        c.box(x, 214 - h, 22, h + 20, "#171428")
        for i in range(3):
            c.box(x + i * 8, 208 - h, 5, 8, "#171428")
    c.text("HOLLOW KEEP", 40, 54, 40, "#fff0d2", "futura", "lm")
    for i, s in enumerate(("CONTINUE", "HOST CO-OP", "OPTIONS", "QUIT")):
        if i == 1:
            c.box(34, 104 + i * 28 - 13, 150, 25, "#ffffff30", 3)
        c.text(s, 44, 104 + i * 28, 16, "#ffffff", "bold", "lm")
    c.box(372, 236, 126, 50, "#0b0c16c0", 5)
    c.text("4 friends asleep", 435, 252, 12, "#cfd6ff", "sans")
    c.text("last online 3:52", 435, 270, 12, "#8f97c8", "sans")


@card(512, 298)
def screen_code(c):
    c.box(0, 0, 512, 298, "#1c1f27")
    c.box(0, 0, 90, 298, "#15171e")
    r = random.Random(5)
    for i in range(20):
        c.box(10, 14 + i * 14, r.uniform(30, 70), 5, "#3f4656", 2)
        c.text(str(i + 41), 106, 18 + i * 14, 9, "#4d5568", "mono")
        x = 124 + 14 * [0, 1, 1, 2, 2, 3, 2, 1, 0, 0, 1, 1, 2, 3, 3, 2, 1, 1, 0, 0][i]
        for _ in range(r.randrange(1, 6)):
            w = r.uniform(16, 74)
            if x + w > 500:
                break
            c.box(x, 14 + i * 14, w, 7, r.choice(["#7aa2f7", "#c0caf5", "#9ece6a", "#e0af68", "#bb9af7", "#565f89"]), 2)
            x += w + 7
    c.box(90, 262, 422, 36, "#101218")
    c.text("3 tests failed. Due 01/04, 11:59 pm", 104, 280, 13, "#f7768e", "mono", "lm")


@card(512, 298)
def screen_chat(c):
    c.box(0, 0, 512, 298, "#2a2d34")
    c.box(0, 0, 128, 298, "#202329")
    for i, s in enumerate(("general", "ride home", "rent", "intramurals", "memes", "lost cat")):
        c.text("# " + s, 14, 30 + i * 24, 13, "#ffffff" if i == 1 else "#8b919c", "sans", "lm")
    talk = (("mia", "#e59866", "anyone else hear that horn"), ("dev", "#7fb3d5", "it's a truck go back to sleep"), ("mia", "#e59866", "that was not a truck"), ("jo", "#82c99a", "why is there fog INSIDE the lot"),
            ("dev", "#7fb3d5", "traffic cam on 35 is just people"), ("dev", "#7fb3d5", "walking"), ("jo", "#82c99a", "lol what"))
    for i, (n, t, s) in enumerate(talk):
        c.oval(152, 30 + i * 35, 11, 11, t)
        c.text(n, 172, 23 + i * 35, 12, t, "bold", "lm")
        c.text(s, 172, 38 + i * 35, 13, "#dcdfe4", "sans", "lm")
    c.box(142, 270, 356, 20, "#383c45", 5)


@card(512, 298)
def screen_cad(c):
    c.fade(0, 0, 512, 298, "#59646f", "#2b323a")
    c.box(0, 0, 512, 22, "#22272d")
    c.box(0, 22, 96, 276, "#2a3037")
    for i in range(11):
        c.box(10, 34 + i * 18, 60 - i % 3 * 12, 6, "#77828e", 2)
    p = lambda x, y, z: (310 + (x - y) * 0.86, 190 + (x + y) * 0.42 - z)
    for z0, z1, s, t in ((0, 26, 92, "#c8743a"), (26, 74, 54, "#d98a4c"), (74, 92, 70, "#c8743a")):
        c.poly([p(-s, s, z0), p(s, s, z0), p(s, s, z1), p(-s, s, z1)], t)
        c.poly([p(s, -s, z0), p(s, s, z0), p(s, s, z1), p(s, -s, z1)], "#9a5426")
        c.poly([p(-s, -s, z1), p(s, -s, z1), p(s, s, z1), p(-s, s, z1)], "#f0ab72")
    c.oval(*p(0, 0, 92), 24, 12, "#4a2a16")
    c.text("trebuchet_v7_FINAL2", 304, 11, 11, "#c5ccd4", "sans")


@card(64, 40)
def screen_off(c):
    c.fade(0, 0, 64, 40, "#0b0c0e", "#131519")


@card(512, 288)
def tv_news(c):
    """A traffic camera on the interstate. Headlights that do not move, and something between them."""
    c.fade(0, 0, 512, 288, "#2a3140", "#5b5f63")
    c.poly([(0, 288), (190, 118), (322, 118), (512, 288)], "#2c2f33")
    for s in (-1, 0, 1):
        c.line([(256 + s * 8, 118), (256 + s * 150, 288)], "#8d8f86", 2)
    r = random.Random(7)
    for i in range(34):
        t = r.random() ** 1.7
        y = 122 + t * 150
        x = 256 + r.choice([-1.5, -0.5, 0.5, 1.5]) * (10 + t * 120)
        q = 1 + t * 7
        for d in (-1, 1):
            c.oval(x + d * q * 1.6, y, q, q * 0.8, "#fff3c4" if x < 256 else "#e0402a")
    for i in range(60):
        x, y = 170 + r.uniform(0, 172), 112 + r.uniform(0, 14)
        c.line([(x, y), (x, y - 8)], "#1a1d22", 1.5)
    c.im = Image.alpha_composite(c.im.filter(ImageFilter.GaussianBlur(3.4)), Image.new("RGBA", c.im.size, (150, 160, 172, 58)))
    c.d = ImageDraw.Draw(c.im)
    c.box(0, 226, 512, 62, "#101a30")
    c.box(0, 226, 116, 62, "#a51f24")
    c.text("LIVE", 58, 257, 32, "#ffffff", "black")
    c.text("I-35 CLOSED BOTH WAYS", 130, 246, 27, "#ffffff", "din", "lm")
    c.text("DRIVERS TOLD TO STAY IN THEIR CARS", 130, 272, 17, "#c6d0e6", "din", "lm")
    c.box(420, 12, 80, 24, "#101a30c0", 3)
    c.text("6:41  44°F", 460, 25, 14, "#ffffff")


# Paper
def paper(c, tone="#f4f1e6"):
    c.box(0, 0, c.w, c.h, tone)


@card(180, 240)
def notice_0(c):
    paper(c, "#f3e36a")
    c.lines(["ROOMMATE", "WANTED"], 90, 40, 32, "#1a1a1a", "impact", 1.1, "mm")
    c.lines(["1 of 4 rooms, Building 3", "$545 + electric", "no smokers", "cat is not optional"], 90, 110, 13, "#222", "sans", 1.5, "mm")
    for i in range(8):
        c.box(4 + i * 22, 196, 20, 44, "#f8ec92", 0, "#a89a30", 0.5)
        c.line([(14 + i * 22, 202), (14 + i * 22, 236)], "#333", 1.5)


@card(180, 240)
def notice_1(c):
    paper(c)
    c.text("LOST CAT", 90, 28, 34, "#b3201c", "impact")
    c.box(28, 50, 124, 110, "#8d9a86")
    c.oval(90, 118, 34, 30, "#c98a3c")
    for s in (-1, 1):
        c.poly([(90 + s * 32, 104), (90 + s * 28, 74), (90 + s * 8, 92)], "#c98a3c")
        c.oval(90 + s * 13, 112, 5, 6, "#1b2a14")
    c.poly([(86, 124), (94, 124), (90, 129)], "#7a3a2a")
    c.text("BISCUIT", 90, 178, 22, "#1a1a1a", "black")
    c.lines(["last seen by the pool fence", "answers to nothing"], 90, 200, 12, "#222", "sans", 1.4, "mm")


@card(240, 180)
def notice_2(c):
    paper(c, "#ffffff")
    c.box(0, 0, 240, 40, "#20262a")
    c.text("QUIET HOURS", 120, 21, 25, "#ffffff", "futura")
    c.text("10 PM – 8 AM", 120, 70, 32, "#20262a", "futura")
    c.lines(["Your neighbors have finals too.", "First notice is free. The second is $50.", "ARBO SAN MARCOS · Management"], 120, 108, 12, "#333", "sans", 1.6, "mm")


@card(180, 240)
def notice_3(c):
    paper(c, "#dfeaf2")
    c.fade(0, 0, 180, 90, "#20406a", "#5a86ac")
    c.text("RIVER", 90, 34, 40, "#ffffff", "impact")
    c.text("CLEANUP", 90, 68, 30, "#ffffff", "impact")
    c.lines(["Saturday, January 9", "8:30 am, river steps", "gloves and bags are here", "tacos after"], 90, 118, 14, "#20304a", "sans", 1.6, "mm")


@card(180, 240)
def notice_4(c):
    paper(c, "#f2c7a8")
    c.text("MOVING SALE", 90, 30, 29, "#6a1c10", "marker")
    c.lines(["desk $20", "mini fridge $40", "futon $15 (haunted)", "bike, no seat $25"], 24, 74, 17, "#3a1a10", "hand", 1.55)
    c.text("bldg 1, third floor", 90, 214, 15, "#6a1c10", "hand")


@card(180, 240)
def notice_5(c):
    paper(c, "#ffffff")
    c.box(8, 8, 164, 224, None, 0, "#b3201c", 3)
    c.text("PEST CONTROL", 90, 34, 18, "#b3201c", "bold")
    c.lines(["Buildings 2 and 4", "Tuesday, December 29", "9 am to noon", "Please move items", "away from walls and", "secure your pets."], 90, 72, 14, "#222", "sans", 1.6, "mm")


@card(240, 162)
def notice_door(c):
    paper(c, "#ffffff")
    c.box(0, 0, 240, 34, "#b3201c")
    c.text("KEEP THIS DOOR SHUT", 120, 18, 20, "#ffffff")
    c.lines(["Do not prop it open.", "Do not lend your fob.", "Raccoons can read this sign", "and they do not care."], 120, 58, 14, "#222", "sans", 1.6, "mm")


def note(i, tone, rows):
    def f(c):
        c.fade(0, 0, 100, 100, tone, tone)
        c.lines(rows, 50, 20, 15, "#22304a", "hand", 1.35, "mm", 90)
    CARDS[f"note_{i}"] = (100, 100, f)


note(0, "#f6e46a", ["RENT", "is due", "FRIDAY", "(yes, you)"])
note(1, "#f2a4b4", ["whose", "turn is", "TRASH ???"])
note(2, "#9ed3e6", ["do NOT eat", "the blue", "container"])


@card(150, 196)
def bill(c):
    paper(c)
    c.box(0, 0, 150, 26, "#2c5a7a")
    c.text("CITY UTILITIES", 75, 14, 14, "#ffffff")
    c.scribble(12, 44, 120, 9, "#8a8f94", 2, 3)
    c.box(12, 104, 126, 30, "#e8edf0")
    c.text("DUE  $ 184.20", 75, 120, 15)
    c.text("PAST DUE", 75, 166, 23, "#c23028", "impact")


@card(100, 200)
def menu(c):
    paper(c, "#f6d98c")
    c.box(0, 0, 100, 40, "#8a1f18")
    c.text("GOLDEN WOK", 50, 21, 17, "#ffe9a8", "impact")
    r = random.Random(2)
    for i in range(12):
        c.box(8, 52 + i * 12, r.uniform(36, 58), 4, "#5a3a1c", 1)
        c.box(80, 52 + i * 12, 12, 4, "#8a1f18", 1)


@card(160, 204)
def exam(c):
    paper(c, "#ffffff")
    c.text("CALC II  Final", 14, 18, 13, "#222", "body", "lm")
    c.scribble(14, 42, 130, 13, "#3a4460", 2.4, 9)
    c.oval(122, 30, 24, 18, None, "#c62a22", 2)
    c.text("61", 122, 31, 25, "#c62a22", "hand")
    c.text("see me", 118, 62, 15, "#c62a22", "hand")


@card(400, 262)
def whiteboard(c):
    paper(c, "#f4f5f2")
    r = random.Random(3)
    for _ in range(16):
        x, y = r.uniform(0, 400), r.uniform(0, 262)
        c.line([(x, y), (x + r.uniform(-90, 90), y + r.uniform(-14, 14))], "#e2e6ea", r.uniform(5, 14))
    c.text("CHORES", 76, 26, 28, "#2447a8", "marker")
    for i, (a, b) in enumerate((("dishes", "NOT ME"), ("trash", "see dishes"), ("bathroom", "2 votes for fire"), ("rent", "$2180 / 4"))):
        c.text(a, 22, 62 + i * 25, 18, "#222831", "hand", "lm")
        c.text(b, 112, 62 + i * 25, 18, "#c5302c", "hand", "lm")
    c.line([(250, 12), (250, 172)], "#2447a8", 1.5)
    c.text("∫ x e² dx", 318, 34, 24, "#2e7a44", "hand")
    c.lines(["u = x", "dv = e² dx", "= ?????"], 272, 70, 18, "#2e7a44", "hand", 1.4)
    c.text("4 DAYS TILL NEW YEAR", 200, 196, 24, "#2447a8", "marker")
    c.text("whoever has the truck keys: PUT THEM BACK", 200, 232, 18, "#c5302c", "hand")


@card(280, 200)
def pages(c):
    paper(c, "#f0ebdd")
    for x in (16, 156):
        r = random.Random(x)
        for i in range(19):
            c.box(x, 18 + i * 9, 108 * (1 if i % 6 else 0.6), 3, "#6b665c", 1)
    c.box(156, 60, 108, 62, "#f0ebdd")
    c.line([(164, 116), (164, 66)], "#333", 1)
    c.line([(164, 116), (258, 116)], "#333", 1)
    c.line([(164 + i, 114 - 44 * math.exp(-((i - 46) / 18) ** 2)) for i in range(0, 92, 3)], "#b3402a", 1.6)
    c.fade(136, 0, 4, 200, "#c4bca8", "#c4bca8")


@card(170, 230)
def textbook(c):
    c.fade(0, 0, 170, 230, "#d8992f", "#a8571c")
    for i in range(7):
        c.oval(85, 150, 70 - i * 10, 46 - i * 6.5, None, "#ffe2a4", 1.5)
    c.lines(["ENGINEERING", "STATICS"], 85, 38, 24, "#ffffff", "futura", 1.25, "mm", 150)
    c.text("NINTH EDITION", 85, 214, 11, "#ffe9c4")


@card(512, 384)
def spines(c):
    """24 backs of books, 8 by 3, each standing upright."""
    names = ["ORGANIC CHEMISTRY", "THERMO", "A LONG WAY HOME", "CALCULUS", "TEXAS BIRDS", "STATICS", "THE SALT KING", "FIELD GUIDE", "MACBETH", "MICRO 101", "NIGHT FERRY", "WELDING", "SPANISH II", "DUST", "SOILS", "COOKING FOR ONE",
             "HISTORY VOL. 3", "THE LAST WELL", "PYTHON", "JAZZ", "MAPS", "ANATOMY", "RIVERS", "HOW TO PASS"]
    tones = [("#7d2b2a", "#f0dca8"), ("#23415c", "#ffffff"), ("#c7b48a", "#3a2414"), ("#2f5a44", "#e9e2c4"), ("#1f1f23", "#d8b13a"), ("#b56a2b", "#fff4dc"), ("#ddd8cc", "#7d2b2a"), ("#54406a", "#f2e6ff")]
    for i, n in enumerate(names):
        x, y = i % 8 * 64, i // 8 * 128
        a, b = tones[i % 8]
        tile = C(128, 64, a)
        tile.box(6, 0, 3, 64, b)
        tile.box(119, 0, 3, 64, b)
        tile.text(n, 64, 33, 24, b, ["serif", "bold", "futura", "din"][i % 4], fit=100)
        c.im.paste(tile.im.rotate(-90, expand=True), (x * S, y * S))


@card(200, 307)
def calendar(c):
    paper(c, "#ffffff")
    c.fade(0, 0, 200, 140, "#7fb0cc", "#cfe0d8")
    c.poly([(0, 140), (0, 96), (60, 70), (120, 98), (200, 62), (200, 140)], "#4d6d4a")
    c.poly([(70, 140), (100, 96), (118, 96), (150, 140)], "#5c97ad")
    c.text("DECEMBER 2026", 100, 158, 18, "#b3201c", "futura")
    for i, s in enumerate("SMTWTFS"):
        c.text(s, 16 + i * 28, 178, 11, "#777")
    for d in range(1, 32):
        i = d + 1  # the 1st is a Tuesday
        x, y = 16 + i % 7 * 28, 197 + i // 7 * 21
        c.text(str(d), x, y, 14, "#222", "sans")
        if d < 29:
            c.line([(x - 8, y + 6), (x + 8, y - 6)], "#c5302c", 1.4)
        if d == 31:
            c.oval(x, y, 11, 10, None, "#2447a8", 1.8)


def photo(i, sky, ground, art):
    def f(c):
        paper(c, "#f7f5ee")
        c.fade(8, 8, 112, 100, *sky)
        c.box(8, 76, 112, 32, ground)
        art(c)
        c.scribble(28, 132, 72, 1, "#33405a", 5, i, 1.4)
    CARDS[f"photo_{i}"] = (128, 156, f)


def people(c, xs, tones, y=104, s=1.0):
    for x, t in zip(xs, tones):
        c.poly([(x - 13 * s, y), (x - 9 * s, y - 26 * s), (x + 9 * s, y - 26 * s), (x + 13 * s, y)], t[0])
        c.oval(x, y - 34 * s, 7.5 * s, 9 * s, t[1])
        c.poly([(x - 8 * s, y - 36 * s), (x - 7 * s, y - 45 * s), (x + 7 * s, y - 45 * s), (x + 8 * s, y - 36 * s)], t[2])


A, B, D, E_ = ("#b3402a", "#c98f68", "#2a1a10"), ("#2f5a7a", "#8a5a3a", "#17110c"), ("#d8b13a", "#e2b48e", "#7a4a22"), ("#3d6a4a", "#5e3c26", "#0f0b08")
photo(0, ("#f2b36a", "#d86a4a"), "#5a4632", lambda c: people(c, (30, 52, 76, 98), (A, B, D, E_)))
photo(1, ("#8fc4dc", "#cfe6e6"), "#3f8a94", lambda c: (c.oval(64, 90, 40, 10, "#e2c23a"), people(c, (54, 74), (B, D), 92, 0.8)))
photo(2, ("#2a2a4a", "#50406a"), "#2a2430", lambda c: (people(c, (44, 82), (D, A)), [c.oval(14 + i * 13, 18 + 5 * math.sin(i), 2.4, 2.4, "#ffd98a") for i in range(8)]))
photo(3, ("#a8d0e2", "#e4ecd8"), "#7d9a52", lambda c: (c.oval(66, 84, 26, 16, "#b9793a"), c.oval(92, 72, 12, 11, "#b9793a"), c.oval(96, 70, 2, 2, "#111")))
photo(4, ("#d8dde2", "#f2f2ee"), "#8a8d90", lambda c: (c.box(28, 62, 72, 24, "#a02a24", 6), c.box(42, 48, 40, 18, "#7fa0b4", 5), c.oval(44, 88, 8, 8, "#1b1b1b"), c.oval(84, 88, 8, 8, "#1b1b1b")))
photo(5, ("#5a92c0", "#bcd8e8"), "#c9ab78", lambda c: people(c, (38, 64, 90), (E_, A, B)))
photo(6, ("#22304a", "#6a4a5a"), "#1a1a22", lambda c: [c.line([(64, 50), (64 + 34 * math.cos(a * 0.52), 50 + 30 * math.sin(a * 0.52))], ("#ffd05a", "#ff7a4a", "#8ac0ff")[a % 3], 2) for a in range(12)])
photo(7, ("#e8e2d2", "#d2c6ae"), "#8a6a48", lambda c: people(c, (64,), (("#4a3a6a", "#d8b090", "#b8b4ac"),), 108, 1.5))


@card(330, 495)
def poster_concert(c):
    c.fade(0, 0, 330, 495, "#1a1330", "#5a1f4a")
    for i in range(24):
        a = math.tau * i / 24
        c.poly([(165, 230), (165 + 420 * math.cos(a), 230 + 420 * math.sin(a)), (165 + 420 * math.cos(a + 0.13), 230 + 420 * math.sin(a + 0.13))], "#7a2a5a" if i % 2 else "#321a48")
    c.oval(165, 230, 88, 88, "#f2a03a")
    c.oval(165, 230, 60, 60, "#1a1330")
    c.poly([(135, 330), (152, 190), (178, 190), (195, 330)], "#f6e2b8")
    c.oval(165, 178, 25, 31, "#f6e2b8")
    c.text("THE GULF", 165, 60, 56, "#f6e2b8", "impact")
    c.text("STATIC", 165, 112, 56, "#f2a03a", "impact")
    c.text("WITH NIGHT HERONS · DOORS AT 8", 165, 412, 17, "#f6e2b8")
    c.text("OCT 17 · RIVERSIDE BARN", 165, 444, 20, "#f2a03a")


@card(340, 482)
def poster_space(c):
    c.fade(0, 0, 340, 482, "#0a1024", "#22345c")
    r = random.Random(1)
    for _ in range(130):
        c.oval(r.uniform(0, 340), r.uniform(0, 400), r.uniform(0.4, 1.5), r.uniform(0.4, 1.5), "#ffffff")
    c.oval(250, 120, 52, 52, "#d2603a")
    c.oval(236, 108, 44, 44, "#e07c4c")
    c.d.arc([170 * S, 96 * S, 330 * S, 146 * S], 160, 380, "#f0d2a0", 3 * S)
    c.oval(110, 520, 260, 190, "#3c78a0")
    c.oval(60, 500, 150, 120, "#4d9a72")
    c.poly([(140, 300), (150, 230), (165, 200), (180, 230), (190, 300)], "#f0ece0")
    c.poly([(140, 300), (122, 326), (142, 316)], "#c23a28")
    c.poly([(190, 300), (208, 326), (188, 316)], "#c23a28")
    c.oval(165, 248, 8, 8, "#4a90b4")
    c.poly([(150, 304), (165, 356), (180, 304)], "#ffb03a")
    c.text("SOMEWHERE ELSE", 170, 446, 33, "#f0ece0", "futura", fit=300)


@card(400, 280)
def poster_river(c):
    c.fade(0, 0, 400, 150, "#f0b878", "#f4dcb4")
    for k, (y, t) in enumerate(((118, "#7a9a8a"), (142, "#4d7a64"), (166, "#2f5a48"))):
        c.poly([(0, 280)] + [(x, y + 14 * math.sin(x * 0.018 + k * 1.7)) for x in range(0, 420, 20)] + [(400, 280)], t)
    c.poly([(120, 280), (190, 176), (226, 176), (330, 280)], "#5aa6b4")
    for i in range(7):
        y = 190 + i * 13
        c.line([(180 - i * 8, y), (230 + i * 12, y)], "#a4d6d8", 1.6)
    c.oval(300, 62, 24, 24, "#fff0c4")
    c.text("KEEP THE RIVER COLD", 200, 32, 27, "#2f4a3c", "futura")


@card(330, 495)
def poster_film(c):
    c.box(0, 0, 330, 495, "#d6402a")
    c.poly([(0, 495), (120, 180), (210, 180), (330, 495)], "#1b1b1f")
    c.line([(165, 190), (165, 495)], "#f0c040", 5)
    c.box(138, 108, 54, 76, "#1b1b1f", 6)
    for x in (150, 180):
        c.oval(x, 170, 6, 5, "#fff2b0")
    c.text("LAST BUS", 165, 40, 52, "#f8e8c8", "impact")
    c.text("HOME", 165, 84, 42, "#f8e8c8", "impact")
    c.text("IT DOES NOT STOP", 165, 468, 18, "#f8e8c8")


@card(400, 280)
def poster_circuit(c):
    c.box(0, 0, 400, 280, "#123a5c")
    for x in range(0, 401, 20):
        c.line([(x, 0), (x, 280)], "#1f4d74", 0.6)
    for y in range(0, 281, 20):
        c.line([(0, y), (400, y)], "#1f4d74", 0.6)
    w = "#e6f0f8"
    c.line([(60, 230), (150, 230), (150, 120), (300, 70)], w, 2.4)
    c.line([(110, 230), (150, 150), (190, 230)], w, 2.4)
    c.box(286, 84, 34, 34, None, 0, w, 2)
    c.line([(300, 70), (303, 84)], w, 2)
    c.line([(150, 150), (70, 178), (62, 214)], w, 1.6)
    c.oval(60, 218, 7, 7, None, w, 2)
    c.d.arc([60 * S, 20 * S, 300 * S, 260 * S], 200, 320, w, S)
    c.text("COUNTERWEIGHT TREBUCHET", 200, 24, 21, w, "din")
    c.text("RANGE = 2 (M / m) h", 278, 250, 17, w, "mono")


@card(300, 428)
def poster_plants(c):
    paper(c, "#ece4d0")
    for i in range(6):
        x, y = 80 + i % 2 * 140, 90 + i // 2 * 115
        for a in range(-3, 4):
            q = math.radians(a * 22 - 90)
            L = 52 - abs(a) * 4
            e = (x + L * math.cos(q), y + 32 + L * math.sin(q))
            m = (x + L * 0.5 * math.cos(q) + 7, y + 32 + L * 0.5 * math.sin(q))
            n = (x + L * 0.5 * math.cos(q) - 7, y + 32 + L * 0.5 * math.sin(q))
            c.poly([(x, y + 34), m, e, n], ["#3f6b46", "#5a8a52", "#7a9a4a", "#2f5a4a", "#6a7f3a", "#4a7a6a"][i])
        c.text(["FERN", "OAK", "SAGE", "YUCCA", "CANE", "PECAN"][i], x, y + 48, 12, "#4a3a26", "body")
    c.text("HILL COUNTRY GREENS", 150, 26, 20, "#4a3a26", "rock")


@card(320, 448)
def poster_lift(c):
    c.box(0, 0, 320, 448, "#141416")
    c.box(24, 196, 272, 8, "#c8c8c8")
    for x, h in ((40, 104), (58, 84), (74, 60), (232, 60), (248, 84), (266, 104)):
        c.box(x, 200 - h / 2, 13, h, "#d63a28", 3)
    c.lines(["NOBODY", "IS COMING"], 160, 292, 50, "#f2f2f2", "impact", 1.1, "mm", 280)
    c.text("GET UP", 160, 396, 34, "#d63a28", "impact")


@card(352, 506)
def rug(c):
    c.box(0, 0, 352, 506, "#74312c")
    c.box(14, 14, 324, 478, "#d9c9a4")
    c.box(24, 24, 304, 458, "#2c3f52")
    for y in range(60, 470, 78):
        for x in range(64, 330, 76):
            for q, t in ((32, "#c08a3e"), (24, "#74312c"), (13, "#d9c9a4"), (6, "#2c3f52")):
                c.poly([(x, y - q), (x + q, y), (x, y + q), (x - q, y)], t)
    r = random.Random(1)
    for _ in range(2600):
        x, y = r.uniform(0, 352), r.uniform(0, 506)
        c.line([(x, y), (x + 3, y)], r.choice(["#00000022", "#ffffff18"]), 1)


@card(320, 186)
def doormat(c):
    c.box(0, 0, 320, 186, "#7a603e")
    r = random.Random(1)
    for _ in range(5200):
        x, y = r.uniform(0, 320), r.uniform(0, 186)
        c.line([(x, y), (x + r.uniform(-2, 2), y + 4)], r.choice(["#6a5032", "#8c7048", "#5c4429"]), 1)
    c.text("OH GOOD,", 160, 66, 44, "#2a1d12", "rock")
    c.text("YOU AGAIN", 160, 122, 44, "#2a1d12", "rock")


@card(96, 256)
def fir(c):
    """A flat twig of needles, base at the bottom, see-through around them."""
    c.im = Image.new("RGBA", c.im.size, (38, 66, 34, 0))
    c.d = ImageDraw.Draw(c.im)
    r = random.Random(1)
    def twig(x, y, a, L, w):
        n = int(L / 2.1)
        c.line([(x, y), (x + L * math.sin(a), y - L * math.cos(a))], "#4a3a22", 1.6)
        for i in range(n):
            t = i / n
            px, py = x + L * t * math.sin(a), y - L * t * math.cos(a)
            for s in (-1, 1):
                b = a + s * r.uniform(0.7, 1.05)
                q = w * (1 - 0.5 * t) * r.uniform(0.75, 1.1)
                c.line([(px, py), (px + q * math.sin(b), py - q * math.cos(b))], r.choice(["#27482a", "#33592f", "#1e3a24", "#416b38"]), 1.7)
    twig(48, 254, 0, 246, 15)
    for i in range(6):
        y = 232 - i * 34
        for s in (-1, 1):
            twig(48, y, s * 0.75, 58 - i * 6, 12)


@card(96, 96)
def boxleaf(c):
    """A sprig of box, base at the bottom, see-through around it."""
    c.im = Image.new("RGBA", c.im.size, (52, 72, 38, 0))
    c.d = ImageDraw.Draw(c.im)
    r = random.Random(4)
    for x0, a in ((48, 0), (48, -0.5), (48, 0.5)):
        c.line([(x0, 94), (x0 + 74 * math.sin(a), 94 - 80 * math.cos(a))], "#4c4a2c", 1.6)
        for i in range(8):
            t = 0.2 + i * 0.105
            x, y = x0 + 74 * t * math.sin(a), 94 - 80 * t * math.cos(a)
            for s in (-1, 1):
                b = a + s * 0.95
                L, w = 17 * (1.1 - t * 0.4), 5.6
                e = (x + L * math.sin(b), y - L * math.cos(b))
                m = ((x + e[0]) / 2, (y + e[1]) / 2)
                n = (math.cos(b) * w, math.sin(b) * w)
                c.poly([(x, y), (m[0] + n[0], m[1] + n[1]), e, (m[0] - n[0], m[1] - n[1])], r.choice(["#3a5a2c", "#466834", "#2f4a26", "#55753c"]))


# Marks on the ground. Soft edged: their opacity is blended, not cut.
def soft(c, seed, blobs, alpha, tones, blur=3.0):
    """Clouds of many soft dots, clear at the rim."""
    import numpy as np
    r = random.Random(seed)
    veil = Image.new("L", c.im.size, 0)
    d = ImageDraw.Draw(veil)
    for x, y, q, a in blobs(r):
        d.ellipse([(x - q) * S, (y - q) * S, (x + q) * S, (y + q) * S], fill=int(255 * a))
    veil = veil.filter(ImageFilter.GaussianBlur(blur * S))
    rng = np.random.default_rng(seed)
    n = np.asarray(Image.fromarray((rng.random((c.h // 2, c.w // 2)) * 255).astype("uint8")).resize(c.im.size, Image.BICUBIC), float) / 255
    a = np.asarray(veil, float) / 255 * (0.62 + 0.55 * n) * alpha
    yy, xx = np.mgrid[0:c.im.size[1], 0:c.im.size[0]]
    rim = np.minimum(np.minimum(xx, c.im.size[0] - 1 - xx) / (c.im.size[0] * 0.04), np.minimum(yy, c.im.size[1] - 1 - yy) / (c.im.size[1] * 0.04)).clip(0, 1)
    rgb = np.array(Image.new("RGB", (1, 1), tones[0]).getpixel((0, 0)), float) * (0.85 + 0.3 * n[..., None])
    c.im = Image.fromarray(np.dstack([rgb.clip(0, 255), (a * rim * 255).clip(0, 255)]).astype("uint8"), "RGBA")


def oil(i):
    def blobs(r):
        out = [(64 + r.gauss(0, 9), 64 + r.gauss(0, 13), r.uniform(12, 25), 1) for _ in range(5)]
        out += [(64 + r.gauss(0, 24), 64 + r.gauss(0, 30), r.uniform(1.2, 5), r.uniform(.5, 1)) for _ in range(34)]
        return out
    return lambda c: soft(c, 40 + i, blobs, 0.86, ["#17150f"], 1.6)


for i in range(3):
    CARDS[f"mark_oil_{i}"] = (128, 128, oil(i))


@card(256, 256)
def mark_arc(c):
    """Two tyres turning out of a bay: a quarter circle round the lower left corner, darker where the wheel was forced."""
    def blobs(r):
        out = []
        for q in (150, 222):
            for j in range(210):
                t = j / 209
                a = t * math.pi / 2
                w = 0.75 * math.sin(math.pi * min(1, t * 1.15)) ** 0.6
                if r.random() < 0.92:
                    out.append((q * math.cos(a) + r.gauss(0, 1.6), 256 - q * math.sin(a) + r.gauss(0, 1.6), 4.4, w * r.uniform(.6, 1)))
        return out
    soft(c, 51, blobs, 0.62, ["#191816"], 1.0)


@card(64, 384)
def mark_tread(c):
    """Where wheels always roll: a dark, polished band."""
    soft(c, 52, lambda r: [(32 + r.gauss(0, 5), r.uniform(-10, 394), r.uniform(7, 14), r.uniform(.25, .7)) for _ in range(330)], 0.42, ["#1d1b18"], 3.5)


@card(256, 256)
def mark_dirt(c):
    """What rain and brooms leave: a brown cloud with no edge."""
    soft(c, 53, lambda r: [(128 + r.gauss(0, 48), 128 + r.gauss(0, 44), r.uniform(8, 34), r.uniform(.15, .6)) for _ in range(120)], 0.5, ["#2b241b"], 7)


@card(384, 64)
def mark_edge(c):
    """Silt along a kerb: thick at the lower edge, gone at the upper."""
    soft(c, 54, lambda r: [(r.uniform(0, 384), 66 - abs(r.gauss(0, 15)), r.uniform(3, 12), r.uniform(.3, .9)) for _ in range(520)], 0.8, ["#2c241a"], 2.4)


def fade(c, across, up):
    """Thins a card out towards its rim, over that share of its width and height, so that no border shows on a plain wall."""
    import numpy as np
    p = np.asarray(c.im, float).copy()
    ramp = lambda n, q: (lambda t: t * t * (3 - 2 * t))((np.minimum(np.arange(n), n - 1 - np.arange(n)) / max(1, n * q)).clip(0, 1)) if q else np.ones(n)
    p[..., 3] *= ramp(p.shape[1], across)[None, :] * ramp(p.shape[0], up)[:, None]
    c.im = Image.fromarray(p.astype("uint8"), "RGBA")


@card(256, 256)
def mark_dirt_wall(c):
    """Old paint indoors: a faint grey cloud."""
    soft(c, 55, lambda r: [(128 + r.gauss(0, 42), 128 + r.gauss(0, 42), r.uniform(14, 40), r.uniform(.1, .35)) for _ in range(90)], 0.6, ["#4a4236"], 14)
    fade(c, 0.4, 0.4)


@card(384, 64)
def mark_edge_wall(c):
    """Over a rail and under a cornice: the grey of shoulders and dust, thickest at the lower edge."""
    soft(c, 56, lambda r: [(r.uniform(0, 384), 70 - abs(r.gauss(0, 12)), r.uniform(6, 15), r.uniform(.15, .5)) for _ in range(300)], 0.42, ["#3d352a"], 6)
    fade(c, 0.12, 0)


def worn(c, draw, seed, keep=0.72):
    """Road paint after eight summers: chipped, thin where tyres cross."""
    import numpy as np
    c.im = Image.new("RGBA", c.im.size, (0, 0, 0, 0))
    c.d = ImageDraw.Draw(c.im)
    draw(c)
    a = np.asarray(c.im, float)[..., 3] / 255
    rng = np.random.default_rng(seed)
    def cloud(k):
        return np.asarray(Image.fromarray((rng.random((max(2, c.h // k), max(2, c.w // k))) * 255).astype("uint8")).resize(c.im.size, Image.BICUBIC), float) / 255
    n = 0.5 * cloud(3) + 0.3 * cloud(9) + 0.3 * cloud(26)
    a = a * np.clip((n - (1.04 - keep)) * 5 + 0.45, 0, 0.92)
    rgb = np.ones((*a.shape, 3)) * [196, 190, 172] * (0.86 + 0.2 * cloud(4))[..., None]
    c.im = Image.fromarray(np.dstack([rgb.clip(0, 255), a * 255]).astype("uint8"), "RGBA")


for i in range(2):
    CARDS[f"mark_line_{i}"] = (32, 400, (lambda i: lambda c: worn(c, lambda c: c.box(5, 3, 22, 394, "#ffffff"), 60 + i, (0.70, 0.58)[i]))(i))
for i in range(10):
    CARDS[f"mark_digit_{i}"] = (56, 84, (lambda i: lambda c: worn(c, lambda c: c.text(str(i), 28, 46, 86, "#ffffff", "din"), 70 + i, 0.72))(i))
CARDS["mark_arrow"] = (120, 300, lambda c: worn(c, lambda c: (c.box(50, 110, 20, 180, "#ffffff"), c.poly([(60, 8), (108, 120), (12, 120)], "#ffffff")), 81, 0.62))


for i in range(2):
    def print_(c, i=i):
        """A shod hoof in thin mud: the crescent of the shoe, some of it missing, toe upwards."""
        c.im = Image.new("RGBA", c.im.size, (88, 70, 50, 0))
        c.d = ImageDraw.Draw(c.im)
        r = random.Random(i)
        for j in range(150):
            a = math.radians(-215 + 250 * j / 150)
            if r.random() < (0.10 if i else 0.2):
                continue
            q = r.uniform(23, 33)
            s = r.uniform(2, 4.4)
            c.oval(48 + q * math.cos(a) * 0.92, 46 + q * math.sin(a) * 1.08, s, s, r.choice(["#5a4632", "#4c3a29", "#685340"]))
        for _ in range(26):
            c.oval(48 + r.gauss(0, 24), 48 + r.gauss(0, 24), r.uniform(0.8, 2.6), r.uniform(0.8, 2.2), "#5f4b36")
    CARDS[f"hoof_{i}"] = (96, 96, print_)
simple("dumpster", 180, 100, "#4a5b4e", "#d9d6c8", (("NO MATTRESSES", 0.24), ("we mean it", 0.17)))


for i in range(8):
    def plate(c, i=i):
        c.box(0, 0, 90, 70, "#33363a")
        c.text("ABCDEFGH"[i], 45, 37, 54, "#e9e7df", "futura")
    CARDS[f"door_{i}"] = (90, 70, plate)


@card(160, 210)
def mirror(c):
    c.fade(0, 0, 160, 210, "#7f8a8c", "#a3aaa6")
    r = random.Random(3)
    for _ in range(9):
        x, y = r.uniform(0, 160), 210 - r.expovariate(0.05)
        c.oval(x, y, 0.7, 0.9, "#b9c0be")


# The common building
INK, CREAM = "#2b3a3e", "#efeadd"


def plan(c, name, beds, rooms_, seed):
    """A flat from above, as leasing offices hang them."""
    c.box(0, 0, c.w, c.h, CREAM)
    c.text(name, c.w / 2, 26, 26, INK, "futura")
    c.text(beds, c.w / 2, 47, 10, "#7a6a50", "sans")
    x0, y0, s = 24, 66, 1.0
    for x, y, w, h, title, tone in rooms_:
        c.box(x0 + x * s, y0 + y * s, w * s, h * s, tone, 0, INK, 2.4)
        c.text(title, x0 + (x + w / 2) * s, y0 + (y + h / 2) * s, 8.5, INK, "sans")
        c.d.arc([(x0 + x + w - 24) * S, (y0 + y + h - 12) * S, (x0 + x + w) * S, (y0 + y + h + 12) * S], 180, 270, "#8a8272", 2)
    c.line([(x0, y0 + 262), (x0 + 216, y0 + 262)], "#8a8272", 1)
    c.text("ARBO SAN MARCOS  not to scale", c.w / 2, c.h - 16, 8, "#7a6a50", "sans")


WARM, COOL = "#e3d8bf", "#cfd9d6"
CARDS["plan_a"] = (264, 344, lambda c: plan(c, "THE CYPRESS", "2 bedrooms, 2 baths, 912 sq ft", ((0, 0, 92, 96, "Bedroom", WARM), (92, 0, 44, 60, "Bath", COOL), (136, 0, 80, 96, "Bedroom", WARM), (0, 96, 60, 70, "Bath", COOL), (60, 96, 156, 104, "Living room", CREAM), (0, 166, 60, 84, "Kitchen", COOL), (60, 200, 156, 50, "Balcony", "#dcd9cb")), 1))
CARDS["plan_b"] = (264, 344, lambda c: plan(c, "THE PECAN", "4 bedrooms, 2 baths, 1,410 sq ft", ((0, 0, 72, 88, "Bed 1", WARM), (72, 0, 72, 88, "Bed 2", WARM), (144, 0, 72, 88, "Bed 3", WARM), (0, 88, 54, 62, "Bath", COOL), (54, 88, 108, 34, "Hall", CREAM), (162, 88, 54, 62, "Bath", COOL), (0, 150, 72, 100, "Bed 4", WARM), (72, 150, 86, 100, "Living", CREAM), (158, 150, 58, 100, "Kitchen", COOL)), 2))
CARDS["plan_c"] = (264, 344, lambda c: plan(c, "THE MESQUITE", "studio, 1 bath, 498 sq ft", ((0, 0, 140, 150, "Living and sleeping", WARM), (140, 0, 76, 74, "Bath", COOL), (140, 74, 76, 76, "Closet", "#dcd9cb"), (0, 150, 90, 100, "Kitchen", COOL), (90, 150, 126, 100, "Balcony", CREAM)), 3))


@card(512, 352)
def site_map(c):
    c.box(0, 0, 512, 352, "#dcdcc8")
    c.poly([(0, 40), (120, 0), (512, 0), (512, 26), (150, 52), (0, 96)], "#a9bfc4")
    c.text("SAN MARCOS RIVER", 300, 16, 11, "#5f7f88", "sans")
    c.poly([(0, 318), (512, 268), (512, 300), (0, 350)], "#b9b4a8")
    c.text("AQUARENA SPRINGS DR", 180, 325, 10, "#6a665c", "sans")
    for x, y, w, h, n in ((46, 96, 150, 44, "1"), (60, 178, 150, 44, "2"), (300, 70, 160, 44, "3"), (320, 190, 150, 44, "4")):
        c.box(x, y, w, h, "#b98f6a", 0, INK, 1.6)
        c.box(x + w / 2 - 24, y + 14, 48, 16, "#9db088", 0, INK, 1)
        c.text(n, x + 18, y + h / 2, 22, INK, "futura")
    c.box(222, 226, 78, 42, "#7a3a34", 0, INK, 1.6)
    c.text("YOU ARE HERE", 261, 247, 9.5, CREAM, "bold")
    c.oval(262, 172, 30, 18, "#6fa3ad", INK, 1.2)
    c.text("POOL", 262, 172, 9, INK, "bold")
    r = random.Random(3)
    for _ in range(60):
        x, y = r.uniform(8, 504), r.uniform(52, 268)
        if not any(a - 8 < x < a + w + 8 and b - 8 < y < b + h + 8 for a, b, w, h in ((46, 96, 150, 44), (60, 178, 150, 44), (300, 70, 160, 44), (320, 190, 150, 44), (222, 150, 80, 120))):
            c.oval(x, y, 5, 5, r.choice(["#8fa57c", "#9db088", "#7f976e"]))
    c.box(14, 268, 104, 40, CREAM, 3, INK, 1)
    c.text("ARBO", 66, 282, 20, INK, "futura")
    c.text("resident map", 66, 299, 9, "#7a6a50", "sans")


@card(200, 164)
def award(c):
    c.box(0, 0, 200, 164, CREAM)
    c.box(8, 8, 184, 148, CREAM, 0, "#b08d4f", 2)
    c.text("Certificate", 100, 38, 25, INK, "serif")
    c.lines(["of occupancy", "this building may hold", "148 persons"], 100, 66, 11, "#5a5245", "sans", 1.5, "mm")
    c.scribble(60, 128, 80, 1, INK, 4, 2)
    c.oval(164, 126, 13, 13, "#a8433a")


@card(300, 384)
def menu_chalk(c):
    c.box(0, 0, 300, 384, "#22282a")
    r = random.Random(2)
    for _ in range(26):
        x, y = r.uniform(0, 300), r.uniform(0, 384)
        c.line([(x, y), (x + r.uniform(20, 90), y + r.uniform(-14, 14))], "#2a3133", 7)
    c.text("THE KETTLE", 150, 44, 38, "#e6e0cf", "marker")
    c.line([(50, 70), (250, 66)], "#c9a55c", 2)
    for i, (a, b) in enumerate((("coffee", "free"), ("tea", "free"), ("second coffee", "free"), ("washing your cup", "priceless"))):
        c.text(a, 28, 104 + i * 36, 21, "#e6e0cf", "hand", "lm")
        c.text(b, 272, 104 + i * 36, 21, "#c9a55c", "hand", "rm")
    c.line([(40, 250), (260, 252)], "#5a6466", 1.5)
    c.lines(["WINTER BREAK", "machine is off till Jan 4", "take the milk home!"], 150, 282, 21, "#e6e0cf", "hand", 1.5, "mm")


@card(200, 280)
def gym_rules(c):
    c.box(0, 0, 200, 280, "#26292d")
    c.box(0, 0, 200, 52, "#c06a34")
    c.text("RACK IT", 100, 27, 34, "#f1ece0", "impact")
    c.lines(["Wipe it down.", "Put it back.", "No filming others.", "Open 5 am to midnight.", "You lift alone", "at your own risk."], 100, 80, 15, "#e4dfd2", "bold", 1.9, "mm", 180)


@card(200, 330)
def easel(c):
    c.box(0, 0, 200, 330, "#f1ecdf")
    c.box(0, 0, 200, 70, "#28464a")
    c.text("WINTER BREAK", 100, 26, 23, CREAM, "futura")
    c.text("office hours", 100, 51, 14, "#c9a55c", "hand")
    c.lines(["Mon to Fri  10 to 2", "Dec 24, 25, 31  closed", "Jan 1  closed"], 100, 98, 14.5, INK, "sans", 1.65, "mm", 184)
    c.line([(24, 168), (176, 168)], "#b08d4f", 1.5)
    c.lines(["Nobody home?", "Drip your faucets", "below 32 degrees.", "Pipes don't care", "that it is Texas."], 100, 190, 15, "#7a3a34", "hand", 1.5, "mm", 184)


def brochure(i):
    tone, title = (("#28464a", "LIVE BY THE RIVER"), ("#a9654a", "BRING A FRIEND"), ("#6f7a56", "RENEW EARLY"))[i]

    def f(c):
        c.box(0, 0, 105, 210, CREAM)
        c.fade(0, 0, 105, 96, tone, "#d8cba8" if i else "#9dbcc0")
        c.poly([(0, 96), (0, 74), (30, 52), (60, 70), (84, 58), (105, 72), (105, 96)], tone)
        c.lines(title.split(" "), 52, 114, 13.5, INK, "futura", 1.1, "mm", 92)
        c.scribble(12, 172, 80, 4, "#8a8272", 2.4, i)
    return f


for i in range(3):
    CARDS[f"brochure_{i}"] = (105, 210, brochure(i))


@card(128, 70)
def exit_sign(c):
    c.box(0, 0, 128, 70, "#efe6d8")
    c.text("EXIT", 64, 37, 50, "#c02a1c", "bold", "mm", 104)


@card(400, 224)
def screen_hit(c):
    """A dark screen with one hole in it and what runs out from there."""
    c.fade(0, 0, 400, 224, "#0a0b0d", "#121417")
    r = random.Random(6)
    x0, y0 = 262, 92
    for i in range(22):
        a, x, y = r.uniform(0, 6.28), x0, y0
        pts = [(x, y)]
        for _ in range(r.randrange(3, 9)):
            a += r.gauss(0, 0.22)
            q = r.uniform(12, 36)
            x, y = x + q * math.cos(a), y + q * math.sin(a)
            pts.append((x, y))
        c.line(pts, r.choice(["#5d666b", "#3f474b", "#7d888c"]), r.uniform(0.4, 1.1))
    for q in (16, 34, 60):
        for _ in range(7):
            a = r.uniform(0, 6.28)
            c.line([(x0 + q * math.cos(a), y0 + q * math.sin(a)), (x0 + q * math.cos(a + 0.6), y0 + q * math.sin(a + 0.6))], "#4a5357", 0.6)
    c.oval(x0, y0, 5, 6, "#000000")


@card(200, 150)
def arcade_screen(c):
    c.fade(0, 0, 200, 150, "#0c0f12", "#15191d")
    c.box(14, 10, 172, 130, "#101417", 14)
    c.line([(40, 16), (22, 60)], "#2a3238", 5)


@card(200, 72)
def arcade_top(c):
    c.fade(0, 0, 200, 72, "#47222c", "#1f2a3c")
    c.text("RIVER RAIDER", 100, 30, 28, "#d8b25a", "impact", "mm", 184)
    c.text("1 or 2 players", 100, 57, 10, "#b9b4a6", "sans")


@card(160, 220)
def poster_games(c):
    paper(c, "#e8dfc8")
    c.box(0, 0, 160, 84, "#34463a")
    c.lines(["GAME", "NIGHT"], 80, 28, 36, "#e8dfc8", "impact", 1.05, "mm")
    c.lines(["Thursdays at 8", "Pool, ping pong,", "one arcade machine", "that takes your quarters"], 80, 108, 12.5, "#34463a", "sans", 1.6, "mm", 146)
    c.lines(["loser cleans", "the popcorn machine"], 80, 186, 13, "#a8433a", "hand", 1.3, "mm", 146)


# On the floor inside
@card(128, 256)
def mark_foot(c):
    """Two wet boots, one step, toes upwards."""
    def blobs(r):
        out = []
        for x, y in ((36, 190), (92, 66)):
            for _ in range(60):  # the ball of the foot, then the heel
                a, q = r.uniform(0, 6.28), math.sqrt(r.random())
                out.append((x + 11.5 * q * math.cos(a), y - 15 + 25 * q * math.sin(a), 3.4, r.uniform(.7, 1)))
            for _ in range(26):
                a, q = r.uniform(0, 6.28), math.sqrt(r.random())
                out.append((x + 8.5 * q * math.cos(a), y + 29 + 9.5 * q * math.sin(a), 3.2, r.uniform(.7, 1)))
        return out
    soft(c, 90, blobs, 0.62, ["#17150f"], 1.6)


@card(256, 256)
def mark_wet(c):
    """Rain and river water that somebody brought in."""
    soft(c, 91, lambda r: [(128 + r.gauss(0, 34), 128 + r.gauss(0, 40), r.uniform(8, 30), 1) for _ in range(26)] + [(128 + r.gauss(0, 60), 128 + r.gauss(0, 60), r.uniform(1.5, 6), r.uniform(.4, 1)) for _ in range(60)], 0.5, ["#17150f"], 2.2)


# Doors and corridors
@card(200, 136)
def door_board(c):
    c.box(0, 0, 200, 136, "#eceeec")
    c.lines(["gone home!", "back Jan 8", "plants: 304"], 100, 30, 25, "#2447a8", "marker", 1.35, "mm")
    c.scribble(130, 118, 50, 1, "#a8433a", 5, 4, 1.6)


for i, (a, b, tone) in enumerate((("NOODLE BAR", "open till 3 am", "#a8433a"), ("PIZZA BY", "THE METER", "#2f4a43"))):
    def hanger(c, a=a, b=b, tone=tone):
        c.box(0, 0, 105, 240, "#efe8d6")
        c.box(0, 60, 105, 74, tone)
        c.oval(52, 26, 17, 17, "#8a8478")
        c.text(a, 52, 86, 17, "#efe8d6", "futura", "mm", 94)
        c.text(b, 52, 110, 13, "#efe8d6", "futura", "mm", 94)
        c.scribble(12, 156, 80, 7, "#6a6458", 2.4, 3)
    CARDS[f"hanger_{i}"] = (105, 240, hanger)


@card(100, 240)
def hanger_dnd(c):
    c.box(0, 0, 100, 240, "#26323a")
    c.oval(50, 28, 17, 17, "#8a8478")
    c.lines(["I HAVE", "A FINAL", "OR I AM", "ASLEEP."], 50, 92, 19, "#e8dfc8", "futura", 1.5, "mm", 88)


@card(512, 36)
def door_tape(c):
    c.box(0, 0, 512, 36, "#c9a52c")
    for x in (128, 384):
        c.text("CAUTION  GENIUS AT WORK", x, 19, 17, "#1c1c1a", "black", "mm", 236)


@card(256, 256)
def cut_stickers(c):
    c.im = Image.new("RGBA", c.im.size, (60, 60, 60, 0))
    c.d = ImageDraw.Draw(c.im)
    c.oval(62, 60, 44, 44, "#2f4a43")
    c.text("RIVER", 62, 52, 22, "#e8dfc8", "futura")
    c.text("RATS", 62, 74, 20, "#c9a55c", "futura")
    c.box(126, 24, 112, 48, "#7d2a2a", 6)
    c.text("HONK IF YOU", 182, 40, 14, "#efe8d6", "bold")
    c.text("CAN PARK", 182, 58, 15, "#efe8d6", "bold")
    c.poly([(60, 128), (104, 212), (16, 212)], "#c9a52c")
    c.text("!", 60, 186, 46, "#1c1c1a", "black")
    c.oval(168, 136, 50, 40, "#e8e2d0")
    c.text("KETTLE CO-OP", 168, 130, 13, "#2b3a3e", "rock")
    c.text("est. in a dorm", 168, 148, 11, "#7a6a50", "hand")
    c.box(120, 192, 110, 40, "#26323a", 4)
    c.text("low fi, high rent", 175, 212, 14, "#e8dfc8", "mono", "mm", 100)


@card(216, 280)
def door_notice(c):
    c.box(0, 0, 216, 280, "#f1ecdf")
    c.box(0, 0, 216, 46, "#28464a")
    c.text("ARBO", 108, 24, 26, "#efeadd", "futura")
    c.lines(["Freeze warning", "tonight, 24 F"], 108, 74, 21, "#2b3a3e", "serif", 1.3, "mm", 190)
    c.lines(["Leave the heat at 60.", "Drip every faucet.", "Cabinet doors open.", "Leak? Call, don't text."], 108, 138, 14.5, "#3a4448", "sans", 1.75, "mm", 190)
    c.scribble(70, 252, 80, 1, "#2447a8", 5, 3, 1.4)


# Wear on walls
@card(256, 96)
def mark_scuff(c):
    """Where furniture and bags have gone along."""
    def blobs(r):
        out = []
        for _ in range(16):
            x, y, L, t = r.uniform(14, 200), r.uniform(14, 82), r.uniform(18, 90), r.uniform(-0.14, 0.14)
            for i in range(int(L)):
                if r.random() < 0.8:
                    out.append((min(246, x + i), y + i * t + r.gauss(0, 0.5), r.uniform(0.5, 1.3), r.uniform(.3, .9)))
        return out
    soft(c, 92, blobs, 0.5, ["#17150f"], 0.5)


@card(96, 160)
def mark_shoe(c):
    """The sole of somebody who leant here."""
    def blobs(r):
        out = []
        for row in range(17):
            y = 16 + row * 7.6
            w = (15 if y < 84 else 11) * math.sin(math.pi * min(1, max(0.12, (y - 6) / 138)) ** 0.8) + 4
            if 84 < y < 102:
                continue
            for i in range(14):
                out.append((48 + (i / 13 * 2 - 1) * w, y + 2.4 * math.sin(i * 1.4), 1.9, r.uniform(.35, 1)))
        return out
    soft(c, 93, blobs, 0.55, ["#17150f"], 0.8)


@card(160, 128)
def mark_hands(c):
    """Grease round a switch or a door frame."""
    soft(c, 94, lambda r: [(80 + r.gauss(0, 24), 64 + r.gauss(0, 20), r.uniform(4, 14), r.uniform(.15, .6)) for _ in range(60)], 0.34, ["#17150f"], 5)


@card(96, 96)
def mark_dent(c):
    """A door handle was here, often."""
    def blobs(r):
        return [(48 + 13 * math.cos(a / 9) + r.gauss(0, 1), 48 + 12 * math.sin(a / 9) + r.gauss(0, 1), r.uniform(1.4, 3), r.uniform(.5, 1)) for a in range(57)] + [(48 + r.gauss(0, 6), 50 + r.gauss(0, 6), 4, 0.35) for _ in range(14)] + [(48 + i * 1.2, 60 + i * 0.7 + r.gauss(0, 1), 0.9, 0.8) for i in range(22)]
    soft(c, 95, blobs, 0.7, ["#17150f"], 0.9)


def leak(i):
    """Water that came through: a tea-coloured cloud with a dark rim, running down on walls. This one is drawn lit."""
    def f(c):
        import numpy as np
        rng, r = np.random.default_rng(96 + i), random.Random(96 + i)
        W_, H_ = c.im.size
        yy, xx = np.mgrid[0:H_, 0:W_].astype(float)
        f_ = np.zeros((H_, W_))
        for _ in range(9):
            x, y, q = W_ * r.uniform(.3, .7), H_ * (r.uniform(.3, .7) if i == 0 else r.uniform(0, .3)), W_ * r.uniform(.15, .26)
            f_ = np.maximum(f_, 1 - np.hypot(xx - x, (yy - y) * (1 if i == 0 else 0.45)) / q / 1.5)
        n = np.asarray(Image.fromarray((rng.random((max(2, H_ // 24), max(2, W_ // 24))) * 255).astype("uint8")).resize((W_, H_), Image.BICUBIC), float) / 255
        f_ = f_ + (n - 0.5) * 0.16
        inside = np.clip(f_ / 0.10, 0, 1)
        rim = np.exp(-((f_ - 0.10) / 0.05) ** 2) + 0.6 * np.exp(-((f_ - 0.32) / 0.04) ** 2)
        a = np.clip(inside * 0.30 + rim * 0.30 * inside, 0, 0.7)
        edge = np.clip(np.minimum(np.minimum(xx, W_ - 1 - xx), np.minimum(yy if i == 0 else H_, H_ - 1 - yy)) / (W_ * 0.05), 0, 1)
        c.im = Image.fromarray(np.dstack([np.full((H_, W_), v, float) for v in (112, 82, 44)] + [a * edge * 255]).astype("uint8"), "RGBA")
    return f


@card(116, 56)
def fire_sign(c):
    """Over the pane of the extinguisher's cabinet: worn at the corners."""
    c.im.paste((163, 39, 42, 255), (0, 0) + c.im.size)
    c.text("FIRE", 58, 18, 27, "#ece6d8", "bold", "mm", 104)
    c.text("EXTINGUISHER", 58, 42, 14, "#ece6d8", "bold", "mm", 106)
    r = random.Random(31)
    for _ in range(26):
        x, y, q = r.choice((r.uniform(0, 10), r.uniform(106, 116))), r.uniform(0, 56), r.uniform(0.3, 1.1)
        c.d.ellipse([(x - q) * S, (y - q) * S, (x + q) * S, (y + q) * S], fill="#8d8a82")


@card(112, 268)
def cut_fire_pane(c):
    """What one sees of the glass: a cracked corner and a sticker. The rest is clear."""
    c.im = Image.new("RGBA", c.im.size, (0, 0, 0, 0))
    c.d = ImageDraw.Draw(c.im)
    c.d.rectangle([62 * S, 214 * S, 104 * S, 256 * S], fill="#e9e4d6")
    c.text("IN CASE OF FIRE", 83, 222, 5, "#a3272a", "bold", "mm", 38)
    c.text("BREAK GLASS", 83, 234, 7, "#a3272a", "bold", "mm", 38)
    c.text("CALL 911", 83, 247, 6, "#20262a", "bold", "mm", 38)
    r = random.Random(7)
    for i in range(7):
        a, x, y = r.uniform(-0.2, 1.5), 112.0, 8.0
        for _ in range(r.randint(3, 6)):
            L = r.uniform(5, 12)
            X, Y = x - L * math.cos(a), y + L * math.sin(a)
            c.d.line([x * S, y * S, X * S, Y * S], fill="#c4ced0", width=max(1, round(0.55 * S)))
            x, y, a = X, Y, a + r.uniform(-.35, .35)


CARDS["mark_leak_0"], CARDS["mark_leak_1"] = (192, 192, leak(0)), (160, 256, leak(1))


def mat(base, threads, ink, words=(), stripes=()):
    """Doormats of other people."""
    def f(c):
        c.box(0, 0, 320, 186, base)
        for y0, y1, t in stripes:
            c.box(0, y0, 320, y1 - y0, t)
        for s, y, size in words:
            c.text(s, 160, y, size, ink, "rock", "mm", 290)
        r = random.Random(len(words) + len(base) + sum(map(ord, base)))
        for _ in range(3600):
            x, y = r.uniform(0, 320), r.uniform(0, 186)
            c.line([(x, y), (x + r.uniform(-2, 2), y + 4)], r.choice(threads), 0.7)
        for _ in range(26):  # trodden in the middle
            x, y, q = 160 + r.gauss(0, 60), 100 + r.gauss(0, 34), r.uniform(5, 16)
            c.oval(x, y, q, q * 0.6, threads[-1])
        for s, y, size in words:
            c.text(s, 160, y, size, ink, "rock", "mm", 290)
    return f


CARDS["doormat_1"] = (320, 186, mat("#4b4a46", ["#41403c", "#575650", "#4b4a46"], "#c9b98a", (("TACOS", 66, 50), ("OR LEAVE", 124, 40))))
CARDS["doormat_2"] = (320, 186, mat("#5d6a63", ["#54605a", "#6a7770", "#5d6a63"], "#e0d8c2", (), ((18, 34, "#c2b898"), (44, 50, "#2f3a36"), (136, 142, "#2f3a36"), (152, 168, "#c2b898"))))
CARDS["doormat_3"] = (320, 186, mat("#6d3a30", ["#5f322a", "#7a463a", "#6d3a30"], "#d8c8a4", (("WIPE YOUR", 64, 40), ("PAWS", 122, 54))))
CARDS["doormat_4"] = (320, 186, mat("#3b4650", ["#343e47", "#46525d", "#3b4650"], "#3b4650"))


# Windows of the fronts, seen from outside: one card fills the opening of 1.0 x 1.54 m behind the bars
def pane(seed, f):
    def g(c):
        c.fade(0, 0, 128, 198, "#0d1115", "#161a1e")
        f(c, random.Random(seed))
        veil = Image.new("RGBA", c.im.size, (0, 0, 0, 0))  # a trace of sky in the glass
        ImageDraw.Draw(veil).polygon([(8 * S, 0), (40 * S, 0), (96 * S, 198 * S), (64 * S, 198 * S)], (190, 205, 220, 13))
        c.im = Image.alpha_composite(c.im, veil)
    return g


def folds(c, r, x0, x1, y0, y1, tone, dark):
    x = x0
    while x < x1:
        w = r.uniform(4, 9)
        c.box(x, y0, min(w, x1 - x), y1 - y0, tone)
        c.box(x, y0, 1.6, y1 - y0, dark)
        x += w


def win_curtain(tone, dark, open_):
    def f(c, r):
        folds(c, r, 0, 64 - open_, 0, 198, tone, dark)
        folds(c, r, 64 + open_, 128, 0, 198, tone, dark)
    return f


def win_blind(share, crooked=0):
    def f(c, r):
        y = 0
        while y < 198 * share:
            c.poly([(0, y), (128, y + crooked * y / 198), (128, y + 5.4 + crooked * y / 198), (0, y + 5.4)], "#a39f94" if int(y / 7) % 2 else "#969288")
            y += 7
        c.box(0, y, 128, 3, "#8a867c")
    return f


def win_room(c, r):
    c.fade(0, 0, 128, 198, "#d9a860", "#6a4a2a")
    c.oval(64, 26, 26, 9, "#ffe9bd")
    c.box(78, 74, 40, 124, "#4a3524")
    for j in range(4):
        for i in range(6):
            c.box(81 + i * 6, 80 + j * 28, 5, r.uniform(14, 21), r.choice(["#7a3a30", "#3d5f66", "#c9a55c", "#5b6a4a"]))
    c.box(10, 100, 44, 32, "#8a5a3a")
    c.box(14, 104, 36, 24, "#caa06a")


def win_person(c, r):
    c.fade(0, 0, 128, 198, "#8a6238", "#33231a")
    folds(c, r, 0, 22, 0, 198, "#5a3a30", "#3a251f")
    c.oval(70, 84, 13, 16, "#120e0c")
    c.poly([(44, 198), (48, 122), (62, 102), (80, 102), (95, 122), (99, 198)], "#120e0c")
    c.poly([(92, 126), (112, 92), (118, 96), (100, 142)], "#120e0c")
    c.oval(116, 90, 6, 8, "#1c1613")


def win_lights(c, r):
    for i in range(15):
        x = 6 + i * 8.4
        y = 20 + 16 * math.sin(i * 0.9)
        c.oval(x, y, 2.6, 2.6, ["#ffcf7a", "#e0584a", "#7ac07a", "#6aa0e0"][i % 4])
    c.box(18, 176, 26, 22, "#7a4a34")
    for a in range(-3, 4):
        c.line([(31, 178), (31 + a * 8, 140 + abs(a) * 5)], "#3f6b46", 4)


def cracks(c, r, x0, y0, n, reach, tone):
    for i in range(n):
        a, x, y = i * 6.283 / n + r.uniform(-.2, .2), x0, y0
        pts = [(x, y)]
        for _ in range(7):
            a += r.gauss(0, 0.25)
            q = r.uniform(0.6, 1.3) * reach / 7
            x, y = x + q * math.cos(a), y + q * math.sin(a)
            pts.append((x, y))
        c.line(pts, tone, r.uniform(0.6, 1.5))
    for q in (0.16, 0.34):
        for i in range(n):
            a = i * 6.283 / n
            c.line([(x0 + q * reach * math.cos(a), y0 + q * reach * math.sin(a)), (x0 + q * reach * math.cos(a + 6.283 / n), y0 + q * reach * math.sin(a + 6.283 / n))], tone, 0.7)


def win_cracked(c, r):
    cracks(c, r, 78, 70, 13, 130, "#8fa09f")
    c.oval(78, 70, 5, 6, "#000000")


def win_broken(c, r):
    c.box(0, 0, 128, 198, "#060606")
    for x, y, dx, dy in [(i * 12, 0, 0, 1) for i in range(12)] + [(i * 12, 198, 0, -1) for i in range(12)] + [(0, i * 13, 1, 0) for i in range(16)] + [(128, i * 13, -1, 0) for i in range(16)]:
        if r.random() < 0.72:
            L, w = r.uniform(8, 46), r.uniform(5, 10)
            c.poly([(x - dy * w - (0 if dx else 0), y - dx * w), (x + dy * w, y + dx * w), (x + dx * L + r.uniform(-6, 6) * abs(dy), y + dy * L + r.uniform(-6, 6) * abs(dx))], r.choice(["#7f9290", "#5f7170", "#a9bab8"]))


def win_burnt(c, r):
    c.box(0, 0, 128, 198, "#070504")
    for _ in range(40):
        x, y, q = r.uniform(0, 128), r.uniform(0, 198), r.uniform(5, 22)
        c.oval(x, y, q, q * 0.6, r.choice(["#0b0908", "#120d0a", "#050403"]))
    for x in (r.uniform(20, 50), r.uniform(70, 110)):
        c.poly([(x, 198), (x + 7, 198), (x + 26, 70), (x + 21, 68)], "#1a120d")
    for _ in range(26):
        x, y = r.uniform(4, 124), 198 - r.expovariate(0.03)
        c.oval(x, y, r.uniform(0.7, 1.8), r.uniform(0.6, 1.4), r.choice(["#c4501c", "#e07a2a", "#7a2c12"]))


for i, f in enumerate((win_curtain("#6b4a40", "#4c332c", 14), win_curtain("#7d8587", "#5b6264", 34), win_curtain("#a08a5c", "#7a6842", 5), win_blind(0.52), win_blind(0.86, 16), win_room, win_person, win_lights)):
    CARDS[f"win_{i}"] = (128, 198, pane(i, f))
CARDS["win_cracked"], CARDS["win_broken"], CARDS["win_burnt"] = (128, 198, pane(21, win_cracked)), (128, 198, pane(22, win_broken)), (128, 198, pane(23, win_burnt))


@card(192, 256)
def mark_soot(c):
    """What a fire leaves above a window: wide and black at the foot, gone two metres up."""
    def blobs(r):
        out = []
        for _ in range(260):
            t = r.random() ** 1.5
            out.append((96 + r.gauss(0, 20 + 26 * t), 250 - 230 * t, r.uniform(8, 24), (1 - t) * r.uniform(.35, 1)))
        return out
    soft(c, 97, blobs, 0.92, ["#070605"], 5)


@card(256, 256)
def mark_crack(c):
    """A crack through plaster, with branches."""
    def blobs(r):
        out = []

        def run(x, y, a, n, w):
            a0 = a
            for i in range(n):
                a += r.gauss(0, 0.30) - 0.22 * (a - a0)
                x, y = x + 3 * math.cos(a), y + 3 * math.sin(a)
                out.append((x, y, w * (1 - 0.7 * i / n) + 0.4, r.uniform(.7, 1)))
                if n > 24 and r.random() < 0.05:
                    run(x, y, a + r.choice((-1, 1)) * r.uniform(0.5, 1.2), n // 3, w * 0.6)
        run(14, 236, -0.85, 92, 1.7)
        return out
    soft(c, 98, blobs, 0.95, ["#0d0b09"], 0.4)


def draw():
    out = {}
    for name, (w, h, f) in CARDS.items():
        c = C(w, h)
        f(c)
        worn = name.startswith(("poster", "notice", "note", "menu", "bill", "exam", "doormat", "pizza_lid", "calendar"))
        out[name] = c.out(0.8 if worn else 0, len(name))
    return out


if __name__ == "__main__":
    cards = draw()
    x = y = row = 0
    sheet = Image.new("RGB", (2000, 2300), "#444")
    for im in sorted(cards.values(), key=lambda i: -i.height):
        if x + im.width > 2000:
            x, y, row = 0, y + row + 6, 0
        sheet.paste(im, (x, y), im)
        x, row = x + im.width + 6, max(row, im.height)
    sheet.crop((0, 0, 2000, y + row)).save("/tmp/arba/cards.png")
    print(len(cards), "cards")
