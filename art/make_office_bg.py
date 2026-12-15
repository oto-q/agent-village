"""업무용 다크 오피스 배경 생성 (web/art/background.png, 1672x941).
분수 자리(FOUNT)=회의 테이블, 연못 자리(POND)=휴게 공간, 우체통·주민 이동 좌표는 그대로 쓴다.
실행: python3 art/make_office_bg.py   (pillow 필요)"""
from PIL import Image, ImageDraw, ImageFilter
import math, os, random
S = 2                      # 슈퍼샘플링
W, H = 1672, 941
w, h = W * S, H * S
im = Image.new("RGB", (w, h), (17, 21, 29))
d = ImageDraw.Draw(im, "RGBA")
rnd = random.Random(7)

def R(x0, y0, x1, y1, r, fill, outline=None, width=0):
    d.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], r * S, fill=fill, outline=outline, width=width * S)
def E_(cx, cy, rx, ry, fill, outline=None, width=0):
    d.ellipse([(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S], fill=fill, outline=outline, width=width * S)

# 바닥: 카펫 타일 격자
for gx in range(0, W, 64):
    d.line([gx * S, 0, gx * S, h], fill=(24, 30, 41, 255), width=S)
for gy in range(0, H, 64):
    d.line([0, gy * S, w, gy * S], fill=(24, 30, 41, 255), width=S)
for gx in range(0, W, 64):
    for gy in range(0, H, 64):
        if rnd.random() < .18:
            d.rectangle([gx * S + S, gy * S + S, (gx + 64) * S - S, (gy + 64) * S - S], fill=(255, 255, 255, 3))

# 위쪽 벽 + 창문
R(0, 0, W, 78, 0, (26, 32, 44))
d.line([0, 78 * S, w, 78 * S], fill=(46, 54, 70, 255), width=2 * S)
for i in range(9):
    x = 60 + i * 190
    R(x, 14, x + 120, 60, 5, (31, 52, 84), (58, 74, 104), 2)
    d.line([(x + 60) * S, 14 * S, (x + 60) * S, 60 * S], fill=(58, 74, 104, 255), width=S)

# 길(통로) 표시: 가운데 십자 — 은은한 밝은 띠
R(0, 440, W, 500, 0, (255, 255, 255, 5))
R(790, 80, 880, H, 0, (255, 255, 255, 5))

# 책상 줄 (양쪽 가장자리, 낮은 대비)
def desk(x, y, flip=False):
    R(x, y, x + 104, y + 46, 6, (30, 37, 50), (45, 54, 72), 2)
    R(x + 34, y + (4 if not flip else 28), x + 70, y + (16 if not flip else 40), 3, (20, 24, 32), (60, 72, 96), 1)   # 모니터
    R(x + 40, y + (24 if not flip else 6), x + 64, y + (32 if not flip else 14), 2, (40, 48, 64))   # 키보드
    cy = y + (62 if not flip else -16)
    E_(x + 52, cy, 16, 11, (36, 44, 60), (54, 64, 86), 2)   # 의자
for i in range(4):
    desk(60 + i * 140, 120)
    desk(1010 + i * 140, 120)
for i in range(3):
    desk(60 + i * 140, 780, True)
    desk(1170 + i * 140, 790, True)

# 가운데 회의 공간 (분수 자리: 0.503W, 0.47H)
fx, fy = 0.503 * W, 0.47 * H
E_(fx, fy, 235, 190, (22, 28, 40), (44, 54, 74), 3)        # 러그
E_(fx, fy, 205, 164, (26, 33, 47))
E_(fx, fy, 96, 70, (34, 42, 58), (70, 84, 112), 3)         # 테이블
E_(fx, fy - 4, 82, 58, (40, 50, 68))
for i in range(8):                                          # 의자
    a = i / 8 * math.tau + .2
    E_(fx + math.cos(a) * 132, fy + math.sin(a) * 100, 18, 13, (38, 47, 64), (60, 72, 96), 2)

# 아래 휴게 공간 (연못 자리: 0.49W, 0.83H)
px, py = 0.49 * W, 0.83 * H
E_(px, py, 200, 92, (23, 33, 40), (44, 66, 74), 3)
E_(px, py, 170, 72, (27, 40, 48))
R(px - 70, py - 24, px + 70, py + 24, 12, (38, 54, 64), (70, 96, 108), 2)   # 커피 테이블
R(px - 160, py - 56, px - 90, py - 10, 12, (44, 58, 84), (70, 88, 124), 2)  # 소파
R(px + 90, py - 56, px + 160, py - 10, 12, (44, 58, 84), (70, 88, 124), 2)
R(px - 60, py + 44, px + 60, py + 82, 12, (44, 58, 84), (70, 88, 124), 2)

# 화분
def plant(x, y, r=22):
    E_(x, y + r * .55, r * .7, r * .3, (0, 0, 0, 70))
    R(x - r * .4, y + r * .1, x + r * .4, y + r * .9, 4, (52, 40, 36))
    for k in range(7):
        a = k / 7 * math.tau
        E_(x + math.cos(a) * r * .55, y - r * .2 + math.sin(a) * r * .45, r * .5, r * .42, (36, 92, 66, 255), (28, 70, 52), 1)
    E_(x, y - r * .25, r * .5, r * .42, (46, 112, 80))
for (x, y) in [(40, 110), (1632, 110), (40, 880), (1632, 880), (330, 470), (1340, 470), (130, 640), (1540, 640)]:
    plant(x, y)

# 가장자리 어둡게 (비네트)
v = Image.new("L", (w, h), 0)
vd = ImageDraw.Draw(v)
vd.ellipse([-w * .15, -h * .25, w * 1.15, h * 1.25], fill=255)
v = v.filter(ImageFilter.GaussianBlur(120 * S))
dark = Image.new("RGB", (w, h), (8, 10, 15))
im = Image.composite(im, dark, v)

im = im.resize((W, H), Image.LANCZOS)
out = os.path.join(os.path.dirname(__file__), "..", "web", "art", "background.png")
im.save(out, optimize=True)
print("saved", out, im.size)
