# Foto da grama de campo (AZ): entra na Sobrevivência, leva o jogador para um quintal/parque e grava o canvas.
# Uso: python3 tests/dev/grama_shot.py saida_prefixo [nivel]
import asyncio, sys, threading, http.server, functools, base64, os
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","BunkerDosMortos"); PORT=8807
def serve():
    h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT); h.log_message=lambda *a: None
    http.server.ThreadingHTTPServer(('127.0.0.1',PORT),h).serve_forever()
threading.Thread(target=serve,daemon=True).start()
HORA=sys.argv[3] if len(sys.argv)>3 else '12'
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/grama'; LV=sys.argv[2] if len(sys.argv)>2 else '3'
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
        pg=await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)[:400]))
        pg.on('console',lambda m: errs.append('console: '+m.text[:300]) if m.type in ('warning','error') else None)
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html'); await pg.wait_for_timeout(12000)
        D=lambda c: pg.evaluate('(c)=>{ try{ return String(__v9dbg(c)); }catch(e){ return "ERR "+e.message } }',c)
        await pg.evaluate("()=>{ const b=[...document.querySelectorAll('button')].find(x=>/Jogar offline/.test(x.textContent)); if(b) b.click(); }")
        await pg.wait_for_timeout(1000); await D("CHEAT.on=true; SOC.admin=true")
        print(await D("svEnter(true)")); await pg.wait_for_timeout(25000)
        print(await D("CFG.potato=false; CFG.autoRes=false; CFG.quality=1; CFG.grass=true; CFG.gGrass="+LV+"; CFG.gShadow=3; try{ CMDS.hora.f(['"+HORA+"']); }catch(e){} SVLD&&(SVLD.on=false); 'ok'"))
        # acha um bloco grande de grama perto do spawn
        print(await D("""(()=>{ const W=SV.CW,H=SV.CH; let best=null,bs=-1; const pu=Math.floor(P.pos.x/S)-SV.OX, pv=Math.floor(P.pos.z/S);
          for(let v=4;v<H-4;v++) for(let u=4;u<W-4;u++){ if(Math.abs(u-pu)+Math.abs(v-pv)>60) continue; let c=0; for(let a=-3;a<=3;a++) for(let e=-3;e<=3;e++){ const g=SV.GK[(v+e)*W+u+a]; if((g===SVG.grass||g===SVG.park||g===SVG.forest)&&!SV.SK[(v+e)*W+u+a]) c++; } if(c>bs){ bs=c; best=[u,v]; } }
          P.pos.x=(best[0]+SV.OX)*S+1; P.pos.z=best[1]*S+1; window.__grb=best; return 'grama '+bs+' em '+best; })()"""))
        for i in range(30):
            await D("v9Run('always',0.05); v9Run('frame',0.05); for(let i=0;i<3;i++) svPopTick&&0")
        shots=[('perto',0.0,-0.1),('olhando',0.6,-0.25),('longe',2.1,-0.12)]
        for nm,yaw,pitch in shots:
            r=await D(f"""(()=>{{ P.yaw={yaw}; P.pitch={pitch}; for(let i=0;i<6;i++){{ v9Run('always',0.05); }} if(typeof updateCamera==='function') try{{updateCamera(0.016)}}catch(e){{}}
              camera.position.set(P.pos.x,1.6,P.pos.z); camera.rotation.set({pitch},{yaw},0,'YXZ'); camera.updateMatrixWorld(); v9Run('always',0.016);
              renderer.setPixelRatio(1); renderer.setSize(1280,720,false); camera.aspect=1280/720; camera.updateProjectionMatrix(); renderer.render(scene,camera); return renderer.domElement.toDataURL('image/jpeg',0.85); }})()""")
            if r.startswith('data:'):
                open(f'{OUT}_{nm}.jpg','wb').write(base64.b64decode(r.split(',')[1])); print('foto',nm)
            else: print(nm,r[:300])
        print(await D("JSON.stringify({cur:CUR,lv:svGrLevel(),gk:!!(SV&&SV.GK),grass:CFG.grass,pot:CFG.potato,g:CFG.gGrass,v9r:typeof v9Run})"))
        print(await D("try{svGrFrame(0.016);'ok'}catch(e){e.stack}"))
        print(await D("CMDS.grama2.f(['info']); JSON.stringify({on:SVGR.on,lvl:SVGR.lvl,n:SVGR.mesh&&SVGR.mesh.count,m:SVGR.mid&&SVGR.mid.count,err:SVGR.err})"))
        print('ERROS:'); [print(' ',e[:3000]) for e in errs if 'useProgram' not in e and 'AudioContext' not in e][:12]
        await b.close()
asyncio.run(main())
