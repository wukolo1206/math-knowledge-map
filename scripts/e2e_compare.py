"""版本比一比端到端測試：python -X utf8 scripts/e2e_compare.py <截圖資料夾>（自己開本機伺服器）"""
import sys,itertools,threading,functools,http.server,pathlib
from playwright.sync_api import sync_playwright
S=sys.argv[1]; 
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(pathlib.Path(__file__).resolve().parent.parent)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_address[1]}/'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':768}); er=[]
    pg.on('pageerror',lambda e:er.append(str(e))); pg.on('console',lambda m:er.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
    pg.on('response',lambda r:er.append(r.url) if r.status>=400 and 'favicon' not in r.url else None)
    def shot(n): pg.screenshot(path=f'{S}/{n}.png',full_page=True)
    pg.goto(B+'compare.html'); pg.wait_for_selector('table'); shot('c1')
    bad=lambda:[w for w in ('undefined','NaN','null','[object') if w in pg.inner_text('#main')]
    for f,t in itertools.product(('kangxuan','hanlin'),repeat=2):
        pg.select_option('[data-key=from]',f); pg.select_option('[data-key=to]',t)
        for w in range(1,12):
            pg.select_option('[data-key=when]',str(w)); assert not bad(),(f,t,w)
    print(pg.url)
    pg.click('[data-tab=progress]')
    for g in range(1,7): pg.select_option('[data-key=grade]',str(g)); assert not bad(); print(g,pg.inner_text('.sub'))
    pg.select_option('[data-key=grade]','4'); shot('c2'); n=pg.locator('tbody tr').count(); pg.check('[data-key=diff]'); print('只看不同',n,pg.locator('tbody tr').count())
    pg.locator('tbody a[data-go]').nth(2).click(); print(pg.url); shot('c3')
    ids=pg.evaluate("Promise.all(['data/units.json','data/units_hanlin.json'].map(f=>fetch(f).then(r=>r.json()))).then(a=>a.flat().map(u=>u.id))")
    for i in ids[::1]:
        pg.evaluate("i=>{history.pushState(null,'','compare.html?tab=unit&unit='+encodeURIComponent(i));dispatchEvent(new PopStateEvent('popstate'))}",i); assert not bad(),i
        assert pg.input_value('[data-key=unit]')==i
    print('單元',len(ids))
    pg.select_option('[data-pick=ver]','kangxuan'); pg.select_option('[data-pick=grade]','3'); print(pg.input_value('[data-key=unit]'))
    pg.locator('a.code').first.click(); print(pg.url)
    cs=pg.eval_on_selector_all('[data-key=code] option','o=>o.map(x=>x.value)')
    for c in cs: pg.select_option('[data-key=code]',c); assert not bad(),c
    print('課綱',len(cs)); pg.select_option('[data-key=code]','N-3-14'); shot('c4')
    pg.go_back(); print('上一頁',pg.input_value('[data-key=code]')); pg.go_forward()
    pg.locator('tbody a.unit').nth(1).click(); pg.wait_for_selector('.cross-item'); pg.wait_for_timeout(600); print('到地圖',pg.inner_text('.card-title'),pg.url)
    pg.screenshot(path=S+'/c5.png'); pg.click('.cross-compare'); pg.wait_for_selector('.cols'); print(pg.url)
    pg.goto(B+'index.html'); pg.wait_for_selector('#compare-link'); pg.click('#compare-link'); pg.wait_for_selector('table'); print(pg.url)
    m=b.new_page(viewport={'width':820,'height':1180}); m.goto(B+'compare.html'); m.wait_for_selector('table'); m.screenshot(path=S+'/c6.png'); print('平板橫向溢出',m.evaluate('document.documentElement.scrollWidth-innerWidth'))
    m.set_viewport_size({'width':390,'height':800}); print('手機溢出',m.evaluate('document.documentElement.scrollWidth-innerWidth'))
    pg.pdf(path=S+'/c.pdf',format='A4',landscape=True)
    print('錯誤',er); b.close(); assert not er
