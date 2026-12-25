"""종마다 다른 손질. dino.py 가 읽는다.

c 색 [등, 배, 무늬], deep 그늘색, light 밝은 등, acc 장식색, pat 무늬 종류, ring 점무늬의 밝은 테, eye 눈 크기, jo 가만히 있을 때 입을 벌리는 정도
browp 눈앞의 볏 (폭, 높이), lava 빛나는 금 (칸 크기 f, 굵기 w, 색 c), aurora 오로라 색 셋, sail 돛 높이, horn 뿔 색 셋, rk·rw 등 가시 크기와 폭, nasal 콧등 모양, teeth·tooth 이빨 자리와 크기, fierce 눈매
"""
LOOK = {
    0: dict(c=['#8cc152', '#f4ecc0', '#3f7f3c'], deep='#4f8f3e', acc='#f2a23c', ring=.6, eye=1.12, jo=.10, dot=1.1),
    1: dict(c=['#f0b93a', '#fff2cc', '#8a4a1c'], teeth=(), deep='#c98422', acc='#e8622c', ridge=7, rend=.3, rk=.95, eye=1.12, sw=.066, gap=.26, iris='#58a83a'),
    2: dict(c=['#62b3b0', '#eef0d8', '#2f6f7c'], deep='#3a8088', acc='#f0a850', ring=.6, eye=1.14, jo=.12, iris='#d8862c'),
    3: dict(c=['#c98550', '#f6e4bc', '#6b3f28'], deep='#94552f', acc='#e8a23c', dome='#f0cf9c', eye=1.08, jo=.12, iris='#5a9a4a'),
    4: dict(c=['#ec7f56', '#ffe8c4', '#9c3344'], deep='#c05238', acc='#c23c50', eye=1.1, jo=.12, iris='#e0a02c'),
    5: dict(c=['#3f9a80', '#f6ecc8', '#f08a32'], deep='#256a60', acc='#f08a32', f1='#f08a32', f2='#2a6f8c', eye=1.1, iris='#f0b02c'),
    6: dict(c=['#a3b04c', '#f7efc6', '#5f8a34'], deep='#6f8034', acc='#4fa03c', pat='stripe', eye=1.1, jo=.12, iris='#d88a2c', sw=.07),
    7: dict(c=['#5a9fd8', '#f8f2de', '#2f5f96'], deep='#3a70a8', acc='#f5bd3c', pat='stripe', wing='#5a9fd8', eye=1.12, jo=.08, sw=.05, iris='#e88a1c'),
    8: dict(c=['#8a74a8', '#f0e2d0', '#5a4478'], deep='#5f4d80', acc='#ee7a48', pat='stripe', eye=1.08, jo=.12, sw=.072),
    9: dict(c=['#4f9a3c', '#f3ecc0', '#1f4a30'], deep='#2f6a34', light='#a8d05a', acc='#e88a2c', browp=(.085, .20), ridge=9, rk=1.40, rw=.85, teeth=(.16, .42, .72, 1.04, 1.38), teethlow=(1, 2, 3), tooth=1.5, nasal='ridge', eye=1.20, fierce=.6, jo=.16, sw=.088, gap=.31, legw=1.14, armw=1.12, armo=.06, snout=0, iris='#f0a028'),
    19: dict(c=['#4c323c', '#f0a45c', '#2a1a22'], deep='#38222e', light='#8a5a58', acc='#d8481c', lava=dict(f=2.9, w=.023, c=('#ffe070', '#ff7a1c', '#b8351c')), horn=('#2c1c24', '#b8431c', '#ffc44a'), teeth=(.16, .42, .72, 1.04, 1.38), teethlow=(1, 2, 3), tooth=1.5, ridge=10, rk=1.75, rw=.60, nasal='bump', eye=1.18, fierce=.75, jo=.20, legw=1.18, armw=1.1, armo=.06, snout=0, iris='#ffb42c', line='#20101a'),
    29: dict(c=['#3f55a8', '#e4f0f2', '#24306e'], deep='#2a3478', light='#6a86d0', acc='#8fe8dc', aurora=('#8ff5cc', '#3fc4d8', '#8a5ad8'), sail=.62, teeth=(.16, .42, .72, 1.04, 1.38), teethlow=(1, 2, 3), tooth=1.5, nasal='ridge', browp=(.070, .15), eye=1.18, fierce=.55, jo=.15, legw=1.14, armw=1.1, armo=.06, snout=0, iris='#58d8e0'),
}
def look(i): return LOOK.get(i, {})
