import asyncio, threading, http.server, functools
ROOT='/home/claude/deadbunkeronlinev6/BunkerDosMortos'; PORT=8806
def serve():
    h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT); h.log_message=lambda *a: None
    http.server.ThreadingHTTPServer(('127.0.0.1',PORT),h).serve_forever()
threading.Thread(target=serve,daemon=True).start()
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
        await pg.wait_for_timeout(1000); await D("CHEAT.on=true; SOC.admin=true"); await D("svEnter(true)"); await pg.wait_for_timeout(15000)
        await D("G.state='playing'; for(const z of zombies.slice()) removeZombie(z); SVP.pop=[]; svStackIn(SVB.items,{id:'m:p9',q:30}); svStackIn(SVB.items,{id:'w',w:'python',mag:4,q:1})")
        await pg.keyboard.press('Tab'); await pg.wait_for_timeout(800)
        print('aberto:', await D("SVI.open+' coluna '+SVI.side"))
        s=await D("SVB.items.find(i=>i.id==='m:p9').s"); el=await pg.query_selector(f'[data-src="b:{s}"]'); bb=await el.bounding_box()
        await pg.mouse.move(bb['x']+30,bb['y']+30); await pg.mouse.move(bb['x']+34,bb['y']+33); await pg.wait_for_timeout(400)
        print('tooltip:', await pg.evaluate("(()=>{ const t=document.getElementById('svtip'); return t&&t.style.display!=='none'?t.innerText.replace(/\\n/g,' | '):'nada'; })()"))
        await pg.screenshot(path='/home/claude/scripts/c1.png')
        await pg.mouse.click(bb['x']+30,bb['y']+30,button='right'); await pg.wait_for_timeout(400)
        print('menu:', await pg.evaluate("(()=>{ const m=document.getElementById('svctx'); return m?m.innerText.replace(/\\n/g,' | '):'nada'; })()"))
        await pg.screenshot(path='/home/claude/scripts/c2.png')
        it=await pg.query_selector('#svctx .co:has-text("Largar metade")'); await it.click(); await pg.wait_for_timeout(400)
        print('largou metade:', await D("svAmmo('p9')+' no chão '+(SVC.piles.find(p=>p.items.length)||{items:[]}).items.map(i=>i.id+'x'+i.q).join(',')+' coluna '+SVI.side"))
        # arrastar a arma para fora do painel
        s=await D("SVB.items.find(i=>i.id==='w').s"); el=await pg.query_selector(f'[data-src="b:{s}"]'); bb=await el.bounding_box()
        await pg.mouse.move(bb['x']+30,bb['y']+30); await pg.mouse.down(); await pg.mouse.move(bb['x']+60,bb['y']+50,steps=3); await pg.mouse.move(640,40,steps=8); await pg.mouse.up(); await pg.wait_for_timeout(500)
        print('arrastou para fora:', await D("(SVB.items.some(i=>i.id==='w'))+' chão '+SVC.piles.map(p=>p.items.map(i=>i.id+(i.w?':'+i.w:'')).join(',')).join(' / ')"))
        await pg.screenshot(path='/home/claude/scripts/c3.png')
        print('erros', errs[:5]); await b.close()
asyncio.run(main())
