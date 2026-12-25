# 파비콘·앱 아이콘·미리보기 그림 만들기 (OpenMontage .venv 파이썬으로 실행)
import math, sys, os
from PIL import Image, ImageDraw, ImageFont
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
INK, PAPER, BG = '#1D2650', '#FFFFFF', '#E3EBF8'
SEG = [(330, 120, '#A9B6F0'), (90, 45, '#FFCF70'), (135, 50, '#FF9F9F'), (185, 40, '#8FDDA0'), (225, 60, '#7CC8F5'), (285, 45, '#FFB3D1')]
def dial(size, pad=0.0, bg=None):
    S = size * 4; im = Image.new('RGBA', (S, S), bg or (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = S / 2; R = S * (0.5 - pad)
    circ = lambda r, f: d.ellipse([c - r, c - r, c + r, c + r], fill=f)
    circ(R, INK); circ(R * .93, PAPER)
    r = R * .84
    for a, n, col in SEG: d.pieslice([c - r, c - r, c + r, c + r], a - 90, a + n - 90, fill=col)
    for a, n, _ in SEG:
        t = math.radians(a - 90); d.line([c, c, c + r * math.cos(t), c + r * math.sin(t)], fill=PAPER, width=int(R * .05))
    def pencil(deg, L, w):
        t = math.radians(deg - 90); ux, uy = math.cos(t), math.sin(t); px, py = -uy, ux
        P = lambda f, s: (c + ux * L * f + px * w * s, c + uy * L * f + py * w * s)
        d.polygon([P(-.12, -1.35), P(.8, -1.35), P(1.12, 0), P(.8, 1.35), P(-.12, 1.35)], fill=INK)
        d.polygon([P(-.05, -.8), P(.78, -.8), P(1.0, 0), P(.78, .8), P(-.05, .8)], fill='#FFC23C')
    pencil(45, R * .7, R * .1); circ(R * .13, INK)
    return im.resize((size, size), Image.LANCZOS)
save = lambda im, n: im.save(os.path.join(root, n))
save(dial(32), 'favicon-32x32.png'); save(dial(192, .02), 'icon-192.png'); save(dial(512, .02), 'icon-512.png')
save(dial(180, .07, BG).convert('RGB'), 'apple-touch-icon.png'); save(dial(512, .14, BG).convert('RGB'), 'icon-maskable.png')
b = Image.new('RGBA', (384, 384), (0, 0, 0, 0)); d = ImageDraw.Draw(b)
d.ellipse([32, 32, 352, 352], outline='white', width=40); d.line([192, 192, 192, 96], fill='white', width=34); d.line([192, 192, 264, 192], fill='white', width=34)
save(b.resize((96, 96), Image.LANCZOS), 'badge.png')
og = Image.new('RGB', (1200, 630), BG); g = dial(560); og.paste(g, (600, 35), g)
d = ImageDraw.Draw(og); font = lambda s: ImageFont.truetype('C:/Windows/Fonts/malgunbd.ttf', s)
d.text((62, 178), '똑딱방학', font=font(122), fill='#A84405')
d.text((70, 342), '하루를 그리면, 폰이\n때맞춰 알려 줘요', font=font(46), fill=INK, spacing=16)
save(og, 'og-image.png')
seg = ''
for a, n, col in SEG:
    p = lambda x: (round(32 + 26 * math.sin(math.radians(x)), 2), round(32 - 26 * math.cos(math.radians(x)), 2))
    (x, y), (u, v) = p(a), p(a + n); seg += f'<path d="M32 32L{x} {y}A26 26 0 0 1 {u} {v}Z" fill="{col}" stroke="{PAPER}" stroke-width="1.6"/>'
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29.5" fill="{PAPER}" stroke="{INK}" stroke-width="4"/>{seg}<path transform="rotate(45 32 32)" d="M29.2 35V16L32 9.5L34.8 16V35Z" fill="#FFC23C" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="32" r="4.4" fill="{INK}"/></svg>'
open(os.path.join(root, 'favicon.svg'), 'w', encoding='utf-8').write(svg)
