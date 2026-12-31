# 링크 미리보기 그림(public/img/og.jpg)을 만든다. web 폴더에서 python3 scripts/og.py
import base64
from playwright.sync_api import sync_playwright
f = lambda p, m: f'data:{m};base64,' + base64.b64encode(open(p, 'rb').read()).decode()
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 1200, 'height': 630})
    g.set_content(f'''<style>@font-face{{font-family:P;src:url({f('node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2', 'font/woff2')});font-weight:45 920}}body{{margin:0;width:1200px;height:630px;background:url({f('public/img/rk-cover.webp', 'image/webp')}) right 45%/cover;font-family:P;color:#2B2944;word-break:keep-all}}div{{position:absolute;left:72px;top:84px;width:640px}}p{{margin:0;display:flex;align-items:center;gap:16px;font-size:34px;font-weight:700}}img{{width:56px}}h1{{margin:30px 0 0;font-size:66px;line-height:1.22;letter-spacing:-2px}}</style><div><p><img src="{f('app/icon.svg', 'image/svg+xml')}">Rule Keeper</p><h1>AI 코딩 규칙,<br>어긋난 곳부터 찾아요</h1></div>''')
    g.wait_for_timeout(600); g.screenshot(path='public/img/og.jpg', type='jpeg', quality=84); b.close()
