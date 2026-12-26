"""Bake reproducible, tileable surface relief and registry stencils for the rescue craft."""
from pathlib import Path
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter

OUT = Path(__file__).resolve().parents[2] / 'studies/rescue/ship'
OUT.mkdir(exist_ok=True, parents=True)
rng = random.Random(705)
noise = np.random.default_rng(705)


def panelmap(name, size, rows, thermal=False):
    """Author panel joints in height space. Subtle dust accumulates against each lip."""
    albedo = Image.new("L", (size, size), 74)
    relief = Image.new("L", (size, size), 5)
    paint, height = ImageDraw.Draw(albedo), ImageDraw.Draw(relief)
    gap = 2 if thermal else 3

    def panel(x, y, w, h):
        right, bottom = x + w - gap, y + h - gap
        corners = (x, y, right, bottom)
        t = rng.randrange(163, 250) if thermal else rng.randrange(200, 250)
        height.rounded_rectangle(corners, gap * 2, rng.randrange(184, 231), 102, gap)
        paint.rounded_rectangle(corners, gap * 2, t, 157, 2)
        paint.line((x + 5, y + 2, right - 4, y + 2), 255, 1)
        if thermal:
            return

        for i in [x + 7, right - 7]:
            for j in [y + 7, bottom - 7]:
                paint.ellipse((i - 2, j - 2, i + 2, j + 2), 100, 161, 1)
                height.ellipse((i - 2, j - 2, i + 2, j + 2), 69)
        if w > 96 and h > 95 and rng.random() < .58:
            y0 = y + 19
            x0 = x + rng.randint(15, w - 76)
            kind = rng.randrange(3)
            if kind == 0:
                for i in range(7):
                    y1 = y0 + 5 * i
                    height.rectangle((x0, y1, x0 + 43, y1 + 2), 54)
                    paint.rectangle((x0, y1, x0 + 43, y1 + 2), 67)
            elif kind == 1:
                for p, ink in [(height, 40), (paint, 89)]:
                    p.rounded_rectangle((x0, y0, x0 + 52, y0 + 31), 6, outline=ink, width=2)
                    p.rectangle((x0 + 14, y0 + 21, x0 + 40, y0 + 25), ink)
            else:
                for i in range(3):
                    paint.rectangle((x0, y0 + 4*i, x0 + rng.randint(12, 39), y0 + 4*i+1), 93)
        for i in range(w // 18):
            sx, sy = rng.randint(x, right - 3), rng.randint(y, bottom - 4)
            paint.line((sx, sy, sx + 2, sy + rng.randint(1, 21)), rng.randint(156, 240), 1)

    base = size // rows
    for j in range(rows):
        if thermal:
            for i in range(rows):
                panel(i * base, j * base, base, base)
        else:
            x = 0
            while x < size:
                w = rng.choice([76, 115, 170, 223, 296])
                if size - x - w < 70:
                    w = size - x
                if rng.random() < .36:
                    panel(x, j * base, w, base // 2)
                    panel(x, j * base + base // 2, w, base // 2)
                else:
                    panel(x, j * base, w, base)
                x += w

    a = np.asarray(albedo, dtype=np.float32)
    h = np.asarray(relief, dtype=np.float32)
    grain = noise.normal(size=a.shape)
    for kernel, weight in [(1.4, 4), (7, 7), ((33, 2.2), 7), ((49, 18), 6)]:
        streak = gaussian_filter(grain, kernel, mode='wrap')
        a += streak * weight / streak.std()
    h = gaussian_filter(h, .88, mode='wrap')
    a -= (1 - gaussian_filter(h, 6, mode='wrap') / 200) * 56
    a += grain * 6
    surface = np.uint8(np.clip(a, 0, 255))
    Image.fromarray(surface).save(OUT / f'{name}.webp', quality=81, method=6)
    dx = np.roll(h, 1, axis=1) - np.roll(h, -1, axis=1)
    dy = np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)
    normal = np.dstack((dx, dy, np.full_like(h, 135)))
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    pixels = np.uint8((normal + 1) * 127.5)
    Image.fromarray(pixels).save(OUT / f'{name}-n.webp', quality=84, method=6)


def registry():
    font = '/System/Library/Fonts/Supplemental/DIN Alternate Bold.ttf'
    if not Path(font).exists():
        font = 'DejaVuSans-Bold.ttf'
    sheet = Image.new('RGBA', (1024, 256))
    p = ImageDraw.Draw(sheet)
    ink = (28, 37, 46)
    accent = (210, 89, 42)
    mark = ['11110', '10001', '10001', '11110', '10100', '10010', '10001']
    for j, line in enumerate(mark):
        for i, dot in enumerate(line):
            x, y = 44 + i*31, 35+j*31
            if dot == '1':
                p.ellipse((x-11, y-11, x+11, y+11), ink)
    p.rectangle((210, 25, 214, 230), ink)
    title = ImageFont.truetype(font, 189)
    subtitle = ImageFont.truetype(font, 37)
    text = 'KUKI / 01'
    width = title.getlength(text)
    gap = (727 - width) / (len(text)-1)
    x = 247
    for c in text:
        p.text((x, 159), c, font=title, fill=ink if c!='/' else accent, anchor='ls')
        x += title.getlength(c) + gap
    p.text((248, 224), 'O R B I T A L     R E S C U E', font=subtitle, fill=ink, anchor='ls')
    p.polygon([(798, 224), (819, 184), (871, 184), (850, 224)], accent)
    p.polygon([(868, 224), (889, 184), (941, 184), (920, 224)], accent)
    for x in range(939, 980, 14):
        p.line((x, 224, x+21, 184), ink, 5)
    sheet.save(OUT / 'registry.webp', lossless=True, method=6)


if __name__ == '__main__':
    panelmap('ablator', 384, 8, True)
    panelmap('plating', 1024, 8)
    registry()
