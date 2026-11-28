# Floxi ikonları: özgün, telifsiz, parlak çizgi-film tarzı.
#   assets/icons/<ad>.png   (para, can, sandık, çark, sekme ikonları; 160x160)
# Çalıştır: pip install skia-python && python3 scripts/make_icons.py
import os, math, skia

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_I = os.path.join(ROOT, 'assets', 'icons')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_I = os.path.join(ROOT, 'assets', 'icons')
OUT_M = os.path.join(ROOT, 'assets', 'map')
INK = '#1A1D26'


def hx(h, a=255):
    h = h.lstrip('#')
    return skia.Color(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def mix(h, t, to='#FFFFFF'):
    h = h.lstrip('#'); to = to.lstrip('#')
    c = [int(h[i:i + 2], 16) for i in (0, 2, 4)]; d = [int(to[i:i + 2], 16) for i in (0, 2, 4)]
    return '#%02x%02x%02x' % tuple(int(a + (b - a) * t) for a, b in zip(c, d))


def P(**kw):
    p = skia.Paint(AntiAlias=True)
    for k, v in kw.items():
        getattr(p, 'set' + k)(v)
    return p


def grad(y0, y1, c):
    """Üstten açık, alta koyu parlak dolgu"""
    return skia.GradientShader.MakeLinear([(0, y0), (0, y1)], [hx(mix(c, .45)), hx(c), hx(mix(c, .3, '#000000'))], [0, .45, 1])


def shape(cv, path, color, y0, y1, ink=True, w=5):
    cv.drawPath(path, P(Shader=grad(y0, y1, color)))
    if ink:
        cv.drawPath(path, P(Style=skia.Paint.kStroke_Style, StrokeWidth=w, Color=hx(INK), StrokeJoin=skia.Paint.kRound_Join))


def rr(x0, y0, x1, y1, r):
    return skia.Path().addRRect(skia.RRect.MakeRectXY(skia.Rect(x0, y0, x1, y1), r, r))


def circ(x, y, r):
    return skia.Path().addCircle(x, y, r)


def poly(pts):
    p = skia.Path(); p.moveTo(*pts[0])
    for q in pts[1:]:
        p.lineTo(*q)
    p.close(); return p


def shine(cv, x0, y0, x1, y1, r=10):
    cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect(x0, y0, x1, y1), r, r), P(Color=hx('#FFFFFF', 110)))


def shadow(cv, cx, cy, rx, ry):
    cv.drawOval(skia.Rect(cx - rx, cy - ry, cx + rx, cy + ry), P(Color=hx('#000000', 60)))


def star_path(cx, cy, R, r, n=5, rot=-90):
    pts = []
    for i in range(n * 2):
        a = math.radians(rot + i * 180 / n)
        rad = R if i % 2 == 0 else r
        pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
    return poly(pts)


# ---------- İkonlar (200x200 tuval, 160'a küçültülür) ----------


# ---------- İkonlar (200x200 tuval, 160'a küçültülür) ----------

def i_coin(cv):
    shadow(cv, 100, 186, 56, 8)
    shape(cv, circ(100, 96, 80), '#FFC400', 16, 176, w=6)
    cv.drawCircle(100, 96, 58, P(Style=skia.Paint.kStroke_Style, StrokeWidth=6, Color=hx('#E0A100')))
    cv.drawPath(star_path(100, 96, 34, 15), P(Color=hx('#FFF3B0')))


def i_home(cv):
    shadow(cv, 100, 186, 70, 8)
    shape(cv, rr(44, 84, 156, 176, 10), '#FFE8C2', 84, 176)
    shape(cv, poly([(24, 96), (100, 26), (176, 96), (160, 106), (100, 52), (40, 106)]), '#E53935', 26, 106)
    shape(cv, rr(84, 120, 116, 176, 8), '#3A86FF', 120, 176)
    shape(cv, rr(124, 104, 148, 128, 4), '#BFE6FF', 104, 128, w=4)


def i_cart(cv):
    shadow(cv, 100, 188, 70, 8)
    p = poly([(30, 46), (176, 62), (160, 124), (54, 124)])
    shape(cv, p, '#FF7A00', 46, 124)
    cv.drawLine(14, 32, 34, 40, P(Color=hx(INK), StrokeWidth=8, StrokeCap=skia.Paint.kRound_Cap))
    cv.drawLine(54, 124, 60, 150, P(Color=hx(INK), StrokeWidth=7))
    cv.drawLine(60, 150, 160, 150, P(Color=hx(INK), StrokeWidth=7, StrokeCap=skia.Paint.kRound_Cap))
    for x in (72, 148):
        shape(cv, circ(x, 168, 13), '#2B2F3A', 155, 181, w=4)
    for k in range(3):
        cv.drawLine(80 + k * 30, 64, 76 + k * 28, 120, P(Color=hx('#FFFFFF', 140), StrokeWidth=5))


def i_gear(cv):
    shadow(cv, 100, 188, 60, 8)
    pts = []
    for i in range(16):
        a = math.radians(i * 22.5)
        r = 82 if i % 2 == 0 else 64
        pts.append((100 + r * math.cos(a), 96 + r * math.sin(a)))
    shape(cv, poly(pts), '#9AA3B2', 14, 178, w=6)
    shape(cv, circ(100, 96, 28), '#1F2A3D', 68, 124, w=5)


def i_heart(cv):
    shadow(cv, 100, 186, 56, 8)
    p = skia.Path(); p.moveTo(100, 176); p.cubicTo(20, 120, 10, 70, 46, 42); p.cubicTo(72, 24, 96, 40, 100, 62)
    p.cubicTo(104, 40, 128, 24, 154, 42); p.cubicTo(190, 70, 180, 120, 100, 176); p.close()
    shape(cv, p, '#FF4D6D', 30, 176, w=6)
    shine(cv, 50, 56, 74, 70, 7)


def i_lock(cv):
    shadow(cv, 100, 188, 56, 8)
    cv.drawPath(rr(58, 28, 142, 112, 40), P(Style=skia.Paint.kStroke_Style, StrokeWidth=18, Color=hx(INK)))
    cv.drawPath(rr(58, 28, 142, 112, 40), P(Style=skia.Paint.kStroke_Style, StrokeWidth=10, Color=hx('#C9D1DC')))
    shape(cv, rr(36, 82, 164, 182, 20), '#FFC400', 82, 182, w=6)
    cv.drawCircle(100, 124, 13, P(Color=hx(INK)))
    cv.drawRect(skia.Rect(95, 124, 105, 156), P(Color=hx(INK)))


def chest_of(body, lid, band):
    def f(cv):
        shadow(cv, 100, 186, 76, 9)
        shape(cv, rr(28, 92, 172, 176, 12), body, 92, 176)
        p = skia.Path(); p.moveTo(28, 100); p.cubicTo(28, 40, 172, 40, 172, 100); p.close()
        shape(cv, p, lid, 50, 100)
        for x in (52, 148):
            shape(cv, rr(x - 9, 56, x + 9, 176, 4), band, 56, 176, w=4)
        shape(cv, rr(84, 92, 116, 128, 6), band, 92, 128, w=4)
        cv.drawCircle(100, 108, 5, P(Color=hx(INK)))
        shine(cv, 40, 64, 70, 74, 5)
    return f


def i_gem(cv):
    shadow(cv, 100, 186, 56, 8)
    outer = poly([(52, 40), (148, 40), (182, 82), (100, 178), (18, 82)])
    shape(cv, outer, '#4FA3FF', 40, 178, w=6)
    ln = P(Style=skia.Paint.kStroke_Style, StrokeWidth=4, Color=hx('#CFEAFF'), StrokeJoin=skia.Paint.kRound_Join)
    cv.drawLine(22, 82, 178, 82, ln)
    for a, b in (((76, 40), (62, 82)), ((124, 40), (138, 82)), ((62, 82), (100, 172)), ((138, 82), (100, 172)), ((76, 40), (100, 82)), ((124, 40), (100, 82))):
        cv.drawLine(*a, *b, ln)
    cv.drawPath(poly([(60, 48), (84, 48), (72, 74)]), P(Color=hx('#FFFFFF', 150)))


def i_wheel(cv):
    shadow(cv, 100, 188, 60, 8)
    cols = ['#E8453C', '#3A86FF', '#3BCE7A', '#FFB020', '#B04CFF', '#56CCF2', '#FF4D9A', '#2EC4B6']
    r = skia.Rect(22, 18, 178, 174)
    for i, c in enumerate(cols):
        p = skia.Path(); p.moveTo(100, 96); p.arcTo(r, i * 45, 45, False); p.close()
        cv.drawPath(p, P(Color=hx(c)))
    cv.drawCircle(100, 96, 78, P(Style=skia.Paint.kStroke_Style, StrokeWidth=10, Color=hx('#FFC400')))
    cv.drawCircle(100, 96, 78, P(Style=skia.Paint.kStroke_Style, StrokeWidth=3, Color=hx(INK)))
    shape(cv, circ(100, 96, 20), '#FFC400', 76, 116, w=5)
    shape(cv, poly([(84, 4), (116, 4), (100, 34)]), '#FFFFFF', 4, 34, w=5)


def i_x2(cv):
    shadow(cv, 100, 186, 60, 8)
    shape(cv, circ(100, 96, 80), '#FF7A1A', 16, 176, w=6)
    f = skia.Font(skia.Typeface('Arial', skia.FontStyle.Bold()), 78)
    cv.drawString('x2', 52, 124, f, P(Color=hx('#FFFFFF')))
    cv.drawString('x2', 52, 124, f, P(Style=skia.Paint.kStroke_Style, StrokeWidth=4, Color=hx(INK)))


def i_infinite(cv):
    i_heart(cv)
    f = skia.Font(skia.Typeface('Arial', skia.FontStyle.Bold()), 80)
    cv.drawString('\u221e', 62, 128, f, P(Color=hx('#FFFFFF')))


def i_trade(cv):
    shadow(cv, 100, 186, 66, 8)
    shape(cv, rr(14, 30, 186, 170, 30), '#2A4166', 30, 170, w=6)
    ar = P(Style=skia.Paint.kStroke_Style, StrokeWidth=10, Color=hx('#FFFFFF'), StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join)
    cv.drawLine(60, 100, 140, 100, ar); cv.drawLine(120, 80, 140, 100, ar); cv.drawLine(120, 120, 140, 100, ar)


def i_shield(cv):
    shadow(cv, 100, 188, 56, 8)
    p = skia.Path(); p.moveTo(100, 14); p.cubicTo(140, 34, 170, 34, 174, 34); p.cubicTo(174, 120, 140, 166, 100, 186)
    p.cubicTo(60, 166, 26, 120, 26, 34); p.cubicTo(30, 34, 60, 34, 100, 14); p.close()
    shape(cv, p, '#3BAA5C', 14, 186, w=6)
    q = skia.Path(); q.moveTo(64, 100); q.lineTo(92, 128); q.lineTo(140, 74)
    cv.drawPath(q, P(Style=skia.Paint.kStroke_Style, StrokeWidth=16, Color=hx('#FFFFFF'), StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join))


def i_calendar(cv):
    shadow(cv, 100, 188, 66, 8)
    shape(cv, rr(30, 36, 170, 176, 20), '#FFFFFF', 36, 176)
    shape(cv, rr(30, 36, 170, 80, 20), '#E53935', 36, 80)
    cv.drawRect(skia.Rect(33, 64, 167, 80), P(Color=hx('#E53935')))
    for x in (68, 132):
        shape(cv, rr(x - 7, 22, x + 7, 52, 6), '#9AA3B2', 22, 52, w=4)
    f = skia.Font(skia.Typeface('Arial', skia.FontStyle.Bold()), 70)
    cv.drawString('7', 80, 156, f, P(Color=hx(INK)))


def i_star(cv):
    shadow(cv, 100, 186, 56, 8)
    shape(cv, star_path(100, 100, 84, 38), '#FFC400', 16, 184, w=6)
    cv.drawPath(star_path(92, 84, 30, 13), P(Color=hx('#FFFFFF', 120)))



def i_cash(cv):
    """Kağıt para: yeşil banknot destesi"""
    shadow(cv, 100, 186, 76, 8)
    for k, c in ((2, '#2E9E5E'), (1, '#36B26B')):
        cv.save(); cv.rotate(-8 + k * 5, 100, 100)
        shape(cv, rr(18, 52 + k * 6, 182, 150 + k * 6, 12), c, 52, 156, w=5)
        cv.restore()
    cv.save(); cv.rotate(-8, 100, 100)
    shape(cv, rr(18, 46, 182, 144, 12), '#3BCE7A', 46, 144, w=6)
    cv.drawPath(rr(30, 58, 170, 132, 8), P(Style=skia.Paint.kStroke_Style, StrokeWidth=4, Color=hx('#E6FFEF')))
    shape(cv, circ(100, 95, 26), '#BDF5D2', 69, 121, w=4)
    f = skia.Font(skia.Typeface('Arial', skia.FontStyle.Bold()), 44)
    cv.drawString('F', 86, 111, f, P(Color=hx('#1F7A45')))
    for x in (46, 154):
        cv.drawCircle(x, 95, 9, P(Color=hx('#BDF5D2')))
    cv.restore()


def i_album(cv):
    """Koleksiyon: çerçeveli piksel kalp"""
    shadow(cv, 100, 188, 70, 8)
    shape(cv, rr(22, 22, 178, 172, 16), '#9B5DE5', 22, 172, w=6)
    cv.drawRect(skia.Rect(40, 40, 160, 154), P(Color=hx('#1E3250')))
    heart = ['.00.00.', '0000000', '0000000', '.00000.', '..000..', '...0...']
    s = 15
    for y, row in enumerate(heart):
        for x, ch in enumerate(row):
            if ch == '0':
                cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect(48 + x * s, 52 + y * s, 48 + x * s + s - 2, 52 + y * s + s - 2), 3, 3), P(Color=hx('#FF5A5F')))
    shine(cv, 32, 30, 70, 38, 4)


def i_daily(cv):
    """Günlük: takvim + yıldız"""
    i_calendar(cv)


def i_clipboard(cv):
    shadow(cv, 100, 186, 62, 8)
    shape(cv, rr(38, 30, 162, 182, 18), '#7FB8E6', 30, 182)
    cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect(50, 46, 150, 172), 8, 8), P(Color=hx('#F7FBFF')))
    shape(cv, rr(72, 18, 128, 44, 10), '#9AA3B2', 18, 44)
    cv.drawCircle(100, 22, 6, P(Color=hx(INK)))
    for k in range(4):
        y = 70 + k * 24
        on = k in (0, 2)
        cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect(60, y - 8, 76, y + 8), 3, 3), P(Style=skia.Paint.kStroke_Style, StrokeWidth=3.5, Color=hx('#E8873A')))
        if on:
            p = skia.Path(); p.moveTo(62, y); p.lineTo(68, y + 6); p.lineTo(80, y - 10)
            cv.drawPath(p, P(Style=skia.Paint.kStroke_Style, StrokeWidth=5, Color=hx('#3BAA5C'), StrokeCap=skia.Paint.kRound_Cap))
        cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect(86, y - 4, 140, y + 4), 4, 4), P(Color=hx('#5B7FB0')))


def i_flag(cv):
    shadow(cv, 100, 190, 60, 7)
    shape(cv, rr(40, 18, 54, 188, 6), '#9AA3B2', 18, 188, w=4)
    p = poly([(54, 24), (168, 24), (148, 62), (168, 100), (54, 100)])
    cv.save(); cv.clipPath(p, doAntiAlias=True)
    for i in range(6):
        for j in range(4):
            cv.drawRect(skia.Rect(54 + i * 20, 24 + j * 19, 74 + i * 20, 43 + j * 19), P(Color=hx(INK if (i + j) % 2 else '#FFFFFF')))
    cv.restore()
    cv.drawPath(p, P(Style=skia.Paint.kStroke_Style, StrokeWidth=5, Color=hx(INK), StrokeJoin=skia.Paint.kRound_Join))


def i_bolt(cv):
    shadow(cv, 100, 188, 46, 7)
    shape(cv, poly([(112, 10), (40, 112), (92, 112), (76, 190), (160, 78), (106, 78), (130, 10)]), '#FF4D4D', 10, 190, w=6)



def i_pixels(cv):
    """Piksel tahta: renkli kareler"""
    shadow(cv, 100, 186, 70, 8)
    shape(cv, rr(24, 24, 176, 172, 18), '#1E3250', 24, 172, w=6)
    cols = ['#E8302F', '#FFE135', '#2DBE4A', '#1F5BFF', '#FF8A00', '#B04CFF', '#22D3EE', '#FF6FB5', '#FFFFFF']
    for k in range(9):
        x = 40 + (k % 3) * 42; y = 40 + (k // 3) * 42
        cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect(x, y, x + 36, y + 36), 8, 8), P(Color=hx(cols[k])))
    shine(cv, 34, 30, 90, 38, 4)


def i_flox(cv):
    """Flox: parlak renkli damla, gözlü"""
    shadow(cv, 100, 186, 56, 8)
    shape(cv, circ(100, 100, 72), '#1F5BFF', 28, 172, w=6)
    for x in (76, 124):
        cv.drawCircle(x, 92, 15, P(Color=hx('#FFFFFF')))
        cv.drawCircle(x + 3, 95, 7, P(Color=hx(INK)))
    shine(cv, 56, 44, 96, 58, 7)


def i_spark(cv):
    """Temiz atış: parlayan yıldız pırıltısı"""
    shadow(cv, 100, 186, 50, 7)
    p = poly([(100, 10), (120, 80), (190, 100), (120, 120), (100, 190), (80, 120), (10, 100), (80, 80)])
    shape(cv, p, '#22D3EE', 10, 190, w=6)
    cv.drawCircle(100, 100, 16, P(Color=hx('#FFFFFF')))


def i_piggy(cv):
    shadow(cv, 100, 188, 70, 8)
    pk = '#FF8FB8'
    for x in (56, 84, 116, 144):
        shape(cv, rr(x - 11, 140, x + 11, 182, 7), mix(pk, .12, '#000000'), 140, 182, w=5)
    tail = skia.Path(); tail.moveTo(176, 112); tail.cubicTo(196, 100, 196, 128, 184, 122); tail.cubicTo(176, 118, 186, 104, 194, 108)
    cv.drawPath(tail, P(Style=skia.Paint.kStroke_Style, StrokeWidth=11, Color=hx(INK), StrokeCap=skia.Paint.kRound_Cap))
    cv.drawPath(tail, P(Style=skia.Paint.kStroke_Style, StrokeWidth=5, Color=hx(pk), StrokeCap=skia.Paint.kRound_Cap))
    body = skia.Path().addOval(skia.Rect(22, 52, 182, 168))
    shape(cv, body, pk, 52, 168, w=6)
    for a in ((48, 70, 58, 30, 84, 58), (152, 70, 142, 30, 116, 58)):
        shape(cv, poly([(a[0], a[1]), (a[2], a[3]), (a[4], a[5])]), mix(pk, .1, '#000000'), 30, 70, w=5)
    shine(cv, 46, 72, 92, 86, 7)
    cv.drawPath(rr(78, 44, 122, 56, 6), P(Color=hx(INK)))
    cv.drawPath(rr(82, 47, 118, 53, 3), P(Color=hx('#6B2140')))
    sn = skia.Path().addOval(skia.Rect(70, 108, 130, 146))
    shape(cv, sn, '#FFB3CF', 108, 146, w=5)
    for x in (88, 112):
        cv.drawOval(skia.Rect(x - 5, 120, x + 5, 134), P(Color=hx('#8E2A55')))
    for x in (74, 126):
        cv.drawCircle(x, 96, 9, P(Color=hx(INK)))
        cv.drawCircle(x + 3, 93, 3.5, P(Color=hx('#FFFFFF')))
    for x in (50, 150):
        cv.drawOval(skia.Rect(x - 12, 112, x + 12, 124), P(Color=hx('#FF5C93', 120)))


ICONS = {
    'coin': i_coin, 'gem': i_gem, 'cash': i_cash, 'heart': i_heart, 'infinite': i_infinite, 'x2': i_x2,
    'trade': i_trade, 'shield': i_shield, 'wheel': i_wheel, 'lock': i_lock, 'star': i_star,
    'chest-bronze': chest_of('#9A5B2E', '#B06A36', '#E3A56B'), 'chest-silver': chest_of('#7C8796', '#98A4B3', '#E6EEF6'), 'chest-gold': chest_of('#D49A10', '#E8B320', '#FFF0A8'),
    'missions': i_clipboard, 'flag': i_flag, 'bolt': i_bolt, 'pixels': i_pixels, 'flox': i_flox, 'spark': i_spark, 'piggy': i_piggy,
    'tab-home': i_home, 'tab-daily': i_daily, 'tab-market': i_cart, 'tab-album': i_album, 'tab-settings': i_gear,
}


def render(fn, size, path, base=200):
    surf = skia.Surface(size, size)
    cv = surf.getCanvas(); cv.clear(skia.ColorTRANSPARENT)
    cv.scale(size / base, size / base)
    fn(cv)
    surf.makeImageSnapshot().save(path, skia.kPNG)


if __name__ == '__main__':
    os.makedirs(OUT_I, exist_ok=True)
    for k, fn in ICONS.items():
        render(fn, 160, os.path.join(OUT_I, f'{k}.png'))
    lines = ['// scripts/make_icons.py üretir; elle düzenleme.', '/* eslint-disable @typescript-eslint/no-require-imports */', 'export const ICONS = {']
    lines += [f"  '{k}': require('../../assets/icons/{k}.png')," for k in ICONS]
    lines += ['} as const;', 'export type IconName = keyof typeof ICONS;', '']
    open(os.path.join(ROOT, 'src', 'ui', 'icons.ts'), 'w').write('\n'.join(lines))
    print(len(ICONS), 'ikon')
