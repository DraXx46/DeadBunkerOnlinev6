"""Folha de contato da terceira pessoa (Sobrevivência).
Uso: python3 tests/dev/tps_sheet.py saida.png '<json com a lista de cenas>' [js extra antes]
Cada cena: {"t":"título", "s":{estado falso do svTpFake}, "sec":segundos simulados, "cam":"tras|lado|frente|34", "w":"arma"}
Renderiza o boneco num renderer próprio (fora do quadro do jogo, que é lento no swiftshader)."""
import asyncio, sys, threading, http.server, functools, json, base64, os
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","BunkerDosMortos"); PORT=8807
def serve():
    h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT); h.log_message=lambda *a: None
    http.server.ThreadingHTTPServer(('127.0.0.1',PORT),h).serve_forever()
threading.Thread(target=serve,daemon=True).start()
OUT=sys.argv[1]; SCENES=json.loads(sys.argv[2]); PRE=sys.argv[3] if len(sys.argv)>3 else ''
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
        pg=await b.new_page(viewport={'width':900,'height':600}); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)[:400]))
        pg.on('console',lambda m: errs.append('console: '+m.text[:300]) if m.type in ('warning','error') and 'Bunker' in m.text else None)
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html'); await pg.wait_for_timeout(9000)
        D=lambda c: pg.evaluate('(c)=>{ try{ return String(__v9dbg(c)); }catch(e){ return "ERR "+e.message+" "+(e.stack||"").slice(0,300) } }',c)
        await pg.evaluate("()=>{ const b=[...document.querySelectorAll('button')].find(x=>/Jogar offline/.test(x.textContent)); if(b) b.click(); }")
        await pg.wait_for_timeout(800); await D("CHEAT.on=true; SOC.admin=true")
        print('entrar:',await D("svEnter(true)")); await pg.wait_for_timeout(15000)
        for i in range(40):
            ok=await D("!!(MXC.data.moreira)&&CUR==='surv'")
            if ok=='true': break
            await pg.wait_for_timeout(1000)
        print('estado:',await D("CUR+' '+G.state+' mx:'+!!MXC.data.moreira"))
        if PRE: print('pre:',await D(PRE))
        tiles=[]
        for sc in SCENES:
            r=await D("svTpSheetTile("+json.dumps(sc)+")")
            if not r.startswith('data:'): print('cena',sc.get('t'),'=>',r[:400]); continue
            tiles.append(r)
        if tiles:
            data=await pg.evaluate("""async (a)=>{ const [tiles,titles]=a; const W=300,H=380,cols=Math.min(6,tiles.length),rows=Math.ceil(tiles.length/cols);
              const c=document.createElement('canvas'); c.width=W*cols; c.height=H*rows; const x=c.getContext('2d'); x.fillStyle='#222'; x.fillRect(0,0,c.width,c.height);
              for(let i=0;i<tiles.length;i++){ const im=new Image(); im.src=tiles[i]; await im.decode(); x.drawImage(im,(i%cols)*W,Math.floor(i/cols)*H,W,H);
                x.fillStyle='#fff'; x.font='15px sans-serif'; x.fillText(titles[i]||'',(i%cols)*W+6,Math.floor(i/cols)*H+18); }
              return c.toDataURL('image/png'); }""",[tiles,[s.get('t','') for s in SCENES]])
            open(OUT,'wb').write(base64.b64decode(data.split(',')[1])); print('salvo',OUT,len(tiles),'quadros')
        print('ERROS:'); [print(' ',e) for e in errs[:25]]
        await b.close()
asyncio.run(main())
