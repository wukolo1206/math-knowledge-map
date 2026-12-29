"""學扶指標端到端測試：python -X utf8 scripts/e2e_xuefu.py <截圖資料夾>（自己開本機伺服器）"""
import sys,json,threading,functools,http.server,pathlib
from playwright.sync_api import sync_playwright
S=sys.argv[1]; R=pathlib.Path(__file__).resolve().parent.parent
D=json.loads((R/'data/xuefu.json').read_text('utf8')); DONE=[x for x in D if x['done']]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(R)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_address[1]}/'
BAD=('undefined','NaN','[object','null')
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':768}); er=[]
    pg.on('pageerror',lambda e:er.append(str(e))); pg.on('console',lambda m:er.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
    pg.on('response',lambda r:er.append(r.url) if r.status>=400 and 'favicon' not in r.url else None)
    shot=lambda n:(pg.wait_for_timeout(900),pg.screenshot(path=f'{S}/{n}.png'))
    card=lambda:pg.inner_text('#card-panel')
    pg.goto(B+'index.html'); pg.wait_for_selector('[data-pub=xuefu]'); shot('x0')
    pg.click('[data-pub=xuefu]'); shot('x1'); assert 'pub=xuefu' in pg.url
    vis=pg.evaluate("nodesDS.get().filter(n=>!n.hidden).map(n=>n.id)"); assert sorted(vis)==sorted(x['id'] for x in DONE if x['grade']==4),len(vis)
    pos=pg.evaluate("nodesDS.get().filter(n=>!n.hidden).map(n=>n.x+','+n.y)"); assert len(set(pos))==len(pos)
    assert pg.evaluate("edgesDS.get().filter(e=>!e.hidden).every(e=>e.from[3]=='4'&&e.to[3]=='4')")
    # 每個指標：三個版本的單元都在、點過去、單元的「學扶」分頁要列回這個指標
    for x in D:
        pg.evaluate("i=>setPublisher('xuefu',i)",x['id']); t=card(); assert not [w for w in BAD if w in t],(x['id'],t); assert x['title'] in t and x['id'] in t
        if not x['done']: assert '還在整理' in t; continue
        assert pg.locator('.xf-diff').count()==len(x['diffs']) and pg.locator('.xf-unit').count()==sum(len(v) for v in x['units'].values()),x['id']
        for n in range(pg.locator('.xf-unit').count()):  # 用程式點，不等動畫
            pub,uid,txt=pg.evaluate("([i,n])=>{setPublisher('xuefu',i);document.querySelectorAll('.xf-unit')[n].click();document.querySelector('.xf-chip').click();return [publisher,selectedId,document.getElementById('card-panel').innerText]}",[x['id'],n])
            assert uid in [r['id'] for r in x['units'][pub]] and x['id'] in txt,(x['id'],uid)
        pg.evaluate("i=>[...document.querySelectorAll('.xf-ind')].find(e=>e.innerText.includes(i)).click()",x['id']); assert pg.evaluate("[publisher,selectedId].join()")=='xuefu,'+x['id']
    # 每個單元的學扶分頁
    for pub in ('kangxuan','hanlin','nani'):
        pg.evaluate("p=>setPublisher(p)",pub); g4=0
        for u in pg.evaluate("units.map(u=>({id:u.id,g:u.grade}))"):
            t=pg.evaluate("i=>{cardTab='xuefu';selectUnit(i);return document.getElementById('card-panel').innerText}",u['id']); assert not [w for w in BAD if w in t],(u['id'],t)
            want=[x['id'] for x in DONE if u['id'] in [r['id'] for r in x['units'][pub]]]; assert pg.locator('.xf-ind').count()==len(want),u['id']
            if u['g']==4: assert want,('四年級單元沒有對應指標',u['id']); g4+=1
            else: assert '還在整理' in t
        print(pub,'四年級單元',g4)
    # 真的用滑鼠點地圖上的指標
    pg.goto(B+'index.html?pub=xuefu'); pg.wait_for_timeout(1200)
    xy=pg.evaluate("(()=>{const q=network.canvasToDOM(network.getPosition('NC-4-5-1')),r=document.getElementById('vis-container').getBoundingClientRect();return [q.x+r.x,q.y+r.y]})()"); pg.mouse.click(*xy); pg.wait_for_selector('.xf-diff'); assert 'NC-4-5-1' in card(); shot('x2')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(700); assert pg.evaluate("nodesDS.get().filter(n=>!n.hidden).length")==len(vis)
    pg.fill('#search-box','NC-4-8'); shot('x3'); pg.fill('#search-box','')
    pg.select_option('#filter-code-select','N-4-5'); shot('x4'); assert '相關指標' in card(); assert pg.evaluate("nodesDS.get().filter(n=>!n.hidden).every(n=>n.id[3]=='4')")
    pg.locator('.filter-locate-btn').nth(1).click(); assert pg.evaluate('selectedId')=='NC-4-5-2' and pg.locator('.xf-unit').count()==3; pg.keyboard.press('Escape')
    pg.goto(B+'index.html?pub=xuefu&unit=DC-4-1-1'); pg.wait_for_selector('.xf-unit'); pg.click('.xf-diff summary'); shot('x5')
    pg.locator('.xf-unit').first.click(); shot('x6'); pg.click('.xf-chip'); shot('x7')
    pg.goto(B+'index.html?pub=xuefu&unit=SC-4-8-2'); pg.wait_for_selector('.xf-unit'); shot('x8')
    pg.click('[data-card=float]'); shot('x9'); pg.click('[data-card=side]'); pg.wait_for_timeout(300)
    assert not er,er; print('指標',len(D),'已核對',len(DONE),'全部通過'); b.close()
