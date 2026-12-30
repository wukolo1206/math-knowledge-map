"""學扶指標端到端測試：python -X utf8 scripts/e2e_xuefu.py <截圖資料夾> [quick]（自己開本機伺服器，約 10 分鐘；quick 只抽查指標和單元，約 1 分鐘）"""
import sys,json,threading,functools,http.server,pathlib
from playwright.sync_api import sync_playwright
S=sys.argv[1]; STEP=20 if 'quick' in sys.argv else 1; R=pathlib.Path(__file__).resolve().parent.parent
J=json.loads((R/'data/xuefu.json').read_text('utf8')); D=J['items']; GAPS=J['gaps']; PUBS=('kangxuan','hanlin','nani')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(R)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_address[1]}/'
BAD=('undefined','NaN','[object','null','還在整理')
U={u['id']:u for f in ('units','units_hanlin','units_nani') for u in json.loads((R/f'data/{f}.json').read_text('utf8'))}
lines=lambda r:1 if len(r['acts'])==len(U[r['id']]['activities']) else len(r['acts'])  # 整個單元都在教就只寫一行
VIS="nodesDS.get().filter(n=>!n.hidden)"
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':768}); er=[]
    pg.on('pageerror',lambda e:er.append(str(e))); pg.on('console',lambda m:er.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
    pg.on('response',lambda r:er.append(r.url) if r.status>=400 and 'favicon' not in r.url else None)
    shot=lambda n:(pg.wait_for_timeout(900),pg.screenshot(path=f'{S}/{n}.png'))
    card=lambda:pg.inner_text('#card-panel')
    pg.goto(B+'index.html'); pg.wait_for_selector('[data-pub=xuefu]'); pg.click('[data-pub=xuefu]'); pg.wait_for_timeout(300); assert 'pub=xuefu' in pg.url
    # 每個年級的地圖：剛好是那個年級的指標、沒有疊在一起、連線都在同一年級；學扶不做的課綱列在空白卡
    for g in range(1,7):
        pg.click(f'[data-xfgrade="{g}"]'); shot(f'g{g}')
        vis=pg.evaluate(VIS+".map(n=>n.id)"); assert sorted(vis)==sorted(x['id'] for x in D if x['grade']==g),(g,len(vis))
        assert pg.evaluate(f"new Set({VIS}.map(n=>n.x+','+n.y)).size")==len(vis)
        assert pg.evaluate(f"edgesDS.get().filter(e=>!e.hidden).every(e=>e.from[3]=='{g}'&&e.to[3]=='{g}')")
        t=card(); assert not [w for w in BAD if w in t]; assert pg.locator('.xf-gaps .xf-diff').count()==sum(d['grade']==g for d in GAPS)
        print(g,'年級',len(vis),'個指標，字的放大率',round(pg.evaluate('network.getScale()'),2),flush=True)
    # 每個指標：三個版本的單元都在、點過去、單元的「學扶」分頁要列回這個指標；地圖跟著換到那個年級
    for x in D[::STEP]:
        pg.evaluate("i=>setPublisher('xuefu',i)",x['id']); t=card(); assert not [w for w in BAD if w in t],(x['id'],t); assert x['title'] in t and x['id'] in t
        assert pg.evaluate("[xfGrade,document.querySelector('[data-xfgrade].active').dataset.xfgrade].join()")==f"{x['grade']},{x['grade']}"
        refs=[r for v in x['units'].values() for r in v]
        assert pg.locator('.xf-err').count()==len(x['errors']) and all(r['e'] in t for r in x['errors']),x['id']
        assert pg.locator('.xf-diff').count()==len(x['diffs']) and pg.locator('.xf-unit').count()==sum(bool(r['id']) for r in refs) and pg.locator('.xf-none').count()==sum(not r['id'] for r in refs),x['id']
        assert pg.locator('.xf-unit .xf-act').count()==sum(map(lines,refs)) and all('課本 p' in t or '頁碼待確認' in t for t in pg.locator('.xf-act').all_inner_texts()),x['id']
        for n in range(pg.locator('.xf-unit').count()):  # 用程式點，不等動畫
            pub,uid,txt=pg.evaluate("([i,n])=>{setPublisher('xuefu',i);document.querySelectorAll('.xf-unit')[n].click();document.querySelector('.xf-chip').click();return [publisher,selectedId,document.getElementById('card-panel').innerText]}",[x['id'],n])
            assert uid in [r['id'] for r in x['units'][pub]] and x['id'] in txt,(x['id'],uid)
        pg.evaluate("i=>[...document.querySelectorAll('.xf-ind')].find(e=>e.innerText.includes(i)).click()",x['id']); assert pg.evaluate("[publisher,selectedId].join()")=='xuefu,'+x['id']
    print('指標來回跳',len(D[::STEP]),flush=True)
    # 每個課本單元的學扶分頁
    for pub in PUBS:
        pg.evaluate("p=>setPublisher(p)",pub); us=pg.evaluate("units.map(u=>u.id)")[::STEP]; only=[]
        for i in us:
            t=pg.evaluate("i=>{cardTab='xuefu';selectUnit(i);return document.getElementById('card-panel').innerText}",i); assert not [w for w in BAD if w in t],(i,t)
            want=[x['id'] for x in D if i in [r['id'] for r in x['units'][pub]]]; gap=[d['id'] for d in GAPS if i in [r['id'] for r in d['units'][pub]]]
            assert pg.locator('.xf-ind').count()==len(want) and all('108 課綱 '+c in t for c in gap) and pg.locator('.xf-chip').count()==1,i
            assert pg.locator('.xf-errs .xf-err').count()==len({r['e']+r['s'] for x in D if x['id'] in want for r in x['errors']}),i
            assert want or gap,('單元沒有對應指標',i)
            has=[r for x in D for r in x['units'][pub] if r['id']==i]; assert pg.locator('.xf-ind .xf-act').count()==sum(map(lines,has)),i
            pg.evaluate("setCardTab('source')"); assert pg.locator('.activity-item').count()==len(U[i]['activities']) and pg.locator('.xf-act-inds a').count()==sum(len(r['acts']) for r in has),i
            if not want: only.append(i)
        print(pub,'單元',len(us),'只有「學扶不做」的',only,flush=True)
    # 真的用滑鼠點地圖上的指標
    pg.goto(B+'index.html?pub=xuefu'); pg.wait_for_selector('[data-xfgrade]'); pg.wait_for_timeout(2500); n4=pg.evaluate(VIS+".length")
    xy=pg.evaluate("(()=>{const q=network.canvasToDOM(network.getPosition('NC-4-5-1')),r=document.getElementById('vis-container').getBoundingClientRect();return [q.x+r.x,q.y+r.y]})()"); pg.mouse.click(*xy); pg.wait_for_selector('.xf-diff'); assert 'NC-4-5-1' in card(); shot('x2')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(700); assert pg.evaluate(VIS+".length")==n4
    pg.fill('#search-box','NC-4-8'); shot('x3'); pg.fill('#search-box','')
    pg.select_option('#filter-code-select','N-4-5'); shot('x4'); assert '相關指標' in card(); assert pg.evaluate(VIS+".every(n=>n.id[3]=='4')")
    pg.locator('.filter-locate-btn').nth(1).click(); assert pg.evaluate('selectedId')=='NC-4-5-2' and pg.locator('.xf-unit').count()==3; pg.keyboard.press('Escape')
    # 正在看幾年級的單元，按「學扶指標」就開幾年級
    pg.goto(B+'index.html?pub=hanlin&unit=hl-5a-u1'); pg.wait_for_selector('.xf-chip'); pg.click('.xf-chip'); shot('x5'); pg.click('[data-pub=xuefu]'); assert pg.evaluate('xfGrade')==5; shot('x6')
    pg.evaluate("setPublisher('xuefu','NC-5-16-1')"); pg.select_option('#filter-code-select','S-5-1'); shot('x7'); assert pg.evaluate(VIS+".filter(n=>n.id.startsWith('SC-5-1')).every(n=>n.x==nodePositions[n.id].x)")  # 看完先後順序再篩，方塊要回到原位
    for i,n in (('SC-3-4-1','x8'),('NC-5-3-3','x9'),('NC-1-2-2','x10'),('RC-6-1-1','x11')):
        pg.goto(B+'index.html?pub=xuefu&unit='+i); pg.wait_for_selector('.xf-unit'); shot(n)
    pg.click('[data-card=float]'); shot('x12'); pg.click('[data-card=side]'); pg.wait_for_timeout(300)
    assert not er,er; print('指標',len(D),'全部通過'); b.close()
