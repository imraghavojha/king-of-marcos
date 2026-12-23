"""Stationary tour boats alongside the hotel. The moving boat belongs to vehicles."""

from kit import *


def boats(g):
    D = g.add
    for x in [2, 12.65]:
        y = 19.18
        p = g.rect("moored hull", x, y, -3.92, 9.02, 2.66, 0.69, white, b="woodFloor")
        D(p, x, y, -3.88, 9, 2.69, 0.22, "paint#9b2d36")
        D(p, x, y, -3.67, 8.97, 2.61, 0.26, white, bevel=0.051)
        D(p, x, y, -3.53, 6, 0.81, 0.11, black)
        for j in range(5):
            D(p, x - 2.48 + j * 1.24, y, -3.46, 0.067, 0.81, 0.07, wood)
        for q in [-1, 1]:
            D(p, x, y + q * 1.26, -3.22, 8.99, 0.12, 0.8, "woodFloor#8b532a")
            D(p, x, y + q * 1.27, -2.82, 9.09, 0.17, 0.071, oak, bevel=0.03)
            D(p, x, y + q * 0.94, -3.12, 7.89, 0.49, 0.16, "canvas#455882", bevel=0.042)
            for j in range(11):
                D(p, x - 4.3 + 0.86 * j, y + q * 1.25, -2.38, 0.074, 0.093, 1.19, wood)
            D(p, x, y + q * 1.32, -1.92, 9.22, 0.17, 0.28, "canvas#344573")
            for j in range(3):
                D(p, x + q * (4.49 + 0.15 * j), y, -4.04, 0.21, 2.53 - 0.41 * j, 0.89, white, bevel=0.061)
            D(p, x + q * 4.36, y, -3.17, 0.16, 2.57, 0.73, wood)
            for u in [-2.92, 2.92]:
                g.rod(p, (x + u, y + 1.37, -3.41), (x + u, y + 1.37, -3.94), 0.117, white, 10)
        D(p, x, y, -1.72, 9.47, 2.87, 0.154, "canvas#ede6d6", bevel=0.063)
        g.mark("Moored boat " + str(x), x, y, -3.54)
