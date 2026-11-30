# Modo Sobrevivência · cidade aberta

Inspirado em Project Zomboid, DayZ e Days Gone. Uma cidade inteira gerada por semente, só com o Sargento Moreira,
morte permanente. Tudo vive em módulos próprios em `src/v9/` e só liga quando `CUR==='surv'`; os outros mapas ficam intocados.

## Onde está cada coisa

| Módulo | O que faz |
|---|---|
| `81_surv_world.js` | Grade própria (troca a grade global no `setMap`), gerador da cidade, desenho em pedaços de 64 m, céu nublado, caminho dos zumbis limitado, sem rodadas |
| `82_surv_mode.js` | Cartão no menu, só o Sargento (volta o personagem de antes ao sair), morte permanente, ~740 zumbis "dormindo" e só 34 de verdade perto, visão/audição, mapa com névoa (M) |
| `84_surv_loot.js` | Móveis para revistar em cada prédio, mochila com peso, munição contada por calibre, armas achadas, curativos, montes no chão, painel de inventário (I), limpeza do HUD do modo rodadas |
| `85_surv_needs.js` | Fome e sede, regeneração lenta só quando bem alimentado |
| `86_surv_wounds.js` | Ferimentos (arranhão, mordida) que sangram, infecção pela mordida, antibiótico, armas brancas com desgaste, ataque furtivo |
| `87_surv_hands.js` | Começa sem nada; socos fracos e arma branca na mão de verdade (coreografia do 42_abanim); pular cercas |
| `88_surv_craft.js` | Materiais (sucata, molas, peças…), lixeiras e caçambas, receitas, menu de fabricação (K), bancada montada no mundo |
| `91_surv_daynight.js` | Dia e noite: relógio, céu em shader, sol/lua com sombras, neblina, postes acesos à noite, zumbis mais perigosos no escuro |
| `92_surv_junk.js` | Lixo e itens inúteis, garrafa com nível de água, água do rio, comida estragada, kit inicial sorteado, sacos de lixo |
| `93_surv_build.js` | Construção 7a: modo construir (B), parede, porta, cerca, barricada, caixa; madeira → metal → alvenaria; consertar; apodrecer; martelo e marreta; zumbis quebram; demolir a cidade |
| `94_surv_invctx.js` | Inventário: status no mouse e menu do botão direito (usar, equipar, largar 1/metade/tudo/quantidade, dividir, pegar) |
| `90_surv_tps.js` | Terceira pessoa (O ou F5): câmera de ombro que encosta nas paredes, corpo do avatar do online animado pelo jogador |
| `89_surv_inv.js` | Inventário no Tab estilo Arc Raiders: espaços, arrastar e soltar, revelar um por vez, Sargento em 3D com equipamentos |

O desenho da cidade (texturas projetadas pelo mundo, telhados de duas águas, cercas de ripas e alambrado, janelas, postes,
carros com rodas, chão com detalhe por tipo) e a colisão fina (cerca, árvore e carro do tamanho real) ficam no `81_surv_world.js`.

## Etapas

- [x] **1 · Mundo e cidade** (81)
- [x] **2 · O modo** (82): menu, Sargento, zumbis vagando, morte permanente, mapa
- [x] **3 · Saque e necessidades** (84, 85)
- [x] **4 · Ferimentos e armas brancas** (86)
- [x] **4b · Começo do zero e fabricação** (87, 88, 89 + visual no 81): sem nada no início, socos, sucata, bancada, inventário estilo Arc Raiders
- [ ] **4c · Pendências**: com arma de fogo na mão, o V/F ainda mostra a faca (a arma branca só aparece na mão quando está sem arma de fogo); barulho do tiro chamando hordas maiores
- [ ] **5 · Dia e noite + cansaço**: ciclo de dia (noite mais escura e perigosa, zumbis mais rápidos), cansaço e dormir em camas (só com a porta trancada), relógio e dias sobrevividos
- [ ] **6 · Salvar a campanha**: cidade (semente), móveis revistados, mochila, posição, fome/sede, dia (o 82 já zera `PROG.run`; o salvamento entra aqui)
- [ ] **7 · Construção** (pedido do Leonardo, em partes):
  - [x] 7a · base do sistema (93): modo construir em grade, peças com vida e material (madeira → metal → alvenaria), melhorar, desmontar; zumbis atacam e quebram;
    portas arrombadas; madeira apodrece; ferramentas quebram; quebrar cercas e paredes da cidade para abrir espaço
  - 7b · abrigo: paredes, muros, cercas, portões reforçados, barricadas, torres de observação, casas de madeira
  - 7c · móveis e utilidades: caixas, prateleiras, camas, fogão improvisado, chaminé, iluminação, gerador, painel solar
  - 7d · comida e água: coletor de chuva, poço artesiano, horta, galinheiro, criação de animais
  - 7e · subterrâneo: bunker e abrigo subterrâneo (a cidade hoje é plana, um andar)
- [ ] **8 · Veículos**: carros com gasolina achada no posto, chave nos porta-malas/casas
- [ ] **9 · Cooperativo**: o anfitrião é dono da cidade (semente + móveis revistados via `V9HS`), cada um com a própria mochila

A ordem de 4 em diante é uma proposta (o plano original se perdeu com a conta antiga); dá para reordenar.

## Etapa 3 em detalhe

**Móveis (`SVLT`, `SVFUR`).** Cada tipo de prédio tem uma lista de móveis (`SVFUR`): a casa tem geladeira, armário da cozinha,
guarda-roupa, cômoda e armário do banheiro; o mercado tem 8 a 13 prateleiras; a delegacia tem o arsenal; a base do exército tem
caixas e o arsenal militar; carros têm porta-malas (30%) e os caminhões do exército têm caçamba. A posição sai da semente da cidade
(`svcPlace`, chamado depois do `svGen`), encostada numa parede, longe da porta. O conteúdo é sorteado na primeira vez que o
jogador revista (`svRoll`), com a tabela `L` de cada móvel: `[item, peso, qmín, qmáx]`. `w:<arma>` é arma, `m:<calibre>` é munição.

**Revistar.** Um único objeto em `interacts` (`SVCI`) segue o móvel mais perto à frente do jogador (a lista é indexada por pedaço,
então custa pouco). Segurar E pelo tempo `t` do móvel revista e faz um barulho de 7 m (`svNoise`); depois é só apertar E.

**Mochila (`SVB`).** Bolsos levam 6 kg; mochila escolar 14, trilha 20, militar 28 (vestir troca a antiga, que fica no móvel).
Até 25% acima do limite ainda cabe, andando a 72% da velocidade. Armas na mão não pesam.

**Munição contada.** `SVCAL` liga cada arma a um calibre. A cada quadro `svAmmoSync` faz a reserva da arma igual à munição daquele
calibre na mochila; quando o recarregar diminui a reserva, a diferença sai da mochila. Por isso o H (largar arma) na cidade guarda
a arma na mochila em vez de jogar no chão (no chão do jogo normal a reserva iria junto e duplicaria a munição).

**Usar item.** Comer, beber, curativo e pilhas levam alguns segundos (`SVU`); a arma abaixa (`busy()`) e o jogador anda devagar.
O painel fica aberto e o tempo não para.

**Vida.** Na cidade a vida não volta sozinha (`v9RegenK`). Com fome e sede acima de 55, volta ~0,8/s depois de 8 s sem levar golpe.
Fome e sede zeradas tiram vida até matar.

**Limpeza.** Na cidade: sem escolha de cartas, sem painel "Ordem de operação", sem pontos/drax/rodada na tela (`body.svmode`).

## Etapa 4 em detalhe

**Ferimentos.** Cada golpe de zumbi (`hurtPlayer` com zumbi) tem 22% de virar arranhão (sangra 0,35/s) e 8% de virar mordida
(sangra 0,8/s; 30% de chance de infectar). Ferimentos somam. Bandagem fecha um (a mordida primeiro), kit fecha todos.

**Infecção.** Sobe de 0 a 100 em ~14 min. Aos 15 aparece febre (aviso e "INFECTADO" no HUD), depois a tela embaça e esverdeia,
a sede cai mais rápido e, a partir de 60, o teto da vida diminui. Em 100, morre. Antibiótico (hospital, farmácia, raro no exército) cura.

**Armas brancas (`SVMEL`).** Taco, pé de cabra, facão e machado de incêndio. Empunhar no painel põe a arma no lugar da faca (F/V);
o dano da faca é multiplicado e o alcance aumenta (`knifeDamage`/`knifeStrike`). Cada golpe acertado gasta 1 (golpe pesado gasta 2);
quebrou, volta a faca. O nome e o desgaste aparecem no HUD da arma.

**Ataque furtivo.** Golpe corpo a corpo num zumbi que ainda está vagando (não viu o jogador) dá dano triplo.

**Tela de morte.** Mostra a causa: sangrando, da infecção, de fome ou de sede.

## Começo do zero, fabricação e inventário (4b)

**Começo.** Sem arma, mochila vazia (bolsos: 6 espaços). Sem arma de fogo, clique/V/F soca (16 de dano, empurra; furtivo ×3).
Com arma branca equipada (espaço CORPO A CORPO), ela aparece na mão e o golpe usa o dano dela, com desgaste.

**Materiais e onde achar.** Sucata, molas, peças de arma, pano, fita, tábuas, pregos, pólvora e cano. Lixeiras nas calçadas e
caçambas de lixo no comércio (`svTrashPlace`), todos os carros (porta-malas), oficina, armazém, loja de armas, delegacia e exército.

**Fabricação (`SVRC`).** K abre. Sem bancada: bandagem simples, cano com fita, bancada (montada à frente do jogador, `SVBN`).
Perto de uma bancada (3 m): bandagem, kit, taco com pregos, facão, machado, pistola, revólver, espingarda de cano duplo, munição
9 mm/.357/12 e mochila improvisada. Leva tempo (mesmo andamento do "usar item").

**Inventário (Tab ou I).** Mochila por espaços (`it.s`, uma pilha por espaço, limite por item em `svStk`); `svBagAdd` junta e ocupa.
Esquerda: o móvel (os itens têm `rv` até serem revelados, um por vez); centro: o Sargento em 3D (o GLB carregado num segundo
renderizador, braços baixados da pose T) com ARMA 1, ARMA 2, CORPO A CORPO e MOCHILA; direita: a mochila. Arrastar e soltar entre
tudo; clique pega/usa/equipa; botão direito larga ou pega 1; R pega tudo. Raridade por cor (comum, incomum, raro, épico, lendário).

**Cercas.** Colisão fina (`svCellBoxesIn`). O pulo passa por cima; perto de uma cerca o pulo sai mais alto. Zumbis dão a volta.

## Mapa fixo, dia e noite, kit inicial

**Mapa fixo.** A cidade é sempre a mesma (`SV_MAP_SEED` no 81). Sorteados a cada campanha: a casa onde se começa (`svPickSpawn`),
o conteúdo dos móveis e os zumbis (`SV.run`). O mapa tem um rio de 20 m de largura atravessando a metade sul, com pontes onde as
avenidas cruzam (guarda-corpo, margem de concreto, água animada), e prédios altos no centro (`b.floors`: escritórios de até 9 andares,
hospital de 5; só a fachada sobe, por dentro continua o térreo com forro).

**Dia e noite (91).** 1 hora = 80 s. Começa às 7h. Céu em shader (`SVDNK`: tabela de cores por hora), sol de leste a oeste entre
6h e 19h, lua no resto; a mesma luz direcional faz as sombras (2048², ±48 m em volta do jogador, desligadas no Modo PC fraco).
À noite: postes acendem (60% funcionam, alguns piscam; 6 luzes reais nos mais perto), até 44 zumbis acordados, 15% mais rápidos;
no escuro eles enxergam a ~55% da distância, com a lanterna ligada a 160% (`svSeeK`, usado no `svSenses` do 82).

**Kit inicial e lixo (92).** Bolsa pequena (8 espaços), 1–3 trapos (servem como pano), garrafa com 0–40% de água e um lixo.
Lixo e itens inúteis por toda parte (papel, jornal, latas, vasilha, sapato, brinquedo, comida estragada); três latas viram sucata
na bancada; garrafa vazia enche no rio (água suja); comida estragada e água suja podem fazer passar mal.

## Construção 7a em detalhe

**Modo construir (B, precisa de martelo).** Barra: 1 parede, 2 porta, 3 cerca, 4 barricada, 5 caixa, 6 demolir; roda/1-6 troca, R gira
(automático, leste-oeste, norte-sul), clique constrói na célula 2,4 m à frente (fantasma verde/vermelho). Cada peça ocupa uma célula
da grade (`grid`): parede, porta fechada e barricada viram `#`, cerca vira `k` (dá para pular), caixa não bloqueia. Colisão fina pelo
`CELLBOX`. Peças em `SVBM.pieces` (`svPlace`, `svRemovePiece`, `svDamagePiece`), custos e vida em `SVPC`.

**Material e desgaste.** Madeira → metal → alvenaria (E mirando numa peça sua: melhora; se danificada, conserta pela metade do custo).
Madeira perde 0,5% da vida por hora do jogo, metal 0,15%, alvenaria nada (`SVROT`). Martelo (80 usos) e marreta (60) gastam e quebram.

**Zumbis.** Um zumbi caçando que fica parado (preso) a mais de 1,7 m do jogador procura a peça mais perto (2,4 m) e bate nela
(15 por golpe, brutamontes 40) até quebrar (`svZombieBash`). Porta fechada é arrombada; aberta, eles passam.

**Demolir (6, segurar o clique).** Cerca da cidade (martelo, marreta, pé de cabra ou machado): tábuas e pregos. Parede e janela da
cidade (marreta): tijolos. Peça sua: devolve metade. Demolir a cidade muda `SV.SK` e a grade e remonta o pedaço (`svCityRemove`).

## Console

`sobrevivencia [nova]`, `sv_mapa`, `sv_zumbis`, `sv_mochila` · com `sv_cheats 1`: `sv_ir <local>`, `sv_revelar`,
`sv_item <id> [qtd]` (ex.: `sv_item m:p9 30`, `sv_item w:stg44`, `sv_item m_militar`), `sv_fome <fome> [sede]`, `sv_ferir <arr|mor|inf>`. Itens novos para `sv_item`: `taco`, `pe_de_cabra`, `facao`, `machado`, `antibiotico`, `cano_m`, `taco_pregos`, `bandagem_s` e os materiais. `sv_materiais` enche a mochila de materiais. `sv_hora <0-24>` muda a hora; `sv_camera` alterna a câmera; `sv_construir` dá martelo, marreta e material.
