"""종마다 다른 손질. dino.py 가 읽는다.

c 색 [등, 배, 무늬], deep 그늘색, light 밝은 등, acc 장식색, pat 무늬 종류, ring 점무늬의 밝은 테, eye 눈 크기, jo 가만히 있을 때 입을 벌리는 정도
browp 눈앞의 볏 (폭, 높이), lava 빛나는 금 (칸 크기 f, 굵기 w, 색 c), aurora 오로라 색 셋, sail 돛 높이, horn 뿔 색 셋, rk·rw 등 가시 크기와 폭, nasal 콧등 모양, teeth·tooth 이빨 자리와 크기, armor 갑옷, flank 옆구리 가시, corner 머리 뒤 뿔, crest2 이마 볏 두 장, sailc 돛 색 셋, hot 볏과 가시 끝이 달아오르는 정도, fierce 눈매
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
    10: dict(c=['#c8a26a', '#f8ebcb', '#84603c'], deep='#966f44', light='#eacb94', acc='#8fa0a8', eye=1.14, iris='#4f9a78', flank=(5, .20, .075), horn=('#8a7a68', '#d8cdb8', '#fff6e4'), armor=dict(fill=(.055, .155), n=64, c=('#6f94ac', '#c9a878', '#547a94', '#d6c6a4', '#b0704c', '#6fa88c'), base='#6f5a44', th=1.45, shine=.20)),
    11: dict(c=['#ee6a2c', '#ffe6ac', '#8c2418'], deep='#b83c1c', light='#ffa84c', acc='#f03c1c', crest2=(.27, .30), hot=.55, ridge=8, rend=.26, rk=1.05, eye=1.14, iris='#ffc02c', jo=.12, sw=.062, gap=.27),
    12: dict(c=['#93909a', '#f2ead8', '#cc3f2a'], deep='#625e6c', light='#c4c0c4', acc='#d8482c', ridge=9, rk=1.35, rw=.75, eye=1.10, iris='#f0a02c', jo=.12, fierce=.2),
    13: dict(c=['#c04a38', '#fbe2b4', '#40262e'], deep='#8a2c2c', light='#e88a58', acc='#f0a83c', wing='#c04a38', eye=1.10, jo=.08, iris='#ffc23c'),
    14: dict(c=['#e2a848', '#faeecb', '#7c4a2c'], deep='#a8702f', light='#f8d084', acc='#d8582c', horn=('#c9a068', '#fbeccb', '#fffaf0'), eye=1.08, jo=.12, iris='#5aa05a'),
    15: dict(c=['#5c8494', '#f0e8d0', '#2f4c5c'], deep='#3a5a6c', light='#8fb4bc', acc='#f0933c', pat='stripe', sail=.72, sailc=('#e87a34', '#f6b04a', '#ffe6a4'), teeth=(.12, .34, .58, .84, 1.12, 1.42), teethlow=(1, 2, 3, 4), tooth=1.15, nasal='ridge', eye=1.08, jo=.16, sw=.066, gap=.28, armw=1.15, armo=.03, iris='#f0b43c', snout=0),
    16: dict(c=['#8a7660', '#e6d6b4', '#5a4838'], deep='#5e4c3c', light='#b8a080', acc='#c8602c', eye=1.10, fierce=.15, iris='#f0902c', flank=(6, .30, .092), corner=1, horn=('#a8622c', '#e8c890', '#fff4dc'), clubc=('#574c50', '#a99c94'), spine=lambda s: [[p[0], p[1] + d, *p[2:]] for p, d in zip(s, (.46, .34, .16, .04, 0, 0, 0, 0, 0, 0))], armor=dict(rows=6, big=(.150, .165, .195), a=1.15, b=1, fill=(.040, .080), n=70, fh=.55, c=('#6f5c4a', '#7d6852', '#8d765c'), cb=('#b0622e', '#f2d49c'), base='#54443a', th=1.45, shine=.14, neck=.44)),
    17: dict(c=['#7aa662', '#f2ecc4', '#3f6a48'], deep='#4c7a4c', light='#b0cc7c', acc='#b4d23c', ring=.6, eye=1.12, jo=.10, dot=1.15, iris='#d88a2c', arch=1, ridge=15, rend=.10, rk=.95, rw=1.05),
    18: dict(c=['#b8452e', '#fbd9a0', '#4a2026'], deep='#7c2824', light='#e8804c', acc='#e0501c', pat='stripe', horn=('#3a1e22', '#d8481c', '#ffd05c'), hot=.85, eye=1.12, jo=.12, iris='#ffb02c', sw=.066),
    19: dict(c=['#4c323c', '#f0a45c', '#2a1a22'], deep='#38222e', light='#8a5a58', acc='#d8481c', lava=dict(f=2.9, w=.023, c=('#ffe070', '#ff7a1c', '#b8351c')), horn=('#2c1c24', '#b8431c', '#ffc44a'), teeth=(.16, .42, .72, 1.04, 1.38), teethlow=(1, 2, 3), tooth=1.5, ridge=10, rk=1.75, rw=.60, nasal='bump', eye=1.18, fierce=.75, jo=.20, legw=1.18, armw=1.1, armo=.06, snout=0, iris='#ffb42c', line='#20101a'),
    29: dict(c=['#3f55a8', '#e4f0f2', '#24306e'], deep='#2a3478', light='#6a86d0', acc='#8fe8dc', aurora=('#8ff5cc', '#3fc4d8', '#8a5ad8'), sail=.62, teeth=(.16, .42, .72, 1.04, 1.38), teethlow=(1, 2, 3), tooth=1.5, nasal='ridge', browp=(.070, .15), eye=1.18, fierce=.55, jo=.15, legw=1.14, armw=1.1, armo=.06, snout=0, iris='#58d8e0'),
}
def look(i): return LOOK.get(i, {})
