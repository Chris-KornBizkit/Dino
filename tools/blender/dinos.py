"""종마다 다른 손질. dino.py 가 읽는다.

c 색 [등, 배, 무늬], deep 그늘색, light 밝은 등, acc 장식색, pat 무늬 종류, ring 점무늬의 밝은 테, eye 눈 크기, jo 가만히 있을 때 입을 벌리는 정도
"""
LOOK = {
    0: dict(c=['#8cc152', '#f4ecc0', '#3f7f3c'], deep='#4f8f3e', acc='#f2a23c', ring=.6, eye=1.12, jo=.10, dot=1.1),
    1: dict(c=['#f0b93a', '#fff2cc', '#8a4a1c'], deep='#c98422', acc='#e8622c', ridge=7, rend=.3, rk=.95, eye=1.12, sw=.066, gap=.26, iris='#58a83a'),
    2: dict(c=['#62b3b0', '#eef0d8', '#2f6f7c'], deep='#3a8088', acc='#f0a850', ring=.6, eye=1.14, jo=.12, iris='#d8862c'),
    3: dict(c=['#c98550', '#f6e4bc', '#6b3f28'], deep='#94552f', acc='#e8a23c', dome='#f0cf9c', eye=1.08, jo=.12, iris='#5a9a4a'),
    4: dict(c=['#ec7f56', '#ffe8c4', '#9c3344'], deep='#c05238', acc='#c23c50', eye=1.1, jo=.12, iris='#e0a02c'),
    5: dict(c=['#3f9a80', '#f6ecc8', '#f08a32'], deep='#256a60', acc='#f08a32', f1='#f08a32', f2='#2a6f8c', eye=1.1, iris='#f0b02c'),
    6: dict(c=['#a3b04c', '#f7efc6', '#5f8a34'], deep='#6f8034', acc='#4fa03c', pat='stripe', eye=1.1, jo=.12, iris='#d88a2c', sw=.07),
    7: dict(c=['#5a9fd8', '#f8f2de', '#2f5f96'], deep='#3a70a8', acc='#f5bd3c', pat='stripe', wing='#5a9fd8', eye=1.12, jo=.08, sw=.05, iris='#e88a1c'),
    8: dict(c=['#8a74a8', '#f0e2d0', '#5a4478'], deep='#5f4d80', acc='#ee7a48', pat='stripe', eye=1.08, jo=.12, sw=.072),
}
def look(i): return LOOK.get(i, {})
