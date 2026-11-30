import asyncio, sys, threading, http.server, functools, json
import os; ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","BunkerDosMortos"); PORT=8803
def serve():
    h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT); h.log_message=lambda *a: None
    http.server.ThreadingHTTPServer(('127.0.0.1',PORT),h).serve_forever()
threading.Thread(target=serve,daemon=True).start()
STEPS=json.loads(sys.argv[1]) if len(sys.argv)>1 else []
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
        pg=await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)[:400]))
        pg.on('console',lambda m: errs.append('console: '+m.text[:300]) if m.type in ('warning','error') and 'Bunker' in m.text else None)
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html'); await pg.wait_for_timeout(12000)
        D=lambda c: pg.evaluate('(c)=>{ try{ return String(__v9dbg(c)); }catch(e){ return "ERR "+e.message } }',c)
        await pg.evaluate("()=>{ const b=[...document.querySelectorAll('button')].find(x=>/Jogar offline/.test(x.textContent)); if(b) b.click(); }")
        await pg.wait_for_timeout(1000); await D("CHEAT.on=true; SOC.admin=true")
        for st in STEPS:
            if st[0]=='js': print('>',st[1][:80],'=>',await D(st[1]))
            elif st[0]=='wait': await pg.wait_for_timeout(st[1])
            elif st[0]=='shot': await pg.screenshot(path=st[1])
            elif st[0]=='key': await pg.keyboard.press(st[1])
        hk=await D('JSON.stringify(Object.keys(V9.hooks).map(k=>k+":"+V9.hooks[k].filter(f=>f._err).length).filter(s=>!s.endsWith(":0")))')
        print('hooks com erro:',hk); print('ERROS:'); [print(' ',e) for e in errs[:30]]
        await b.close()
asyncio.run(main())
