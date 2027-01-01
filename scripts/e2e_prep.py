"""三版備課對照端到端測試：python -X utf8 scripts/e2e_prep.py <截圖資料夾>（自己開本機伺服器）"""
import sys,json,threading,functools,http.server,pathlib
from urllib.parse import quote
from playwright.sync_api import sync_playwright
S=sys.argv[1]; R=pathlib.Path(__file__).resolve().parent.parent
P=json.loads((R/'data/prep.json').read_text('utf8'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(R)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_address[1]}/'
U={u['id']:(p,u) for p,f in (('kangxuan','units'),('hanlin','units_hanlin'),('nani','units_nani')) for u in json.loads((R/f'data/{f}.json').read_text('utf8'))}
assert set(P)=={i for i,(p,u) in U.items() if u['grade']>=2}
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':768}); er=[]
    pg.on('pageerror',lambda e:er.append(str(e))); pg.on('response',lambda r:er.append(r.url) if r.status>=400 and 'favicon' not in r.url else None)
    links=set()
    for f in sorted((R/'prep').glob('g*/*.html')):
        for w in (1366,768,390):
            pg.set_viewport_size({'width':w,'height':900}); pg.goto(B+f'prep/{f.parent.name}/{f.name}')
            r=pg.evaluate('''()=>[document.documentElement.scrollWidth,(document.body.innerText.match(/[{}_]|undefined|樣本/g)||[]).length,[...document.querySelectorAll(".grid>div,li,h1,h2,h3,h4,p")].filter(e=>e.scrollWidth>e.clientWidth+1).length,[...document.querySelectorAll("a[href^='#']")].filter(a=>!document.querySelector(a.hash)).length]''')
            assert r[0]<=w and not any(r[1:]),(f.name,w,r); pg.screenshot(path=f'{S}/prep_{f.parent.name}_{f.stem}_{w}.png')
        links|=set(pg.eval_on_selector_all('.head a','a=>a.map(x=>x.href)'))
    assert len(links)==len(P)
    pg.set_viewport_size({'width':1366,'height':768})
    # 單元卡、單元比一比、對照頁三邊的連結都要接得起來
    for i,(pub,u) in U.items():
        if i in P:
            src=B+'index.html?'+('' if pub=='kangxuan' else f'pub={pub}&')+'unit='+quote(i)
            assert src in links,src
    for i in ('2u-u8-幾時幾分','hl-2b-u4','nn-2a-u5','3d-u8-時間','hl-3a-u9','nn-3b-u10','4u-u9-分數','hl-4a-u8','nn-4b-u3','5d-u7-表面積','hl-5a-u5','nn-5b-u9','6u-u8-認識速率','hl-6a-u5','nn-6b-u4'):
        pub=U[i][0]; pg.goto(B+'index.html?'+('' if pub=='kangxuan' else f'pub={pub}&')+'unit='+quote(i)); pg.wait_for_selector(f'a[href="{P[i]}"]'); pg.wait_for_timeout(700)
        assert U[i][1]['title'] in pg.inner_text('.card-title'); pg.locator(f'a[href="{P[i]}"]').scroll_into_view_if_needed(); pg.screenshot(path=f'{S}/prep_card_{i[:5]}.png')
        pg.click(f'a[href="{P[i]}"]'); pg.wait_for_selector('section'); assert P[i] in pg.url and U[i][1]['title'] in pg.inner_text('#'+P[i].split('#')[1])
    pg.goto(B+'compare.html?tab=unit&unit=hl-4a-u8'); pg.wait_for_selector(f'a[href="{P["hl-4a-u8"]}"]'); pg.screenshot(path=f'{S}/prep_cmp.png')
    pg.goto(B+'compare.html?tab=unit&unit=hl-1a-u1'); pg.wait_for_selector('.cols'); assert not pg.locator('a[href^="prep/"]').count()
    assert not er,er; print('通過：',len(links),'個單元')
