"""앱 아이콘과 파비콘 만들기 (Python, Pillow).

    python tools/icons.py

원본은 tools/icon.webp (사용자가 준 대표 그림에서 아이콘 둘레만 잘라 둔 것).
- 앱 아이콘: 웃는 공룡과 소년. 파비콘: 작아도 알아보게 공룡 얼굴만.
- 안드로이드는 기기마다 다른 모양으로 가장자리를 잘라 내므로 둘레를 1.5배 넓게 담는다.
- 그림을 바꾸면 웹 아이콘의 파일 이름도 바꾼다. 이름이 같으면 이미 설치한 앱이 옛 그림을 계속 쓴다.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = Image.open(ROOT / 'tools/icon.webp').convert('RGB')
WEB, RES = ROOT / 'www/icons', ROOT / 'android/app/src/main/res'
APP, FACE = (415, 415, 540), (337, 290, 290)  # 가운데 x, y, 한 변


def cut(at, size, wide=1.0):
    x, y, w = at
    w *= wide / 2
    im = SRC.resize((size, size), Image.LANCZOS, box=(x - w, y - w, x + w, y + w))
    return im.filter(ImageFilter.UnsharpMask(.6, 60, 0)) if size <= 96 else im


def shape(im, kind):
    n, k = im.width, 4
    m = Image.new('L', (n * k, n * k))
    d = ImageDraw.Draw(m)
    box = (0, 0, n * k - 1, n * k - 1)
    d.ellipse(box, fill=255) if kind == 'round' else d.rounded_rectangle(box, n * k * .2, fill=255)
    im = im.convert('RGBA')
    im.putalpha(m.resize((n, n), Image.LANCZOS))
    return im


def save(im, path, colors=256):
    # 색 수를 줄여 용량을 아낀다. 투명한 가장자리가 있는 그림은 그대로 둔다
    path.parent.mkdir(parents=True, exist_ok=True)
    if im.mode == 'RGB' and im.width >= 180:
        im = im.quantize(colors, dither=Image.Dither.FLOYDSTEINBERG)
    im.save(path, optimize=True)


for n in (192, 512):
    save(shape(cut(APP, n), 'square'), WEB / f'dino-{n}.png')
    save(cut(APP, n, 1.2), WEB / f'dino-mask-{n}.png')
save(cut(APP, 180), WEB / 'dino-apple.png')
save(shape(cut(FACE, 32), 'square'), WEB / 'favicon-32.png')
save(shape(cut(FACE, 96), 'square'), WEB / 'favicon-96.png')
ico = [shape(cut(FACE, n), 'square') for n in (16, 32, 48)]
ico[2].save(WEB / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:2])

for name, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
    d, n = RES / f'mipmap-{name}', round(48 * k)
    save(shape(cut(APP, n), 'square'), d / 'ic_launcher.png')
    save(shape(cut(APP, n), 'round'), d / 'ic_launcher_round.png')
    save(cut(APP, round(108 * k), 1.5), d / 'ic_launcher_foreground.png')
print('아이콘을 만들었습니다')
