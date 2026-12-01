from PIL import Image, ImageDraw, ImageFilter
import math

S = 2048  # 2x supersample of 1024 (fast & crisp)
# Mat pastel ASMR tema: yumuşak gök mavisi → sıcak krem → pudra pembe
TOP = (198, 232, 250)
MID = (250, 244, 238)
BOT = (247, 218, 234)
RAIL = (255, 255, 255)
EDGE = (220, 206, 242)
BOARD = (244, 238, 252)

# Yeni mat pastel palet
COLORS = [
    (230, 69, 69),   # 0 mercan kırmızı
    (245, 136, 44),  # 1 kayısı turuncu
    (245, 214, 56),  # 2 sıcak sarı
    (54, 188, 84),   # 3 çimen yeşili
    (66, 210, 223),  # 4 havuz turkuaz
    (33, 67, 202),   # 5 kobalt mavi
    (204, 108, 242), # 6 leylak mor
    (247, 123, 191), # 7 çiçek pembesi
]

def lerp_rgb(a, b, t):
    return tuple(int(x + (y - x) * t) for x, y in zip(a, b))

def base(transparent=False, scale=1.0):
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    if not transparent:
        grad = Image.new('RGBA', (1, 256))
        for y in range(256):
            t = y / 255
            c = lerp_rgb(TOP, MID, t * 2) if t < 0.5 else lerp_rgb(MID, BOT, (t - 0.5) * 2)
            grad.putpixel((0, y), c + (255,))
        img = grad.resize((S, S))
        # Yumuşak iç ışıma
        glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        g = ImageDraw.Draw(glow)
        g.ellipse([S * 0.12, S * 0.08, S * 0.88, S * 0.84], fill=(255, 255, 255, 125))
        glow = glow.filter(ImageFilter.GaussianBlur(S * 0.08))
        img.alpha_composite(glow)

    c = S / 2
    R = S * 0.37 * scale
    T = S * 0.088 * scale

    # Yumuşak 3D ray gölgesi
    sh = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.rounded_rectangle(
        [c - R, c - R + S * 0.036 * scale, c + R, c + R + S * 0.036 * scale],
        radius=R * 0.34,
        fill=(145, 118, 190, 95),
    )
    sh = sh.filter(ImageFilter.GaussianBlur(S * 0.018))
    img.alpha_composite(sh)

    d = ImageDraw.Draw(img)
    # Ray gövdesi
    d.rounded_rectangle([c - R, c - R, c + R, c + R], radius=R * 0.34, fill=RAIL, outline=EDGE, width=int(S * 0.012 * scale))
    bi = R - T
    d.rounded_rectangle([c - bi, c - bi, c + bi, c + bi], radius=bi * 0.18, fill=BOARD)

    # 4x4 yastıklı (squishy) mozaik - sağ üstteki pembe hücre patlama anında!
    grid = [
        [None, 0, 0, None],
        [2, 5, 4, 7],
        [2, 5, 6, 7],
        [None, 3, 3, None],
    ]
    n = 4
    cell = (2 * bi * 0.84) / n
    ox = c - cell * n / 2
    oy = c - cell * n / 2
    gap = cell * 0.11

    pop_pos = None
    for y in range(n):
        for x in range(n):
            k = grid[y][x]
            if k is None:
                continue
            x0 = ox + x * cell + gap / 2
            y0 = oy + y * cell + gap / 2
            x1 = x0 + cell - gap
            y1 = y0 + cell - gap
            if x == 2 and y == 1:
                pop_pos = ((x0 + x1) / 2, (y0 + y1) / 2, COLORS[k])
                continue
            col = COLORS[k]
            # Alt gölge (3D dokunsal his)
            dark = lerp_rgb(col, (30, 20, 50), 0.22)
            d.rounded_rectangle([x0, y0 + cell * 0.06, x1, y1 + cell * 0.06], radius=cell * 0.24, fill=dark)
            # Ana gövde
            d.rounded_rectangle([x0, y0, x1, y1], radius=cell * 0.24, fill=col)
            # Üst parlaklık (jelly/squishy ASMR hissi)
            ov = Image.new('RGBA', (S, S), (0, 0, 0, 0))
            od = ImageDraw.Draw(ov)
            od.rounded_rectangle([x0 + cell * 0.06, y0 + cell * 0.05, x1 - cell * 0.06, y0 + (y1 - y0) * 0.36], radius=cell * 0.16, fill=(255, 255, 255, 75))
            img.alpha_composite(ov)
            d = ImageDraw.Draw(img)

    # Ray durak noktaları (alt ve sağ kenar)
    for i in range(9):
        t = i / 8
        px = c - R + T / 2 + (2 * R - T) * t
        d.ellipse([px - S * 0.007 * scale, c + R - T / 2 - S * 0.007 * scale, px + S * 0.007 * scale, c + R - T / 2 + S * 0.007 * scale], fill=(224, 206, 240, 220))

    # ASMR Flox + Kuyruk İzi + Işın + Patlama Halkası!
    fy = c + R - T / 2
    fr = T * 0.82
    fx = c + R * 0.22
    flox_col = (245, 136, 44)  # sıcak kayısı turuncu flox

    # Uçan enerji ışını ve patlama efekti (pop_pos'a doğru)
    if pop_pos:
        px, py, pcol = pop_pos
        ov = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        # Parlayan ışın çizgisi
        od.line([(fx, fy), (px, py)], fill=pcol + (120,), width=int(S * 0.018 * scale))
        od.line([(fx, fy), (px, py)], fill=(255, 255, 255, 170), width=int(S * 0.007 * scale))
        # Patlama şok halkaları (ASMR Pop!)
        r_ring1 = cell * 0.62
        r_ring2 = cell * 0.92
        od.ellipse([px - r_ring1, py - r_ring1, px + r_ring1, py + r_ring1], outline=pcol + (210,), width=int(S * 0.014 * scale))
        od.ellipse([px - r_ring2, py - r_ring2, px + r_ring2, py + r_ring2], outline=(255, 255, 255, 190), width=int(S * 0.01 * scale))
        # Çekirdek parıltı ve sıçrayan damlacıklar
        rc = cell * 0.28
        od.ellipse([px - rc, py - rc, px + rc, py + rc], fill=pcol + (240,), outline=(255, 255, 255, 240), width=int(S * 0.008 * scale))
        for ang_deg in (25, 85, 150, 215, 290, 340):
            ang = math.radians(ang_deg)
            dist = cell * 0.72
            sx = px + math.cos(ang) * dist
            sy = py + math.sin(ang) * dist
            sr = cell * 0.11
            od.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=pcol + (220,))
        img.alpha_composite(ov)
        d = ImageDraw.Draw(img)

    # Flox kuyruk izi
    ov = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for k, (off, a) in enumerate([(0.56, 65), (0.39, 110), (0.23, 165)]):
        rr = fr * (0.42 + 0.13 * k)
        tx = fx - R * off
        od.ellipse([tx - rr, fy - rr, tx + rr, fy + rr], fill=flox_col + (a,))
    img.alpha_composite(ov)
    d = ImageDraw.Draw(img)

    # Ana Flox topu (3D parlak)
    d.ellipse([fx - fr, fy - fr, fx + fr, fy + fr], fill=flox_col, outline=(255, 255, 255), width=int(S * 0.011 * scale))
    ov = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    od.ellipse([fx - fr * 0.55, fy - fr * 0.62, fx - fr * 0.08, fy - fr * 0.16], fill=(255, 255, 255, 190))
    img.alpha_composite(ov)
    return img

def save(img, size, path, rgb=True):
    out = img.resize((size, size), Image.Resampling.LANCZOS)
    if rgb:
        out = out.convert('RGB')
    out.save(path)

icon = base()
save(icon, 1024, 'assets/icon.png')
save(icon, 512, 'store/android/play-icon-512.png')
save(icon, 48, 'assets/favicon.png')
save(base(transparent=True, scale=0.72), 1024, 'assets/android-icon-foreground.png', rgb=False)
save(base(transparent=True, scale=0.95), 1024, 'assets/splash-icon.png', rgb=False)
print('ok')
