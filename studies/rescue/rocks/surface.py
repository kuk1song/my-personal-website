"""Generate tileable mineral relief. Run with numpy, scipy and Pillow."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

N = 768
rng = np.random.default_rng(7741)
Y, X = np.indices((N, N), dtype=float) / N


def grain(n):
    field = rng.normal(size=(n, n))
    return map_coordinates(field, [Y * n, X * n], mode='grid-wrap', order=3)


def blur(values, r):
    return gaussian_filter(values, r, mode='wrap')


def crack(n, x, y):
    """Distorted cellular fractures and the height difference between tilted plates."""
    seeds = rng.random((n, 2))
    tree = cKDTree(seeds, boxsize=1)
    d, index = tree.query(np.dstack((x % 1, y % 1)), k=2)
    gap = (d[..., 1] - d[..., 0]) * np.sqrt(n)
    tilt = rng.normal(size=n)
    return np.exp(-gap * 24), blur(tilt[index[..., 0]], 1.5)


rock, vein, grit, pebbles, dust = (grain(i) for i in (6, 15, 36, 81, 206))
x = X + .027 * rock + .012 * grit + .004 * pebbles + .0021 * dust
y = Y + .014 * vein + .011 * grain(24) + .005 * grain(52) + .0013 * grain(158)
fault, level = crack(86, x, y)
micro, crust = crack(2241, x, y)
fine = grain(386)
fissure = (fault * .8 + micro * .52) * np.clip(.68 + grit * .3, .04, 1)
height = (level * .27 + crust * .12 - fissure * .84 + rock * .5 + abs(vein) * .35
          - abs(grit) * .37 - abs(pebbles) * .168 + dust * .084 + fine * .048)
height = blur(height, .66)
cavity = np.maximum(blur(height, 7) - height, 0)
relief = (height - blur(height, 2.4)) * 1.4
albedo = (.67 + rock * .047 + level * .057 + dust * .063 - fissure * .25
          - .64 * cavity + .25 * relief + fine * .07)
dx = np.roll(height, 1, axis=1) - np.roll(height, -1, axis=1)
dy = np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)
norm = np.sqrt(dx * dx + dy * dy + .34 ** 2)
packed = np.stack((.5 + .5 * dx / norm, .5 + .5 * dy / norm, albedo), axis=-1)
pixels = np.uint8(np.clip(packed, 0, 1) * 255)
Image.fromarray(pixels).save(Path(__file__).with_name('regolith.webp'), quality=88, method=6)
