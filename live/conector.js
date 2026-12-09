/* Dead Bunker · conector da live do TikTok
   Lê a live (presentes, curtidas, seguidas, compartilhamentos e, se ligado, comandos do chat) com a biblioteca não oficial
   tiktok-live-connector e manda cada coisa como AÇÃO para o jogo por WebSocket (ws://127.0.0.1:21213/jogo).
   O painel em http://127.0.0.1:21213 mostra o estado, conecta na live, edita a tabela presente → ação e simula presentes.
   Tudo fica só na sua máquina (escuta apenas em 127.0.0.1). */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const CFG_FILE = path.join(DIR, 'config.json');
const CFG_PADRAO = path.join(DIR, 'config.padrao.json');
const HOST = '127.0.0.1';

/* ---------------- configuração ---------------- */
function lerConfig() {
  if (!fs.existsSync(CFG_FILE)) fs.copyFileSync(CFG_PADRAO, CFG_FILE);
  return JSON.parse(fs.readFileSync(CFG_FILE, 'utf8'));
}
let cfg;
try { cfg = lerConfig(); } catch (e) { console.error('config.json com erro:', e.message, '\nUsando a configuração padrão.'); cfg = JSON.parse(fs.readFileSync(CFG_PADRAO, 'utf8')); }
const PORTA = Number(process.env.PORTA || cfg.porta || 21213);
function validarConfig(c) {
  if (!c || typeof c !== 'object') throw new Error('não é um objeto');
  if (!Array.isArray(c.presentes)) throw new Error('"presentes" tem que ser uma lista');
  if (!Array.isArray(c.por_valor)) throw new Error('"por_valor" tem que ser uma lista');
  const conf = (acoes, onde) => { if (!Array.isArray(acoes)) throw new Error(`${onde}: "acoes" tem que ser uma lista`);
    for (const a of acoes) { if (!a || typeof a.acao !== 'string') throw new Error(`${onde}: cada ação precisa de "acao"`);
      if (acoesJogo.size && !acoesJogo.has(a.acao)) throw new Error(`${onde}: ação "${a.acao}" não existe no jogo`); } };
  c.presentes.forEach((p, i) => { if (!Array.isArray(p.nomes) || !p.nomes.length) throw new Error(`presente ${i + 1}: falta "nomes"`); conf(p.acoes, 'presente ' + p.nomes[0]); });
  c.por_valor.forEach(v => conf(v.acoes, 'por_valor ' + v.min));
  for (const k of ['curtidas', 'seguir', 'compartilhar']) if (c[k]) conf(c[k].acoes, k);
  if (c.chat && c.chat.comandos) for (const [k, v] of Object.entries(c.chat.comandos)) conf(v, 'chat ' + k);
}

/* ---------------- estado e log ---------------- */
const estado = { conectado: false, conectando: false, usuario: '', erro: '', sala: '', curtidas: 0, inicio: Date.now() };
const log = [];
let seq = 0;
const acoesJogo = new Map(); /* o jogo manda a lista de ações quando conecta */
function registrar(tipo, txt, extra) {
  const e = { t: Date.now(), tipo, txt, ...(extra || {}) }; log.push(e); while (log.length > 200) log.shift();
  const hora = new Date(e.t).toLocaleTimeString('pt-BR'); console.log(`[${hora}] ${txt}`);
  enviarPaineis({ t: 'log', e });
}

/* ---------------- WebSocket: jogo e painéis ---------------- */
const jogos = new Set(), paineis = new Set();
function enviar(ws, o) { try { if (ws.readyState === 1) ws.send(JSON.stringify(o)); } catch { } }
function enviarJogos(o) { for (const ws of jogos) enviar(ws, o); return jogos.size; }
function enviarPaineis(o) { for (const ws of paineis) enviar(ws, o); }
function estadoPublico() { return { t: 'estado', ...estado, jogos: jogos.size, acoes: [...acoesJogo.values()] }; }
function avisarEstado() { const e = estadoPublico(); enviarJogos({ t: 'estado', conectado: e.conectado, usuario: e.usuario, erro: e.erro }); enviarPaineis(e); }

/* manda uma lista de ações (de um presente, curtida etc.) para o jogo */
function dispararAcoes(acoes, origem) {
  const { quem, foto, presente, qtd = 1, diamantes = 0, como, multiplica } = origem;
  const big = diamantes >= (cfg.grande_a_partir_de || 100);
  acoes.forEach((a, i) => {
    const n = a.n != null ? (multiplica ? a.n * qtd : a.n) : undefined;
    /* o top 3 soma os diamantes uma vez só (na primeira ação do presente) */
    const o = { t: 'acao', id: ++seq, acao: a.acao, n, quem, foto, presente, qtd, diamantes: i === 0 ? diamantes : 0, como, big: big && i === acoes.length - 1 };
    const n2 = enviarJogos(o);
    registrar('acao', `→ ${a.acao}${n != null ? ' ' + n : ''} (${quem || '?'}${presente ? ', ' + presente + (qtd > 1 ? ' x' + qtd : '') : como ? ', ' + como : ''})${n2 ? '' : ' · JOGO NÃO CONECTADO'}`, { acao: a.acao });
  });
}
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
function regraDoPresente(nome, id, diamantesUnid, qtd) {
  const k = norm(nome);
  const r = cfg.presentes.find(p => p.nomes.some(n => norm(n) === k || String(n) === String(id)));
  if (r) return r;
  /* presente fora da tabela: escolhe pelo valor total em diamantes */
  const total = (diamantesUnid || 1) * qtd;
  let melhor = null; for (const v of cfg.por_valor) if (total >= v.min && (!melhor || v.min > melhor.min)) melhor = v;
  return melhor && { ...melhor, multiplica: melhor.multiplica && melhor.min <= 1 ? true : false, porValor: true };
}
function presente({ quem, foto, nome, id, diamantes, qtd }) {
  qtd = Math.max(1, qtd | 0);
  const r = regraDoPresente(nome, id, diamantes, qtd);
  const total = (diamantes || 0) * qtd;
  registrar('presente', `🎁 ${quem} mandou ${nome || 'presente ' + id}${qtd > 1 ? ' x' + qtd : ''} (${total} 💎)${r ? '' : ' · sem regra'}`);
  if (!r) return;
  /* multiplica: n de cada ação vezes a quantidade. Sem multiplicar, um combo grande repete a ação (até 5 vezes) */
  if (r.multiplica) dispararAcoes(r.acoes, { quem, foto, presente: nome, qtd, diamantes: total, multiplica: true });
  else { const vezes = r.porValor ? 1 : Math.min(qtd, 5); for (let i = 0; i < vezes; i++) dispararAcoes(r.acoes, { quem, foto, presente: nome, qtd: i === 0 ? qtd : 1, diamantes: i === 0 ? total : 0 }); }
}
function curtidas(quem, foto, n) {
  const C = cfg.curtidas; if (!C || !C.a_cada) return;
  const antes = Math.floor(estado.curtidas / C.a_cada); estado.curtidas += n; const depois = Math.floor(estado.curtidas / C.a_cada);
  for (let i = antes; i < depois; i++) dispararAcoes(C.acoes, { quem, foto, como: `${(i + 1) * C.a_cada} curtidas` });
}
const esperaChat = new Map(); let esperaGeral = 0;
function chat(quem, foto, texto) {
  const C = cfg.chat; if (!C || !C.ligado || !C.comandos) return;
  const cmd = String(texto || '').trim().toLowerCase().split(/\s+/)[0]; const acoes = C.comandos[cmd]; if (!acoes) return;
  const agora = Date.now(), ult = esperaChat.get(quem) || 0;
  if (agora - ult < (C.espera_por_pessoa_s || 60) * 1000 || agora < esperaGeral) return;
  esperaChat.set(quem, agora); esperaGeral = agora + (C.espera_geral_s || 8) * 1000;
  dispararAcoes(acoes, { quem, foto, como: 'digitou ' + cmd });
}

/* ---------------- TikTok ---------------- */
let lib = null, conexao = null, tentarDeNovo = null, desejado = '';
async function carregarLib() {
  if (lib) return lib;
  try { lib = await import('tiktok-live-connector'); return lib; }
  catch (e) { throw new Error('biblioteca tiktok-live-connector não instalada (rode npm install na pasta live)'); }
}
const fotoDe = u => { try { const L = u?.profilePicture?.url || u?.profilePicture?.urls || u?.avatarThumb?.urlList || []; const s = Array.isArray(L) ? L[0] : L; return /^https:\/\//.test(s) ? s : ''; } catch { return ''; } };
const nomeDe = u => String(u?.nickname || u?.uniqueId || 'Alguém').slice(0, 40);
async function conectar(usuario) {
  usuario = String(usuario || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?tiktok\.com\/@/, '').replace(/\/.*$/, '');
  if (!usuario) throw new Error('informe o seu @ do TikTok');
  desejado = usuario; clearTimeout(tentarDeNovo);
  await desconectar(true);
  const { TikTokLiveConnection, WebcastEvent, ControlEvent } = await carregarLib();
  estado.usuario = usuario; estado.conectando = true; estado.erro = ''; avisarEstado();
  const c = new TikTokLiveConnection(usuario, { processInitialData: false, enableExtendedGiftInfo: true });
  conexao = c;
  c.on(WebcastEvent.GIFT, d => {
    const g = d.giftDetails || {}; const ext = d.extendedGiftInfo || {};
    /* presente em sequência (giftType 1): só conta quando a sequência acaba */
    if ((g.giftType ?? ext.type) === 1 && !d.repeatEnd) return;
    presente({ quem: nomeDe(d.user), foto: fotoDe(d.user), nome: g.giftName || ext.name || '', id: d.giftId, diamantes: g.diamondCount ?? ext.diamond_count ?? 0, qtd: d.repeatCount || 1 });
  });
  c.on(WebcastEvent.LIKE, d => curtidas(nomeDe(d.user), fotoDe(d.user), d.likeCount || 1));
  c.on(WebcastEvent.FOLLOW, d => { registrar('social', `➕ ${nomeDe(d.user)} seguiu`); if (cfg.seguir) dispararAcoes(cfg.seguir.acoes, { quem: nomeDe(d.user), foto: fotoDe(d.user), como: 'seguiu' }); });
  c.on(WebcastEvent.SHARE, d => { registrar('social', `↗ ${nomeDe(d.user)} compartilhou`); if (cfg.compartilhar) dispararAcoes(cfg.compartilhar.acoes, { quem: nomeDe(d.user), foto: fotoDe(d.user), como: 'compartilhou' }); });
  c.on(WebcastEvent.CHAT, d => chat(nomeDe(d.user), fotoDe(d.user), d.comment));
  c.on(WebcastEvent.STREAM_END, () => { registrar('erro', 'A live terminou.'); estado.conectado = false; avisarEstado(); agendar(60); });
  c.on(ControlEvent.DISCONNECTED, () => { if (conexao !== c) return; estado.conectado = false; avisarEstado(); registrar('erro', 'Desconectou da live. Tentando de novo em 15 s.'); agendar(15); });
  c.on(ControlEvent.ERROR, e => { console.warn('erro da biblioteca:', e?.message || e); });
  try {
    const st = await c.connect();
    if (conexao !== c) return;
    estado.conectado = true; estado.conectando = false; estado.sala = String(st.roomId || ''); estado.curtidas = 0;
    registrar('ok', `✅ Conectado na live de @${usuario}`); avisarEstado();
  } catch (e) {
    if (conexao !== c) return;
    estado.conectado = false; estado.conectando = false;
    const off = /offline|not.*live|UserOffline|Room ID/i.test(String(e?.name) + String(e?.message));
    estado.erro = off ? 'não achei sua live: você está ao vivo e o @ está certo? (tentando a cada 30 s)' : String(e?.message || e).slice(0, 200);
    registrar('erro', '❌ Não conectou: ' + estado.erro); avisarEstado(); agendar(off ? 30 : 20);
  }
}
function agendar(s) { clearTimeout(tentarDeNovo); if (!desejado) return; tentarDeNovo = setTimeout(() => conectar(desejado).catch(e => registrar('erro', e.message)), s * 1000); }
async function desconectar(interno) {
  if (!interno) { desejado = ''; clearTimeout(tentarDeNovo); }
  const c = conexao; conexao = null; estado.conectado = false; estado.conectando = false;
  if (c) try { await c.disconnect(); } catch { }
  if (!interno) { estado.erro = ''; avisarEstado(); registrar('ok', 'Desconectado da live.'); }
}

/* ---------------- HTTP: painel e API ---------------- */
function corpo(req) { return new Promise((ok, err) => { let s = ''; req.on('data', d => { s += d; if (s.length > 2e5) req.destroy(); }); req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { err(new Error('JSON inválido')); } }); }); }
function json(res, code, o) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); }
const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}`);
  /* só aceita pedidos vindos do próprio painel (protege de sites abertos no navegador mandando ações) */
  if (req.method === 'POST') { const o = req.headers.origin; if (o && o !== `http://${HOST}:${PORTA}` && o !== `http://localhost:${PORTA}`) return json(res, 403, { erro: 'origem não permitida' }); }
  try {
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/painel')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(fs.readFileSync(path.join(DIR, 'painel.html')));
    }
    if (req.method === 'GET' && url.pathname === '/api/estado') return json(res, 200, { ...estadoPublico(), log, config: cfg });
    if (req.method === 'POST' && url.pathname === '/api/conectar') { const b = await corpo(req); if (b.usuario) { cfg.usuario = String(b.usuario).replace(/^@/, ''); salvar(); } conectar(b.usuario || cfg.usuario).catch(e => { estado.erro = e.message; avisarEstado(); registrar('erro', e.message); }); return json(res, 200, { ok: true }); }
    if (req.method === 'POST' && url.pathname === '/api/desconectar') { await desconectar(); return json(res, 200, { ok: true }); }
    if (req.method === 'POST' && url.pathname === '/api/config') { const b = await corpo(req); validarConfig(b); cfg = b; salvar(); registrar('ok', 'Tabela salva.'); return json(res, 200, { ok: true }); }
    if (req.method === 'POST' && url.pathname === '/api/config/padrao') { cfg = { ...JSON.parse(fs.readFileSync(CFG_PADRAO, 'utf8')), usuario: cfg.usuario }; salvar(); registrar('ok', 'Tabela voltou ao padrão.'); return json(res, 200, { ok: true, config: cfg }); }
    if (req.method === 'POST' && url.pathname === '/api/simular') {
      const b = await corpo(req); const quem = String(b.quem || 'Teste').slice(0, 40);
      if (b.tipo === 'presente') presente({ quem, nome: b.nome, id: b.id, diamantes: +b.diamantes || 0, qtd: +b.qtd || 1 });
      else if (b.tipo === 'curtidas') curtidas(quem, '', +b.n || cfg.curtidas?.a_cada || 500);
      else if (b.tipo === 'seguir' && cfg.seguir) dispararAcoes(cfg.seguir.acoes, { quem, como: 'seguiu' });
      else if (b.tipo === 'compartilhar' && cfg.compartilhar) dispararAcoes(cfg.compartilhar.acoes, { quem, como: 'compartilhou' });
      else if (b.tipo === 'chat') { const C = cfg.chat; const a = C?.comandos?.[String(b.texto || '').trim().toLowerCase()]; if (a) dispararAcoes(a, { quem, como: 'digitou ' + b.texto }); }
      else if (b.tipo === 'acao') dispararAcoes([{ acao: String(b.acao), n: b.n != null && b.n !== '' ? +b.n : undefined }], { quem, como: 'testou' });
      else return json(res, 400, { erro: 'tipo desconhecido' });
      return json(res, 200, { ok: true, jogos: jogos.size });
    }
    if (req.method === 'POST' && url.pathname === '/api/zerar_top') { enviarJogos({ t: 'zerar_top' }); return json(res, 200, { ok: true }); }
    json(res, 404, { erro: 'não encontrado' });
  } catch (e) { json(res, 400, { erro: e.message }); }
});
function salvar() { fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2)); }

const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
servidor.on('upgrade', (req, sock, head) => {
  const p = new URL(req.url, `http://${HOST}`).pathname;
  if (p !== '/jogo' && p !== '/painel') return sock.destroy();
  wss.handleUpgrade(req, sock, head, ws => {
    if (p === '/painel') { paineis.add(ws); enviar(ws, estadoPublico()); ws.on('close', () => paineis.delete(ws)); return; }
    jogos.add(ws); registrar('ok', '🎮 Jogo conectado ao conector.'); avisarEstado();
    enviar(ws, { t: 'estado', conectado: estado.conectado, usuario: estado.usuario, erro: estado.erro });
    ws.on('message', m => { let o; try { o = JSON.parse(m); } catch { return; }
      if (o.t === 'ola' && Array.isArray(o.acoes)) { acoesJogo.clear(); for (const a of o.acoes) if (a && a.k) acoesJogo.set(a.k, a); avisarEstado(); }
      else if (o.t === 'feito') enviarPaineis({ t: 'feito', ...o }); });
    ws.on('close', () => { jogos.delete(ws); registrar('erro', '🎮 Jogo desconectou do conector.'); avisarEstado(); });
  });
});
servidor.on('error', e => { if (e.code === 'EADDRINUSE') { console.error(`A porta ${PORTA} já está em uso. O conector já está aberto em outra janela?`); process.exit(1); } throw e; });
servidor.listen(PORTA, HOST, () => {
  console.log(`\n  Dead Bunker · conector da live\n  Painel: http://${HOST}:${PORTA}\n  Abra a Sobrevivência no launcher (ou no navegador): o jogo se conecta sozinho.\n`);
  if (cfg.usuario && !process.env.SEM_AUTO) conectar(cfg.usuario).catch(e => registrar('erro', e.message));
});
