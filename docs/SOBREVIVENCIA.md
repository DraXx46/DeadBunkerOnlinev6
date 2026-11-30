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

## Etapas

- [x] **1 · Mundo e cidade** (81)
- [x] **2 · O modo** (82): menu, Sargento, zumbis vagando, morte permanente, mapa
- [x] **3 · Saque e necessidades** (84, 85)
- [ ] **4 · Ferimentos e combate corpo a corpo**: sangramento ao levar mordida/arranhão (bandagem estanca), infecção rara, armas brancas achadas (taco, machado, pé de cabra) que gastam com o uso, barulho do tiro chamando hordas maiores
- [ ] **5 · Dia e noite + cansaço**: ciclo de dia (noite mais escura e perigosa, zumbis mais rápidos), cansaço e dormir em camas (só com a porta trancada), relógio e dias sobrevividos
- [ ] **6 · Salvar a campanha**: cidade (semente), móveis revistados, mochila, posição, fome/sede, dia (o 82 já zera `PROG.run`; o salvamento entra aqui)
- [ ] **7 · Base e construção**: tábuas nas janelas e portas, barricadas, guardar coisas num baú da base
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

## Console

`sobrevivencia [nova]`, `sv_mapa`, `sv_zumbis`, `sv_mochila` · com `sv_cheats 1`: `sv_ir <local>`, `sv_revelar`,
`sv_item <id> [qtd]` (ex.: `sv_item m:p9 30`, `sv_item w:stg44`, `sv_item m_militar`), `sv_fome <fome> [sede]`.
