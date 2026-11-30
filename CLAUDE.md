# Dead Bunker — regras para o Claude

- Tudo em português (textos do jogo, comentários, commits).
- Toda atualização: depois de `python src/build.py` e do teste de fumaça (`CHROME=/usr/bin/google-chrome python3 tests/smoke.py`) passarem, subir direto na `main` (publica sozinho pelo GitHub Pages e pelo launcher).
- Quando o usuário disser "e afins": fazer tudo o que ele listou E pensar no que mais se relaciona e adicionar também (ex.: "dia e noite e afins" → sombras nas janelas, nuvens, luz da lua; "arma e afins" → texturas, animações, sons).
- Créditos são limitados: quando ele pedir, publicar o que já está pronto e deixar trabalhos grandes para depois.

## Código
- Jogo: `BunkerDosMortos/index.html` (three.js r128, escopo global). Sistemas novos ficam em `src/v9/NN_nome.js`; `python src/build.py` injeta entre `/*<V9>*/` e `/*</V9>*/`. Nunca editar a parte injetada direto no index.html.
- Ganchos: `v9On('frame'|'always'|'reset'|'kill'|'fire', fn)`. Para mudar funções do jogo, embrulhar: `{ const f0=fn; fn=function(){ ...; return f0.apply(this,arguments); }; }`.
- CUIDADO: nunca colocar comentário `//` no meio de uma linha longa de código (engole o resto da linha). Usar `/* */`.
- Classes CSS novas com prefixo (`sv-`, `sv2`, `sc-`) para não colidir com as do jogo.
- Modo Sobrevivência: módulos 81–96 (mapa fixo `SV_MAP_SEED`; loot, spawn e zumbis mudam por campanha via `SV.run`). Documentação em `docs/SOBREVIVENCIA.md` e `NOTAS_V9.txt`.
- A pose parada das mãos (`HQ[...].idle`) não pode deixar `busy()` ligado, senão o E para de funcionar.

## Pendente
- Derrubar árvores com o machado e quebrar a árvore caída em tábuas.
- Segundo andar das casas (o grid só tem um andar; fazer pelo menos a fachada).
- Construção 7b–7e, salvar o jogo, cooperativo.
