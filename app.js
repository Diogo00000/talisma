import { Cachecol, textura } from './cachecol.js?v=16';
import { desenhaCaminho, posX, escala } from './caminho.js?v=16';
import { pintaGalhardete } from './galhardete.js?v=16';
history.scrollRestoration = 'manual';

const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L='Liga Portugal',C='Liga dos Campeões',T='Taça de Portugal',TL='Taça da Liga';
// Data, hora de Lisboa (vazia se não interessa ou não está confirmada), competição, adversário, casa/fora/neutro, golos do Sporting, golos do adversário
const BASE=[
['2026-08-08','',L,'Estrela da Amadora','fora',2,2],['2026-08-14','',L,'Vitória SC','casa',3,2],['2026-08-22','',L,'Alverca','casa',3,1],['2026-08-28','',L,'Rio Ave','fora',4,0],
['2026-09-05','',L,'Nacional','casa',2,0],['2026-09-09','',C,'Galatasaray','casa',3,1],['2026-09-13','',L,'Famalicão','fora',1,1],['2026-09-19','',L,'Arouca','casa',2,2],
['2026-10-09','',L,'Braga','fora',3,1],['2026-10-13','',C,'Lens','fora',2,0],['2026-10-21','',C,'LASK','casa',2,3],['2026-10-25','',L,'Académico de Viseu','casa',1,2],
['2026-10-27','',TL,'Marítimo','casa',2,1],['2026-10-30','',L,'Casa Pia','fora',2,0],['2026-11-03','',C,'Shakhtar','fora',1,0],['2026-11-07','',L,'Moreirense','casa',1,0],
['2026-11-21','',T,'União da Serra','casa',4,0],['2026-11-25','',C,'Manchester United','casa',2,2],['2026-11-29','',L,'FC Porto','fora',0,2],['2026-12-04','',L,'Marítimo','casa',3,2],
['2026-12-08','',C,'Roma','fora',0,0],['2026-12-12','',L,'Gil Vicente','fora',4,0],['2026-12-16','',T,'Atlético CP','casa',7,1],
['2026-12-22','20:45',L,'Estoril Praia','casa'],['2026-12-29','20:45',L,'Benfica','fora'],['2027-01-02','20:30',L,'Santa Clara','casa'],['2027-01-05','',TL,'Famalicão','neutro'],
['2027-01-20','20:00',C,'Barcelona','casa'],['2027-01-27','20:00',C,'Manchester City','fora']
].map(([data,hora,comp,adv,onde,gf,ga])=>({id:'j'+data,data,hora,comp,adv,onde,gf:gf??null,ga:ga??null,oficial:gf!=null}));
const PLANTEL=['Rui Silva','Kaique Pereira','Gonçalo Inácio','Zeno Debast','Iván Fresneda','Georgios Vagiannidis','Eduardo Quaresma','Eduardo Felicíssimo','Ibrahima Ba','Maxi Araújo','Moncef Zekri','Sergi Altimira','Silas Andersen','Issa Doumbia','Pedro Lima','Rodrigo Zalazar','Flávio Gonçalves','Luís Guilherme','Geny Catamo','Nestory Irankunda','Jesse Derry','Luis Suárez','Fotis Ioannidis','Rafael Nel'];
const LOCAIS = { estadio: 'Estádio', casa: 'No sofá', cafe: 'Café', nao: 'Não vi' };
const ONDE = { casa: 'Em casa', fora: 'Fora', neutro: 'Campo neutro' };
const NOTAS = ['', 'Para esquecer', 'Um horror', 'Que seca', 'Fraquinho', 'Cumpriu', 'Jogou-se bem', 'Que jogo', 'Jogão', 'De arrepiar', 'Histórico'];
const icone = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;

let fs = null, F = null, A = null, auth = null, user = null, perfil = null, grupo = null, membros = [], paraGrupo = null, paraDados = [];
let logs = {}, extra = [], pronto = false, vista = 'hoje', nomeNovo = '';

// ---------- Jogos ----------
const quando = j => { const [a, m, d] = j.data.split('-').map(Number), [h, n] = (j.hora || '12:00').split(':').map(Number); return new Date(a, m - 1, d, h, n); };
const dia = (j, o = { day: 'numeric', month: 'long' }) => quando(j).toLocaleDateString('pt-PT', o);
const hojeStr = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const letra = j => j.gf == null ? 'x' : j.gf > j.ga ? 'v' : j.gf < j.ga ? 'd' : 'e';
const comecou = j => j.data < hojeStr() || (!!j.hora && quando(j) <= new Date());
const viu = j => !!j.log?.local && j.log.local !== 'nao';
const plural = n => n === 1 ? '1 jogo' : n + ' jogos';
const num = (v, d = 1) => v.toLocaleString('pt-PT', { maximumFractionDigits: d });
function jogos() {
  return [...BASE, ...extra].map(b => {
    const log = logs[b.id], j = { ...b, log };
    if (!b.oficial && Number.isInteger(log?.gf) && Number.isInteger(log?.ga)) { j.gf = log.gf; j.ga = log.ga; }
    return j;
  }).sort((a, b) => quando(a) - quando(b));
}
const conta = l => { const n = l.length, v = l.filter(j => letra(j) === 'v').length; return { n, v, p: n ? Math.round(100 * v / n) : 0 }; };
const malha = j => ({ id: j.id, res: letra(j), local: j.log?.local || null });
// Resultado pela ordem em que se lê no marcador: equipa da casa primeiro
const marcador = j => j.onde === 'fora' ? `${+j.ga}-${+j.gf}` : `${+j.gf}-${+j.ga}`;


// Cópia dos registos neste aparelho, só para o primeiro ecrã sair logo certo; os verdadeiros chegam a seguir
const copia = {
  le(uid) { try { const c = JSON.parse(localStorage.getItem('fv-copia')); return c?.uid === uid ? c : null; } catch { return null; } },
  poe(uid) { try { localStorage.setItem('fv-copia', JSON.stringify({ uid, logs, extra })); } catch { /* sem espaço, fica sem cópia */ } },
  tira() { try { localStorage.removeItem('fv-copia'); } catch { /* nada a fazer */ } }
};

// ---------- Gravar ----------
const ocupado = new Set();
const falha = e => e.code === 'lento' ? 'Sem ligação. Mantém a app aberta: guardo assim que a rede voltar.' : 'Não ficou guardado. Verifica a ligação e tenta outra vez.';
async function grava(fn, erro, k = 'form') {
  if (ocupado.has(k)) return false; ocupado.add(k); let t;
  try { await Promise.race([fn(), new Promise((_, x) => t = setTimeout(() => x({ code: 'lento' }), 10000))]); return true; }
  catch (e) { console.error(e); erro(falha(e)); return false; }
  finally { clearTimeout(t); ocupado.delete(k); }
}
const cam = (c, id) => F.doc(fs, 'utilizadores', user.uid, c, id);
// Os registos ficam logo no telemóvel. Sem rede, seguem sozinhos quando ela voltar
async function gravaJa(fn, erro) {
  let t;
  try {
    const r = await Promise.race([fn().then(() => 'ok'), new Promise(x => t = setTimeout(() => x('espera'), navigator.onLine ? 4000 : 300))]);
    if (r === 'espera') avisa('Sem rede. Ficou guardado no telemóvel e segue sozinho quando a rede voltar.');
    return r;
  } catch (e) { console.error(e); erro(falha(e)); return false; } finally { clearTimeout(t); }
}
const poeLog = (id, d, erro) => gravaJa(() => F.setDoc(cam('logs', id), d), erro);
const tiraLog = (id, erro) => gravaJa(() => F.deleteDoc(cam('logs', id)), erro);
let tAviso;
const avisa = (t, fica) => { if (t) $('aviso').textContent = t; $('aviso').hidden = !t; clearTimeout(tAviso); if (t && !fica) tAviso = setTimeout(() => $('aviso').hidden = true, 6000); };

// ---------- Janelas ----------
// Abrem e fecham a deslizar. O fecho verdadeiro só acontece no fim da animação
const calma = matchMedia('(prefers-reduced-motion: reduce)');
const janela = () => document.querySelector('dialog[open]:not(.sai)');
const fechaJa = HTMLDialogElement.prototype.close, abreJa = HTMLDialogElement.prototype.showModal;
const acaba = d => { clearTimeout(d.tSai); d.classList.remove('sai', 'feito'); const b = d.querySelector('.bt[data-era]'); if (b) { b.textContent = b.dataset.era; delete b.dataset.era; } fechaJa.call(d); };
HTMLDialogElement.prototype.close = function () { if (!this.open || this.classList.contains('sai')) return; if (calma.matches) return acaba(this); this.classList.add('sai'); this.tSai = setTimeout(acaba, 340, this); };
HTMLDialogElement.prototype.showModal = function () { if (this.classList.contains('sai')) acaba(this); if (!this.open) abreJa.call(this); };
document.addEventListener('cancel', e => { if (e.target instanceof HTMLDialogElement) { e.preventDefault(); if (!e.target.classList.contains('feito')) e.target.close(); } }, true);
// Depois de gravar: o botão confirma, espera um instante e só então a janela desce
function guardado(id, b) { const d = $(id); if (calma.matches) return d.close(); d.classList.add('feito'); b.dataset.era = b.textContent; b.textContent = '✓ Guardado'; setTimeout(() => d.close(), 480); }
const anima = (e, de, ms = 300) => { if (!calma.matches) e.animate?.([de, { opacity: 1, transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.32,.72,0,1)' }); };
document.addEventListener('dblclick', e => e.preventDefault()); // Dois toques não ampliam a página

// ---------- Cachecol ----------
const capa = new Cachecol($('telaEntrada'), { medidas: (w, h) => w < 900 ? { x: w * 0.73, larg: w * 0.38, comp: h * 0.57 } : { x: w * 0.72, larg: Math.min(330, w * 0.22), comp: h * 0.92 } });
capa.poe('leao');

// ---------- Galhardete do próximo jogo ----------
// Pendurado à esquerda do caminho: cai ao abrir a app e ao voltar ao Hoje, e puxa-se com o dedo como o cachecol
let info = null;
const galh = new Cachecol($('telaGalh'), {
  area: $('puxa'), pinta: (_, raz) => pintaGalhardete(info, raz),
  medidas: () => { // Entre a margem e o caminho: o contador fica por baixo
    const c = document.querySelector('.coluna').offsetLeft, fundo = $('hPainel').offsetTop, largo = innerWidth >= 900, baixo = !largo && fundo < 440, larg = largo ? Math.min(330, c * 0.55) : c - 40, topo = $('bConta').offsetTop + 46;
    const y = largo ? 112 : topo + 14, x = largo ? 40 + larg / 2 : c / 2 - 6, comp = Math.max(110, Math.min(larg * 1.95, fundo - y - (baixo ? 50 : largo ? 120 : 84)));
    $('v-hoje').classList.toggle('baixo', baixo); const k = $('hConta').style;
    k.left = x + 'px'; k.top = y + comp + 8 + 'px';
    return { x, y, larg, comp };
  },
  haste: (m, ang) => {
    const H = $('haste'), l = m.larg / 2 + 7; if (H.k !== m.larg + '|' + m.y) { H.k = m.larg + '|' + m.y; const [corda, vara, a, b] = H.children; corda.setAttribute('d', `M${-l} 0L0 ${-m.y - 14}L${l} 0`); vara.setAttribute('d', `M${-l} 0H${l}`); a.setAttribute('cx', -l); b.setAttribute('cx', l); }
    H.style.transform = `translate(${m.x}px,${m.y}px) rotate(${ang}rad)`;
  }
});
if (!galh.gl) document.body.classList.add('semtecido');
document.fonts.ready.then(() => galh.repinta());
let caiu = false, tCai; galh.guarda();
function mostraGalh(j) {
  const k = [j?.id, j?.adv, j?.comp].join(), quando = $('hQuando').textContent; if (info?.k === k && info.quando === quando) return;
  const outro = info?.k !== k;
  info = { k, quando, adv: j ? j.adv : '', comp: j ? j.comp : '', est: j ? recinto(j) || '' : '' };
  if (galh.tex) galh.repinta(); else galh.poe('jogo');
  if (caiu && outro) { galh.guarda(); clearTimeout(tCai); tCai = setTimeout(deixaCair, janela() ? 900 : 0); } // Mudou o jogo: cai um galhardete novo
}
// Espera pelos registos, para cair já com o ecrã completo; se demorarem, cai na mesma
function deixaCair(ja) {
  clearTimeout(tCai); if (vista !== 'hoje' || !user) return galh.mostra(false);
  if (!info || !(pronto || ja)) { tCai = setTimeout(deixaCair, 2500, true); return; }
  caiu = true; galh.mostra(true); galh.cai();
}

// ---------- Vistas ----------
// A entrada, o Hoje e os Palpites são ecrãs fixos; só a Época e a Estatística deslizam
const prende = () => document.body.classList.toggle('fixo', !user || vista === 'hoje' || vista === 'grupo');
function mudaVista(v) {
  const f = () => {
    vista = v; for (const x of ['hoje', 'epoca', 'sorte', 'grupo']) $('v-' + x).hidden = x !== v;
    document.querySelectorAll('#nav button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    prende(); fechaBalao(); scrollTo(0, 0); if (v === 'hoje' && user) { desenhaHoje(jogos()); vaiAoProximo(); }
    if (user) deixaCair();
  };
  document.startViewTransition && v !== vista ? document.startViewTransition(f) : f();
}
$('nav').onclick = e => { const b = e.target.closest('[data-v]'); if (b) mudaVista(b.dataset.v); };

const botoesLocal = (sel, nao = 'Não vi') => Object.entries(LOCAIS).map(([k, t]) => `<button type="button" class="local" data-l="${k}" aria-pressed="${sel === k}">${icone(k)}${k === 'nao' ? nao : t}</button>`).join('');
const porRegistar = js => js.filter(j => j.gf != null && !j.log?.local);

const VERBO = { casa: 'Sporting recebe', fora: 'Sporting visita', neutro: 'Sporting joga com' };
// Estádio de cada jogo fora. Se o adversário não estiver aqui, mostra-se só a competição
const RECINTO = { 'Estrela da Amadora': 'José Gomes', 'Rio Ave': 'Estádio dos Arcos', 'Famalicão': 'Municipal de Famalicão', 'Braga': 'Municipal de Braga', 'Lens': 'Bollaert-Delelis', 'Casa Pia': 'Municipal de Rio Maior', 'Shakhtar': 'Stamford Bridge', 'FC Porto': 'Estádio do Dragão', 'Roma': 'Olímpico de Roma', 'Gil Vicente': 'Cidade de Barcelos', 'Benfica': 'Estádio da Luz', 'Manchester City': 'Etihad Stadium' };
const recinto = j => j.onde === 'casa' ? 'José Alvalade' : j.id === 'j2027-01-05' ? 'Municipal de Leiria' : j.onde === 'fora' ? RECINTO[j.adv] : '';
const compEstadio = j => { const r = recinto(j); return `<span class="ce">${esc(j.comp)}${r ? ' |' : ''}</span>${r ? ` <span class="ce">${esc(r)}</span>` : ''}`; };

const juntos = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l.at(-1);
const linhaP = (a, ic, t, v, x = '') => `<button class="lp ${x}" data-a="${a}">${icone(ic)}<span>${t}</span><b>${v}</b><i></i></button>`;
let proximo = null, ajuste = '';
function desenhaHoje(js) {
  const p = proximo = js.find(j => j.gf == null), falta = porRegistar(js).length;
  $('hPainel').inert = !pronto;
  // Todas as linhas têm a mesma forma: ícone, o que é, valor e seta
  const falt = falta ? linhaP('monte', 'epoca', 'Jogos por registar', falta) : '';
  if (!p) {
    $('hQuando').textContent = ''; $('hVerbo').textContent = 'Sem jogos'; $('hAdv').textContent = 'marcados'; $('hOnde').textContent = '';
    $('hPainel').innerHTML = `<button class="bt ouro" data-a="novo">Adicionar o próximo jogo</button>${falt}`;
  } else {
    const h = p.data === hojeStr();
    $('hQuando').textContent = (h ? 'Hoje' : dia(p, { weekday: 'long' }).replace('-feira', '') + ', ' + p.data.slice(8).replace(/^0/, '') + ' ' + dia(p, { month: 'long' }).slice(0, 3)).replace(/^./, c => c.toUpperCase()) + (p.hora ? ', ' + p.hora : '');
    $('hVerbo').textContent = VERBO[p.onde]; $('hAdv').textContent = p.adv; $('hOnde').innerHTML = compEstadio(p);
    const l = p.log, q = l?.quem?.length ? 'com ' + juntos(l.quem) : '';
    const r = comecou(p) ? ['registar', 'hoje', 'Como correu?', 'Resultado, nota e melhor em campo', 'Registar', 1]
      : !l?.local ? ['mudar', 'estadio', 'Onde vais ver?', 'E com quem', 'Escolher', 1]
      : ['mudar', l.local, { estadio: 'Vais ao estádio', casa: 'Vais ver no sofá', cafe: 'Vais ver no café', nao: 'Não vais ver este' }[l.local], l.local === 'nao' ? '' : q || 'Ainda sem companhia', 'Mudar', 0];
    $('hPainel').innerHTML = `<div class="ida"><span class="ic${r[5] ? ' vz' : ''}">${icone(r[1])}</span><p><b>${r[2]}</b>${esc(r[3])}</p><button class="bt ${r[5] ? 'ouro' : 'suave'}" data-a="${r[0]}">${r[4]}</button></div>${tiraPalpite()}${falt}`;
  }
  const dito = $('hPainel').querySelector('.ida')?.textContent; if (dito && desenhaHoje.dito && dito !== desenhaHoje.dito) anima($('hPainel').querySelector('.ida'), { opacity: 0, transform: 'translateY(10px)' }, 420); desenhaHoje.dito = dito;
  const k = [$('hAdv').textContent, innerWidth, innerHeight].join();
  if (k !== ajuste && $('hAdv').clientWidth) { // O nome ocupa toda a largura que tiver, sem partir palavras
    ajuste = k; const a = $('hAdv'); a.style.fontSize = ''; let t = parseFloat(getComputedStyle(a).fontSize);
    while (t > 40 && (a.scrollWidth > a.clientWidth || a.offsetHeight > t * 1.9)) a.style.fontSize = (t -= 3) + 'px';
  }
  desenhaMapa(js);
  relogio(); mostraGalh(p);
  galh.mede(); if (pronto && !caiu) deixaCair();
}
function relogio() {
  const pcs = document.querySelectorAll('.pconta'), pc = pcs.length && proxCasa(); if (pc) for (const e of pcs) e.textContent = hms((aberto(pc) ? fecho(pc) : quando(pc)) - new Date());
  const p = proximo, c = $('hConta'); if (!p || !p.hora) return c.textContent = '';
  const s = Math.floor((quando(p) - new Date()) / 1000);
  let n, t;
  if (s > 172800) { n = Math.floor(s / 86400) + ' dias'; t = 'até ao apito inicial'; }
  else if (s > 0) { n = `${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`; t = 'até ao apito inicial'; }
  else if (s > -7200) { n = 'A jogar'; t = 'regista no fim'; } else { n = 'Acabou'; t = 'como é que foi?'; }
  if (c.dataset.k !== n) { c.dataset.k = n; c.innerHTML = `${n}<span>${t}</span>`; }
}
$('hPainel').onclick = async e => {
  const b = e.target.closest('button'); if (!b || !pronto) return;
  const a = b.dataset.a;
  if (a === 'monte') return abreMonte(); if (a === 'novo') return abreNovo();
  if (a === 'grupo') { aba = 'palpites'; desenhaGrupo(); return mudaVista('grupo'); } if (a === 'registar') return abreFluxo(proximo.id); if (a === 'mudar') return abreIda(proximo); if (a === 'palpite') return abrePalpite(proxCasa());

};

// ---------- Caminho dos jogos ----------
const COMP = { 'Liga Portugal': ['liga', 'Liga'], 'Liga dos Campeões': ['champions', 'Champions'], 'Taça de Portugal': ['taca', 'Taça de Portugal'], 'Taça da Liga': ['tacaliga', 'Taça da Liga'] };
const comp = j => COMP[j.comp] || ['outra', j.comp];
// A paragem mostra a competição, o resultado e, no canto, se é em casa ou fora. Onde a pessoa viu está na ficha do jogo
const LADO = { casa: 'estadio', fora: 'aviao' };
const miolo = j => `<svg class="k-${comp(j)[0]}" aria-hidden="true"><use href="#c-${comp(j)[0]}"/></svg>${j.gf == null ? '' : `<em>${marcador(j)}</em>`}${LADO[j.onde] ? `<i class="lg"><svg aria-hidden="true"><use href="#i-${LADO[j.onde]}"/></svg></i>` : ''}`;
// Posição de repouso: o próximo jogo é o último que se vê; os seguintes só aparecem ao deslizar para baixo
let repouso = 0;
const alvo = () => Math.max(0, repouso - $('rolo').clientHeight);
const longe = () => $('rolo').scrollTop - alvo();
let encostado = true, altoRolo = 0;
const vaiAoProximo = suave => { encostado = true; $('rolo').scrollTo({ top: alvo(), behavior: suave ? 'smooth' : 'instant' }); };
// O painel de baixo cresce quando os dados chegam. Se a pessoa não deslizou o caminho, volta a encostar ao próximo jogo
for (const ev of ['touchmove', 'wheel', 'keydown']) $('rolo').addEventListener(ev, () => encostado = false, { passive: true });
$('rolo').addEventListener('scroll', () => { if (!encostado && Math.abs(longe()) < 8) encostado = true; }, { passive: true });
new ResizeObserver(() => { const h = $('rolo').clientHeight; if (!h || h === altoRolo) return; altoRolo = h; if (encostado) vaiAoProximo(); setaProximo(); }).observe($('rolo'));
document.addEventListener('visibilitychange', () => { if (!document.hidden && user && vista === 'hoje' && !janela()) vaiAoProximo(); });
let assMapa = '';
function desenhaMapa(js) {
  const w = $('mapa').clientWidth; if (!w) return;
  const p = proximo, l = js, k = JSON.stringify([w, p?.id, l.map(malha)]);
  if (k === assMapa) return; const quieto = !assMapa || encostado, z = escala(w); assMapa = k; fechaBalao(); $('mapa').style.setProperty('--z', z);
  const pos = l.map((j, i) => ({ j, x: posX(j, w), y: (90 + i * 82) * z, res: letra(j) })), h = (90 + (l.length - 1) * 82 + 46) * z, ip = p ? l.findIndex(j => j.id === p.id) : l.length - 1; repouso = (90 + ip * 82 + 46) * z;
  $('mapa').style.height = h + 'px'; desenhaCaminho($('caminho'), pos, w, h);
  $('paragens').innerHTML = pos.map(({ j, x, y }) => {
    const prox = j.id === p?.id, nome = comp(j)[1];
    const estado = prox ? 'próximo jogo' : j.gf == null ? 'por jogar' : { v: 'vitória', e: 'empate', d: 'derrota' }[letra(j)];
    return `<li style="top:${y}px;--x:${x}px"><button class="stop ${letra(j)}${prox ? ' prox' : ''}" data-id="${esc(j.id)}" aria-label="${esc(j.adv)}, ${esc(nome)}, ${ONDE[j.onde].toLowerCase()}, ${esc(dia(j))}, ${estado}">${miolo(j)}</button><span class="nm ${j.onde}" aria-hidden="true">${esc(j.adv)}</span></li>`;
  }).join('');
  if (quieto) vaiAoProximo(); setaProximo();
}
function fechaBalao() { $('balao').hidden = true; document.querySelector('.stop.aberto')?.classList.remove('aberto'); }
function abreBalao(b) {
  const j = jogos().find(x => x.id === b.dataset.id), B = $('balao'), l = j.log, aberto = b.classList.contains('aberto'); fechaBalao(); if (aberto) return;
  b.classList.add('aberto');
  const fut = j.gf == null, eq = [['Sporting', j.gf], [j.adv, j.ga]]; if (j.onde === 'fora') eq.reverse();
  const det = [l?.local && (l.local === 'nao' ? (fut ? 'Não vais ver' : 'Não viste') : (fut ? 'Vais ver ' : 'Viste ') + { estadio: 'no estádio', casa: 'no sofá', cafe: 'no café' }[l.local]), l?.nota && 'nota ' + l.nota, l?.quem?.length && 'com ' + l.quem.join(', ')].filter(Boolean).join(', ');
  const acao = !fut ? (det ? 'Ver bilhete' : 'Dizer onde vi') : comecou(j) ? 'Registar o jogo' : det ? 'Mudar' : 'Dizer onde vou ver';
  B.innerHTML = `<div class="eq">${eq.map(([n, g]) => `<b>${esc(n)}</b><b>${fut ? '' : +g}</b>`).join('')}</div><p>${esc(dia(j))}${fut ? `, ${esc(j.hora || 'hora por confirmar')}` : ''}<br>${compEstadio(j)}${det ? `<br><strong>${esc(det)}</strong>` : fut ? '' : '<br>Ainda não disseste onde viste.'}</p><button class="bt ${det ? 'tinta' : 'ouro'}" data-id="${esc(j.id)}">${acao}</button>`;
  // À esquerda da paragem, dentro do ecrã
  B.hidden = false; const V = $('v-hoje').getBoundingClientRect(), r = b.getBoundingClientRect(), y = r.top + r.height / 2 - V.top, alto = B.offsetHeight;
  const t = Math.max(12, Math.min(V.height - alto - 12, y - alto / 2)); B.style.top = t + 'px'; B.style.left = Math.max(12, r.left - V.left - B.offsetWidth - 16) + 'px'; B.style.setProperty('--bico', Math.max(18, Math.min(alto - 18, y - t)) + 'px');
}
$('mapa').onclick = e => { const b = e.target.closest('button'); if (b) abreBalao(b); else fechaBalao(); };
$('balao').onclick = e => { const b = e.target.closest('button'); if (b) { fechaBalao(); abre(b.dataset.id); } };
document.addEventListener('pointerdown', e => { if (!$('balao').hidden && !e.target.closest('#balao, .stop')) fechaBalao(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('balao').hidden) { const b = document.querySelector('.stop.aberto'); fechaBalao(); b?.focus(); } });
$('hBaixo').onclick = () => vaiAoProximo(true);
function setaProximo() { const d = longe(); $('hBaixo').hidden = d > -60 && d < $('rolo').clientHeight - 90; $('hBaixo').classList.toggle('sobe', d > 0); }
$('rolo').addEventListener('scroll', () => { setaProximo(); if (!$('balao').hidden) fechaBalao(); }, { passive: true });
function celebra(id) {
  const b = document.querySelector(`#mapa .stop[data-id="${id}"]`); if (!b) return;
  vaiAoProximo(true); b.classList.add('novo'); setTimeout(() => b.classList.remove('novo'), 1800);
}

// ---------- Palpites de espectadores ----------
// Só nos jogos em casa. Abrem no apito inicial e fecham 75 minutos depois, no início da segunda parte,
// porque o número oficial costuma ser anunciado no estádio por volta do minuto 67
const JANELA = 75 * 60000;
let esp = {}, paraEsp = null, meus = {}, espErro = '';
const mil = n => Number(n).toLocaleString('pt-PT', { useGrouping: 'always' });
const fecho = j => esp[j.id]?.fecho?.toDate?.() || new Date(+quando(j) + JANELA);
const proxCasa = () => jogos().find(j => j.onde === 'casa' && j.hora && fecho(j) > new Date());
const aberto = j => quando(j) <= new Date() && fecho(j) > new Date();
const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return s > 172800 ? Math.floor(s / 86400) + ' dias' : `${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`; };
const horas = d => d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
const refEsp = id => F.doc(fs, 'grupos', perfil.grupo, 'espectadores', id);
const nomeDe = (uid, alt) => membros.find(m => m.id === uid)?.nome || alt || 'Alguém';
const vencedores = d => {
  const v = Object.entries(d?.votos || {}); if (!Number.isInteger(d?.oficial) || v.length < 2) return [];
  const m = Math.min(...v.map(([, x]) => Math.abs(x.n - d.oficial))); return v.filter(([, x]) => Math.abs(x.n - d.oficial) === m).map(([u]) => u);
};
const porFechar = () => jogos().filter(j => esp[j.id] && esp[j.id].oficial == null && fecho(j) <= new Date());
const textoConta = c => aberto(c) ? 'Palpites abertos, fecham daqui a' : 'Palpites abrem daqui a';
const contador = c => `<strong class="pconta">${hms((aberto(c) ? fecho(c) : quando(c)) - new Date())}</strong>`;
function tiraPalpite() {
  const c = proxCasa(), falta = !perfil || (perfil.grupo && !grupo); // Enquanto o grupo não chega, já se mostra o contador
  if (perfil?.grupo && espErro) return linhaP('grupo', 'grupo', 'Palpites por ativar', 'Ver');
  if (!c) return '';
  if (!aberto(c)) return linhaP('grupo', 'grupo', 'Palpites abrem em', contador(c));
  if (falta || !perfil.grupo) return linhaP('grupo', 'grupo', 'Palpites fecham em', contador(c));
  const m = meus[c.id]; return linhaP('palpite', 'grupo', m == null ? 'Dá o teu palpite<small>Quantos no estádio? Fecha em</small>' : `O teu palpite: ${mil(m)}<small>Podes mudar, fecha em</small>`, contador(c), m == null ? 'urge' : '');
}
const redesenha = () => { if (user && !janela()) desenha(); };
function ligaEsp() {
  const cod = perfil.grupo, uid = user.uid; paraEsp?.(); esp = {}; meus = {}; espErro = '';
  paraEsp = F.onSnapshot(F.collection(fs, 'grupos', cod, 'espectadores'), s => {
    esp = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
    for (const id of Object.keys(esp)) if (id !== 'inicio' && esp[id].ja?.includes(uid) && meus[id] === undefined) {
      meus[id] = null; F.getDoc(F.doc(fs, 'grupos', cod, 'espectadores', id, 'palpites', uid)).then(d => { if (d.exists()) { meus[id] = d.data().n; redesenha(); } }).catch(e => { console.error(e); delete meus[id]; });
    }
    redesenha(); procuraOficial(); anuncia();
  }, e => { console.error(e); espErro = e.code === 'permission-denied' ? 'Os palpites ficam ativos quando quem gere a app publicar as regras novas no Firebase.' : 'Não consegui ler os palpites. Recarrega a página.'; redesenha(); });
}
const lerVotos = async id => Object.fromEntries((await F.getDocs(F.collection(fs, 'grupos', perfil.grupo, 'espectadores', id, 'palpites'))).docs.map(d => [d.id, d.data()]));
const votosHtml = (v, of, g = []) => `<ul class="votos">${Object.entries(v).sort((a, b) => of == null ? a[1].n - b[1].n : Math.abs(a[1].n - of) - Math.abs(b[1].n - of)).map(([u, x]) => `<li class="${g.includes(u) ? 'ganhou' : ''}"><span>${esc(nomeDe(u, x.nome))}</span><b>${mil(x.n)}</b>${of == null ? '' : `<small>${x.n === of ? 'em cheio' : 'falhou por ' + mil(Math.abs(x.n - of))}</small>`}</li>`).join('')}</ul>`;
let pj = null, pOficial = false;
async function abrePalpite(j, oficial = false) {
  if (!j || !perfil?.grupo) return; pj = j; pOficial = oficial; const d = esp[j.id];
  const casa = j.onde === 'fora' ? `${j.adv} x Sporting` : `Sporting x ${j.adv}`, hora = horas(fecho(j));
  $('pTit').textContent = oficial ? 'Quantos estiveram?' : 'Quantos estão no estádio?';
  $('pTxt').textContent = `${casa}, ${dia(j)}. ` + (oficial ? 'Põe o número oficial e a app dá o ponto a quem ficou mais perto.' : `Podes mudar até às ${hora}. Até lá, ninguém vê os palpites dos outros.`);
  const v = oficial ? d?.oficial : meus[j.id]; $('pNum').value = v == null ? '' : mil(v); $('pErro').textContent = ''; $('pOk').textContent = oficial ? 'Guardar número' : 'Guardar palpite';
  const ja = (d?.ja || []).filter(u => u !== user.uid).map(u => nomeDe(u));
  $('pLista').innerHTML = !oficial && ja.length ? `<p class="fino">Já ${ja.length === 1 ? 'deu' : 'deram'} palpite: ${esc(ja.join(', '))}</p>` : '';
  $('dPalpite').showModal();
  if (oficial) try { const x = d.votos || await lerVotos(j.id); if (pj === j) $('pLista').innerHTML = votosHtml(x); } catch (e) { console.error(e); $('pErro').textContent = 'Não consegui ler os palpites. Verifica a ligação.'; }
}
$('pNum').oninput = e => { const d = e.target.value.replace(/\D/g, '').slice(0, 6); e.target.value = d ? mil(+d) : ''; };
$('pFecha').onclick = () => $('dPalpite').close();
$('fPalpite').onsubmit = async e => {
  e.preventDefault(); const erro = t => $('pErro').textContent = t, n = parseInt($('pNum').value.replace(/\D/g, ''), 10), j = pj, uid = user.uid;
  if (!Number.isInteger(n) || n < 1 || n > 150000) return erro('Escreve um número entre 1 e 150 000.');
  if (!navigator.onLine) return erro('Precisas de rede para isto, para ser justo para todos.');
  if (!pOficial) {
    if (!aberto(j)) return erro(quando(j) > new Date() ? 'Os palpites só abrem no apito inicial.' : 'Os palpites para este jogo já fecharam.');
    const ok = await grava(async () => {
      if (!esp[j.id]) await F.setDoc(refEsp(j.id), { fecho: F.Timestamp.fromDate(new Date(+quando(j) + JANELA)), ja: [] }).catch(async x => { if (!(await F.getDoc(refEsp(j.id))).exists()) throw x; });
      await F.setDoc(F.doc(fs, 'grupos', perfil.grupo, 'espectadores', j.id, 'palpites', uid), { nome: perfil.nome, n });
      if (!esp[j.id]?.ja?.includes(uid)) await F.updateDoc(refEsp(j.id), { ja: F.arrayUnion(uid) });
    }, erro);
    if (ok) { meus[j.id] = n; guardado('dPalpite', $('pOk')); desenha(); avisa('Palpite guardado. O ponto sai depois do jogo.'); } return;
  }
  if (await grava(() => fechaJogo(j.id, n), erro)) { $('dPalpite').close(); desenha(); anuncia(); }
};
// Junta o número oficial aos palpites; a partir daí o ponto está dado para todos
async function fechaJogo(id, n) {
  const v = esp[id]?.votos || await lerVotos(id); await F.updateDoc(refEsp(id), { oficial: n, votos: v, por: user.uid });
  esp = { ...esp, [id]: { ...esp[id], oficial: n, votos: v } };
}
// A assistência oficial é publicada em assistencias.json depois de cada jogo em casa
let aProcurar = false;
async function procuraOficial() {
  if (aProcurar || !pronto || !grupo || espErro || !navigator.onLine || !porFechar().length) return; aProcurar = true;
  try {
    const r = await fetch('assistencias.json', { cache: 'no-cache' }); if (!r.ok) return; const a = await r.json(); let mudou = false;
    for (const j of porFechar()) { const n = a[j.data]?.espectadores; if (Number.isInteger(n) && n > 0 && n <= 150000) { await fechaJogo(j.id, n); mudou = true; } }
    if (mudou) { redesenha(); anuncia(); }
  } catch (e) { console.error(e); } finally { aProcurar = false; }
}
setInterval(procuraOficial, 120000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) procuraOficial(); });
// Anuncia o ponto uma única vez a cada pessoa do grupo, em qualquer aparelho
const anunciados = new Set();
async function anuncia() {
  if (!user || !grupo || janela()) return;
  const limite = Date.now() - 14 * 86400000, j = jogos().filter(x => vencedores(esp[x.id]).length && +quando(x) > limite && !anunciados.has(x.id)).pop(); if (!j) return;
  anunciados.add(j.id); const uid = user.uid, ref = F.doc(fs, 'utilizadores', uid, 'avisos', j.id);
  try { if ((await F.getDoc(ref)).exists()) return; } catch (e) { console.error(e); anunciados.delete(j.id); return; }
  if (user?.uid !== uid || janela()) { anunciados.delete(j.id); return; }
  const d = esp[j.id], g = vencedores(d), eu = g.includes(uid), outros = g.filter(u => u !== uid).map(u => nomeDe(u, d.votos[u].nome));
  $('qJogo').textContent = `Sporting x ${j.adv}, ${dia(j)}`;
  $('qTit').textContent = eu && !outros.length ? 'O ponto é teu!' : eu ? `Ponto para ti e ${outros.join(' e ')}!` : `Ponto para ${outros.join(' e ')}!`;
  const f = Math.abs(d.votos[g[0]].n - d.oficial); $('qMais').textContent = f ? `Falhou por ${mil(f)}.` : 'Acertou em cheio.';
  $('qNum').textContent = mil(d.oficial); $('qLista').innerHTML = votosHtml(d.votos, d.oficial, g); $('dPonto').showModal();
  F.setDoc(ref, { visto: true }).catch(e => console.error(e));
}
$('qFecha').onclick = () => $('dPonto').close(); $('dPonto').onclose = () => desenha();
$('qVer').onclick = () => { $('dPonto').close(); aba = 'palpites'; desenhaGrupo(); mudaVista('grupo'); };
function pontos() {
  const t = {}; for (const m of membros) t[m.id] = 0; for (const [u, n] of Object.entries(esp.inicio?.iniciais || {})) t[u] = (t[u] || 0) + n;
  for (const [id, d] of Object.entries(esp)) if (id !== 'inicio') for (const u of vencedores(d)) t[u] = (t[u] || 0) + 1;
  const l = Object.entries(t).filter(([u, p]) => p || membros.some(m => m.id === u)).map(([u, p]) => ({ u, p })).sort((a, b) => b.p - a.p || nomeDe(a.u).localeCompare(nomeDe(b.u), 'pt'));
  l.forEach((x, i) => x.lugar = i && l[i - 1].p === x.p ? l[i - 1].lugar : i + 1); return l;
}
const quandoTxt = c => `${c.data === hojeStr() ? 'Hoje' : dia(c, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, x => x.toUpperCase())}, ${c.hora}`;
const historico = () => jogos().filter(j => esp[j.id]?.oficial != null).reverse();
// Tudo num ecrã: o jogo que conta, a classificação e o acesso aos jogos anteriores
function palpitesHtml() {
  if (espErro) return `<p class="intro">${esc(espErro)}</p>`;
  const p = proxCasa(), l = pontos(), nome = u => nomeDe(u, Object.values(esp).find(x => x.votos?.[u])?.votos[u].nome), m = p && meus[p.id], ja = p ? esp[p.id]?.ja || [] : [], ab = p && aberto(p), h = historico().length;
  return `${porFechar().slice(-1).map(j => `<div class="espera"><p><b>${esc(j.adv)}</b>À espera do número oficial</p><button class="bt suave" data-of="${esc(j.id)}">Escrever eu</button></div>`).join('')}
    <div class="palpite">${!p ? '<p>Ainda não há outro jogo em casa marcado.</p>' : `<p>${textoConta(p)}</p><span class="n pconta"></span><h3>${esc(p.adv)}</h3><p>${esc(quandoTxt(p))}</p>${m != null ? `<p>O teu palpite: <b class="meu">${mil(m)}</b></p>` : ''}${ab && ja.length ? `<p class="fino">Já palpitaram: ${esc(ja.map(u => nomeDe(u)).join(', '))}</p>` : ''}${ab ? `<button class="bt ${m != null ? 'suave' : 'ouro'}" data-pa="${esc(p.id)}">${m != null ? 'Mudar palpite' : 'Dar palpite'}</button>` : ''}`}</div>
    <div class="rank">${l.map(x => `<div class="pos${x.u === user.uid ? ' eu' : ''}${x.lugar === 1 && x.p ? ' lider' : ''}"><span class="n">${l[0].p ? x.lugar : ''}</span><div><h3>${esc(nome(x.u))}</h3></div><span class="n p">${x.p}<small>${x.p === 1 ? 'ponto' : 'pontos'}</small></span></div>`).join('')}</div>
    ${h ? linhaP('hist', 'epoca', 'Jogos anteriores', h) : ''}`;
}
function abreHist() {
  $('hiLista').innerHTML = historico().map(j => `<div class="bloco"><p class="topo"><b>${esc(j.adv)}, ${esc(dia(j))}</b><button class="lig" data-of="${esc(j.id)}" aria-label="Corrigir o número de espectadores">${mil(esp[j.id].oficial)} espectadores</button></p>${votosHtml(esp[j.id].votos || {}, esp[j.id].oficial, vencedores(esp[j.id]))}</div>`).join(''); $('dHist').showModal();
}
$('hiLista').onclick = e => { const id = e.target.closest('[data-of]')?.dataset.of; if (id) { $('dHist').close(); abrePalpite(jogos().find(j => j.id === id), true); } };
function abrePontos() {
  $('ptErro').textContent = ''; $('ptLista').innerHTML = membros.map(m => `<label for="pt-${esc(m.id)}">${esc(m.nome)}<input id="pt-${esc(m.id)}" data-u="${esc(m.id)}" inputmode="numeric" maxlength="3" value="${+(esp.inicio?.iniciais?.[m.id] || 0)}"></label>`).join(''); $('dPontos').showModal();
}
$('ptFecha').onclick = () => $('dPontos').close();
$('fPontos').onsubmit = async e => {
  e.preventDefault(); const t = { ...esp.inicio?.iniciais };
  for (const i of $('ptLista').querySelectorAll('input')) { const n = Number(i.value.trim() || 0); if (!Number.isInteger(n) || n < 0) return $('ptErro').textContent = 'Os pontos são números inteiros, de 0 para cima.'; t[i.dataset.u] = n; }
  if (await grava(() => F.setDoc(refEsp('inicio'), { iniciais: t }), x => $('ptErro').textContent = x)) { esp = { ...esp, inicio: { iniciais: t } }; $('dPontos').close(); desenha(); }
};


function desenhaEpoca(js) {
  const pas = js.filter(j => j.gf != null || comecou(j)).reverse(), fut = js.filter(j => j.gf == null && !comecou(j)), falta = porRegistar(js).length;
  const c = conta(pas.filter(j => j.gf != null)), v = pas.filter(viu).length;
  const linha = j => {
    const l = j.log, d = l?.local ? [LOCAIS[l.local], l.nota && 'nota ' + l.nota, l.quem?.length && 'com ' + l.quem.join(', ')].filter(Boolean).join(', ') : j.gf == null && !comecou(j) ? j.comp : 'Por registar';
    return `<button data-id="${esc(j.id)}"><span class="stop ${letra(j)}">${miolo(j)}</span><span><strong>${esc(j.adv)}</strong><small>${esc(dia(j, { day: 'numeric', month: 'short' }))}, ${ONDE[j.onde]?.toLowerCase() || ''}</small><small class="${d === 'Por registar' ? 'falta' : ''}">${esc(d)}</small></span><span class="n ${j.gf == null ? 'hora' : ''}">${j.gf == null ? esc(j.hora || '') : marcador(j)}</span></button>`;
  };
  $('v-epoca').innerHTML = `<div class="topo"><h2>A tua época</h2><button class="bt vazio" data-a="novo" aria-label="Adicionar jogo">Adicionar</button></div>
    <p class="intro">${c.v} vitórias em ${plural(c.n)}. Viste ${v}.${falta ? '' : ''}</p>
    ${falta ? `<button class="bt ouro" data-a="monte" style="margin-bottom:26px">Registar ${falta === 1 ? 'o que falta' : 'os ' + falta + ' que faltam'}</button>` : ''}
    <div class="chave">${[['v', 'Ganhou'], ['e', 'Empatou'], ['d', 'Perdeu']].map(([k, t]) => `<span><span class="stop ${k}"></span>${t}</span>`).join('')}<span>${icone('estadio')}Em casa</span><span>${icone('aviao')}Fora</span>${Object.entries(COMP).map(([n, [k]]) => `<span><svg class="k-${k}" aria-hidden="true"><use href="#c-${k}"/></svg>${n}</span>`).join('')}</div>
    <div class="lista">${pas.map(linha).join('')}</div>
    ${fut.length ? `<h3 style="margin:44px 0 6px">A seguir</h3><div class="lista">${fut.map(linha).join('')}</div>` : ''}
    <p class="fino">Resultados e calendário recolhidos a 22 de dezembro de 2026. Os seguintes são registados por ti.</p>`;
}
$('v-epoca').onclick = e => { const b = e.target.closest('button'); if (!b || !pronto) return; if (b.dataset.a === 'monte') abreMonte(); else if (b.dataset.a === 'novo') abreNovo(); else if (b.dataset.id) abre(b.dataset.id); };

// ---------- Estatística ----------
const LETRA = { v: 'V', e: 'E', d: 'D' };
const placar = j => `${j.adv} ${marcador(j)}`;
const media = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
let filtro = 'vi', assSorte = '';
const carta_ = (t, corpo, sub = '') => `<section class="ct"><h3>${t}</h3>${sub ? `<p class="sb">${sub}</p>` : ''}${corpo}</section>`;
// Barras de percentagem de vitórias, sempre na mesma escala de 0 a 100
const barras = l => `<div class="brs">${l.map(([t, c]) => `<div><p><b>${esc(t)}</b><span>${c.v} de ${c.n}</span><strong>${c.p}%</strong></p><div class="tr"><i style="width:${c.p}%"></i></div></div>`).join('')}</div>`;
const serie = (l, f) => { let m = 0, a = 0; for (const j of l) { a = f(letra(j)) ? a + 1 : 0; m = Math.max(m, a); } return [m, a]; };
function desenhaSorte(js) {
  const ass = JSON.stringify(js.map(j => [j.id, j.gf, j.ga, j.log])) + pronto + filtro; if (ass === assSorte) return; assSorte = ass;
  const T = js.filter(j => j.gf != null), S = T.filter(viu), l = filtro === 'vi' ? S : T, falta = porRegistar(js).length;
  const cab = `<div class="cab"><h2>Estatística</h2><div class="seg flt">${[['vi', 'Os que vi'], ['todos', 'Todos']].map(([k, t]) => `<button data-f="${k}" aria-pressed="${filtro === k}">${t}</button>`).join('')}</div></div>`;
  if (!l.length) { $('v-sorte').innerHTML = `${cab}<div class="papel"><section class="ct"><h3>Ainda não registaste jogos</h3><p class="sb">Diz onde viste cada jogo e as tuas estatísticas aparecem aqui. São 23 toques, menos de um minuto.</p>${falta ? '<button class="bt ouro" data-a="monte">Registar jogos</button>' : ''}</section></div>`.replace('23 toques', falta + (falta === 1 ? ' toque' : ' toques')); return; }
  const c = conta(l), e = l.filter(j => letra(j) === 'e').length, d = c.n - c.v - e, gm = l.reduce((s, j) => s + j.gf, 0), gs = l.reduce((s, j) => s + j.ga, 0);
  const res = [['v', c.v, 'vitória', 'vitórias'], ['e', e, 'empate', 'empates'], ['d', d, 'derrota', 'derrotas']];
  const cards = [`<section class="ct lg2"><div class="tres"><div><b>${c.n}</b><span>${c.n === 1 ? 'jogo' : 'jogos'}</span></div><div><b>${c.p}%</b><span>vitórias</span></div><div><b>${gm}</b><span>golos</span></div></div>
    <div class="pilha" role="img" aria-label="${res.map(r => r[1] + ' ' + r[3]).join(', ')}">${res.filter(r => r[1]).map(r => `<i class="${r[0]}" style="flex:${r[1]}"></i>`).join('')}</div><p class="lgd">${res.map(r => `<span><i class="${r[0]}"></i><b>${r[1]}</b> ${r[1] === 1 ? r[2] : r[3]}</span>`).join('')}</p></section>`];
  cards.push(carta_('Últimos jogos', `<div class="fm">${l.slice(-8).map(j => `<button class="${letra(j)}" data-id="${esc(j.id)}" aria-label="${esc(placar(j))}">${LETRA[letra(j)]}</button>`).join('')}</div>`, 'O mais recente está à direita.'));
  const mx = Math.max(3, ...l.map(j => Math.max(j.gf, j.ga)));
  cards.push(carta_('Golos por jogo', `<div class="dois"><p><i class="v"></i><b>${num(gm / c.n)}</b> marcados</p><p><i class="d"></i><b>${num(gs / c.n)}</b> sofridos</p></div>
    <div class="gls">${l.map(j => `<button data-g="${esc(j.id)}" aria-label="${esc(placar(j))}"><span><i class="v" style="height:${100 * j.gf / mx}%"></i></span><span><i class="d" style="height:${100 * j.ga / mx}%"></i></span></button>`).join('')}</div><p class="lei" id="gLei" aria-live="polite">Toca numa coluna para ver o jogo.</p>`));
  if (filtro === 'vi') { const o = ['estadio', 'casa', 'cafe'].map(k => [LOCAIS[k], conta(S.filter(j => j.log.local === k))]).filter(x => x[1].n); cards.push(carta_('Vitórias por sítio', barras(o), 'Onde estavas quando o Sporting ganhou.')); }
  cards.push(carta_('Em casa e fora', barras([['casa', 'Em casa'], ['fora', 'Fora'], ['neutro', 'Campo neutro']].map(([k, t]) => [t, conta(l.filter(j => j.onde === k))]).filter(x => x[1].n))));
  const cs = [...new Set(l.map(j => j.comp))].map(k => { const x = l.filter(j => j.comp === k), y = conta(x), z = x.filter(j => letra(j) === 'e').length; return [k, y.n, y.v, z, y.n - y.v - z]; }).sort((a, b) => b[1] - a[1]);
  cards.push(carta_('Por competição', `<table><thead><tr><th scope="col">Competição</th>${[['J', 'Jogos'], ['V', 'Vitórias'], ['E', 'Empates'], ['D', 'Derrotas']].map(([a, b]) => `<th scope="col"><abbr title="${b}">${a}</abbr></th>`).join('')}</tr></thead><tbody>${cs.map(r => `<tr><th scope="row"><svg class="k-${comp({ comp: r[0] })[0]}" aria-hidden="true"><use href="#c-${comp({ comp: r[0] })[0]}"/></svg>${esc(r[0])}</th>${r.slice(1).map(n => `<td>${n}</td>`).join('')}</tr>`).join('')}</tbody></table>`));
  if (filtro === 'vi') {
    const g = {}; S.forEach(j => (j.log.quem || []).forEach(q => { const k = q.toLocaleLowerCase('pt'); (g[k] ??= { t: q, l: [] }).l.push(j); }));
    const p = Object.values(g).map(x => [x.t, conta(x.l)]).sort((a, b) => b[1].n - a[1].n || b[1].p - a[1].p).slice(0, 6);
    cards.push(carta_('Com quem vês', p.length ? barras(p) : '<p class="sb">Junta a companhia a um jogo, na Época, e ela aparece aqui.</p>', p.length ? 'Percentagem de vitórias com cada pessoa.' : ''));
    const R = S.filter(j => j.log.nota);
    if (R.length) cards.push(carta_('As tuas notas', `<div class="nts">${R.slice(-12).map(j => `<button data-id="${esc(j.id)}" aria-label="${esc(placar(j))}, nota ${+j.log.nota}"><b>${+j.log.nota}</b><i class="${letra(j)}" style="height:${+j.log.nota * 9}px"></i></button>`).join('')}</div>`, `Média de ${num(media(R.map(j => j.log.nota)))} em ${plural(R.length)}. A cor é a do resultado.`));
  }
  const dif = [...l].sort((a, b) => (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf), mv = dif[0], pd = dif.at(-1), [sp, spa] = serie(l, x => x !== 'd'), [sv] = serie(l, x => x === 'v'), m = {};
  S.forEach(j => j.log.mvp && (m[j.log.mvp] = (m[j.log.mvp] || 0) + 1)); const mm = Object.entries(m).sort((a, b) => b[1] - a[1])[0];
  const rec = [letra(mv) === 'v' && ['Maior vitória', placar(mv), mv.id], letra(pd) === 'd' && ['Pior derrota', placar(pd), pd.id], ['Vitórias seguidas', sv], ['Maior série sem perder', sp], ['Série atual sem perder', spa], ['Sem sofrer golos', plural(l.filter(j => !j.ga).length)], filtro === 'vi' && mm && ['O teu melhor em campo', `${mm[0]} (${mm[1]})`]].filter(Boolean);
  cards.push(carta_('Recordes', `<dl>${rec.map(([t, v]) => `<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`));
  $('v-sorte').innerHTML = `${cab}<div class="papel">${cards.join('')}<button class="bt escuro" data-a="partilha">Partilhar a minha época</button></div>`;
}
$('v-sorte').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const { a, f, g, id } = b.dataset;
  if (f) { filtro = f; desenhaSorte(jogos()); } else if (a === 'monte') abreMonte(); else if (a === 'partilha') partilha(b); else if (id) abre(id);
  else if (g) { const j = jogos().find(x => x.id === g); $('v-sorte').querySelectorAll('.gls .on').forEach(x => x.classList.remove('on')); b.classList.add('on'); $('gLei').innerHTML = `<b>${esc(placar(j))}</b>, ${esc(dia(j))}`; }
};

// Cartão para partilhar, com o cachecol da entrada
async function cartao() {
  const l = jogos().filter(j => j.gf != null && (filtro === 'todos' || viu(j))), x = conta(l), c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, g = c.getContext('2d');
  await Promise.all(['900 100px "Sofia Sans Extra Condensed"', '700 40px "Sofia Sans"'].map(f => document.fonts.load(f)));
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0a6b48'); gr.addColorStop(1, '#00302a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.translate(880, -90); g.rotate(0.09); g.shadowColor = '#0009'; g.shadowBlur = 40; g.shadowOffsetX = 24; g.shadowOffsetY = 24; g.drawImage(textura('leao', 1420 / 300).tela, -150, 0, 300, 1420); g.restore();
  g.fillStyle = '#eef4ee'; g.font = '900 150px "Sofia Sans Extra Condensed"'; g.fillText('A minha', 70, 220); g.fillText('época', 70, 352);
  [[x.n, filtro === 'vi' ? 'jogos vistos' : 'jogos'], [x.p + '%', 'de vitórias'], [l.reduce((s, j) => s + j.gf, 0), 'golos do Sporting']].forEach(([n, t], i) => { const y = 620 + i * 230; g.font = '900 190px "Sofia Sans Extra Condensed"'; g.fillStyle = '#ffca3a'; g.fillText(n, 66, y); g.font = '700 40px "Sofia Sans"'; g.fillStyle = '#eef4ee'; g.fillText(t, 72, y + 54); });
  return new Promise(r => c.toBlob(r, 'image/png'));
}
let blob = null;
async function partilha(b) {
  try {
    blob = blob?.k === assSorte ? blob : { k: assSorte, b: await cartao() };
    const f = new File([blob.b], 'epoca.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] });
    const a = document.createElement('a'), u = URL.createObjectURL(blob.b); a.href = u; a.download = 'epoca.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); avisa('Imagem guardada nas transferências.');
  } catch (e) { if (e.name === 'NotAllowedError') b.textContent = 'Imagem pronta, toca para partilhar'; else if (e.name !== 'AbortError') { console.error(e); avisa('Não consegui criar a imagem.'); } }
}

// ---------- Grupo ----------
let convite = '', aba = 'palpites';
const erroG = t => { $('gErro').textContent = $('ogErro').textContent = t; if (t && !janela()) avisa(t); };
document.querySelectorAll('[data-fecha]').forEach(b => b.onclick = () => b.closest('dialog').close());
function abreEntraG(novo) { erroG(''); $('egTit').textContent = novo ? 'Criar um grupo' : 'Entrar num grupo'; $('fCria').hidden = !novo; $('fJunta').hidden = novo; $('gCod').value = convite; $('dEntraG').showModal(); }
function abreOpG() { erroG(''); $('ogTit').textContent = grupo?.nome || 'O teu grupo'; $('gCodigo').textContent = perfil.grupo; $('gSai').textContent = 'Sair do grupo'; $('gSai').dataset.c = ''; $('dOpG').showModal(); }
$('v-grupo').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const { a, aba: ab, pa, of } = b.dataset, j = jogos().find(x => x.id === (pa || of));
  if (ab) { aba = ab; desenhaGrupo(); } else if (j) abrePalpite(j, !!of); else if (a === 'criar') abreEntraG(true); else if (a === 'entrar') abreEntraG(false); else if (a === 'opcoes') abreOpG(); else if (a === 'hist') abreHist();
};
function desenhaGrupo() {
  const v = $('v-grupo'), corre = v.querySelector('.rank')?.scrollTop || 0;
  if (!perfil?.grupo) {
    const c = proxCasa();
    v.innerHTML = `<h2>Palpites</h2><p class="intro">Quantos espectadores estão no estádio? Nos jogos em casa, quem ficar mais perto ganha 1 ponto.</p>${c ? `<div class="palpite"><p>${textoConta(c)}</p><span class="n pconta"></span><h3>${esc(c.adv)}</h3><p>${esc(quandoTxt(c))}</p></div>` : ''}
      <div class="fundo"><button class="bt ouro" data-a="criar">Criar um grupo</button><button class="bt vazio" data-a="entrar">Tenho um código</button></div>`;
    return relogio();
  }
  const l = membros.map(m => ({ ...m, ok: m.nS >= 5, p: m.nS ? Math.round(100 * m.vS / m.nS) : 0 })).sort((a, b) => b.ok - a.ok || (a.ok ? b.p - a.p : 0) || b.nS - a.nS || String(a.nome).localeCompare(b.nome, 'pt'));
  const vit = `<p class="intro">Vitórias do Sporting nos jogos que cada um viu. Mínimo de 5 jogos.</p><div class="rank">${l.map((m, i) => `<div class="pos${m.id === user?.uid ? ' eu' : ''}${m.ok && !i ? ' lider' : ''}"><span class="n">${m.ok ? i + 1 : ''}</span><div><h3>${esc(m.nome)}</h3><small>${m.ok ? `${+m.vS} vitórias em ${plural(+m.nS)}` : `Faltam ${5 - m.nS} para entrar`}</small></div><span class="n p">${m.ok ? m.p + '%' : ''}</span></div>`).join('')}</div>`;
  v.innerHTML = `<div class="tg"><h2>${esc(grupo?.nome || 'O teu grupo')}</h2><button class="bt suave" data-a="opcoes">Convidar</button></div><div class="seg abas">${[['palpites', 'Palpites'], ['vitorias', 'Vitórias']].map(([k, t]) => `<button data-aba="${k}" aria-pressed="${aba === k}">${t}</button>`).join('')}</div>${aba === 'palpites' ? palpitesHtml() : vit}`;
  const r = v.querySelector('.rank'); if (r) r.scrollTop = corre; relogio();
}
$('fJunta').onsubmit = junta; $('fCria').onsubmit = cria;
$('gConvida').onclick = () => convida(); $('gSai').onclick = () => saiGrupo(); $('gPontos').onclick = () => { $('dOpG').close(); abrePontos(); };
let ultimo = '';
async function sincroniza(js) {
  if (!pronto || !perfil?.grupo || !grupo) return;
  const f = js.filter(j => j.gf != null && j.log?.local), s = conta(f.filter(viu)), n = conta(f.filter(j => !viu(j)));
  const d = { nome: perfil.nome, nS: s.n, vS: s.v, nN: n.n, vN: n.v }, k = perfil.grupo + JSON.stringify(d);
  if (k === ultimo) return; ultimo = k;
  try { await F.setDoc(F.doc(fs, 'grupos', perfil.grupo, 'membros', user.uid), d); } catch (e) { console.error(e); ultimo = ''; }
}
async function ligaGrupo() {
  paraGrupo?.(); paraGrupo = null; paraEsp?.(); paraEsp = null; esp = {}; meus = {}; membros = []; grupo = null; ultimo = ''; desenhaGrupo();
  const cod = perfil?.grupo, uid = user?.uid; if (!cod) return;
  try {
    const g = await F.getDoc(F.doc(fs, 'grupos', cod)); if (user?.uid !== uid || perfil?.grupo !== cod) return;
    if (!g.exists()) return erroG('Este grupo já não existe.');
    grupo = g.data();
    const eu = F.doc(fs, 'grupos', cod, 'membros', uid); // A linha própria tem de existir antes de ler as dos outros
    if (!(await F.getDoc(eu).catch(() => null))?.exists()) await F.setDoc(eu, { nome: perfil.nome, nS: 0, vS: 0, nN: 0, vN: 0 });
    if (user?.uid !== uid || perfil?.grupo !== cod) return;
    paraGrupo = F.onSnapshot(F.collection(fs, 'grupos', cod, 'membros'), s => { membros = s.docs.map(d => ({ ...d.data(), id: d.id })); desenhaGrupo(); }, e => { console.error(e); erroG('Não consegui ler a classificação.'); });
    ligaEsp(); desenha();
  } catch (e) { console.error(e); erroG('Não consegui abrir o grupo. Verifica a ligação.'); }
}
const gravaPerfil = d => F.setDoc(F.doc(fs, 'utilizadores', user.uid), d);
async function junta(e) {
  e.preventDefault(); erroG(''); const c = $('gCod').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{8}$/.test(c)) return erroG('O código tem 8 letras ou números.');
  let ha = false; if (!await grava(async () => { ha = (await F.getDoc(F.doc(fs, 'grupos', c))).exists(); }, erroG)) return;
  if (!ha) return erroG('Não encontrei nenhum grupo com esse código.');
  const p = { ...perfil, grupo: c }; if (await grava(() => gravaPerfil(p), erroG)) { perfil = p; convite = ''; history.replaceState(null, '', location.pathname); $('dEntraG').close(); ligaGrupo(); }
}
async function cria(e) {
  e.preventDefault(); erroG(''); const nome = $('gNome').value.trim(); if (!nome) return erroG('Dá um nome ao grupo.');
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', c = [...crypto.getRandomValues(new Uint32Array(8))].map(x => abc[x % abc.length]).join(''), p = { ...perfil, grupo: c };
  if (await grava(async () => { await F.setDoc(F.doc(fs, 'grupos', c), { nome, criador: user.uid }); await gravaPerfil(p); }, erroG)) { perfil = p; $('gNome').value = ''; $('dEntraG').close(); ligaGrupo(); }
}
async function convida() {
  const url = location.origin + location.pathname + '#grupo-' + perfil.grupo;
  try { if (navigator.share) return await navigator.share({ title: 'Fila Verde', text: `Junta-te ao grupo ${grupo?.nome || ''} na Fila Verde`, url }); await navigator.clipboard.writeText(url); avisa('Link copiado. Envia-o aos teus amigos.'); }
  catch (e) { if (e.name !== 'AbortError') erroG('Copia este link: ' + url); }
}
async function saiGrupo() {
  const b = $('gSai'); if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = 'Confirmar saída'; return; }
  const c = perfil.grupo, p = { ...perfil, grupo: null }; paraGrupo?.(); paraGrupo = null; paraEsp?.(); paraEsp = null;
  if (await grava(async () => { await F.deleteDoc(F.doc(fs, 'grupos', c, 'membros', user.uid)); await gravaPerfil(p); }, erroG)) perfil = p; $('dOpG').close(); ligaGrupo();
}

function desenha() {
  if (!user) return; const js = jogos();
  $('bConta').textContent = (perfil?.nome || user.email || '?')[0].toUpperCase();
  desenhaHoje(js); desenhaEpoca(js); desenhaSorte(js); desenhaGrupo(); sincroniza(js); if (pronto) copia.poe(user.uid);
}

// ---------- Registo passo a passo ----------
let fx = null;
const rascunhos = new Map(); // Fechar a meio não deita fora o que já foi preenchido
function passos() {
  const { j, d } = fx, fim = j.gf != null || comecou(j);
  const p = ['onde']; if (!j.oficial && fim) p.push('resultado'); if (d.local === 'nao') return p;
  if (fim) p.push('nota', 'mvp'); p.push('quem'); return p;
}
const TIT = { onde: 'Onde viste?', resultado: 'Como ficou?', nota: 'Que nota lhe dás?', mvp: 'Quem foi o melhor?', quem: 'Com quem?' };
function abreFluxo(id, passo = 'onde') {
  const j = jogos().find(x => x.id === id); if (!j || !pronto) return;
  fx = { j, d: { quem: [], com: '', mvp: '', nota: null, ...structuredClone(j.log || {}), ...rascunhos.get(id) }, p: passo }; passo_.i = null; $('dFluxo').showModal(); passo_();
}
function abre(id) { const j = jogos().find(x => x.id === id); if (!j || !pronto) return; j.log?.local && j.gf != null ? abreBilhete(j) : j.gf == null && !comecou(j) ? abreIda(j) : abreFluxo(id); }
const nomes = () => [...new Set(Object.values(logs).flatMap(l => l.quem || []))];
const lista = t => { const v = new Map(); t.split(',').map(x => x.trim()).filter(Boolean).forEach(x => { const k = x.toLocaleLowerCase('pt'); v.has(k) || v.set(k, x); }); return [...v.values()]; };
function passo_(foco = true) {
  const { j, d, p } = fx, ps = passos(), i = ps.indexOf(p), c = $('fCorpo'), fut = j.gf == null && !comecou(j);
  $('fProg').innerHTML = ps.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('');
  $('fVolta').style.visibility = i ? '' : 'hidden'; $('fErro').textContent = '';
  $('fJogoTxt').textContent = `${j.adv}, ${dia(j)}${j.oficial ? ', ' + marcador(j) : ''}`;
  $('fTit').textContent = p === 'onde' && fut ? 'Onde vais ver?' : TIT[p];
  const antes = passo_.i; passo_.i = i; if (antes != null && antes !== i) requestAnimationFrame(() => { const de = { opacity: 0, transform: `translateX(${i > antes ? 36 : -36}px)` }; anima(c, de); anima($('fTit'), de); });
  const ult = i === ps.length - 1; $('fSeg').textContent = ult ? 'Guardar' : 'Continuar'; $('fJa').hidden = ult || !d.local; $('fSeg').disabled = p === 'onde' && !d.local;
  if (p === 'onde') c.innerHTML = `<div class="locais">${botoesLocal(d.local, fut ? 'Não vou' : 'Não vi')}</div>`;
  if (p === 'resultado') {
    const l = [['gf', 'Sporting'], ['ga', j.adv]]; if (j.onde === 'fora') l.reverse();
    c.innerHTML = `<div class="golos">${l.map(([k, t]) => `<div><p>${esc(t)}</p><span class="n" id="g-${k}" aria-live="polite">${d[k] ?? 0}</span><div><button type="button" data-g="${k}" data-s="-1" aria-label="Menos um golo, ${esc(t)}">−</button><button type="button" data-g="${k}" data-s="1" aria-label="Mais um golo, ${esc(t)}">+</button></div></div>`).join('')}</div>`;
    d.gf ??= 0; d.ga ??= 0;
  }
  if (p === 'nota') {
    c.innerHTML = `<div class="nota"><span class="n" id="notaN">${d.nota ?? '?'}</span><p id="notaT">${d.nota ? NOTAS[d.nota] : 'Arrasta para dar nota'}</p></div><input type="range" id="notaR" min="1" max="10" step="1" value="${d.nota ?? 5}" aria-label="Nota do jogo">`;
    const r = $('notaR'), f = () => { d.nota = +r.value; $('notaN').textContent = d.nota; $('notaT').textContent = NOTAS[d.nota]; r.setAttribute('aria-valuetext', d.nota + ', ' + NOTAS[d.nota]); }; r.oninput = f; r.onclick = f;
  }
  if (p === 'mvp') {
    const o = d.mvp && !PLANTEL.includes(d.mvp) ? d.mvp : '';
    c.innerHTML = `<div class="chips">${PLANTEL.map(n => `<button type="button" data-m="${esc(n)}" aria-pressed="${d.mvp === n}">${esc(n)}</button>`).join('')}</div><label for="mvpO">Outro jogador<input id="mvpO" maxlength="60" autocomplete="off" value="${esc(o)}"></label>`;
    $('mvpO').oninput = e => { d.mvp = e.target.value; c.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', 'false')); };
  }
  if (p === 'quem') {
    const n = nomes().slice(0, 14);
    c.innerHTML = `<label for="fQuem">Nomes, separados por vírgulas<input id="fQuem" maxlength="200" autocomplete="off" placeholder="Pai, Rita" value="${esc(d.quem.join(', '))}"></label>${n.length ? `<div class="chips">${n.map(x => `<button type="button" data-n="${esc(x)}" aria-pressed="${d.quem.includes(x)}">${esc(x)}</button>`).join('')}</div>` : ''}${fut ? '' : `<label for="fCom">Uma frase para te lembrares deste jogo<textarea id="fCom" rows="3" maxlength="300">${esc(d.com)}</textarea></label>`}`;
    $('fQuem').oninput = e => { d.quem = lista(e.target.value); c.querySelectorAll('[data-n]').forEach(b => b.setAttribute('aria-pressed', String(d.quem.includes(b.dataset.n)))); }; if ($('fCom')) $('fCom').oninput = e => d.com = e.target.value;
  }
  if (foco) { $('dFluxo').scrollTop = 0; $('fTit').focus(); }
}
$('fCorpo').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = fx.d;
  if (b.dataset.l) { d.local = b.dataset.l; const ps = passos(); if (ps.length > 1) { fx.p = ps[1]; passo_(); } else passo_(false); }
  if (b.dataset.g) { const k = b.dataset.g; d[k] = Math.max(0, Math.min(30, d[k] + +b.dataset.s)); $('g-' + k).textContent = d[k]; }
  if (b.dataset.m) { d.mvp = d.mvp === b.dataset.m ? '' : b.dataset.m; $('mvpO').value = ''; $('fCorpo').querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.m === d.mvp))); }
  if (b.dataset.n) { const n = b.dataset.n; d.quem = d.quem.includes(n) ? d.quem.filter(x => x !== n) : [...d.quem, n]; $('fQuem').value = d.quem.join(', '); b.setAttribute('aria-pressed', String(d.quem.includes(n))); }
};
$('fVolta').onclick = () => { const ps = passos(); fx.p = ps[Math.max(0, ps.indexOf(fx.p) - 1)]; passo_(); };
$('fFecha').onclick = () => $('dFluxo').close();
$('dFluxo').onclose = () => { if (fx) rascunhos.set(fx.j.id, fx.d); };
// Depois de registar, diz o que aquele jogo mudou para a pessoa
const efeito = (local, sem) => conta(jogos().filter(j => j.id !== sem && j.gf != null && j.log?.local === local));
function impacto(j, era) {
  const l = j.log.local; if (j.gf == null) return 'Guardado. Falta só o resultado.';
  const abre = { v: 'Mais uma vitória.', e: 'Empate registado.', d: 'Esta dói.' }[letra(j)];
  const n = efeito(l), onde = { estadio: 'No estádio', casa: 'No sofá', cafe: 'No café', nao: 'Sem ti a ver' }[l];
  return n.n < 4 ? abre : `${abre} ${onde}, ${n.p === era.p ? `continuas com ${n.p}%` : `passaste de ${era.p}% para ${n.p}%`} de vitórias.`;
}
async function guardaFluxo() {
  const { j, d } = fx; if (!d.local) return;
  const fim = j.gf != null || comecou(j), limpo = { local: d.local, nota: d.nota ?? null, mvp: (d.mvp || '').trim(), quem: d.quem, com: (d.com || '').trim() };
  if (d.local === 'nao') Object.assign(limpo, { nota: null, mvp: '', quem: [] });
  if (!j.oficial && fim && Number.isInteger(d.gf) && Number.isInteger(d.ga)) { limpo.gf = d.gf; limpo.ga = d.ga; }
  $('fSeg').disabled = $('fJa').disabled = true;
  const ok = await poeLog(j.id, limpo, t => $('fErro').textContent = t); $('fSeg').disabled = $('fJa').disabled = false;
  if (!ok) return; const era = efeito(d.local, j.id); logs = { ...logs, [j.id]: limpo }; const novo = !j.log?.local || j.gf == null; fx = null; rascunhos.delete(j.id); guardado('dFluxo', $('fJa').matches(':focus') && !$('fJa').hidden ? $('fJa') : $('fSeg')); desenha();
  if (fim && vista === 'hoje') setTimeout(() => celebra(j.id), 850);
  if (ok === 'ok') avisa(fim && novo ? impacto(jogos().find(x => x.id === j.id), era) : 'Guardado.');
}
$('fFluxo').onsubmit = e => { e.preventDefault(); const ps = passos(), i = ps.indexOf(fx.p); if (i < ps.length - 1) { fx.p = ps[i + 1]; passo_(); } else guardaFluxo(); };
$('fJa').onclick = guardaFluxo;

// ---------- Onde vou ver e com quem ----------
let ida = null;
function abreIda(j) {
  if (!j || !pronto) return; const q = [...(j.log?.quem || [])]; ida = { j, local: j.log?.local || null, quem: q, nomes: lista([...q, ...nomes()].join(',')).slice(0, 16) };
  $('iJogo').textContent = `${j.adv}, ${dia(j)}${j.hora ? ', ' + j.hora : ''}`; $('iErro').textContent = ''; $('iNovo').value = ''; desenhaIda(); $('dIda').showModal();
}
function desenhaIda() {
  $('iLocais').innerHTML = botoesLocal(ida.local, 'Não vou'); $('iQuem').hidden = ida.local === 'nao';
  $('iNomes').innerHTML = ida.nomes.map(n => `<button type="button" data-n="${esc(n)}" aria-pressed="${ida.quem.includes(n)}">${esc(n)}</button>`).join('');
}
$('iLocais').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { ida.local = b.dataset.l; $('iErro').textContent = ''; desenhaIda(); } };
$('iNomes').onclick = e => { const n = e.target.closest('[data-n]')?.dataset.n; if (n) { ida.quem = ida.quem.includes(n) ? ida.quem.filter(x => x !== n) : [...ida.quem, n]; desenhaIda(); } };
const juntaNome = () => {
  for (const n of lista($('iNovo').value)) { const ha = ida.nomes.find(x => x.toLocaleLowerCase('pt') === n.toLocaleLowerCase('pt')) || n; if (!ida.nomes.includes(ha)) ida.nomes.push(ha); if (!ida.quem.includes(ha)) ida.quem.push(ha); }
  $('iNovo').value = ''; desenhaIda();
};
$('iJunta').onclick = juntaNome; $('iNovo').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); juntaNome(); } }; $('iFecha').onclick = () => $('dIda').close();
$('fIda').onsubmit = async e => {
  e.preventDefault(); juntaNome(); const { j, local, quem } = ida; if (!local) return $('iErro').textContent = 'Escolhe onde vais ver.';
  const d = { ...j.log, local, quem: local === 'nao' ? [] : quem }; $('iOk').disabled = true; const ok = await poeLog(j.id, d, t => $('iErro').textContent = t); $('iOk').disabled = false;
  if (ok) { logs = { ...logs, [j.id]: d }; guardado('dIda', $('iOk')); desenha(); }
};

// ---------- Jogos antigos ----------
let monte = null;
function abreMonte() { if (!pronto) return; const l = porRegistar(jogos()).reverse(); if (!l.length) return; monte = { l, i: 0 }; $('mErro').textContent = ''; $('dMonte').showModal(); carta(); }
function carta() {
  const { l, i } = monte, j = l[i]; $('mVolta').style.visibility = i ? '' : 'hidden'; $('mProg').textContent = j ? `${i + 1} de ${l.length}` : '';
  $('mResto').hidden = !j; $('mResto').dataset.c = ''; $('mResto').textContent = 'Não vi mais nenhum dos que faltam';
  $('mTit').textContent = j ? 'Onde viste este?' : 'Está tudo registado';
  $('mCarta').innerHTML = j ? `<div class="carta"><h3>${esc(j.adv)}</h3><span class="n">${marcador(j)}</span><p>${esc(dia(j))}<br>${compEstadio(j)}</p></div>` : `<div class="carta"><p>O teu caminho tem agora todos os jogos. Podes juntar notas e companhia a cada um na Época.</p><button type="button" class="bt ouro" id="mVer" style="margin-top:24px">Ver estatísticas</button></div>`;
  $('mLocais').innerHTML = j ? botoesLocal(logs[j.id]?.local) : ''; if (!j) $('mVer').onclick = () => { $('dMonte').close(); mudaVista('sorte'); };
}
$('mLocais').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; const j = monte.l[monte.i], d = { ...logs[j.id], local: b.dataset.l }; logs = { ...logs, [j.id]: d }; poeLog(j.id, d, t => $('mErro').textContent = `${j.adv}: ${t}`); monte.i++; carta(); };
$('mResto').onclick = () => {
  const b = $('mResto'), r = monte.l.slice(monte.i); if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = `Confirmar: não vi ${r.length === 1 ? 'este jogo' : 'estes ' + r.length + ' jogos'}`; return; }
  for (const j of r) { const d = { ...logs[j.id], local: 'nao' }; logs = { ...logs, [j.id]: d }; poeLog(j.id, d, t => $('mErro').textContent = `${j.adv}: ${t}`); }
  monte.i = monte.l.length; carta();
};
$('mVolta').onclick = () => { monte.i--; carta(); }; $('mFecha').onclick = () => $('dMonte').close(); $('dMonte').onclose = () => desenha();

// ---------- Bilhete ----------
let bj = null;
function abreBilhete(j) {
  bj = j; const l = j.log, casa = ['Sporting', +j.gf], fora = [j.adv, +j.ga], eq = j.onde === 'fora' ? [fora, casa] : [casa, fora];
  $('bCorpo').innerHTML = `<div class="bilhete"><div class="riscas"></div><div class="c"><p style="margin:0 0 14px">${esc(dia(j, { weekday: 'long', day: 'numeric', month: 'long' }))}<br>${compEstadio(j)}</p><div class="eq">${eq.map(([n, g]) => `<h3>${esc(n)}</h3><span class="n">${g}</span>`).join('')}</div>${l.com ? `<p><q>${esc(l.com)}</q></p>` : ''}${l.quem?.length ? `<p>Com ${esc(l.quem.join(', '))}</p>` : ''}</div><div class="talao"><span><b>${LOCAIS[l.local]}</b><small>lugar</small></span>${l.nota ? `<span><b>${+l.nota} em 10</b><small>nota</small></span>` : ''}${l.mvp ? `<span><b>${esc(l.mvp)}</b><small>melhor em campo</small></span>` : ''}</div></div>`;

  $('bErro').textContent = ''; $('bApaga').textContent = 'Apagar'; $('dBilhete').showModal();
}
$('bFecha').onclick = () => $('dBilhete').close(); $('bEdita').onclick = () => { abreFluxo(bj.id); $('dBilhete').close(); };
$('bApaga').onclick = async () => { const b = $('bApaga'); if (b.textContent !== 'Confirmar') { b.textContent = 'Confirmar'; return; } if (await tiraLog(bj.id, t => $('bErro').textContent = t)) { const c = { ...logs }; delete c[bj.id]; logs = c; $('dBilhete').close(); desenha(); } };

// ---------- Jogo novo ----------
let nOnde = null;
const segOnde = () => $('nOnde').innerHTML = Object.entries(ONDE).map(([k, t]) => `<button type="button" data-o="${k}" aria-pressed="${nOnde === k}">${t}</button>`).join('');
const abreNovo = () => { if (!pronto) return; nOnde = null; segOnde(); $('fNovo').reset(); $('nErro').textContent = ''; $('dNovo').showModal(); };
$('nOnde').onclick = e => { const b = e.target.closest('[data-o]'); if (b) { nOnde = b.dataset.o; segOnde(); } }; $('nFecha').onclick = () => $('dNovo').close();
$('fNovo').onsubmit = async e => {
  e.preventDefault(); const d = { adv: $('nAdv').value.trim(), comp: $('nComp').value, data: $('nData').value, hora: $('nHora').value, onde: nOnde }, id = 'x' + d.data;
  if (!d.adv || !d.data || !d.onde) return $('nErro').textContent = 'Preenche o adversário, a data e onde se joga.';
  if ([...BASE, ...extra].some(j => j.data === d.data)) return $('nErro').textContent = 'Já existe um jogo nessa data.';
  if (await gravaJa(() => F.setDoc(cam('jogos', id), d), t => $('nErro').textContent = t)) { extra = [...extra.filter(x => x.id !== id), { ...d, id, gf: null, ga: null }]; $('dNovo').close(); desenha(); avisa('Jogo adicionado.'); }
};

// ---------- Conta ----------
$('bConta').onclick=()=>{if(!user)return;$('cMail').textContent=user.email;$('cNome').value=perfil?.nome||'';$('cPass').value='';$('cErro').textContent='';$('dConta').showModal()};
$('cFecha').onclick=()=>$('dConta').close();
$('cSai').onclick=async()=>{
  // Não deixa sair com registos por enviar, nem deixa dados no aparelho
  const ok=await Promise.race([F.waitForPendingWrites(fs).then(()=>1),new Promise(r=>setTimeout(r,4000))]);
  if(!ok)return erroC('Tens registos por enviar. Liga-te à internet antes de terminares a sessão.');
  limpa();await A.signOut(auth);await limpaAparelho()};
async function limpaAparelho(){copia.tira();try{await F.terminate(fs);await F.clearIndexedDbPersistence(fs)}catch(e){console.error(e)}location.reload()}
const erroC=t=>$('cErro').textContent=t;
$('fConta').onsubmit=async e=>{e.preventDefault();const nome=$('cNome').value.trim();if(!nome)return erroC('Escreve uma alcunha.');
  const p={...perfil,nome};if(await grava(()=>gravaPerfil(p),erroC)){perfil=p;guardado('dConta',e.submitter||$('fConta').querySelector('.ouro'));desenha()}};
$('cApaga').onclick=async()=>{erroC('');const b=$('cApaga');b.disabled=true;
  try{await A.reauthenticateWithCredential(user,A.EmailAuthProvider.credential(user.email,$('cPass').value));
    for(const f of paraDados)f();paraDados=[];paraGrupo?.();paraGrupo=null;pronto=false;paraEsp?.();paraEsp=null;
    if(perfil?.grupo)await F.deleteDoc(F.doc(fs,'grupos',perfil.grupo,'membros',user.uid));
    for(const c of ['logs','jogos'])for(const d of (await F.getDocs(F.collection(fs,'utilizadores',user.uid,c))).docs)await F.deleteDoc(d.ref);
    await F.deleteDoc(F.doc(fs,'utilizadores',user.uid));await A.deleteUser(user);await limpaAparelho()}
  catch(e){console.error(e);erroC(ERROS[e.code]||'Não consegui apagar tudo. Recarrega a página e tenta outra vez.')}finally{b.disabled=false}};

// ---------- Entrada ----------
const ERROS={'auth/invalid-credential':'Email ou palavra-passe errados.','auth/wrong-password':'Email ou palavra-passe errados.','auth/user-not-found':'Email ou palavra-passe errados.','auth/missing-password':'Escreve a palavra-passe.','auth/invalid-email':'Esse email não parece válido.','auth/email-already-in-use':'Já existe uma conta com esse email. Entra em vez de criar.','auth/weak-password':'A palavra-passe tem de ter pelo menos 6 caracteres.','auth/password-does-not-meet-requirements':'Escolhe uma palavra-passe mais forte.','auth/too-many-requests':'Demasiadas tentativas. Espera uns minutos.','auth/network-request-failed':'Sem ligação à internet.','auth/operation-not-allowed':'A entrada por email ainda não está ativa no Firebase.'};
let criar = false;
function formulario(c) {
  criar = c; $('eInicio').hidden = true; $('fEntrada').hidden = false; $('lbNome').hidden = !c; $('eOk').textContent = c ? 'Criar conta' : 'Entrar';
  $('eTroca').textContent = c ? 'Já tenho conta' : 'Criar conta'; $('eEsqueci').hidden = c; $('ePass').autocomplete = c ? 'new-password' : 'current-password'; $('eMsg').textContent = '';
}
$('eNova').onclick = () => formulario(true); $('eJa').onclick = () => formulario(false); $('eTroca').onclick = () => formulario(!criar);
$('fEntrada').onsubmit = async e => {
  e.preventDefault(); $('eMsg').textContent = ''; const m = $('eMail').value.trim(), p = $('ePass').value;
  if (criar && !$('eNome').value.trim()) return $('eMsg').textContent = 'Escolhe uma alcunha.';
  $('eOk').disabled = true; nomeNovo = criar ? $('eNome').value.trim() : '';
  try { await (criar ? A.createUserWithEmailAndPassword : A.signInWithEmailAndPassword)(auth, m, p); $('ePass').value = ''; }
  catch (x) { console.error(x); nomeNovo = ''; $('eMsg').textContent = ERROS[x.code] || 'Não consegui entrar. Tenta outra vez.'; }
  $('eOk').disabled = false;
};
$('eEsqueci').onclick = async () => { const m = $('eMail').value.trim(); if (!m) return $('eMsg').textContent = 'Escreve primeiro o teu email.'; try { await A.sendPasswordResetEmail(auth, m); $('eMsg').textContent = 'Se houver conta com esse email, vais receber um link. Vê também no spam.'; } catch (x) { $('eMsg').textContent = ERROS[x.code] || 'Não consegui enviar o email.'; } };

function limpa() {
  for (const f of paraDados) f(); paraDados = []; paraGrupo?.(); paraGrupo = null; paraEsp?.(); paraEsp = null; esp = {}; meus = {}; assMapa = ''; proximo = null; aba = 'palpites'; logs = {}; extra = []; pronto = false; perfil = null; grupo = null; membros = []; ultimo = ''; assSorte = ''; avisa('');
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
}
async function entra(u) {
  limpa(); user = u; $('eCarrega').hidden = true; $('eInicio').hidden = !!u; $('fEntrada').hidden = true; $('entrada').hidden = !!u; $('app').hidden = !u; prende(); capa.mostra(!u); if (!u) { caiu = false; clearTimeout(tCai); galh.guarda(); galh.mostra(false); }
  if (!u) { return; }
  const c = copia.le(u.uid); if (c) { logs = c.logs || {}; extra = c.extra || []; }
  mudaVista('hoje'); desenha(); vaiAoProximo();
  const uid = u.uid, t = setTimeout(() => { if (Object.keys(logs).length) { pronto = true; desenha(); avisa('Rede fraca. Estás a ver os registos guardados no telemóvel.'); } else avisa('Os registos estão a demorar a carregar. Verifica a ligação à internet.', true); }, 7000);
  const erro = e => { console.error(e); clearTimeout(t); avisa('Não consegui ler os teus registos. Recarrega a página.', true); };
  const ok = {}, chega = (k, s) => { if (!s.metadata.fromCache || (!navigator.onLine && !s.empty)) ok[k] = 1; if (k === 'a' && ok.a && !navigator.onLine) ok.b = 1; if (ok.a && ok.b) { clearTimeout(t); if (!pronto) avisa(''); pronto = true; } if (!$('dMonte').open) desenha(); };
  const ouve = (c, k, f) => paraDados.push(F.onSnapshot(F.collection(fs, 'utilizadores', uid, c), { includeMetadataChanges: true }, s => { f(s); chega(k, s); }, erro));
  paraDados.push(() => clearTimeout(t));
  const vazio = s => s.metadata.fromCache && s.empty && !pronto; // Ainda não é a resposta verdadeira
  ouve('logs', 'a', s => vazio(s) || (logs = Object.fromEntries(s.docs.map(d => [d.id, d.data()]))));
  ouve('jogos', 'b', s => vazio(s) || (extra = s.docs.map(d => ({ ...d.data(), id: d.id, gf: null, ga: null })).filter(j => /^\d{4}-\d\d-\d\d$/.test(j.data))));
  try {
    const s = await F.getDoc(F.doc(fs, 'utilizadores', uid)); if (user?.uid !== uid) return;
    if (s.exists()) perfil = s.data(); else { perfil = { nome: nomeNovo || u.email.split('@')[0].slice(0, 24), grupo: null }; await gravaPerfil(perfil); }
    nomeNovo = ''; const h = location.hash.match(/^#grupo-([A-Z0-9]{8})$/);
    if (h && !perfil.grupo) { convite = h[1]; mudaVista('grupo'); abreEntraG(false); }
    await ligaGrupo(); desenha();
  } catch (e) { erro(e); }
}
setInterval(relogio, 1000);
let antes = ''; // Redesenha quando o jogo começa ou muda o dia
setInterval(() => { const c = proxCasa(), k = hojeStr() + (proximo && comecou(proximo)) + (c ? c.id + aberto(c) : ''); if (k !== antes) { if (user && !janela()) { antes = k; desenha(); } } }, 5000);
addEventListener('resize', () => user && desenhaHoje(jogos())); document.fonts?.ready.then(() => { ajuste = ''; if (user) desenhaHoje(jogos()); });
prende(); $('entrada').hidden || capa.mostra(true);
(async()=>{
  const c=window.FIREBASE_CONFIG;
  if(!c?.apiKey)return $('eCarrega').textContent='Falta preencher o ficheiro config.js.';
  try{
    const v='https://www.gstatic.com/firebasejs/13.5.1/firebase-';
    const [app,a,f]=await Promise.all(['app','auth','firestore'].map(m=>import(v+m+'.js')));
    A=a;F=f;const ap=app.initializeApp(c);auth=A.getAuth(ap);fs=F.initializeFirestore(ap,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});auth.languageCode='pt';
    // Só para testes no computador
    if(window.EMULADOR&&location.hostname==='localhost'){A.connectAuthEmulator(auth,'http://localhost:9099',{disableWarnings:true});F.connectFirestoreEmulator(fs,'localhost',8080)}
    A.onAuthStateChanged(auth,entra);
  }catch(e){console.error(e);$('eCarrega').textContent='Não consegui ligar. Verifica a internet e recarrega a página.'}
})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(e=>console.error(e));
// Se a rede faltou logo ao entrar, volta a tentar sozinho
addEventListener('online',()=>{if(user&&!perfil)entra(user)});
