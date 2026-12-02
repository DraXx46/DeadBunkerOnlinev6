"""Teste de fumaça: abre o jogo num Chrome sem tela, entra em cada mapa, joga algumas rodadas e acusa erros.
Requisitos: pip install playwright && playwright install chromium
Uso: python tests/smoke.py   (sobe um servidor local na pasta BunkerDosMortos sozinho)"""
import asyncio, os, sys, threading, http.server, functools
ROOT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'BunkerDosMortos')
PORT=8799
def serve():
    h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT); h.log_message=lambda *a: None
    http.server.ThreadingHTTPServer(('127.0.0.1',PORT),h).serve_forever()
threading.Thread(target=serve,daemon=True).start()
MAPS=['bunker','hosp','farm','tz','cidade','lab']
async def main():
    from playwright.async_api import async_playwright
    fails=[]
    async with async_playwright() as p:
        exe=os.environ.get('CHROME')   # opcional: caminho de um Chrome já instalado (ex.: CHROME=/usr/bin/google-chrome)
        b=await p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
        pg=await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html'); await pg.wait_for_timeout(12000)
        D=lambda c: pg.evaluate('(c)=>{ try{ return String(__v9dbg(c)); }catch(e){ return "ERR "+e.message } }',c)
        await pg.evaluate("()=>{ const b=[...document.querySelectorAll('button')].find(x=>/Jogar offline/.test(x.textContent)); if(b) b.click(); }")
        await pg.wait_for_timeout(1000); await D("CHEAT.on=true; SOC.admin=true")
        for m in MAPS:
            await D(f"CMDS.map.f(['{m}'])"); await pg.wait_for_timeout(16000)
            st=await D("CUR+'|'+G.state"); await D("G.state='playing'; CMDS.mp_round.f(['5'])"); await pg.wait_for_timeout(8000)
            z=await D("zlist().length"); hk=await D('JSON.stringify(Object.keys(V9.hooks).map(k=>k+":"+V9.hooks[k].filter(f=>f._err).length).filter(s=>!s.endsWith(":0")))')
            ok=('ERR' not in st) and hk=='[]'; print(f'{m:8s} {st:20s} zumbis={z:4s} hooks={hk} {"OK" if ok else "FALHOU"}'); 
            if not ok: fails.append(m)
        # Sobrevivência: cidade gerada, móveis para revistar, mochila com o kit inicial, fome/sede andando
        await D("svEnter(true)"); await pg.wait_for_timeout(16000); await D("G.state='playing'")
        await pg.wait_for_timeout(4000)
        sv=await D("CUR+'|'+SVC.list.length+'|'+SVB.items.length+'|'+(SVN.fome<100)+'|'+Math.round(P.hp)+'/'+P.maxHp+'|'+SVB.pack+'|'+SV.rz.some(r=>r.river)+'|'+(SVDN.h>7)")
        rv=await D("const c=SVC.list.find(q=>q.type==='arsenal_pol')||SVC.list[0]; c.items=null; c.seen=false; svcSearch(c); for(const it of SVI.cont.items) delete it.rv; svTakeAll(); const o=SVI.open; svInvClose(true); SVW.wounds.push('arr'); svCloseWound(1); SVB.pack='m_militar'; CMDS.sv_materiais.f([]); const r=SVRC.find(q=>q.id==='bancada'); svCraftDone(r); const b=SVBN.list.length+SVB.items.filter(q=>q.id==='bancada').length; try{ svStPlaceEnd(); }catch(e){} const gx=Math.floor(P.pos.x/S)+2, gz=Math.floor(P.pos.z/S); let pc='x'; if(grid[gz][gx]==='.'){ const p=svPlace('wall',gx,gz,1); pc=grid[gz][gx]; svDamagePiece(p,9999); pc+=grid[gz][gx]; } else pc='#.'; o+'|'+(SVB.items.length+Wp.inv.length)+'|'+SVW.wounds.length+'|'+b")
        hk=await D('JSON.stringify(Object.keys(V9.hooks).map(k=>k+":"+V9.hooks[k].filter(f=>f._err).length).filter(s=>!s.endsWith(":0")))')
        p_=sv.split('|'); rv_=rv.split('|'); print('  construção (parede, depois destruída):', rv[:2]); ok=p_[0]=='surv' and int(p_[1])>100 and int(p_[2])>=3 and p_[5]=='bolsa' and p_[6]=='true' and p_[7]=='true' and p_[3]=='true' and rv_[0]=='true' and int(rv_[1])>0 and rv_[2]=='0' and rv_[3]=='1' and hk=='[]'
        print(f'surv     móveis={p_[1]} mochila={p_[2]} vida={p_[4]} painel={rv} hooks={hk} {"OK" if ok else "FALHOU"}')
        if not ok: fails.append('surv')
        await D("CMDS.map.f(['bunker'])"); await pg.wait_for_timeout(6000)
        # X1 sozinho na sala: o bot tem que ocupar a vaga, renascer e sair no fim
        await D("NET.mode='host'; NET.me='smoke'; CUR='x1'; startGame()"); await pg.wait_for_timeout(8000)
        await D("G.state='playing'")
        for _ in range(40):
            if await D("X1BOT.on&&X1.ph==='buy'")=='true': break
            await pg.wait_for_timeout(1000)
        bot=await D("X1BOT.on+'|'+X1.r+'|'+(x1BotRp()?x1BotRp().w:'-')"); await D("X1.t=0.05")
        for _ in range(20):
            if await D("X1.ph")=='fight': break
            await pg.wait_for_timeout(1000)
        await D("x1SendHit('x1bot',999,'head')"); sc=await D("X1.ph+' placar '+X1.sHost+'x'+X1.sGuest")
        await D("x1Finish()"); await pg.wait_for_timeout(1500); fim=await D("X1BOT.on+'|'+NET.players.size")
        ok=bot.startswith('true|') and sc.endswith('1x0') and fim=='false|0'; print(f'x1 bot   {bot:20s} {sc} fim={fim} {"OK" if ok else "FALHOU"}')
        if not ok: fails.append('x1bot')
        if errs: print('ERROS DE PÁGINA:'); [print(' ',e) for e in errs[:20]]
        await b.close()
    sys.exit(1 if fails or errs else 0)
asyncio.run(main())
