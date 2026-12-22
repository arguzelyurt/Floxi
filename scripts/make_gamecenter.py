#!/usr/bin/env python3
"""Game Center başarım görselleri (1024x1024, saydamlık yok) → store/gamecenter/.
Apple görseli daire içinde gösterir: her şey ortadaki dairede kalır."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import math

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'store' / 'gamecenter'
FONT = next((ROOT / 'node_modules/@expo-google-fonts/baloo-2').rglob('*800ExtraBold.ttf'))
S = 2048  # iki kat çizip küçült: yumuşak kenar

GROUPS = {
    'level': ('#7FD3F5', '#3A86FF', [1, 10, 50, 100, 250, 500, 1000]),
    'perfect': ('#FFE083', '#F0A500', [10, 50, 200]),
    'pictures': ('#C9A2FF', '#7B4FE0', [5, 25, 100]),
    'map': ('#8FE3A8', '#1F9D55', ['1', 'all']),
    'streak': ('#FFB07A', '#EF5350', [3, 7, 30]),
}

def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

def star(d, cx, cy, r, fill):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        q = r if i % 2 == 0 else r * 0.45
        pts.append((cx + q * math.cos(a), cy + q * math.sin(a)))
    d.polygon(pts, fill=fill)

def emblem(d, kind, c):
    cx, cy = S // 2, 690
    if kind == 'level':  # flox topu
        d.ellipse([cx - 230, cy - 230, cx + 230, cy + 230], fill='#FFD23F', outline='white', width=36)
        for dx in (-80, 80):
            d.ellipse([cx + dx - 30, cy - 70, cx + dx + 30, cy + 10], fill='#2B2350')
        d.arc([cx - 100, cy - 30, cx + 100, cy + 120], 25, 155, fill='#2B2350', width=30)
    elif kind == 'perfect':
        for dx, dy, r in ((-280, 60, 140), (280, 60, 140), (0, -20, 230)):
            star(d, cx + dx, cy + dy, r, 'white')
    elif kind == 'pictures':  # küçük piksel kalp
        rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']
        for y, row in enumerate(rows):
            for x, v in enumerate(row):
                if v == '1':
                    px, py = cx - 280 + x * 80, cy - 240 + y * 80
                    d.rounded_rectangle([px, py, px + 72, py + 72], 20, fill='white')
    elif kind == 'map':  # bayrak
        d.rounded_rectangle([cx - 170, cy - 240, cx - 120, cy + 240], 25, fill='white')
        d.polygon([(cx - 120, cy - 230), (cx + 240, cy - 110), (cx - 120, cy + 20)], fill='white')
    else:  # alev
        d.polygon([(cx, cy - 290), (cx + 190, cy + 20), (cx - 190, cy + 20)], fill='white')
        d.ellipse([cx - 200, cy - 130, cx + 200, cy + 250], fill='white')
        d.ellipse([cx - 95, cy + 20, cx + 95, cy + 220], fill=c)

def make(kind, goal, top, bottom):
    img = Image.new('RGB', (S, S))
    d = ImageDraw.Draw(img)
    a, b = rgb(top), rgb(bottom)
    for y in range(S):
        t = y / S
        d.line([(0, y), (S, y)], fill=tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)))
    d.ellipse([90, 90, S - 90, S - 90], outline='white', width=50)
    emblem(d, kind, bottom)
    text = {'all': 'ALL'}.get(goal, str(goal))
    font = ImageFont.truetype(str(FONT), 500)
    d.text((S // 2, 1390), text, font=font, fill='white', anchor='mm', stroke_width=14, stroke_fill=bottom)
    name = f'{kind}_{goal}.png'
    img.resize((1024, 1024), Image.LANCZOS).save(OUT / name)

OUT.mkdir(parents=True, exist_ok=True)
for kind, (top, bottom, goals) in GROUPS.items():
    for g in goals:
        make(kind, g, top, bottom)
print(len(list(OUT.glob('*.png'))), 'görsel →', OUT)
