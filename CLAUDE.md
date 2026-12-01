# Dead Bunker — regras e contexto para o Claude

Jogo de zumbis em primeira pessoa no navegador, feito pelo usuário com o Claude. Repo `DraXx46/DeadBunkerOnlinev6`.
Foco atual: **modo Sobrevivência** (inspirado em Project Zomboid, DayZ e Days Gone).

## Regras do usuário (seguir sempre)
- Tudo em português: textos do jogo, comentários, commits, respostas.
- Toda atualização: depois de `python3 src/build.py` e do teste de fumaça passarem, subir direto na `main` (`git push origin HEAD:main`). Isso publica sozinho no GitHub Pages e no launcher. Conferir as actions com `gh api repos/DraXx46/DeadBunkerOnlinev6/actions/runs?per_page=3` (o GraphQL do `gh` é bloqueado, usar a API REST).
- Quando ele disser **"e afins"**: fazer tudo o que ele listou E pensar no que mais se relaciona e adicionar também (ex.: "dia e noite e afins" → sombras nas janelas, nuvens, luz da lua; "arma e afins" → texturas, animações, sons).
- Ele quer qualidade de dev sênior: pensar nas mecânicas como sistema completo, prever bugs, animações caprichadas, atenção aos detalhes.
- Créditos são limitados: quando ele pedir, publicar o que já está pronto e deixar trabalhos grandes para depois. Entregar em etapas publicadas.
- Decisão já tomada: **continuar no three.js** (não migrar para Godot agora). Passo barato futuro: exportar itens/receitas/loot para JSON.

## Arquitetura
- Jogo: `BunkerDosMortos/index.html` (~25 mil linhas, three.js r128, tudo em escopo global).
- Sistemas novos em `src/v9/NN_nome.js`; `python3 src/build.py` injeta todos entre `/*<V9>*/` e `/*</V9>*/` do index.html. **Nunca editar a parte injetada direto no index.html**; editar o módulo e rodar o build.
- Ganchos: `v9On('frame'|'always'|'reset'|'kill'|'fire', fn)`. Para mudar funções do jogo, embrulhar:
  `{ const f0=fn; fn=function(){ ...; return f0.apply(this,arguments); }; }`
- **CUIDADO**: nunca colocar comentário `//` no meio de uma linha longa de código (engole o resto da linha, já quebrou 3 vezes). Usar `/* */`.
- Classes CSS novas com prefixo (`sv-`, `sv2`, `sc-`) para não colidir com as do jogo (`.bt`, `.ft`...).
- Nomes de variáveis em testes: evitar nomes curtos que colidem com globais do jogo (ex.: `_d` é um vetor do jogo; usar `__door`).
- `busy()` bloqueia o E. A pose parada das mãos (`HQ[...].idle`) é ignorada pelo wrapper em 87; animações novas de "segurar" devem ter `idle:1`.

### Grid e colisão
- `grid[z][x]` do jogo: `.` livre, `#` bloqueado, `k` cerca (bala passa, dá para pular), `W` janela, `c` carro.
- `CELLBOX` = caixas finas de colisão por célula; `propBoxes` = caixas extras `{x0,x1,z0,z1,on}` (móveis grandes, 95 adiciona perto do jogador).
- Célula = `S` = 2 m. O grid só tem **um andar** (segundo andar precisa de outra abordagem, ex.: área escondida como o asilo faz).

### Sobrevivência (módulos 81–96)
- `SV`: CW=CH=384, OX=56, CK=32 (chunk), `SV.GK` chão (`SVG.grass/park/forest/dirt/side/conc/road/water`), `SV.SK` estruturas (`SVS.wall/win/fence/tree/car/pump/water`), `SV.BI` índice do prédio, `SV.WD` direção da parede, `SV.bld` prédios (`b.type`, `b.door`, `b.side`, `b.rooms`, `b.floors`), `SV.specials.delegacia` etc.
- Mapa fixo: `SV_MAP_SEED=0x0D8B2611`. Spawn, loot e zumbis mudam por campanha via `SV.run` (`svRng(seed)` gera números).
- Desenho por chunk: `svBuildChunk(ci,cj)`, instâncias `svInst(geo,mat,list,g)` com itens `[x,y,z,sx,sy,sz,ry,cor,rx,rz]`, materiais com textura de mundo `svWMat(key)`, chão `svGroundMat`, água com uniforms `SVM.time`/`SVM.glint`.
- Modelos Poly Haven: `PH.models[nome].parts=[{geo,mat}]`, `svPhOk(nome)`, `svPhChunk`. Disponíveis: Sofa_01, GothicBed_01, ArmChair_01, ornate_mirror_01, hv_microwave, Lantern_01, metal_toolbox, old_bed_frame, GothicCabinet_01, GothicCommode_01, wooden_bookshelf_worn, steel_frame_shelves_01, metal_office_desk, old_tyre, Barrel_01, barrel_03, metal_jerrycan, propane_tank, hand_truck, boulder_01, dead_tree_trunk, covered_car, ammo_box, old_gas_mask (e o resto de `PH_MODELS`).
- Módulos:
  - 81 mundo/gerador/desenho (rio, pontes, casas com cômodos `houseRooms`, telhados, janelas, cercas, carros, postes, fachadas) · 82 modo (startGame, `svPopInit` zumbis, `svSenses`) · 83 bot x1
  - 84 loot (recipientes `SVC.list`, mochila por slots `svBagAdd`, revelar um por vez, `SVU` uso de item) · 85 fome/sede · 86 ferimentos, infecção, `SVMEL` armas brancas (faca, facao, taco, taco_pregos, cano, pe_de_cabra, machado), ataque furtivo
  - 87 mãos: começa sem nada, socos `HQ['svsocoR.a']`, golpes `svgolpe/svgolpe2/svmachado/svtalho(2)`, `svAttack`, `svStrike`, parada de impacto, câmera do golpe (wrapper de `v9Cam`), balanço ao andar, pular cerca, zoom DayZ `svZoomTick`
  - 88 craft (`SVRC` receitas, bancada `SVBN`, tecla K) · 89 inventário estilo Arc Raiders (`#svinv`, Tab/I, arrastar, soltar fora = chão, Sargento 3D no centro)
  - 90 terceira pessoa (O/F5, da cintura para cima) · 91 dia e noite (`SVDN`, 1 h = 80 s, sombras do sol, luzes dos postes, relógio)
  - 92 itens inúteis/lixo, água com `fill`, kit inicial (bolsa 8 slots, trapos, água 0–40%, lixo) · 93 construção (B, `SVPC` peças, demolir cidade, `svDoorToggle`, zumbis batem em peças)
  - 94 tooltip `#svtip`, menu do botão direito `#svctx`, painel `#svinfo` (onde encontrar, para que serve, receitas)
  - 95 casas: móveis por cômodo, portas (25% trancadas, hp 1500), gazua (5 usos, segurar E), granada/bomba, machado arromba, loot melhor em casa trancada
  - 96 grama/moitas/mato (`vegBuild('surv',spots,kind)`), entulho, barris, pneus, sacos de areia nas barricadas, carros queimados
  - 97 correções: sem faca sem arma branca (`SVMEL.faca` achável/fabricável), estado das armas de fogo (`s.cond` 0–1, `s.kn` conferida; `svWX` copia entre mochila e mão; revela no fim do conferir/segurar R), móveis fora das passagens (`svClearLanes`), móveis encostados nas paredes finas (`svWallShift`), `cellPush` com várias caixas, `rayWall` acerta a parede fina
  - 98 rio (chão abre no rio, fundo `SVRV.BED`, água `svRiverMat` com correnteza/espuma/fresnel, laje e pilares da ponte) · 99 pular cerca animado (`SVV`, `svVaultFind/Start/Tick`, espaço perto da cerca; ripas 1,2 s, alambrado 2,4 s; console `sv_pular`)
  - Módulos depois do 99 usam prefixo de letra (`A0_`, `A1_`…) porque o build ordena por nome
  - A0 modelos 3D das armas brancas (`svM3Model(id)`, torno/extrusão/texturas em canvas; também no lugar da faca com arma de fogo) · A1 ícones pintados (`img/icons/<id>.webp` 128 px, lista `SVICO`; item sem ícone pintado usa o SVG antigo) e desmontar (`SVDES` id → {t,out:[[id,min,max,chance]]}, botão direito → Desmontar, martelo acelera e dá +1)
  - A2 roda de atalhos (`SVQ`, segurar Q abre, mouse escolhe, soltar usa; toque rápido troca de arma; 8 fatias guardadas em `localStorage.sv_roda` com chaves `w0`/`w1`/`mel`/id do item; no inventário a roda fica ao lado das barras de vida e aceita arrastar, botão direito limpa). `svInvFit` diminui o inventário em telas baixas. Dica de teclas (`#svhint`) no canto de cima à direita
  - A3 luz: lamparina (`SVLP`, item `lamparina` com `fuel` 0–1, `oleo_coz`; usar → mira na parede/chão, E acende/apaga/enche, segurar E guarda; usa o pool de 6 luzes do 91 via `SVDN.lamps`), postes que funcionam (`svLampState(p)` no 91 por `SV.run`: ~5% acesos, ~7% piscando; lâmpada/brilho/cone montados por pedaço em `g.userData.lz`), faróis acesos (`g.userData.cars` do 81, `SVLZ.carPct`%, 2 SpotLights fixas), clarão do tiro (`worldFlash` mais forte), facho da lanterna cortado logo depois da primeira parede
  - A4 zumbis por campanha (`SVZM`; o nome `SVZ` já é do zoom do 87): perfil `SVZM.prof` sorteado por `SV.run` (`SVZP`: errantes, ouvido, sonambulos, enxame, arrombadores, noturnos; `svZK(k)` dá o valor com a noite), pista no rádio (`#svznote`). `svNoise(x,z,r,kind)` foi trocado: sem `kind` = barulho do jogador (perto caça, longe investiga); com `kind` (alarme, vidro, gerador, bater, grito) só investiga. Investigação `z.svInv` anda pelo caminho (`svZField`, busca curta de 40 células em volta do som) e depois `z.svLin` fica olhando em volta; mapa de movimento `SVZM.heat` (células de 16 m) puxa os que dormem; grito (`svZCall`); portas abertas chamam (`svZThink`); janela: zumbi caçando quebra o vidro e entra (`z.svWin` → estado `climb` do jogo com `z.win.svFake`); vidro quebrado por janela (`SVZM.glass` = índice da célula; 81 guarda `g.userData.glass={m,k}`), jogador passa pela janela quebrada com espaço (extensão do `svVaultFind`). Besta (`SVCAL.xbow='vir'`, virotes) e silenciador (`slot.sil` tiros, `svWX` copia; `Snd.shot` abafado). Alarmes (`SVZM.alarms`, ~10% dos carros, `svZAlarmTrigger(A,msg)` para o carro da etapa 6, sirene sintetizada com no máximo 2 vozes). Hordas (`SVZM.hordes`, membros na `SVP.pop` com `h`/`ho`; andam pelas ruas por busca em largura; tiro perto puxa a horda). Geradores (`SVZM.gens`, alguns ligados em prédios; item `gerador` para pôr no chão; luzes extras pelo `svDnExtra` do 91 com `k:'x'`). Console: `sv_zumbis`, `sv_perfil`, `sv_horda`, `sv_alarme`, `sv_gerador`, `sv_silenciador`
  - A5 carros (`SVCAR`): modelos novos sedã/hatch/picape/caminhão (`svCarVars()`, perfil extrudado + peças com cor por vértice; tokens `P` pintura, `G` vidro etc.), sorteio fixo pela semente da cidade `svCarVar(cx,cz,ry,mil)` chamado pelo 81 (o 81 não desenha mais carro; `g.userData.cars[i][8]` = info {vi,V,col,burnt,f,th,key}); cada pedaço junta os carros em 2 desenhos (`svCarChunk`). A frente do modelo é `f` (o A3 e o A4 usam o mesmo). Estado por campanha `svCarSt(q)` (gasolina, bateria, motor, óleo, `hot` = ligação direta feita). E perto: frente = capô (`#svhood`, teclas 1–6), trás = porta-malas (o recipiente do 84 sai do `SVC.byChunk` e fica em `SVCAR.cont`), lado = entrar; carro com alarme: tocar dispara, segurar E 2,6 s desarma (o `SVZAI` do A4 foi desligado). Dirigir: ao entrar o carro sai da grade (`svCarDetach`: células, `CELLBOX` e pedaço refeito) e vira objeto solto em `SVCAR.dyn`; câmera `V9CAM.fn=svCarCam`; colisão por pontos da lataria (`svCarHitAt`), atropela zumbis, faróis na primeira SpotLight do A3. Nova campanha devolve tudo (`svCarRestore`). Console `sv_carro [entrar]`
- **Luz por pixel** (81 `svLam`): materiais da cidade são Phong sem brilho (Lambert só no modo batata). Lambert calcula a luz nos cantos das faces e a lanterna/lamparina não apareciam direito nas paredes. Não criar luz nova no meio do jogo (recompila tudo): usar pools fixos (91 `SVDN.pool`, A3 `SVLZ.spots`) e o orçamento de luzes do jogo (`LBUD`).
- **Paredes finas** (81): `SV.WT=0.3` no meio da célula; `svWallBoxes(u,v)` dá as caixas (pilar + braços) usadas no desenho, na colisão (`CELLBOX` pode guardar uma lista de caixas) e no tiro. Telhados/lajes usam o contorno de fora da parede fina. Cercas também ligam nos cantos.
- Já existe `35_car.js` (carro dirigível de outro modo) — olhar antes de fazer carros dirigíveis na Sobrevivência.

## Testes
- Comandos de dev (Z9): na Sobrevivência jogando offline os comandos de trapaça não pedem admin (moeda paga continua bloqueada). `dev` liga e lista; `hora`, `sv_tempo`, `sv_bancada`, `sv_ferramentas`, `sv_kit`, `sv_deus`, `sv_saciar`, `sv_matar`, `give bancada|ferramentas|kit|<item>`. Módulos novos depois do Z9 não devem passar dele no nome (o Z9 roda por último).
- Fumaça (obrigatório antes de publicar): `CHROME=/usr/bin/google-chrome python3 tests/smoke.py` (todos os modos devem dar OK).
- Testes rápidos no navegador: `python3 tests/dev/surv_test.py '[["js","svEnter(true)"],["wait",16000],["js","..."],["shot","/tmp/a.png"],["key","e"]]'` (Playwright + Chrome swiftshader, FPS baixo: `Wp.swapT` e timers andam devagar; forçar valores quando precisar).

## PRÓXIMA TAREFA (pedido do usuário em 30/11, fazer tudo, depois publicar)
Feito e publicado em 30/11: 1, 2 (desfoque de movimento sem acumulador preto, um pedaço do mapa por quadro), 3, 4, 5 (cantos das cercas), 6, 8, 10, 11, 12. Em 01/12: comandos de dev (Z9), 7 (A4_surv_zumbis) e 9 (A5_surv_carros). Pedido extra de 30/11 feito: ícones das folhas do usuário e desmontar itens.
Pedido extra de 30/11 feito: lamparina, lanterna nas paredes (luz por pixel), postes quase todos apagados, faróis acesos, clarão do tiro. O usuário viu um "modelo bugado na tela ao iniciar" que não reproduzi (3 cidades novas): ele manda print quando aparecer de novo.
Correções:
1. Jogador **não pode ter faca no início** (só se construir ou achar). Conferir kit inicial (92) e o padrão do jogo (`Wp.knifeOut`, faca base).
2. Tela às vezes **pisca preto** — provável desempenho (sombras/luzes/recompilação de shader/criação de chunks no mesmo quadro). Investigar e corrigir (pré-compilar materiais, espalhar criação de chunks em vários quadros, limitar luzes).
3. Alguns spawns: casa **sem porta** ou **corredor bloqueado** por móveis → corrigir hitbox/posicionamento dos móveis (95) e garantir porta em toda casa de spawn.
4. **Paredes muito grossas** → afinar (81 desenho + `svCellBoxesIn/Out` colisão).
5. Revisão geral do mapa: bugs pequenos e concordância (janelas, cercas, encaixes).
6. Arma achada: durabilidade, estado e munição **só aparecem depois de segurar R** e a animação de inspeção terminar (77_inspect).
Zumbis — cada campanha/geração com comportamento diferente (perfil sorteado por `SV.run`):
7. Atraídos por tiros; **alarmes de carro** (carro com alarme tem luz piscando no para-brisa; desarma chegando perto ou atirando de longe; besta não faz barulho; silenciador craftável reduz muito o barulho); geradores; vidro quebrando; investigam portas abertas; destroem barricadas; entram por janelas; acumulam em locais movimentados; **migram entre cidades** (hordas andando pelo mapa).
Roda de atalhos:
8. **Q abre roda de atalhos estilo GTA 5** (sem câmera lenta). A roda também aparece no inventário (89) para escolher/arrastar itens para ela.
Carros:
9. Modelo de carro **muito melhor**; abrir **capô** (gasolina, bateria, saúde do motor, óleo) e **porta-malas** (loot). Carro com alarme: qualquer interação sem desligar dispara. Preparar para **entrar e dirigir** (ao entrar muda para terceira pessoa).
Ambiente/animações:
10. Água do rio sob a ponte: correnteza, meio transparente, parecer água de verdade.
11. **Animação de pular cerca** (~1,2 s; cercas altas o dobro).
12. Trocar os modelos do pé de cabra, machado e outras armas brancas por modelos melhores.
13. **Destruir cercas e paredes da cidade com o machado** (93 já tem demolição com `svCityDemo`/`svCityRemove` e marreta; estender ao machado e conferir se funciona bem), integrado ao sistema de construção de base. Quando o jogador destruir **50% das paredes de uma casa, o telhado dela some sozinho** (cai, com poeira/som). Pensar no sistema completo: hp das paredes, rachaduras visuais, zumbis entrando pelo buraco, reconstruir no lugar com o build.
14. Depois: derrubar árvores com machado e quebrar a árvore caída em tábuas; segundo andar (pelo menos fachada); construção 7b–7e; salvar o jogo; cooperativo.

Sugestão de ordem (publicar a cada etapa): 1–6 correções → 10–11 → 12 → 8 → 7 → 9 → 13 → 14.
