/* ================= v9 · SOBREVIVÊNCIA · ITENS NOVOS E MAIS FITA (05/12) =================
   · lembranças (categoria `enfeite`): só ambientação, não servem para nada (foto de família, medalha, baralho, santinho,
     disco, dente de ouro, cartão-postal, chaveiro, gibi, bola murcha). Medalha e dente de ouro são raros
   · tralha para desmontar (categoria `lixo`): rádio de pilha, ventilador, telefone de disco, abajur, secador, extensão,
     encomenda lacrada, guarda-chuva, cinto, controle remoto, relógio de parede, torradeira, caixinha de música, rolo de fita
     no fim. Desmontar dá sucata, molas, pilhas, pano e, principalmente, FITA
   · fita: mais itens que já existiam soltam fita ao desmontar (armas brancas e ferramentas feitas com fita, kit, bandagem,
     brinquedo, bolsa, silenciador; mochila escolar e cano com fita sempre)
   · onde aparecem: espalhados pelos móveis das casas, lixeiras, caçambas, porta-malas e corpos (pesos baixos para não
     diluir o loot útil). Ícones em SVG próprio */
SVCATC.enfeite=['#c8b07a','✧']; try{ SVCATN.enfeite='Lembrança'; }catch(e){}
Object.assign(SVIT,{
  /* lembranças: não fazem nada */
  foto_familia:{n:'Foto de família',cat:'enfeite',kg:0.02,st:3,d:'Uma família sorrindo na praia. Ninguém sorri assim por aqui faz tempo.'},
  medalha:{n:'Medalha antiga',cat:'enfeite',kg:0.05,st:3,d:'"Honra ao mérito, 1974." Alguém teve orgulho disso.'},
  baralho:{n:'Baralho',cat:'enfeite',kg:0.1,st:2,d:'Gasto de tanto truco. Falta o ás de copas.'},
  santinho:{n:'Santinho',cat:'enfeite',kg:0.01,st:5,d:'No verso, à caneta: "proteja a gente".'},
  disco_vinil:{n:'Disco de vinil',cat:'enfeite',kg:0.2,st:2,d:'Um LP riscado. A capa sumiu.'},
  dente_ouro:{n:'Dente de ouro',cat:'enfeite',kg:0.01,st:5,d:'Melhor não perguntar de onde saiu.'},
  cartao_postal:{n:'Cartão-postal',cat:'enfeite',kg:0.01,st:5,d:'"Saudade de vocês. Volto no feriado." Nunca foi enviado.'},
  chaveiro:{n:'Chaveiro',cat:'enfeite',kg:0.03,st:5,d:'Um bichinho de pelúcia sem as chaves.'},
  gibi:{n:'Gibi',cat:'enfeite',kg:0.08,st:3,d:'Rasgado e amarelado. Justo a última página falta.'},
  bola_murcha:{n:'Bola murcha',cat:'enfeite',kg:0.3,st:1,d:'Uma bola de futebol sem ar. Ainda tem lama da última pelada.'},
  /* tralha que vale desmontar */
  radio_velho:{n:'Rádio de pilha quebrado',cat:'lixo',kg:0.6,st:1,d:'Só chia. Por dentro tem mola, sucata e, com sorte, pilhas e fita.'},
  ventilador:{n:'Ventilador quebrado',cat:'lixo',kg:2.2,st:1,d:'O motor queimou. A grade e a base viram sucata; o fio remendado tem fita.'},
  telefone:{n:'Telefone de disco',cat:'lixo',kg:0.9,st:1,d:'Sem linha há semanas. Desmontado dá molas e sucata.'},
  abajur:{n:'Abajur',cat:'lixo',kg:1.1,st:1,d:'A cúpula é pano; o pé é metal; o fio tem fita.'},
  secador:{n:'Secador de cabelo',cat:'lixo',kg:0.5,st:1,d:'O cabo foi consertado com muita fita isolante.'},
  extensao:{n:'Extensão elétrica',cat:'lixo',kg:0.4,st:2,d:'Cheia de emendas com fita. Desmontando, a fita sai quase inteira.'},
  encomenda:{n:'Encomenda lacrada',cat:'lixo',kg:0.6,st:2,d:'Uma caixa toda lacrada com fita. Abrir (desmontar) dá a fita e o que tiver dentro.'},
  guarda_chuva:{n:'Guarda-chuva quebrado',cat:'lixo',kg:0.45,st:1,d:'Varetas tortas. Pano, sucata e uma mola.'},
  cinto:{n:'Cinto de couro',cat:'lixo',kg:0.25,st:2,d:'Couro rachado e fivela de metal.'},
  controle_remoto:{n:'Controle remoto',cat:'lixo',kg:0.12,st:3,d:'De uma TV que não liga mais. Às vezes ainda tem pilha.'},
  relogio_parede:{n:'Relógio de parede',cat:'lixo',kg:0.8,st:1,d:'Parou às 3h17. O mecanismo tem molas boas.'},
  torradeira:{n:'Torradeira',cat:'lixo',kg:1.2,st:1,d:'Lata e mola. Muita mola.'},
  caixa_musica:{n:'Caixinha de música',cat:'lixo',kg:0.3,st:1,d:'A bailarina ainda gira se der corda. Desmontada dá molas finas.'},
  rolo_fita:{n:'Rolo de fita no fim',cat:'lixo',kg:0.05,st:5,d:'Quase acabando, mas desenrolando com cuidado sai um pedaço bom de fita.'}
});
Object.assign(SVDES,{
  radio_velho:{t:3,out:[['sucata',1,2],['molas',1,1,0.6],['pilhas',1,1,0.4],['fita',1,1,0.6]]},
  ventilador:{t:4,out:[['sucata',2,3],['molas',1,1,0.7],['fita',1,2,0.7]]},
  telefone:{t:3,out:[['sucata',1,2],['molas',1,1,0.6],['fita',1,1,0.5]]},
  abajur:{t:3,out:[['sucata',1,1],['pano',1,1],['fita',1,1,0.6]]},
  secador:{t:2.5,out:[['sucata',1,2],['fita',1,1,0.75]]},
  extensao:{t:2,out:[['fita',1,2],['sucata',1,1,0.5]],d:'As emendas de fita isolante saem quase inteiras.'},
  encomenda:{t:2,out:[['fita',1,2],['lixo',1,1],['pilhas',1,1,0.25],['brinquedo',1,1,0.25],['chocolate',1,1,0.2],['bandagem',1,1,0.15]],d:'Abre a caixa: a fita do lacre e o que estiver dentro.'},
  guarda_chuva:{t:2.5,out:[['pano',1,1],['sucata',1,1],['molas',1,1,0.5]]},
  cinto:{t:2,out:[['trapos',1,1],['sucata',1,1,0.6]]},
  controle_remoto:{t:1.5,out:[['sucata',1,1,0.5],['pilhas',1,1,0.55]]},
  relogio_parede:{t:3,out:[['molas',1,2],['sucata',1,1],['madeira',1,1,0.4]]},
  torradeira:{t:3,out:[['sucata',2,2],['molas',1,2,0.7]]},
  caixa_musica:{t:2.5,out:[['molas',1,2],['madeira',1,1,0.5]]},
  rolo_fita:{t:1.2,out:[['fita',1,1]]},
  gibi:{t:1,out:[['lixo',2,2]]},
  disco_vinil:{t:1,out:[['lixo',1,1]]}
});
/* mais fita no que já existia (armas e ferramentas feitas com fita devolvem a fita) */
{ const addF=(id,a,b,p)=>{ const R=SVDES[id]; if(!R) return; const i=R.out.findIndex(o=>o[0]==='fita'); const e=p==null?['fita',a,b]:['fita',a,b,p]; if(i>=0) R.out[i]=e; else R.out.push(e); };
  addF('m_escolar',1,1); addF('cano_m',1,1); addF('m_trilha',1,2); addF('m_militar',1,2);
  addF('brinquedo',1,1,0.25); addF('bolsa',1,1,0.3); addF('kit',1,1,0.5); addF('bandagem',1,1,0.25);
  addF('faca',1,1,0.5); addF('facao',1,1,0.65); addF('machado',1,1,0.5); addF('martelo',1,1,0.5); addF('marreta',1,1,0.5);
  addF('taco',1,1,0.3); addF('taco_pregos',1,1,0.3); addF('pe_de_cabra',1,1,0.3);
  if(SVIT.silenciador&&!SVDES.silenciador) SVDES.silenciador={t:3,out:[['cano',1,1],['lata_vazia',1,2],['fita',1,1]]}; }
/* raridade */
{ const r0=svRar; svRar=function(it){ const id=it&&it.id; if(id==='medalha'||id==='dente_ouro') return 'raro'; if(id==='caixa_musica'||id==='encomenda'||id==='rolo_fita') return 'incomum';
    if(id&&SVIT[id]&&SVIT[id].cat==='enfeite') return 'comum'; return r0.apply(this,arguments); }; }
/* onde aparecem */
{ const add=(t,...e)=>{ if(SVLT[t]) SVLT[t].L.push(...e); };
  add('comoda',['foto_familia',0.8],['baralho',0.5],['chaveiro',0.5],['santinho',0.5],['cinto',0.7]);
  add('guarda_roupa',['cinto',1],['guarda_chuva',0.7],['foto_familia',0.4],['medalha',0.12],['caixa_musica',0.25]);
  add('criado',['foto_familia',0.9],['santinho',0.7],['baralho',0.5],['controle_remoto',0.7],['radio_velho',0.4],['dente_ouro',0.04]);
  add('escrivaninha',['telefone',0.6],['abajur',0.5],['cartao_postal',0.7],['gibi',0.6],['extensao',0.6],['rolo_fita',0.6]);
  add('estante',['disco_vinil',0.8],['gibi',0.9],['caixa_musica',0.25],['radio_velho',0.4],['cartao_postal',0.5]);
  add('cristaleira',['medalha',0.2],['caixa_musica',0.35],['foto_familia',0.6],['relogio_parede',0.4]);
  add('caixa_papelao',['encomenda',1],['extensao',0.7],['disco_vinil',0.5],['gibi',0.5],['rolo_fita',0.6],['abajur',0.35],['relogio_parede',0.3]);
  add('bau_brinq',['bola_murcha',1.4],['gibi',1.1],['chaveiro',0.6],['caixa_musica',0.35]);
  add('armario_lav',['secador',0.6],['extensao',0.9],['rolo_fita',0.8],['guarda_chuva',0.5]);
  add('lixeira',['radio_velho',0.35],['ventilador',0.25],['guarda_chuva',0.5],['bola_murcha',0.3],['rolo_fita',0.35],['torradeira',0.25],['controle_remoto',0.35],['extensao',0.3]);
  add('lixeira_casa',['controle_remoto',0.4],['rolo_fita',0.4],['cartao_postal',0.3]);
  add('cacamba_lixo',['ventilador',0.7],['torradeira',0.5],['radio_velho',0.5],['extensao',0.6],['telefone',0.35],['relogio_parede',0.3]);
  add('porta_malas',['guarda_chuva',0.5],['extensao',0.6],['encomenda',0.6],['rolo_fita',0.6]);
  add('balcao',['telefone',0.5],['controle_remoto',0.4],['rolo_fita',0.5],['encomenda',0.5]);
  add('mesa',['baralho',0.7],['telefone',0.35],['abajur',0.4],['extensao',0.4]);
  add('arquivo',['cartao_postal',0.6],['extensao',0.4],['rolo_fita',0.4]);
  add('pia_coz',['torradeira',0.5],['rolo_fita',0.5]);
  add('cadaver',['foto_familia',1],['dente_ouro',0.18],['medalha',0.08],['santinho',0.8],['cinto',0.8],['chaveiro',0.5]);
  add('caixa_ferr',['rolo_fita',1],['extensao',0.6]); add('bancada',['rolo_fita',0.8],['extensao',0.5]); }
/* ícones */
{ const ic=svIcon; svIcon=function(it){ const S0='<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">', E='</svg>', K='stroke="#1a1612" stroke-width="2"'; const g={
    foto_familia:`<rect x="9" y="11" width="30" height="26" fill="#e8e0cc" ${K}/><rect x="13" y="15" width="22" height="16" fill="#6a9ab8"/><rect x="13" y="25" width="22" height="6" fill="#d8c08a"/><circle cx="19" cy="22" r="2.5" fill="#3a2a20"/><circle cx="25" cy="21" r="2.5" fill="#3a2a20"/><circle cx="30" cy="23" r="2" fill="#3a2a20"/>`,
    medalha:`<path d="M17 8l7 12 7-12" fill="#2a4a8a" ${K}/><path d="M20 8l4 8 4-8" fill="#c83a2a"/><circle cx="24" cy="30" r="9" fill="#d8a83a" ${K}/><path d="M24 25l1.6 3.4 3.6.4-2.7 2.4.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.4 3.6-.4z" fill="#f4d27a" stroke="#8a6a1a" stroke-width="1"/>`,
    baralho:`<rect x="12" y="12" width="18" height="25" rx="2" fill="#e8e4dc" ${K} transform="rotate(-10 21 24)"/><rect x="18" y="10" width="18" height="25" rx="2" fill="#f4f0e8" ${K}/><path d="M27 18q-3-3-5 0t5 7q7-4 5-7t-5 0z" fill="#c83a2a"/>`,
    santinho:`<rect x="14" y="9" width="20" height="30" rx="2" fill="#e8dcc0" ${K}/><path d="M24 14l5 6v13H19V20z" fill="#3a5a9a"/><circle cx="24" cy="18" r="3" fill="#e8c8a0"/><path d="M19 14q5-4 10 0" stroke="#d8a83a" stroke-width="1.5"/>`,
    disco_vinil:`<circle cx="24" cy="24" r="15" fill="#1e1c1a" ${K}/><circle cx="24" cy="24" r="11" stroke="#3a3632" stroke-width="1"/><circle cx="24" cy="24" r="7" stroke="#3a3632" stroke-width="1"/><circle cx="24" cy="24" r="4.5" fill="#c84a2a"/><circle cx="24" cy="24" r="1" fill="#1a1612"/><path d="M14 18l20 10" stroke="#5a5650" stroke-width="1"/>`,
    dente_ouro:`<path d="M14 16q0-6 10-6t10 6q0 6-2 12l-2 10q-1 2-3 0l-2-8-2 8q-2 2-3 0l-2-10q-2-6-2-12z" fill="#e0b03a" ${K}/><path d="M18 14q4 2 6-1" stroke="#fff3b0" stroke-width="2"/>`,
    cartao_postal:`<rect x="7" y="13" width="34" height="22" fill="#f0e8d4" ${K}/><path d="M24 15v18" stroke="#8a8274" stroke-width="1.5"/><path d="M11 19h9M11 23h9M11 27h7M27 25h10M27 29h10" stroke="#5a5448" stroke-width="1.5"/><rect x="31" y="16" width="7" height="6" fill="#c83a2a" stroke="#1a1612" stroke-width="1"/>`,
    chaveiro:`<circle cx="18" cy="14" r="5" stroke="#9a9a96" stroke-width="2.5"/><path d="M20 18l4 6" stroke="#9a9a96" stroke-width="2"/><circle cx="27" cy="31" r="8" fill="#d88a5a" ${K}/><circle cx="21" cy="25" r="3" fill="#d88a5a" ${K}/><circle cx="33" cy="25" r="3" fill="#d88a5a" ${K}/><circle cx="24.5" cy="30" r="1" fill="#1a1612"/><circle cx="29.5" cy="30" r="1" fill="#1a1612"/>`,
    gibi:`<path d="M10 10h24l4 4v24H10z" fill="#e8c83a" ${K}/><rect x="14" y="16" width="20" height="12" fill="#3a8ad8"/><path d="M14 16l8 12 6-8 6 8" fill="#c83a2a"/><path d="M14 32h16" stroke="#1a1612" stroke-width="2"/><path d="M34 10v4h4" ${K}/>`,
    bola_murcha:`<path d="M10 28q0-14 14-14t14 12q0 8-14 9t-14-7z" fill="#e8e4dc" ${K}/><path d="M20 20l4 3 4-3-1-4h-6zM14 28l4 2M34 27l-4 2M24 23v5" stroke="#1a1612" stroke-width="1.5" fill="#2a2622"/>`,
    radio_velho:`<rect x="8" y="16" width="32" height="20" rx="3" fill="#7a5a3a" ${K}/><path d="M14 16l10-8" stroke="#9a9a96" stroke-width="2"/><circle cx="18" cy="26" r="6" fill="#3a3632" stroke="#1a1612" stroke-width="1.5"/><path d="M14 23h8M14 26h8M14 29h8" stroke="#5a5650" stroke-width="1"/><rect x="27" y="21" width="9" height="4" fill="#e8d8a0"/><circle cx="31" cy="30" r="2" fill="#1a1612"/>`,
    ventilador:`<circle cx="24" cy="19" r="12" fill="rgba(200,210,215,.25)" stroke="#9a9a96" stroke-width="2"/><path d="M24 19q-8-6-2-9 3 3 2 9zM24 19q8 2 6 8-4-1-6-8zM24 19q-2 8-8 4 2-4 8-4z" fill="#6aa8c8" stroke="#1a1612" stroke-width="1.2"/><circle cx="24" cy="19" r="2" fill="#1a1612"/><path d="M24 31v6M16 40h16" ${K}/>`,
    telefone:`<path d="M10 22q0-8 14-8t14 8v4H10z" fill="#3a2a22" ${K}/><rect x="12" y="26" width="24" height="12" rx="2" fill="#5a3a2a" ${K}/><circle cx="24" cy="32" r="4.5" fill="#d8d0bc" stroke="#1a1612" stroke-width="1"/><circle cx="24" cy="32" r="1.3" fill="#1a1612"/>`,
    abajur:`<path d="M15 10h18l5 14H10z" fill="#d8c08a" ${K}/><path d="M24 24v12" stroke="#8a8274" stroke-width="3"/><path d="M16 39h16" stroke="#1a1612" stroke-width="3"/><path d="M28 36q6 2 8-3" stroke="#1a1612" stroke-width="1.5"/><rect x="31" y="31" width="5" height="3" fill="#a8a8a0"/>`,
    secador:`<path d="M10 14h18q6 0 6 6t-6 6H24l-2 14h-6l1-14h-7z" fill="#d84a8a" ${K}/><circle cx="34" cy="20" r="4" fill="#3a3632"/><path d="M19 40q4 2 10-2" stroke="#1a1612" stroke-width="1.5"/><rect x="17" y="31" width="5" height="3" fill="#a8a8a0"/>`,
    extensao:`<rect x="8" y="28" width="22" height="10" rx="2" fill="#e8e4dc" ${K}/><circle cx="14" cy="33" r="1.5" fill="#1a1612"/><circle cx="20" cy="33" r="1.5" fill="#1a1612"/><circle cx="26" cy="33" r="1.5" fill="#1a1612"/><path d="M30 33q10 0 8-10t-10-12" stroke="#1a1612" stroke-width="2.5"/><rect x="33" y="19" width="6" height="4" fill="#a8a8a0" transform="rotate(-30 36 21)"/><rect x="28" y="10" width="5" height="4" fill="#a8a8a0"/>`,
    encomenda:`<path d="M8 18l16-7 16 7v16l-16 7-16-7z" fill="#b8895a" ${K}/><path d="M8 18l16 7 16-7M24 25v16" stroke="#1a1612" stroke-width="1.5"/><path d="M16 14.5l16 7v6" stroke="#c8c8c0" stroke-width="4"/><path d="M12 28l8 3" stroke="#5a3a20" stroke-width="1.5"/>`,
    guarda_chuva:`<path d="M6 22q2-12 18-12t18 12q-3-3-6 0-3-3-6 0-3-3-6 0-3-3-6 0-3-3-6 0-3-3-6 0z" fill="#2a3a5a" ${K}/><path d="M24 22v14q0 4-4 4t-3-3" stroke="#1a1612" stroke-width="2.2"/><path d="M30 13l4 7" stroke="#9a9a96" stroke-width="1.5"/>`,
    cinto:`<path d="M6 26q8-8 18-6t18-4" stroke="#1a1612" stroke-width="8"/><path d="M6 26q8-8 18-6t18-4" stroke="#6a4424" stroke-width="5.5"/><rect x="16" y="15" width="9" height="10" rx="1.5" stroke="#c8b070" stroke-width="2.5" transform="rotate(-8 20 20)"/><circle cx="33" cy="18" r="1" fill="#1a1612"/><circle cx="37" cy="17" r="1" fill="#1a1612"/>`,
    controle_remoto:`<rect x="17" y="7" width="14" height="34" rx="4" fill="#2a2826" ${K}/><circle cx="24" cy="13" r="2" fill="#c83a2a"/><path d="M21 19h2M25 19h2M21 23h2M25 23h2M21 27h2M25 27h2M21 31h2M25 31h2" stroke="#8a8680" stroke-width="2"/>`,
    relogio_parede:`<circle cx="24" cy="24" r="15" fill="#f0e8d4" stroke="#6a4424" stroke-width="3.5"/><circle cx="24" cy="24" r="15" ${K}/><path d="M24 24l6-3M24 24l-2 8" stroke="#1a1612" stroke-width="2.2"/><path d="M24 11v2M37 24h-2M24 37v-2M11 24h2" stroke="#1a1612" stroke-width="1.5"/>`,
    torradeira:`<path d="M10 20q0-6 6-6h16q6 0 6 6v16H10z" fill="#b8bcc0" ${K}/><path d="M17 14v-4M28 14v-4" stroke="#d8a85a" stroke-width="4"/><path d="M15 20h8M26 20h8" stroke="#3a3632" stroke-width="2.5"/><rect x="36" y="24" width="4" height="7" fill="#3a3632"/>`,
    caixa_musica:`<rect x="9" y="22" width="30" height="16" rx="2" fill="#a83a5a" ${K}/><path d="M9 22l4-6h22l4 6" fill="#c84a6a" ${K}/><path d="M24 16v-4" stroke="#1a1612" stroke-width="1.5"/><path d="M24 12l-3 2h6z" fill="#f0d8e0" stroke="#1a1612" stroke-width="1"/><circle cx="24" cy="8" r="2" fill="#f0d8e0"/><path d="M13 30h22" stroke="#e0b03a" stroke-width="1.5"/>`,
    rolo_fita:`<circle cx="24" cy="24" r="10" fill="#a8a8a0" ${K}/><circle cx="24" cy="24" r="7" fill="#8a8a84"/><circle cx="24" cy="24" r="6" fill="#d8c08a" stroke="#1a1612" stroke-width="1.5"/><path d="M33 28l8 6-3 3-7-6" fill="#a8a8a0" stroke="#1a1612" stroke-width="1.5"/>`
  }[it&&it.id]; if(g) return S0+g+E; return ic.apply(this,arguments); }; }
