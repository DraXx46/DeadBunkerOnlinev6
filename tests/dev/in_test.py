import asyncio, threading, http.server, functools, sys
ROOT='/home/claude/deadbunkeronlinev6/BunkerDosMortos'; PORT=8805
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
        await pg.wait_for_timeout(1000); await D("CHEAT.on=true; SOC.admin=true")
        # entra pelo cartão do menu, como o jogador
        await D("CMDS.map.f(['bunker'])"); await pg.wait_for_timeout(8000); await pg.evaluate("()=>document.querySelector('.mapc[data-map=surv]').click()"); await pg.wait_for_timeout(15000)
        await D("G.state='playing'; for(const z of zombies.slice()) removeZombie(z); SVP.pop=[]")
        print('fov:', await D("camera.fov.toFixed(1)+' alvo '+CHEAT.fov+' swapT '+Wp.swapT.toFixed(2)+' busy '+busy()"))
        await D("const c=SVC.list.find(c=>c.b===SV.spawn.home.n); P.pos.set(c.ix,0,c.iz); P.yaw=Math.atan2(-(c.x-c.ix),-(c.z-c.iz)); P.pitch=-0.2")
        await pg.wait_for_timeout(1500); print('prompt:', await pg.evaluate("document.getElementById('prompt').textContent"))
        await pg.keyboard.press('KeyE'); await pg.wait_for_timeout(1500); print('E abriu:', await D("SVI.open"))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500); await D("G.state='playing'")
        h=await D("const h=SV.spawn.home; ((h.x0+h.x1)/2+SV.OX)*S+1+','+((h.z0+h.z1)/2*S+1)")
        x,z=h.split(','); await D(f"P.pos.set({x},0,{z}); P.pitch=0.9; P.yaw=0.4"); await pg.wait_for_timeout(2500); await pg.screenshot(path='/home/claude/scripts/r1.png')
        await D("P.pitch=0.05; const h=SV.spawn.home; P.yaw=h.side===0?0:h.side===1?Math.PI:h.side===2?Math.PI/2:-Math.PI/2; P.yaw+=Math.PI/2"); await pg.wait_for_timeout(2000); await pg.screenshot(path='/home/claude/scripts/r2.png')
        await D("P.yaw+=Math.PI"); await pg.wait_for_timeout(2000); await pg.screenshot(path='/home/claude/scripts/r3.png')
        print('erros',errs[:5]); await b.close()
asyncio.run(main())
