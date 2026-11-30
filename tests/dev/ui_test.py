import asyncio, threading, http.server, functools
ROOT='/home/claude/deadbunkeronlinev6/BunkerDosMortos'; PORT=8804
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
        await D("G.state='playing'; for(const z of zombies.slice()) removeZombie(z); SVP.pop=[]")
        # abre um móvel com itens conhecidos e deixa revelar
        await D("const c=SVC.list.find(c=>c.type==='vitrine'); c.seen=true; c.items=[{id:'w',w:'python',mag:3,rv:0},{id:'m:p357',q:14,rv:0},{id:'m_trilha',q:1,rv:0},{id:'feijao',q:2,rv:0},{id:'sucata',q:5,rv:0}]; P.pos.set(c.ix,0,c.iz); svInvOpen(c)")
        await pg.wait_for_timeout(9000)
        print('revelados:', await D("SVI.cont.items.filter(i=>i.rv===undefined).length+'/'+SVI.cont.items.length"))
        await pg.screenshot(path='/home/claude/scripts/u0.png')
        await D("for(const it of SVI.cont.items) delete it.rv; svInvDraw()"); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/home/claude/scripts/u1.png')
        # arrastar a mochila de trilha para o espaço MOCHILA do personagem
        async def drag(src,dst):
            a=await pg.query_selector(f'[data-src="{src}"]'); b2=await pg.query_selector(f'[data-drop="{dst}"]')
            if not a or not b2: print('  faltou', src, dst, bool(a), bool(b2)); return
            ba=await a.bounding_box(); bb=await b2.bounding_box()
            await pg.mouse.move(ba['x']+30,ba['y']+30); await pg.mouse.down(); await pg.mouse.move(ba['x']+50,ba['y']+40,steps=3); await pg.mouse.move(bb['x']+30,bb['y']+30,steps=8); await pg.mouse.up(); await pg.wait_for_timeout(300)
        idx=await D("SVI.cont.items.findIndex(i=>i.id==='m_trilha')"); await drag('c:'+idx,'e:pack')
        print('mochila vestida:', await D("SVB.pack+' espaços '+svSlots()"))
        idx=await D("SVI.cont.items.findIndex(i=>i.id==='w')"); await drag('c:'+idx,'e:w0')
        print('arma na mão:', await D("Wp.inv.map(s=>s.id+' '+s.mag+'/'+s.reserve).join(',')"))
        idx=await D("SVI.cont.items.findIndex(i=>i.id==='m:p357')"); await drag('c:'+idx,'b:5')
        print('munição no espaço 5:', await D("JSON.stringify(SVB.items.map(i=>[i.id,i.q,i.s]))+' reserva '+(Wp.inv[0]&&Wp.inv[0].reserve)"))
        await drag('b:5','b:0'); print('moveu p/ 0:', await D("JSON.stringify(SVB.items.map(i=>[i.id,i.s]))"))
        # clique simples pega
        idx=await D("SVI.cont.items.findIndex(i=>i.id==='feijao')"); el=await pg.query_selector(f'[data-src="c:{idx}"]'); await el.click(); await pg.wait_for_timeout(300)
        print('pegou feijão:', await D("JSON.stringify(SVB.items.map(i=>[i.id,i.q,i.s]))"))
        await pg.keyboard.press('KeyR'); await pg.wait_for_timeout(300); print('R pega tudo, sobrou no móvel:', await D("SVI.cont.items.length"))
        a=await pg.query_selector('[data-src="b:0"]'); await a.hover(); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/home/claude/scripts/u2.png')
        await pg.keyboard.press('Tab'); await pg.wait_for_timeout(400); print('Tab fecha:', await D("SVI.open"))
        # fabricação
        await D("CMDS.sv_materiais.f([])"); await D("G.state='playing'"); await pg.keyboard.press('KeyK'); await pg.wait_for_timeout(600)
        print('K abre:', await D("SVCR.open"))
        await pg.screenshot(path='/home/claude/scripts/u3.png')
        await D("SVCR.sel='bancada'; svCraftDraw()"); await (await pg.query_selector('#svcraft button.svb')).click(); await pg.wait_for_timeout(300)
        print('fabricando:', await D("SVU.label"))
        for _ in range(40):
            if await D("SVBN.list.length")=='1': break
            await pg.wait_for_timeout(1000)
        print('bancada:', await D("SVBN.list.length+' perto '+!!svBenchNear()"))
        await D("SVCR.sel='pistola'; svCraftDraw()"); await pg.wait_for_timeout(300); await pg.screenshot(path='/home/claude/scripts/u4.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await D("G.state='playing'; P.yaw+=Math.PI"); await pg.wait_for_timeout(2500); await pg.screenshot(path='/home/claude/scripts/u5.png')
        hk=await D('JSON.stringify(Object.keys(V9.hooks).map(k=>k+":"+V9.hooks[k].filter(f=>f._err).length).filter(s=>!s.endsWith(":0")))')
        print('hooks:',hk,'erros:',errs[:10]); await b.close()
asyncio.run(main())
