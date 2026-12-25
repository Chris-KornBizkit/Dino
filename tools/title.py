"""제목 화면 그림 만들기 (Python, Pillow, numpy).

    python tools/title.py

원본은 tools/title.webp (사용자가 준 대표 그림).
- www/img/title.webp       세로 화면용. 원본 그대로
- www/img/title-wide.webp  가로 화면용. 이름과 단추를 놓을 자리가 나도록 왼쪽 풍경을 뒤집어 이어 붙인다
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
A = Image.open(ROOT / 'tools/title.webp').convert('RGB')
OUT = ROOT / 'www/img'
LEFT, TOP, H = 236, 500, 820  # 공룡 코가 다시 나오지 않는 폭, 가로 그림의 위쪽 끝과 높이

OUT.mkdir(parents=True, exist_ok=True)
A.save(OUT / 'title.webp', quality=84, method=6)

w = Image.new('RGB', (LEFT + A.width, H))
w.paste(ImageOps.mirror(A.crop((0, TOP, LEFT, TOP + H))), (0, 0))
w.paste(A.crop((0, TOP, A.width, TOP + H)), (LEFT, 0))
# 빛줄기가 이음매에서 뾰족하게 만나므로 구름 위 하늘은 맑은 쪽 색으로 덮는다
p = np.asarray(w).astype(float)
sky = p[:, LEFT + 196:LEFT + 222].mean(1, keepdims=True).repeat(w.width, 1)
m = np.zeros((H, w.width))
m[:720 - TOP, 28:LEFT + 175] = 255
m = np.asarray(Image.fromarray(m.astype('uint8')).filter(ImageFilter.GaussianBlur(14))).astype(float)[..., None] / 255
p = p * (1 - m) + sky * m
# 구름 둘레에 남은 부채꼴 빛줄기도 지운다 (욱일기처럼 보인다). 구름은 하늘보다 훨씬 희므로 옅게 밝은 곳만 하늘색으로 되돌린다
Y0, Y1 = 150, 345
box = np.zeros((H, w.width)); box[Y0:Y1, 0:LEFT + 215] = 255
box = np.asarray(Image.fromarray(box.astype('uint8')).filter(ImageFilter.GaussianBlur(10))).astype(float) / 255
white = np.clip((p[..., 0] - sky[..., 0] - 55) / 45, 0, 1) * np.clip((np.arange(H)[:, None] - 244) / 8, 0, 1)
k = (box * (1 - white))[..., None]
Image.fromarray((p * (1 - k) + sky * k).round().astype('uint8')).save(OUT / 'title-wide.webp', quality=84, method=6)
print('제목 그림을 만들었습니다')
