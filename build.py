"""단일 HTML 파일을 만든다: python3 build.py"""
import pathlib, re
W = pathlib.Path(__file__).parent / 'www'
h = (W / 'index.html').read_text('utf-8')
h = h.replace('<link rel="stylesheet" href="css/style.css">', '<style>' + (W / 'css/style.css').read_text('utf-8') + '</style>')
h = re.sub(r'<link rel="(?:manifest|apple-touch-icon)"[^>]*>|<script src="pwa.js"></script>', '', h)
h = re.sub(r'<script src="(js/\w+\.js)"></script>', lambda m: '<script>' + (W / m[1]).read_text('utf-8').replace('</script', '<\\/script') + '</script>', h)
# 음악도 함께 넣어 파일 하나로 어디서나 소리가 나게 한다
a = '<script>var AUD=window.AUD||{};' + ''.join(p.read_text('utf-8') for p in sorted((W / 'audio').glob('*.js'))) + '</script>'
h = h.replace('</body>', a + '\n</body>')
(W.parent / 'moonfeather.html').write_text(h, 'utf-8'); print('moonfeather.html 생성 완료')
