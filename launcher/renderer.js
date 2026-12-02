'use strict';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const L = window.launcher;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- preferências do launcher (sons, ambiente, porta) ---------- */
const CFG = { sfx: true, amb: false, door: true };
try { Object.assign(CFG, JSON.parse(localStorage.getItem('db_launcher') || '{}')); } catch (e) {}
function saveCfgLocal() { try { localStorage.setItem('db_launcher', JSON.stringify(CFG)); } catch (e) {} }

/* ---------- sons sintetizados (nada de arquivo: tudo pelo WebAudio) ---------- */
const AU = { ctx: null, out: null, nb: null, amb: null, lastHover: 0 };
function ac() {
  if (!AU.ctx) { try { AU.ctx = new AudioContext(); AU.out = AU.ctx.createGain(); AU.out.gain.value = 0.55; AU.out.connect(AU.ctx.destination); } catch (e) { return null; } }
  if (AU.ctx.state === 'suspended') AU.ctx.resume().catch(() => {});
  return AU.ctx;
}
function noiseSrc(c) {
  if (!AU.nb) { AU.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = AU.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(); s.buffer = AU.nb; s.loop = true; return s;
}
function env(c, g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function burst(c, t, type, f, q, peak, a, d, out) { const n = noiseSrc(c), fl = c.createBiquadFilter(), g = c.createGain(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; n.connect(fl); fl.connect(g); g.connect(out || AU.out); env(c, g, t, a, peak, d); n.start(t, Math.random()); n.stop(t + a + d + 0.05); return fl; }
function tone(c, t, type, f0, f1, peak, a, d) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + a + d); o.connect(g); g.connect(AU.out); env(c, g, t, a, peak, d); o.start(t); o.stop(t + a + d + 0.05); }
function sfx(kind) {
  if (!CFG.sfx) return; const c = ac(); if (!c) return; const t = c.currentTime;
  if (kind === 'hover') { const now = performance.now(); if (now - AU.lastHover < 45) return; AU.lastHover = now; burst(c, t, 'bandpass', 3200, 2, 0.035, 0.002, 0.025); }
  else if (kind === 'click') { burst(c, t, 'bandpass', 1300, 1.2, 0.16, 0.002, 0.06); tone(c, t, 'sine', 180, 90, 0.18, 0.003, 0.12); }
  else if (kind === 'clank') { tone(c, t, 'triangle', 92, 70, 0.32, 0.004, 0.7); tone(c, t, 'sine', 233, 180, 0.16, 0.004, 0.45); tone(c, t, 'square', 610, 560, 0.025, 0.002, 0.25); burst(c, t, 'lowpass', 900, 0.8, 0.3, 0.003, 0.28); }
  else if (kind === 'rumble') { const f = burst(c, t, 'lowpass', 140, 1, 0.45, 0.15, 1.1); f.frequency.linearRampToValueAtTime(420, t + 1); tone(c, t, 'sawtooth', 48, 40, 0.05, 0.2, 1); }
  else if (kind === 'static') { const f = burst(c, t, 'bandpass', 1700 + Math.random() * 900, 0.6, 0.08, 0.01, 0.22); f.frequency.linearRampToValueAtTime(900 + Math.random() * 2400, t + 0.2); }
  else if (kind === 'tune') { tone(c, t, 'sine', 1040, 1040, 0.05, 0.005, 0.09); tone(c, t + 0.08, 'sine', 1560, 1560, 0.04, 0.005, 0.12); }
  else if (kind === 'reveal') { tone(c, t, 'triangle', 520, 780, 0.06, 0.005, 0.18); }
}
/* vento com rajadas e gemidos ao longe */
function ambient(on) {
  const c = ac(); if (!c) return;
  if (!on) { if (AU.amb) { const a = AU.amb; a.g.gain.setTargetAtTime(0.0001, c.currentTime, 0.4); clearTimeout(a.tm); setTimeout(() => { try { a.n.stop(); a.lfo.stop(); } catch (e) {} }, 1600); AU.amb = null; } return; }
  if (AU.amb) return;
  const n = noiseSrc(c), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
  f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 2.4; lfo.frequency.value = 0.09; lg.gain.value = 260; lfo.connect(lg); lg.connect(f.frequency);
  n.connect(f); f.connect(g); g.connect(AU.out); g.gain.value = 0.0001; g.gain.setTargetAtTime(0.09, c.currentTime, 1.2); n.start(); lfo.start();
  const a = { n, g, lfo, tm: 0 }; AU.amb = a;
  (function groan() {
    a.tm = setTimeout(() => { if (AU.amb !== a) return; const t = c.currentTime, o = c.createOscillator(), bp = c.createBiquadFilter(), gg = c.createGain(), pan = c.createStereoPanner();
      o.type = 'sawtooth'; const f0 = 72 + Math.random() * 30; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 0.78, t + 1.9);
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(380, t); bp.frequency.linearRampToValueAtTime(260, t + 1.9); bp.Q.value = 5; pan.pan.value = Math.random() * 1.6 - 0.8;
      o.connect(bp); bp.connect(gg); gg.connect(pan); pan.connect(AU.out); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(0.06, t + 0.5); gg.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
      o.start(t); o.stop(t + 2.2); groan(); }, 7000 + Math.random() * 11000);
  })();
}
document.addEventListener('pointerover', (e) => { const b = e.target.closest('button,.shot,.mp,.note'); if (b && !b.contains(e.relatedTarget)) sfx('hover'); });
document.addEventListener('click', (e) => { if (e.target.closest('button,.shot,.mp,.note')) sfx('click'); }, true);
function paintSnd() { $('#snd').classList.toggle('off', !CFG.sfx); $('#snd-w').style.display = CFG.sfx ? '' : 'none'; }
$('#snd').addEventListener('click', () => { CFG.sfx = !CFG.sfx; if (!CFG.sfx && CFG.amb) { CFG.amb = false; ambient(false); } saveCfgLocal(); paintSnd(); paintSw(); });
paintSnd();

/* ---------- porta do bunker ---------- */
const door = $('#door');
function doorOpen() { if (door.classList.contains('open')) return; door.classList.add('spin'); sfx('clank'); setTimeout(() => { door.classList.add('open'); sfx('rumble'); }, 850); setTimeout(() => door.classList.add('gone'), 2000); }
if (CFG.door && !reduce) { setTimeout(doorOpen, 350); door.addEventListener('click', () => { door.classList.add('spin', 'open'); setTimeout(() => door.classList.add('gone'), 1100); }); }
else door.classList.add('spin', 'open', 'gone');
function doorClose(then) {
  if (!CFG.door || reduce) { then(); return; }
  door.classList.remove('gone', 'spin'); door.querySelector('.stencil small').textContent = 'FECHANDO A PORTA';
  void door.offsetWidth; door.classList.remove('open'); sfx('rumble');
  setTimeout(() => { sfx('clank'); then(); }, 1100);
  setTimeout(() => { door.querySelector('.stencil small').textContent = 'ABRINDO A PORTA'; door.classList.add('open'); setTimeout(() => door.classList.add('gone'), 1100); }, 3800);
}

/* ---------- janela sem moldura ---------- */
for (const b of $$('[data-w]')) b.addEventListener('click', () => L.win(b.dataset.w));

/* ---------- carrossel do topo ---------- */
const SLIDES = [
  { tag: 'MODO NOVO', g: 1, title: 'Sobrevivência', img: 'img/sv/tps.jpg', text: 'Uma cidade inteira, só o Sargento Moreira e nenhuma segunda chance. Revire as casas, fabrique o que precisar e levante a base antes de escurecer.' },
  { tag: 'SOBREVIVÊNCIA', g: 1, title: 'Carros de verdade', img: 'img/sv/carro.jpg', text: 'Gasolina, bateria, motor e óleo no capô. Faça ligação direta, desarme o alarme e atropele quem estiver no caminho.' },
  { tag: 'SOBREVIVÊNCIA', g: 1, title: 'A noite chega', img: 'img/sv/crepusculo.jpg', text: 'Uma hora passa em 80 segundos. Quase todos os postes apagados — e a cada campanha os mortos agem de um jeito diferente.' },
  { tag: 'TEMPORADA 1', title: 'Cinzas', text: 'O passe de temporada chegou: 50 níveis de recompensas, a camuflagem Cinzas e o título Cinzento. Chegue ao nível 100 e prestigie.' },
  { tag: 'CERCO', title: 'Chame o esquadrão', text: 'O modo de rodadas continua: até 4 sobreviventes por sala, código para chamar os amigos ou sala pública.' },
  { tag: '2087', title: 'Laboratório de testes', text: 'Junte as peças da máquina do tempo no Hospício Vale Negro e veja o que fizeram com ele no futuro.' }
];
const bgv = $('#bgv'), dots = $('#dots'), slBox = $('#slides');
let cur = -1, timer = 0;
SLIDES.forEach((s, i) => {
  const b = document.createElement('button'); b.innerHTML = '<i></i>'; b.addEventListener('click', () => show(i)); dots.appendChild(b);
  const d = document.createElement('div'); d.className = 'sl'; if (s.img) d.innerHTML = `<i style="background-image:url(${s.img})"></i>`; slBox.appendChild(d);
});
function show(i) {
  cur = (i + SLIDES.length) % SLIDES.length; const s = SLIDES[cur];
  [...dots.children].forEach((d, k) => { d.classList.remove('on'); if (k === cur) { void d.offsetWidth; d.classList.add('on'); } });
  [...slBox.children].forEach((d, k) => d.classList.toggle('on', k === cur && !!SLIDES[k].img));
  const tg = $('#s-tag'); tg.textContent = s.tag; tg.classList.toggle('g', !!s.g); $('#s-title').textContent = s.title; $('#s-text').textContent = s.text;
  clearTimeout(timer); timer = setTimeout(() => show(cur + 1), 8000);
}
show(0);
bgv.play().catch(() => {});
/* a imagem acompanha o mouse de leve e a lanterna segue o cursor */
$('.hero').addEventListener('mousemove', (e) => {
  const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5, tf = `translate(${-x * 18}px,${-y * 12}px)`;
  bgv.style.transform = tf; for (const d of slBox.children) d.style.transform = tf;
  const t = $('#torch'); t.style.setProperty('--mx', (e.clientX - r.left) + 'px'); t.style.setProperty('--my', (e.clientY - r.top) + 'px');
});
$('#tape').addEventListener('click', () => go('surv'));

/* ---------- brasas e cinzas subindo ---------- */
const cv = $('#fx'), cx = cv.getContext('2d'); let W = 0, H = 0; const P = [];
function rs() { W = cv.width = cv.clientWidth; H = cv.height = cv.clientHeight; }
addEventListener('resize', rs); rs();
function spawn(any) { return { x: Math.random() * W, y: any ? Math.random() * H : H + 10, r: Math.random() * 2.2 + 0.4, vy: Math.random() * 28 + 10, vx: Math.random() * 12 - 6, a: Math.random() * 0.7 + 0.2, ember: Math.random() < 0.45, t: Math.random() * 6 }; }
for (let i = 0; i < 70; i++) P.push(spawn(true));
let last = performance.now(), mouseX = -999, mouseY = -999;
$('.hero').addEventListener('mousemove', (e) => { const r = cv.getBoundingClientRect(); mouseX = e.clientX - r.left; mouseY = e.clientY - r.top; });
$('.hero').addEventListener('mouseleave', () => { mouseX = mouseY = -999; });
(function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!reduce && $('#main').scrollTop < H) {
    cx.clearRect(0, 0, W, H);
    for (let i = 0; i < P.length; i++) { const p = P[i]; p.t += dt; p.y -= p.vy * dt; p.x += (p.vx + Math.sin(p.t * 1.3) * 10) * dt;
      const dx = p.x - mouseX, dy = p.y - mouseY, d2 = dx * dx + dy * dy; if (d2 < 9000) { const k = (1 - d2 / 9000) * 90 * dt; p.x += dx / Math.sqrt(d2 + 1) * k; p.y += dy / Math.sqrt(d2 + 1) * k; }
      if (p.y < -10) P[i] = spawn(false);
      const fl = p.ember ? 0.6 + Math.sin(p.t * 9) * 0.4 : 1;
      cx.fillStyle = p.ember ? `rgba(255,${110 + (p.r * 30 | 0)},40,${p.a * fl})` : `rgba(190,180,170,${p.a * 0.5})`;
      cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill(); }
  }
  requestAnimationFrame(loop);
})(last);

/* ---------- atualização e botão JOGAR ---------- */
const play = $('#play'), playT = $('#play-t'), playF = $('#play-f');
const txt = $('#txt'), bar = $('#bar'), fill = $('#fill'), pct = $('#pct'), retry = $('#retry'), stat = $('#stat');
L.onStatus(({ text, percent, error, ready, version }) => {
  txt.textContent = text; stat.classList.toggle('err', !!error); retry.hidden = !error;
  if (percent === null || percent === undefined) { bar.classList.add('ind'); fill.style.width = ''; pct.textContent = ''; }
  else { bar.classList.remove('ind'); fill.style.width = percent + '%'; pct.textContent = ready ? '' : percent + '%'; }
  if (ready) { play.disabled = false; play.classList.add('ready'); playT.textContent = 'Jogar'; playF.style.width = '0'; bar.style.visibility = 'hidden'; $('.stat .gen').textContent = 'PRONTO'; if (version) $('#v-game').textContent = 'jogo ' + version; }
  else if (error) { play.disabled = true; playT.textContent = 'Erro'; }
  else { play.disabled = true; play.classList.remove('ready'); playT.textContent = percent != null && percent < 100 ? `Atualizando ${percent}%` : 'Verificando…'; playF.style.width = (percent || 0) + '%'; }
});
let opening = false;
play.addEventListener('click', () => {
  if (play.disabled || opening) return; opening = true; playT.textContent = 'Abrindo…';
  doorClose(() => L.play());
  setTimeout(() => { playT.textContent = 'Jogar'; opening = false; }, 4200);
});
retry.addEventListener('click', () => { retry.hidden = true; L.retry(); });
$('#site').addEventListener('click', () => L.site());
$('#gosurv').addEventListener('click', () => go('surv'));
for (const n of $$('.note')) n.addEventListener('click', () => { go('top'); show(+n.dataset.s); });
for (const n of $$('.mp')) n.addEventListener('click', () => { go('top'); show(+n.dataset.s); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('#viewer').hidden = true; $('#cfg').hidden = true; return; }
  if (!$('#viewer').hidden) { if (e.key === 'ArrowRight') viewStep(1); if (e.key === 'ArrowLeft') viewStep(-1); return; }
  if (e.key === 'Enter' && !play.disabled && $('#cfg').hidden) play.click();
});

/* ---------- trilho de navegação ---------- */
function go(k) {
  if (k === 'site') { L.site(); return; }
  if (k === 'cfg') { openCfg(); return; }
  const el = document.getElementById(k); if (el) $('#main').scrollTo({ top: k === 'top' ? 0 : el.offsetTop - 10, behavior: 'smooth' });
  for (const b of $$('.rail .nv')) b.classList.toggle('on', b.dataset.go === k);
}
for (const b of $$('.rail .nv')) b.addEventListener('click', () => go(b.dataset.go));
/* marca no trilho a seção que está na tela */
$('#main').addEventListener('scroll', () => {
  const m = $('#main'), y = m.scrollTop + m.clientHeight * 0.35; let on = 'top';
  for (const k of ['surv', 'notes', 'maps']) { const el = document.getElementById(k); if (el.offsetTop <= y) on = k; }
  for (const b of $$('.rail .nv')) if (['top', 'surv', 'notes', 'maps'].includes(b.dataset.go)) b.classList.toggle('on', b.dataset.go === on);
}, { passive: true });

/* ---------- mapa de papel: a cidade de verdade do jogo, com névoa ---------- */
(function () {
  const map = $('#svmap'), g = map.getContext('2d'), base = new Image(), fog = document.createElement('canvas'), fg = fog.getContext('2d'), WM = 768, R = 66; fog.width = fog.height = WM;
  const LOC = { comando: ['Exército', '#5f7a3a', 'EX', 'base do Sargento Valdir: caixas militares e o rádio do exército'], arsenal: ['Arsenal', '#4a5a2a', 'AR', 'armas e munição do exército, se ainda sobrou alguma'], delegacia: ['Delegacia', '#2f5fa8', 'DP', 'recepção, escritório e celas; o arsenal da polícia fica lá dentro'], bombeiros: ['Bombeiros', '#c8452e', 'BM', 'caminhão na garagem, dormitório e ferramentas pesadas'], hospital: ['Hospital', '#c8241b', 'H', 'enfermarias e remédio; a Doutora Inês chama você para lá'], mercado: ['Mercado', '#c8901a', 'M', 'comida em lata e água; todo mundo pensa nele primeiro'], farmacia: ['Farmácia', '#2f9a5a', '+', 'bandagem, remédio e antibiótico para a mordida'], armas: ['Armas & Caça', '#7a4a2a', 'AC', 'vitrines e painéis de armas de caça e munição'], igreja: ['Igreja', '#7a5ac8', '†', 'nave, sacristia e o rádio da Celeste'], escola: ['Escola', '#3a8ab0', 'E', 'salas, refeitório e mochilas esquecidas'], posto: ['Posto', '#e07a2a', 'P', 'gasolina para o carro e a conveniência'], oficina: ['Oficina', '#666', 'O', 'ferramentas, peças e bateria de carro'], bar: ['Bar', '#9a3a5a', 'B', 'bebida, petisco e cadeira para virar lenha'] };
  const BLD = [['comando', 326, 109], ['arsenal', 346, 109.5], ['delegacia', 191.5, 173], ['bombeiros', 192, 211], ['hospital', 158, 180], ['mercado', 158, 219], ['farmacia', 229.5, 173.5], ['armas', 229, 212], ['igreja', 158, 135.5], ['escola', 192, 141], ['posto', 35, 209], ['oficina', 37, 229], ['bar', 114.5, 171.5], ['bar', 128.5, 248.5], ['bar', 164.5, 248.5]];
  let found = [], flash = [], lastP = null;
  function paper() {
    fg.globalCompositeOperation = 'source-over'; fg.fillStyle = '#dccfae'; fg.fillRect(0, 0, WM, WM);
    for (let i = 0; i < 2600; i++) { fg.fillStyle = `rgba(110,80,40,${Math.random() * 0.08})`; fg.fillRect(Math.random() * WM, Math.random() * WM, 1 + Math.random() * 2, 1 + Math.random() * 2); }
    fg.strokeStyle = 'rgba(110,80,40,.13)'; fg.lineWidth = 1; for (let x = 0; x <= WM; x += 64) { fg.beginPath(); fg.moveTo(x, 0); fg.lineTo(x, WM); fg.stroke(); fg.beginPath(); fg.moveTo(0, x); fg.lineTo(WM, x); fg.stroke(); }
    fg.font = '700 26px Georgia,serif'; fg.textAlign = 'center'; fg.textBaseline = 'middle';
    for (const b of BLD) { const x = b[1] * 2, y = b[2] * 2; fg.setLineDash([5, 5]); fg.strokeStyle = 'rgba(70,50,25,.55)'; fg.lineWidth = 2; fg.beginPath(); fg.arc(x, y, 18, 0, 6.283); fg.stroke(); fg.setLineDash([]); fg.fillStyle = 'rgba(70,50,25,.7)'; fg.fillText('?', x, y + 1); }
    fg.globalCompositeOperation = 'destination-out';
  }
  function count() { $('#svmapc').textContent = `${found.length} de ${BLD.length} lugares`; }
  function discover(i, quiet) { if (found.includes(i)) return; found.push(i); flash.push({ i, t: performance.now() }); const l = LOC[BLD[i][0]]; if (!quiet) { $('#svfound').innerHTML = `<b style="color:${l[1]}">● ${l[0]}</b> — ${l[3]}.`; sfx('reveal'); } count(); }
  function reveal(x, y) {
    const gr = fg.createRadialGradient(x, y, R * 0.35, x, y, R); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); fg.fillStyle = gr; fg.beginPath(); fg.arc(x, y, R, 0, 6.283); fg.fill();
    BLD.forEach((b, i) => { const dx = b[1] * 2 - x, dy = b[2] * 2 - y; if (dx * dx + dy * dy < R * R * 0.45) discover(i); });
  }
  const pt = (e) => { const r = map.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * WM, (e.clientY - r.top) / r.height * WM]; };
  map.addEventListener('pointermove', (e) => { const p = pt(e); if (lastP) { const dx = p[0] - lastP[0], dy = p[1] - lastP[1], n = Math.ceil(Math.hypot(dx, dy) / 14); for (let k = 1; k <= n; k++) reveal(lastP[0] + dx * k / n, lastP[1] + dy * k / n); } else reveal(p[0], p[1]); lastP = p; draw(); });
  map.addEventListener('pointerleave', () => { lastP = null; });
  $('#svmapall').addEventListener('click', () => { fg.globalCompositeOperation = 'destination-out'; fg.fillRect(0, 0, WM, WM); BLD.forEach((b, i) => discover(i, true)); $('#svfound').textContent = 'Cidade inteira revelada. No jogo, só andando.'; draw(); });
  $('#svmapnew').addEventListener('click', () => { found = []; paper(); count(); $('#svfound').textContent = 'Os pontos de interrogação são os prédios com placa. O mapa do jogo também só mostra onde você já passou.'; draw(); });
  function draw() {
    g.clearRect(0, 0, WM, WM); if (base.complete && base.naturalWidth) g.drawImage(base, 0, 0, WM, WM); g.drawImage(fog, 0, 0);
    const now = performance.now(); let live = false;
    for (const i of found) {
      const b = BLD[i], l = LOC[b[0]], x = b[1] * 2, y = b[2] * 2 - 28, f = flash.find((q) => q.i === i), k = f ? clamp((now - f.t) / 600, 0, 1) : 1;
      if (f && k < 1) { live = true; g.strokeStyle = l[1]; g.globalAlpha = 1 - k; g.lineWidth = 4; g.beginPath(); g.arc(x, y + 28, 16 + k * 48, 0, 6.283); g.stroke(); g.globalAlpha = 1; }
      const s = 0.6 + 0.4 * Math.min(1, k * 1.6); g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(1, 2, 16, 0, 6.283); g.fill(); g.fillStyle = l[1]; g.beginPath(); g.arc(0, 0, 16, 0, 6.283); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = '#fff'; g.font = `800 ${l[2].length > 1 ? 12 : 17}px Segoe UI,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l[2], 0, 1); g.restore();
    }
    flash = flash.filter((q) => now - q.t < 700); if (live) requestAnimationFrame(draw);
  }
  base.onload = draw; base.src = 'img/sv/cidade.png'; paper(); count(); draw();
})();

/* ---------- imagens da Sobrevivência + visualizador ---------- */
const SHOTS = [
  ['mochila', 'Mochila e roda de atalhos', 'arrastar, peso, Shift+clique, Q'],
  ['fabricar', 'Fabricação', 'bancada, fila e receitas rastreadas'],
  ['habilidades', '36 habilidades', 'Condicionamento · Mobilidade · Sobrevivência'],
  ['carro', 'Carros com física', 'capô, porta-malas, alarme, ligação direta'],
  ['mapa', 'Mapa de papel', 'só mostra onde você já passou'],
  ['tps', 'Terceira pessoa', 'tecla O · mira por cima do ombro'],
  ['mercado_dentro', 'Dentro do mercado', 'gôndolas, carrinhos e estoque'],
  ['delegacia', 'Delegacia', 'recepção, escritório e celas'],
  ['igreja', 'Fim de tarde', 'a Celeste chama pelo rádio da igreja'],
  ['crepusculo', 'Anoitecer', 'hora de voltar para a base']
];
$('#shots').innerHTML = SHOTS.slice(0, 6).map((s, i) => `<div class="shot" data-i="${i}" style="--i:url(img/sv/${s[0]}.jpg)"><div class="tx"><b class="disp">${s[1]}</b><span>${s[2]}</span></div></div>`).join('');
let vi = 0;
function view(i) { vi = (i + SHOTS.length) % SHOTS.length; const s = SHOTS[vi]; $('#vimg').src = `img/sv/${s[0]}.jpg`; $('#vcap').textContent = `${s[1]} · ${s[2]}`; $('#viewer').hidden = false; }
function viewStep(d) { view(vi + d); }
for (const el of $$('.shot')) {
  el.addEventListener('click', () => view(+el.dataset.i));
  el.addEventListener('mousemove', (e) => { if (reduce) return; const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; el.style.transform = `perspective(600px) rotateX(${(0.5 - y) * 8}deg) rotateY(${(x - 0.5) * 10}deg) translateY(-3px)`; });
  el.addEventListener('mouseleave', () => { el.style.transform = ''; });
}
$('#vx').addEventListener('click', () => { $('#viewer').hidden = true; });
$('#vp').addEventListener('click', () => viewStep(-1)); $('#vn').addEventListener('click', () => viewStep(1));
$('#viewer').addEventListener('click', (e) => { if (e.target.id === 'viewer') $('#viewer').hidden = true; });

/* ---------- perfil dos zumbis por campanha (os mesmos do jogo) ---------- */
(function () {
  const PR = [
    ['Errantes', '…eles andam sem rumo pela cidade. De vez em quando passa um bando inteiro pela rua. Fiquem longe das avenidas…'],
    ['Ouvido fino', '…enxergam mal, mas escutam tudo. Um tiro e a quadra inteira vem ver. Se tiver uma besta, use a besta…'],
    ['Sonâmbulos', '…lentos e distraídos, quase dormindo em pé. Mas andam em bandos enormes e se amontoam em qualquer lugar…'],
    ['Enxame', '…quando um te vê, ele grita. E aí vêm todos. Nunca deixem um deles gritar…'],
    ['Arrombadores', '…porta trancada não segura eles. Barricada também não. Entram até pela janela. Não confiem em parede nenhuma…'],
    ['Noturnos', '…de dia ficam parados, meio mortos. Quando escurece, acordam e caçam. Achem um lugar seguro antes da noite…']];
  let cp = 0, busy = false, tt = 0;
  function put(i, typing) { $('#svpn').textContent = PR[i][0]; const t = `"${PR[i][1]}"`, el = $('#svrq'); clearInterval(tt); if (!typing || reduce) { el.textContent = t; return; } let n = 0; tt = setInterval(() => { n += 2; el.textContent = t.slice(0, n); if (n >= t.length) clearInterval(tt); }, 26); }
  put(0, false);
  $('#svroll').addEventListener('click', () => {
    if (busy) return; busy = true; let k = 0, nx; do nx = Math.floor(Math.random() * PR.length); while (nx === cp);
    const nm = $('#svpn'); nm.classList.add('spin'); $('#svrq').textContent = '··· chiado ···';
    (function spin() { nm.textContent = PR[(cp + k + 1) % PR.length][0]; $('#svseed').textContent = `CAMPANHA #${Math.floor(Math.random() * 65535).toString(16).toUpperCase().padStart(4, '0')} · ZUMBIS DESTA VEZ`; if (k % 2 === 0) sfx('static'); k++;
      if (k < 15) setTimeout(spin, 40 + k * k * 1.4); else { cp = nx; nm.classList.remove('spin'); put(cp, true); sfx('tune'); busy = false; } })();
  });
})();

/* ---------- rádio: gire o dial até achar uma estação ---------- */
(function () {
  const ST = [
    { p: 0.17, who: 'Celeste · rádio da igreja', m: ['Se alguém está ouvindo… a igreja ainda está de pé. Vá até lá e me diga se dá para usar como abrigo.', 'Tem gente aqui comigo e a comida acabou. Qualquer lata serve: feijão, sardinha, ração.', 'Preciso saber o que sobrou nas casas. Revire armários, gavetas, geladeiras. Tudo.', 'As noites estão frias e a fogueira não pode apagar. Derrube umas árvores e me traga tábuas.', 'Dizem que o mercado ainda tem água. Vá lá e traga o que conseguir.'] },
    { p: 0.52, who: 'Sargento Valdir · base do exército', m: ['Aqui é o sargento Valdir. Se quer ajuda do exército, mostre que sabe se virar. Derrube dez desses.', 'Tiro chama a horda. Aprenda a trabalhar quieto: corpo a corpo.', 'A delegacia tinha um arsenal. Vá ver o que restou.', 'Munição não cai do céu. Monte uma bancada e faça a sua.', 'A rua da base está tomada. Limpe a área: quarenta.'] },
    { p: 0.84, who: 'Doutora Inês · hospital', m: ['Doutora Inês falando. Ferida aberta mata mais que mordida. Aprenda a fazer bandagem com pano.', 'A farmácia do centro pode ter remédio. Vá antes que outros cheguem.', 'Estou sem curativo aqui no hospital. Pano, qualquer pano.', 'Lixo vira material. Desmonte o que não serve e aproveite as peças.', 'Se você aguentou até aqui, venha até o hospital. Preciso de alguém lá dentro… e vivo.'] }
  ];
  const dial = $('#dial'), nd = $('#nd'), msg = $('#rmsg'), who = $('#who'), fq = $('#fq'), sig = $$('#sig i');
  for (const s of ST) { const m = document.createElement('div'); m.className = 'st'; m.style.left = s.p * 100 + '%'; dial.appendChild(m); }
  let pos = ST[0].p, tuned = -1, idx = [0, 0, 0], typed = 0, full = '', tm = 0, rot = 0, lastStatic = 0;
  function near() { let best = -1, bd = 1; ST.forEach((s, i) => { const d = Math.abs(s.p - pos); if (d < bd) { bd = d; best = i; } }); return [best, bd]; }
  function garble(t, k) { return t.replace(/[^\s]/g, (c) => (Math.random() < k ? '·' : c)); }
  function paint() {
    nd.style.left = pos * 100 + '%'; fq.textContent = (87.5 + pos * 20.5).toFixed(1);
    const [i, d] = near(), on = d < 0.025, half = !on && d < 0.075;
    sig.forEach((b, k) => b.classList.toggle('on', on ? true : half ? k < 2 : k < (Math.random() < 0.5 ? 1 : 0)));
    if (on) { if (tuned !== i) { tuned = i; who.textContent = ST[i].who; startMsg(); sfx('tune'); } }
    else { tuned = -1; clearInterval(tm); who.textContent = half ? 'sinal fraco…' : 'só chiado'; msg.classList.add('st'); msg.textContent = half ? garble(ST[i].m[idx[i]], 0.45 + (d - 0.025) * 6) : '··· ksshh ··· ksshhhh ···'; const now = performance.now(); if (now - lastStatic > 140) { lastStatic = now; sfx('static'); } }
  }
  function startMsg() {
    clearInterval(tm); const i = tuned; full = ST[i].m[idx[i]]; typed = 0; msg.classList.remove('st');
    tm = setInterval(() => { if (tuned !== i) { clearInterval(tm); return; } typed += 2; msg.innerHTML = full.slice(0, typed).replace(/</g, '&lt;') + '<span class="cur"></span>';
      if (typed >= full.length) { clearInterval(tm); setTimeout(() => { if (tuned === i) { idx[i] = (idx[i] + 1) % ST[i].m.length; startMsg(); } }, 7000); } }, 32);
  }
  let drag = false;
  const setFrom = (e) => { const r = dial.getBoundingClientRect(); pos = clamp((e.clientX - r.left) / r.width, 0.01, 0.99); paint(); };
  dial.addEventListener('pointerdown', (e) => { drag = true; dial.setPointerCapture(e.pointerId); setFrom(e); });
  dial.addEventListener('pointermove', (e) => { if (drag) setFrom(e); });
  dial.addEventListener('pointerup', () => { drag = false; });
  $('#radio').addEventListener('wheel', (e) => { e.preventDefault(); pos = clamp(pos + (e.deltaY > 0 ? 0.008 : -0.008), 0.01, 0.99); paint(); }, { passive: false });
  const snap = (d) => { const [i] = near(); let j = tuned >= 0 ? tuned + d : (d > 0 ? ST.findIndex((s) => s.p > pos) : ST.length - 1 - [...ST].reverse().findIndex((s) => s.p < pos)); j = (j + ST.length) % ST.length; if (j < 0 || j >= ST.length || Number.isNaN(j)) j = i; const to = ST[j].p, from = pos, t0 = performance.now();
    (function an(t) { const k = clamp((t - t0) / 380, 0, 1); pos = from + (to - from) * (1 - Math.pow(1 - k, 3)); paint(); if (k < 1) requestAnimationFrame(an); })(t0); };
  $('#rprev').addEventListener('click', () => snap(-1)); $('#rnext').addEventListener('click', () => snap(1));
  setInterval(() => { if (tuned < 0) return; sig.forEach((b, k) => b.classList.toggle('on', k < 3 || Math.random() < 0.7)); }, 700);
  paint();
})();

/* ---------- painel da direita ---------- */
for (const b of $$('.tabs button')) b.addEventListener('click', () => {
  for (const x of $$('.tabs button')) x.classList.toggle('on', x === b);
  for (const p of ['p0', 'p1', 'p2']) $('#' + p).hidden = b.dataset.p !== p;
});
const SEASON_END = Date.UTC(2027, 1, 1);
function tick() { const s = Math.max(0, SEASON_END - Date.now()) / 1000; const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  $('#cd').innerHTML = [[d, 'dias'], [h, 'horas'], [m, 'min']].map(([v, n]) => `<div><b class="disp">${v}</b><br><small>${n}</small></div>`).join(''); }
tick(); setInterval(tick, 30000);
const TIPS = [
  'Sobrevivência: tiro chama a horda. Use a besta ou um silenciador fabricado.',
  'Sobrevivência: segure E com a gazua para abrir porta trancada. Casa trancada tem loot melhor.',
  'Sobrevivência: mordida infecta quase sempre. Ache antibiótico na farmácia ou no hospital.',
  'Sobrevivência: carro com alarme dispara ao tocar. Segure E perto dele para desarmar.',
  'Sobrevivência: metade das paredes de fora no chão e o telhado da casa desaba.',
  'Sobrevivência: arame com latas na base avisa quando algo encosta.',
  'Sobrevivência: segure Q para a roda de atalhos; toque rápido troca de arma.',
  'Correr gasta fôlego: solte o Shift antes de virar a esquina para já chegar mirando.',
  'Cerco: tiro na perna quebra; nas duas, o zumbi cai e se arrasta.',
  'Cerco: com bala no pente a recarga é mais rápida. Não espere esvaziar.',
  'Cerco: rodadas especiais na 5, 15, 25…: cães, neblina ou gigantes.'
];
let ti = Math.floor(Math.random() * TIPS.length);
function tip() { const el = $('#tipx'); el.style.opacity = 0; setTimeout(() => { el.textContent = TIPS[ti++ % TIPS.length]; el.style.opacity = 1; }, 400); }
tip(); setInterval(tip, 9000);
async function health() {
  let h = { ok: false }; try { h = await L.health(); } catch (e) {}
  $('#led').className = 'led ' + (h.ok ? 'on' : 'off'); $('#srv').textContent = h.ok ? 'Servidores online' : 'Servidor fora do ar';
  $('#online').innerHTML = h.ok ? `<b style="font-size:20px">${h.clients}</b> conectado${h.clients === 1 ? '' : 's'} · <b>${h.rooms}</b> sala${h.rooms === 1 ? '' : 's'} aberta${h.rooms === 1 ? '' : 's'}` : 'Não foi possível falar com o servidor agora. O modo offline continua funcionando.';
}
health(); setInterval(health, 30000);
L.info().then((i) => { $('#v-l').textContent = 'launcher ' + i.launcher; if (i.game) $('#v-game').textContent = 'jogo ' + i.game; }).catch(() => {});

/* ---------- launcher novo disponível ---------- */
if (L.onLauncherUpdate) L.onLauncherUpdate((d) => { if (!d || !d.version) return; $('#upd-v').textContent = 'versão ' + d.version; $('#upd').hidden = false; });
$('#upd-go').addEventListener('click', () => { if (L.updateLauncher) L.updateLauncher(); $('#upd').hidden = true; });
$('#upd-no').addEventListener('click', () => { $('#upd').hidden = true; });

/* ---------- configurações ---------- */
function paintSw() { $('#c-sfx').classList.toggle('on', CFG.sfx); $('#c-amb').classList.toggle('on', CFG.amb); $('#c-door').classList.toggle('on', CFG.door); }
async function openCfg() {
  $('#cfg').hidden = false; paintSw();
  try { const d = await L.displayGet(); $('#c-mode').value = d.mode || 'full'; if (d.w) $('#c-res').value = `${d.w}x${d.h}`; } catch (e) {}
}
async function saveCfg() { const [w, h] = $('#c-res').value.split('x').map(Number); try { await L.displaySet({ mode: $('#c-mode').value, w, h }); } catch (e) {} }
$('#c-mode').addEventListener('change', saveCfg); $('#c-res').addEventListener('change', saveCfg);
$('#c-sfx').addEventListener('click', () => { CFG.sfx = !CFG.sfx; if (!CFG.sfx && CFG.amb) { CFG.amb = false; ambient(false); } saveCfgLocal(); paintSw(); paintSnd(); });
$('#c-amb').addEventListener('click', () => { CFG.amb = !CFG.amb; if (CFG.amb) CFG.sfx = true; ambient(CFG.amb); saveCfgLocal(); paintSw(); paintSnd(); });
$('#c-door').addEventListener('click', () => { CFG.door = !CFG.door; saveCfgLocal(); paintSw(); });
$('#c-close').addEventListener('click', () => { $('#cfg').hidden = true; go('top'); });
$('#cfg').addEventListener('click', (e) => { if (e.target.id === 'cfg') { $('#cfg').hidden = true; go('top'); } });
if (CFG.amb) ambient(true);
