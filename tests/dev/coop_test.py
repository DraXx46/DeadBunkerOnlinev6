# Teste do cooperativo da Sobrevivência com dois jogadores (anfitrião e convidado) no servidor local (coop_server.mjs).
# Uso: NODE_PATH=/tmp/coopws/node_modules python3 tests/dev/coop_test.py   (ver o cabeçalho do coop_server.mjs para instalar o ws)
# No Chrome swiftshader os quadros são muito lentos: as mensagens levam dezenas de segundos para ir e voltar.
import asyncio, sys, json, subprocess, time, os
HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'..','..','BunkerDosMortos')
PORT=8810
async def main():
    srv=subprocess.Popen(['node',os.path.join(HERE,'coop_server.mjs'),ROOT,str(PORT)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    time.sleep(1.5)
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
        errs=[]
        async def mk(tag):
            ctx=await b.new_context(viewport={'width':960,'height':540}); pg=await ctx.new_page()
            pg.on('pageerror',lambda e: errs.append(tag+' '+str(e)[:300]))
            pg.on('console',lambda m: errs.append(tag+' console: '+m.text[:300]) if m.type in ('warning','error') and ('Bunker' in m.text or 'coop' in m.text) else None)
            await pg.goto(f'http://127.0.0.1:{PORT}/index.html'); return pg
        H=await mk('H'); C=await mk('C')
        await H.wait_for_timeout(14000)
        D=lambda pg,c: pg.evaluate('(c)=>{ try{ return String(__v9dbg(c)); }catch(e){ return "ERR "+e.message } }',c)
        async def say(tag,pg,c): r=await D(pg,c); print(tag,'>',c[:70],'=>',r[:400]); return r
        await say('H',H,"localStorage.setItem('bdm_player_name','Anfitriao'); NET.connected")
        await say('C',C,"localStorage.setItem('bdm_player_name','Convidado'); NET.connected")
        await say('H',H,"document.getElementById('room-map').value='surv'; hostGame(); 1")
        await H.wait_for_timeout(4000)
        code=await say('H',H,"NET.code")
        await say('C',C,f"joinGame('{code}'); 1")
        await C.wait_for_timeout(5000)
        await say('C',C,"setReady(true); JSON.stringify({mode:NET.mode,st:G.state,cur:CUR})")
        await C.wait_for_timeout(9000)
        await say('C',C,"JSON.stringify({lob:SVCO.lob,lbl:document.getElementById('lobbySettings').textContent})")
        await say('H',H,"beginRoomGame(); JSON.stringify({mode:NET.mode,st:G.state,cur:CUR,want:SVCO.want})")
        for i in range(12):
            await H.wait_for_timeout(8000)
            h=await D(H,"JSON.stringify({st:G.state,cur:CUR,run:SV.run,gen:!!SV.gen})"); c=await D(C,"JSON.stringify({st:G.state,cur:CUR,run:SV.run,nr:SVCO.run})")
            print(i,'H',h,'C',c)
            if '"cur":"surv"' in c and '"st":"playing"' in c: break
        await H.wait_for_timeout(6000)
        await say('H',H,"JSON.stringify({z:zombies.length,pls:svCoPls(true).length,h:SVDN.h.toFixed(2),pos:[P.pos.x|0,P.pos.z|0],rp:Array.from(NET.players.values()).map(r=>[r.x|0,r.z|0,r.has])})")
        await say('C',C,"JSON.stringify({gh:NET.ghosts.size,h:SVDN.h.toFixed(2),pos:[P.pos.x|0,P.pos.z|0],run:SV.run,rp:Array.from(NET.players.values()).map(r=>[r.x|0,r.z|0,r.has])})")
        # porta: o convidado abre a porta da casa de partida
        await say('C',C,"const b=SV.bld.find(q=>q.type==='casa'&&q.door&&svCoPc(q.door[0]+SV.OX,q.door[1])&&!svCoPc(q.door[0]+SV.OX,q.door[1]).locked); const [u,v]=b.door; const p=svCoPc(u+SV.OX,v); window.__dp=p; p? (svDoorToggle(p), JSON.stringify({open:p.open,gx:p.gx,gz:p.gz})) : 'sem porta'")
        await say('H',H,"const b=SV.bld.find(q=>q.type==='casa'&&q.door&&svCoPc(q.door[0]+SV.OX,q.door[1])&&!svCoPc(q.door[0]+SV.OX,q.door[1]).locked); const [u,v]=b.door; const p=svCoPc(u+SV.OX,v); JSON.stringify({open:p&&p.open, locks:SVHD.locked.size})")
        await say('C',C,"JSON.stringify({locks:SVHD.locked.size,lk:[...SVHD.locked].sort((a,b)=>a-b).join(',').length,first:[...SVHD.locked].sort((a,b)=>a-b).slice(0,6)})")
        await say('H',H,"JSON.stringify({locks:SVHD.locked.size,lk:[...SVHD.locked].sort((a,b)=>a-b).join(',').length,first:[...SVHD.locked].sort((a,b)=>a-b).slice(0,6)})")
        await H.wait_for_timeout(5000)
        await say('H',H,"const b=SV.bld.find(q=>q.type==='casa'&&q.door&&svCoPc(q.door[0]+SV.OX,q.door[1])&&!svCoPc(q.door[0]+SV.OX,q.door[1]).locked); const [u,v]=b.door; const p=svCoPc(u+SV.OX,v); JSON.stringify({open:p&&p.open,in:SVCO.stat.in})")
        # peça: o anfitrião põe uma parede perto
        await say('H',H,"const gx=Math.floor(P.pos.x/S)+3, gz=Math.floor(P.pos.z/S); window.__w=[gx,gz]; const p=svPlace('wall',gx,gz,1); JSON.stringify({ok:!!p,gx,gz,out:SVCO.stat.out})")
        await H.wait_for_timeout(5000)
        await say('C',C,"const gx=Math.floor(P.pos.x/S)+3, gz=Math.floor(P.pos.z/S); const p=SVBM.pieces.find(q=>q.t==='wall'&&!q.city); JSON.stringify({have:!!p,at:p&&[p.gx,p.gz],in:SVCO.stat.in})")
        # barulho do convidado
        await say('C',C,"svNoise(P.pos.x,P.pos.z,55); SVCO.stat.out")
        await H.wait_for_timeout(5000)
        await say('H',H,"JSON.stringify({in:SVCO.stat.in})")
        # zumbi perto do convidado (anfitrião cria)
        await say('H',H,"const r=Array.from(NET.players.values())[0]; const z=svSpawnFrom({x:r.x+4,z:r.z}); if(z){ svAlert(z); } JSON.stringify({z:zombies.length})")
        await H.wait_for_timeout(6000)
        await say('C',C,"JSON.stringify({gh:NET.ghosts.size, hp:P.hp})")
        await H.wait_for_timeout(12000)
        await say('C',C,"const p=SVBM.pieces.find(q=>q.t==='wall'&&!q.city); JSON.stringify({wall:!!p,at:p&&[p.gx,p.gz],in:SVCO.stat.in,gh:NET.ghosts.size})")
        await say('H',H,"JSON.stringify({in:SVCO.stat.in,z:zombies.length})")
        # o convidado derruba uma árvore perto e tira a parede do anfitrião
        await say('C',C,"let k=-1, bd=1e9; for(let v=0;v<SV.CH;v++) for(let u=0;u<SV.CW;u++){ const i=v*SV.CW+u; if(SV.SK[i]!==SVS.tree) continue; const d=Math.hypot((u+SV.OX+0.5)*S-P.pos.x,(v+0.5)*S-P.pos.z); if(d<bd){ bd=d; k=i; } } window.__tk=k; svTrFell(k); const p=SVBM.pieces.find(q=>q.t==='wall'&&!q.city); if(p) svRemovePiece(p,false); JSON.stringify({k,d:bd|0,out:SVCO.stat.out})")
        await H.wait_for_timeout(14000)
        await say('H',H,"JSON.stringify({tree:SVTR.gone.size,wall:!!SVBM.pieces.find(q=>q.t==='wall'&&!q.city),in:SVCO.stat.in})")
        for i in range(4):
            await H.wait_for_timeout(15000)
            r=await say('H',H,"JSON.stringify({tree:SVTR.gone.size,wall:!!SVBM.pieces.find(q=>q.t==='wall'&&!q.city),in:SVCO.stat.in,t:G.t.toFixed(1)})")
            if '"tree":1' in r and '"wall":false' in r: break
        await say('C',C,"JSON.stringify({t:G.t.toFixed(1),gh:NET.ghosts.size,in:SVCO.stat.in})")
        await say('H',H,"JSON.stringify({log:SVCO.log.size,keys:[...SVCO.log.keys()]})")
        await say('H',H,"const peer=[...NET.players.keys()][0]; V9NET.act.svsync(peer); JSON.stringify({q:SVCO.outq.length,n:SVCO.outq[0]&&SVCO.outq[0].list.length})")
        for i in range(4):
            await H.wait_for_timeout(15000)
            r=await say('C',C,"JSON.stringify({in:SVCO.stat.in})")
        await say('H',H,"JSON.stringify({q:SVCO.outq.length})")
        await say('C',C,"CMDS.sv_coop.f(); 1")
        await say('H',H,"CMDS.sv_coop.f(); 1")
        print('ERROS:'); [print(' ',e) for e in errs[:30]]
        await b.close()
    srv.terminate()
asyncio.run(main())
