"""Teste do modo live: sobe o jogo e o conector (live/conector.js, sem conectar no TikTok), entra na Sobrevivência,
simula presentes pelo painel e confere se as ações chegam, executam e aparecem na tela.
Requisitos: pip install playwright · npm install na pasta live (ou LIVE_DIR=pasta com o conector e node_modules)
Uso: CHROME=/usr/bin/google-chrome python3 tests/dev/live_test.py [foto.png]"""
import asyncio, os, sys, json, threading, http.server, functools, subprocess, time, urllib.request
RAIZ=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ROOT=os.path.join(RAIZ,'BunkerDosMortos'); LIVE=os.environ.get('LIVE_DIR',os.path.join(RAIZ,'live')); PORT=8797
def serve():
    h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT); h.log_message=lambda *a: None
    http.server.ThreadingHTTPServer(('127.0.0.1',PORT),h).serve_forever()
threading.Thread(target=serve,daemon=True).start()
def post(p,o):
    r=urllib.request.Request('http://127.0.0.1:21213'+p,data=json.dumps(o).encode(),headers={'Content-Type':'application/json'}); return json.loads(urllib.request.urlopen(r).read())
async def main():
    from playwright.async_api import async_playwright
    con=subprocess.Popen(['node','conector.js'],cwd=LIVE,env={**os.environ,'SEM_AUTO':'1'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT); time.sleep(1.5)
    fails=[]
    try:
        async with async_playwright() as p:
            exe=os.environ.get('CHROME')
            b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
            pg=await b.new_page(viewport={'width':1280,'height':720}); errs=[]
            pg.on('pageerror',lambda e: errs.append(str(e)[:300]))
            pg.on('console',lambda m: None)
            await pg.goto(f'http://127.0.0.1:{PORT}/index.html'); await pg.wait_for_timeout(12000)
            D=lambda c: pg.evaluate('(c)=>{ try{ return String(__v9dbg(c)); }catch(e){ return "ERR "+e.message } }',c)
            await pg.evaluate("()=>{ const b=[...document.querySelectorAll('button')].find(x=>/Jogar offline/.test(x.textContent)); if(b) b.click(); }")
            await pg.wait_for_timeout(1000)
            await D("svEnter(true)"); await pg.wait_for_timeout(16000); await D("G.state='playing'"); await pg.wait_for_timeout(3000)
            st=await D("CUR+'|'+(SVTK.ws&&SVTK.ws.readyState)+'|'+svAlive()"); print('estado', st)
            if not st.startswith('surv|1'): fails.append('conexão '+st)
            est=json.loads(urllib.request.urlopen('http://127.0.0.1:21213/api/estado').read()); print('conector: jogos',est['jogos'],'ações',len(est['acoes']))
            if est['jogos']!=1 or len(est['acoes'])<20: fails.append('conector não viu o jogo')
            z0=int((await D("svAlive()")))
            post('/api/simular',{'tipo':'presente','nome':'Rose','diamantes':1,'qtd':5,'quem':'Maria'})
            await pg.wait_for_timeout(2500); z1=int(await D("svAlive()")); print('rosas x5: zumbis',z0,'->',z1)
            if z1-z0<3: fails.append('rosas não soltaram zumbis')
            post('/api/simular',{'tipo':'presente','nome':'Galaxy','diamantes':1000,'qtd':1,'quem':'João'})
            await D("G.state='playing'"); 
            for _ in range(30):
                if await D('SVTK.q.length')=='0': break
                await pg.wait_for_timeout(1000)
            g=await D("SVCL.k+'|'+Math.floor(SVDN.h)+'|'+svAlive()+'|'+SVTK.q.length"); print('galáxia:',g)
            if not g.startswith('tempestade|23') and not g.startswith('tempestade|0'): fails.append('galáxia '+g)
            post('/api/simular',{'tipo':'acao','acao':'tontura','n':6}); post('/api/simular',{'tipo':'acao','acao':'lento','n':10})
            post('/api/simular',{'tipo':'presente','nome':'Presente misterioso','diamantes':50,'qtd':1,'quem':'Ana'})
            for _ in range(30):
                if await D('SVTK.q.length')=='0': break
                await pg.wait_for_timeout(1000)
            fx=await D("(SVTK.fx.tonto>0)+'|'+(SVTK.fx.lento>0)+'|'+(renderer.domElement.style.filter.includes('blur'))+'|'+v9SpeedK().toFixed(2)"); print('efeitos:',fx)
            if not fx.startswith('true|true|true'): fails.append('efeitos '+fx)
            feed=await D("document.querySelector('#svl-box').innerText.replace(/\\n/g,' / ')"); top=await D("document.querySelector('#svl-top').innerText.replace(/\\n/g,' / ')")
            print('feed:',feed[:400]); print('top:',top)
            if 'Maria' not in feed and 'Maria' not in top: fails.append('feed sem Maria')
            if 'João' not in top: fails.append('top sem João')
            if len(sys.argv)>1: await pg.screenshot(path=sys.argv[1])
            await D("G.state='paused'"); post('/api/simular',{'tipo':'acao','acao':'horda','n':10}); await pg.wait_for_timeout(3000)
            q=await D("SVTK.q.length"); print('pausado, fila:',q)
            if q!='1': fails.append('fila não esperou na pausa')
            await D("G.state='playing'")
            for _ in range(20):
                q=await D("SVTK.q.length")
                if q=='0': break
                await pg.wait_for_timeout(1000)
            if q!='0': fails.append('fila não andou')
            hk=await D('JSON.stringify(Object.keys(V9.hooks).map(k=>k+":"+V9.hooks[k].filter(f=>f._err).length).filter(s=>!s.endsWith(":0")))')
            print('hooks com erro:',hk,'erros:',errs[:5])
            if hk!='[]' or errs: fails.append('erros')
            await b.close()
    finally:
        con.terminate()
    print('FALHOU: '+', '.join(fails) if fails else 'OK'); sys.exit(1 if fails else 0)
asyncio.run(main())
