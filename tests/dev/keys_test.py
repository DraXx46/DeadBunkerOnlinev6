import asyncio, threading, http.server, functools
ROOT='/home/claude/draxx46/deadbunkeronlinev6/BunkerDosMortos'; PORT=8802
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
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html'); await pg.wait_for_timeout(12000)
        D=lambda c: pg.evaluate('(c)=>{ try{ return String(__v9dbg(c)); }catch(e){ return "ERR "+e.message } }',c)
        await pg.evaluate("()=>{ const b=[...document.querySelectorAll('button')].find(x=>/Jogar offline/.test(x.textContent)); if(b) b.click(); }")
        await pg.wait_for_timeout(1000)
        # entra pelo cartão do menu, como o jogador
        await D("CMDS.map.f(['bunker'])"); await pg.wait_for_timeout(9000)
        print('menu card:', await D("!!document.querySelector('.mapc[data-map=surv]')"))
        await D("svEnter(true)"); await pg.wait_for_timeout(14000)
        print('hp', await D("Math.round(P.hp)+'/'+P.maxHp+' cartas '+!!G.cardsOpen+' svmode '+document.body.classList.contains('svmode')"))
        await D("G.state='playing'; for(const z of zombies.slice()) removeZombie(z); SVP.pop=[]; const c=SVC.list.find(c=>c.b===SV.spawn.home.n&&c.type==='armario_coz')||SVC.list.find(c=>c.b===SV.spawn.home.n); P.pos.set(c.ix,0,c.iz); P.yaw=Math.atan2(-(c.x-c.ix),-(c.z-c.iz)); P.pitch=-0.2")
        await pg.wait_for_timeout(1200)
        print('prompt:', await pg.evaluate("document.getElementById('prompt').textContent"))
        await pg.keyboard.down('KeyE')
        for i in range(6):
            await pg.wait_for_timeout(1000); print('  ', await D("IN.use+' '+G.state+' t='+SVC.searchT.toFixed(2)+' near='+(SVC.near&&SVC.near.type)+' cur='+(curInteract===SVCI)+' fps '+(1/Math.max(1e-3,(typeof frame!=='undefined'&&frame.dt)||0)).toFixed(0)"))
        await pg.keyboard.up('KeyE')
        print('depois de segurar E:', await D("(SVC.near&&SVC.near.seen)+' painel '+SVI.open+' prompt '+document.getElementById('prompt').textContent"))
        if await D("SVI.open")=='true':
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
        print('estado:', await D("G.state+' painel '+SVI.open"))
        await D("G.state='playing'"); await pg.keyboard.press('KeyI'); await pg.wait_for_timeout(800)
        print('I abre:', await D("SVI.open+' '+G.state"))
        await pg.screenshot(path='/home/claude/scripts/k1.png')
        await pg.keyboard.press('KeyI'); await pg.wait_for_timeout(500)
        print('I fecha:', await D("SVI.open"))
        await D("CMDS.map.f(['bunker'])"); await pg.wait_for_timeout(9000)
        print('saiu:', await D("CUR+' svmode '+document.body.classList.contains('svmode')+' needs '+(SVN.el?SVN.el.style.display:'-')+' char '+PROG.char"))
        hk=await D('JSON.stringify(Object.keys(V9.hooks).map(k=>k+":"+V9.hooks[k].filter(f=>f._err).length).filter(s=>!s.endsWith(":0")))')
        print('hooks:',hk,'erros:',errs)
        await b.close()
asyncio.run(main())
