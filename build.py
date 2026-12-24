"""단일 HTML 파일을 만든다: python3 build.py"""
import pathlib, re
W = pathlib.Path(__file__).parent / 'www'
h = (W / 'index.html').read_text('utf-8')
h = h.replace('<link rel="stylesheet" href="css/style.css">', '<style>' + (W / 'css/style.css').read_text('utf-8') + '</style>')
h = re.sub(r'<link rel="(?:manifest|apple-touch-icon)"[^>]*>|<script src="pwa.js"></script>', '', h)
h = re.sub(r'<script src="(js/\w+\.js)"></script>', lambda m: '<script>' + (W / m[1]).read_text('utf-8').replace('</script', '<\\/script') + '</script>', h)
(W.parent / 'moonfeather.html').write_text(h, 'utf-8'); print('moonfeather.html 생성 완료')
