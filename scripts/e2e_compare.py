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
    print('總覽',[pg.locator('main table').nth(i).locator('tbody tr').count() for i in range(3)],'標出不同',pg.locator('td.odd').count()); assert not bad()
    for g in ('1','2','3','4','5','6'): pg.select_option('[data-key=only]',g); assert not bad(); print('總覽',g,pg.locator('td.odd').count())
    pg.select_option('[data-key=only]','4'); assert 'only=4' in pg.url; shot('c0'); pg.locator('tbody a[data-go]').first.click(); pg.wait_for_selector('.cols'); pg.go_back(); assert pg.input_value('[data-key=only]')=='4'
    pg.click('[data-tab=transfer]')
    for f,t in itertools.product(('kangxuan','hanlin','nani'),repeat=2):
        pg.select_option('[data-key=from]',f); pg.select_option('[data-key=to]',t)
        for w in range(1,12):
            pg.select_option('[data-key=when]',str(w)); assert not bad(),(f,t,w)
    print(pg.url)
    pg.click('[data-tab=progress]')
    for g in range(1,7): pg.select_option('[data-key=grade]',str(g)); assert not bad(); print(g,pg.inner_text('.sub'))
    pg.select_option('[data-key=grade]','4'); shot('c2'); n=pg.locator('tbody tr').count(); pg.check('[data-key=diff]'); print('只看不同',n,pg.locator('tbody tr').count())
    pg.locator('tbody a[data-go]').nth(2).click(); print(pg.url); shot('c3')
    ids=pg.evaluate("Promise.all(['data/units.json','data/units_hanlin.json','data/units_nani.json'].map(f=>fetch(f).then(r=>r.json()))).then(a=>a.flat().map(u=>u.id))")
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
    pg.screenshot(path=S+'/c5.png'); pg.click('.cross-compare[href^="compare.html"]'); pg.wait_for_selector('.cols'); print(pg.url)
    # 地圖：三版逐張卡點開
    ds=pg.evaluate("Promise.all(['units','units_hanlin','units_nani'].map(f=>fetch('data/'+f+'.json').then(r=>r.json()))).then(a=>a.map(d=>d.map(u=>u.id)))")
    for pub,idl in zip(('kangxuan','hanlin','nani'),ds):
        pg.goto(B+'index.html?pub='+pub); pg.wait_for_selector('#compare-link'); pg.click(f'[data-pub={pub}]'); cr=[]
        for i in idl:
            t=pg.evaluate("i=>{selectUnit(i);const p=document.getElementById('card-panel');return [p.innerText,[...p.querySelectorAll('.cross-item')].map(e=>e.getAttribute('onclick').split(\"'\")[1])]}",i)
            assert not [w for w in ('undefined','NaN','[object') if w in t[0]],i; cr.append(set(t[1])); assert len(cr[-1])==2 and pub not in cr[-1],(i,cr[-1])
        
        # 其他版本的概念、迷思、教具取自對應的康軒單元，數量要相符且標明來源
        if pub!='kangxuan':
            bad2=pg.evaluate('''()=>{const p=document.getElementById('card-panel'),r=[];units.forEach(u=>{const ks=u.kx.map(x=>{const k=DATA.kangxuan.find(k=>k.id===x.id),s=x.skip;if(!s)return k;const ok=k.concepts.map(c=>c.name).filter(n=>!s.concepts.includes(n));return {...k,concepts:k.concepts.filter(c=>ok.includes(c.name)),misconceptions:k.misconceptions.filter(m=>!s.misconceptions.includes(m.id)),tools:k.tools.filter(t=>!s.tools.includes(t.url)),concept_relations:k.concept_relations.filter(r=>ok.includes(r.from)||ok.includes(r.to))}}),n=f=>ks.reduce((a,k)=>a+(k[f]||[]).length,0);
              cardTab='concepts';selectUnit(u.id);const q=s=>p.querySelectorAll(s).length;
              if(q('.concept-card')!==n('concepts')||q('.notes-box')!==n('misconceptions')||q('.tool-link')!==n('tools')||(n('concepts')&&!p.innerText.includes('取自康軒 '))||!p.innerText.includes('直接先備'))r.push(u.id);
              setCardTab('sources');if(!p.innerText.includes('課綱指標')||!p.innerText.includes('教師手冊')||q('.card-tab-btn')!==4||q('.objectives-list li')!==u.objectives.length||!u.objectives.length||q('.activity-item')!==u.activities.length||(!u.activities.length&&!p.innerText.includes('活動名稱待補')))r.push(u.id+'來源');
              setCardTab('relations');const hd=(u.hide_relations||[]).map(x=>x.join('→')),want=ks.reduce((a,k)=>a+(k.concept_relations||[]).filter(r=>!hd.includes(r.from+'→'+r.to)).length,0);if(q('.relation-list li')!==want||!p.innerText.includes(want?'概念銜接（'+want+'條）':'尚無概念銜接資料')||!p.innerText.includes('知識地圖後續'))r.push(u.id+'關聯');cardTab='concepts'});return r}''')
            assert not bad2,bad2
        if pub=='hanlin':  # 對過課本的概念不再標待確認；相離、相遇在 6下U5
            tx={i:pg.evaluate("i=>{cardTab='concepts';selectUnit(i);return document.getElementById('card-panel').innerText}",i) for i in ('hl-4a-u2','hl-5a-u2','hl-6b-u3','hl-6b-u5')}
            assert '待確認' not in ''.join(tx.values()) and '這個版本：翰林課本教三位數乘以三位數' in tx['hl-4a-u2'] and '相離和相遇問題' not in tx['hl-6b-u3'] and '這個版本：翰林放在「追趕問題」' in tx['hl-6b-u5'],tx
        if pub!='kangxuan':  # 拆開的分數單元只列自己教的
            for i,yes,no in {'hanlin':[('hl-4a-u4','假分數與帶分數|假分數與帶分數互換|假分數帶分數大小比較|分數數線','加法|減法|整數倍|等值'),('hl-4b-u4','假分數帶分數加法|假分數帶分數減法|分數的整數倍','互換|比較|數線')],
                             'nani':[('nn-4a-u6','假分數與帶分數|假分數與帶分數互換|分數數線','加法|減法|整數倍|比較|等值'),('nn-4b-u3','假分數帶分數大小比較|假分數帶分數加法|假分數帶分數減法|分數的整數倍','互換|數線'),('nn-4b-u8','等值分數|簡單異分母分數大小比較|分數和小數互換','加減|數線')]}[pub]:
                got=pg.evaluate("i=>{cardTab='concepts';selectUnit(i);return [...document.querySelectorAll('#card-panel .concept-name')].map(e=>e.firstChild.textContent)}",i)
                assert got==yes.split('|') and not [g for g in got if any(w in g for w in no.split('|'))],(i,got)
        print('地圖',pub,len(idl),'有教具',pg.evaluate('units.filter(hasTools).length')); pg.wait_for_timeout(700)
        pg.evaluate("i=>selectUnit(i)",idl[idl.index({'kangxuan':'3u-u6-面積','hanlin':'hl-3b-u9','nani':'nn-3b-u10'}[pub])]); pg.wait_for_timeout(900); pg.screenshot(path=f'{S}/m_{pub}.png')
        for t in ('relations','sources'): pg.evaluate('t=>setCardTab(t)',t); pg.wait_for_timeout(300); pg.locator('#card-panel .card-tabs').scroll_into_view_if_needed(); pg.screenshot(path=f'{S}/m_{pub}_{t}.png')
        pg.evaluate("setCardTab('concepts')")
    pg.goto(B+'index.html'); pg.wait_for_selector('#compare-link'); pg.click('#compare-link'); pg.wait_for_selector('table'); print(pg.url)
    m=b.new_page(viewport={'width':820,'height':1180}); m.goto(B+'compare.html'); m.wait_for_selector('table'); m.screenshot(path=S+'/c6.png'); print('平板橫向溢出',m.evaluate('document.documentElement.scrollWidth-innerWidth'))
    m.set_viewport_size({'width':390,'height':800}); print('手機溢出',m.evaluate('document.documentElement.scrollWidth-innerWidth'))
    pg.pdf(path=S+'/c.pdf',format='A4',landscape=True)
    print('錯誤',er); b.close(); assert not er
