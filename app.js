import { Bola } from './bola.js?v=28';
history.scrollRestoration = 'manual';

const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L='Liga Portugal',C='Liga dos Campeões',T='Taça de Portugal',TL='Taça da Liga';
// Data, hora de Lisboa (vazia se não interessa ou não está confirmada), competição, adversário, casa/fora/neutro, golos do Sporting, golos do adversário
// No fim, só se a data mudou: a chave antiga, para não perder o que já estava registado nesse jogo
const BASE=[
['2026-08-08','',L,'Estrela da Amadora','fora',2,2],['2026-08-14','',L,'Vitória SC','casa',3,2],['2026-08-22','',L,'Alverca','casa',3,1],['2026-08-28','',L,'Rio Ave','fora',4,0],
['2026-09-05','',L,'Nacional','casa',2,0],['2026-09-09','',C,'Galatasaray','casa',3,1],['2026-09-13','',L,'Famalicão','fora',1,1],['2026-09-19','',L,'Arouca','casa',2,2],
['2026-10-09','',L,'Braga','fora',3,1],['2026-10-13','',C,'Lens','fora',2,0],['2026-10-21','',C,'LASK','casa',2,3],['2026-10-25','',L,'Académico de Viseu','casa',1,2],
['2026-10-27','',TL,'Marítimo','casa',2,1],['2026-10-30','',L,'Casa Pia','fora',2,0],['2026-11-03','',C,'Shakhtar','fora',1,0],['2026-11-07','',L,'Moreirense','casa',1,0],
['2026-11-21','',T,'União da Serra','casa',4,0],['2026-11-25','',C,'Manchester United','casa',2,2],['2026-11-29','',L,'FC Porto','fora',0,2],['2026-12-04','',L,'Marítimo','casa',3,2],
['2026-12-08','',C,'Roma','fora',0,0],['2026-12-12','',L,'Gil Vicente','fora',4,0],['2026-12-16','',T,'Atlético CP','casa',7,1],
['2026-12-22','20:45',L,'Estoril Praia','casa'],['2026-12-29','20:45',L,'Benfica','fora'],['2027-01-02','20:30',L,'Santa Clara','casa'],['2027-01-06','20:15',TL,'Famalicão','neutro',,,'j2027-01-05'],
['2027-01-20','20:00',C,'Barcelona','casa'],['2027-01-27','20:00',C,'Manchester City','fora']
].map(([data,hora,comp,adv,onde,gf,ga,id])=>({id:id||'j'+data,data,hora,comp,adv,onde,gf:gf??null,ga:ga??null,oficial:gf!=null}));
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
const curto = j => +j.data.slice(8) + ' ' + dia(j, { month: 'long' }).slice(0, 3);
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
const acaba = d => { clearTimeout(d.tSai); d.classList.remove('sai', 'feito', 'volta', 'puxada'); d.style.transform = ''; const b = d.querySelector('.bt[data-era]'); if (b) { b.classList.remove('verde'); b.textContent = b.dataset.era; delete b.dataset.era; } fechaJa.call(d); };
HTMLDialogElement.prototype.close = function () { if (!this.open || this.classList.contains('sai')) return; if (calma.matches) return acaba(this); this.classList.add('sai'); this.tSai = setTimeout(acaba, 340, this); };
HTMLDialogElement.prototype.showModal = function () { if (this.classList.contains('sai')) acaba(this); if (!this.open) abreJa.call(this); };
document.addEventListener('cancel', e => { if (e.target instanceof HTMLDialogElement) { e.preventDefault(); if (!e.target.classList.contains('feito')) e.target.close(); } }, true);
// Puxar para baixo pela parte de cima (pega e título) fecha as janelas que sobem do fundo
document.querySelectorAll('.folha').forEach(d => {
  let g = null;
  d.addEventListener('touchstart', e => {
    g = null; if (e.touches.length > 1 || d.classList.contains('sai') || e.target.closest('button,input,select,textarea,a')) return;
    const t = e.touches[0], h = d.querySelector('h2').getBoundingClientRect(); if (t.clientY > h.bottom + 8) return;
    g = { x: t.clientX, y: t.clientY, d: 0, puxa: false, m: [[e.timeStamp, t.clientY]] };
  }, { passive: true });
  d.addEventListener('touchmove', e => {
    if (!g) return; const t = e.touches[0], dy = t.clientY - g.y, dx = t.clientX - g.x;
    if (!g.puxa) {
      if (Math.abs(dy) < 4 && Math.abs(dx) < 4) return e.cancelable && e.preventDefault();
      if (dy <= 0 || Math.abs(dx) > dy || !e.cancelable) return g = null; // Para cima ou para o lado: segue o gesto normal
      g.puxa = true; g.de = Math.min(dy, 6); d.getAnimations().forEach(x => x.finish()); d.classList.add('puxada'); d.classList.remove('volta'); document.activeElement?.matches('input,select,textarea') && document.activeElement.blur();
    }
    if (e.cancelable) e.preventDefault(); g.m.push([e.timeStamp, t.clientY]);
    g.d = Math.max(0, dy - g.de); g.r ||= requestAnimationFrame(() => { if (g?.puxa) { g.r = 0; d.style.transform = `translate3d(0,${g.d}px,0)`; } });
  }, { passive: false });
  const larga = e => {
    if (!g?.puxa) return g = null;
    const y = g.d, m = g.m.filter(x => e.timeStamp - x[0] < 100), a = m[0], z = m.at(-1), v = m.length > 1 ? (z[1] - a[1]) / Math.max(1, z[0] - a[0]) : 0; cancelAnimationFrame(g.r); g = null; // Velocidade nos últimos 100 ms
    if (e.type === 'touchend' && v > -.2 && (y > Math.min(120, d.offsetHeight * .3) || (v > .3 && y > 20))) {
      // Continua com a velocidade do dedo, sem parar para recomeçar
      if (calma.matches) return acaba(d);
      const resto = d.offsetHeight - y, ms = Math.round(Math.max(180, Math.min(300, resto / Math.max(v, .1)))), inc = Math.max(1.3, Math.min(3, v * ms / resto));
      d.style.setProperty('--ms', ms + 'ms'); d.classList.add('sai');
      const an = d.animate([{ transform: `translate3d(0,${y}px,0)` }, { transform: `translate3d(0,${y + resto}px,0)` }], { duration: ms, easing: `cubic-bezier(.3,${(.3 * inc).toFixed(3)},.65,1)`, fill: 'forwards' });
      return an.finished.then(() => { acaba(d); an.cancel(); }, () => {});
    }
    d.classList.add('volta'); d.offsetWidth; d.style.transform = ''; setTimeout(() => d.classList.remove('volta', 'puxada'), 320);
  };
  d.addEventListener('touchend', larga); d.addEventListener('touchcancel', larga);
});
// Depois de gravar: o verde atravessa o botão, fica meio segundo e só então a janela desce
function guardado(id, b) {
  const d = $(id); if (calma.matches) return d.close(); d.classList.add('feito'); const t = b.dataset.era = b.textContent;
  b.innerHTML = `<span class="a">${esc(t)}</span><span class="b"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>Guardado</span>`; b.offsetWidth; b.classList.add('verde');
  setTimeout(() => d.close(), 1120);
}
const anima = (e, de, ms = 300) => { if (!calma.matches) e.animate?.([de, { opacity: 1, transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.32,.72,0,1)' }); };
document.addEventListener('dblclick', e => e.preventDefault()); // Dois toques não ampliam a página

const capa = new Bola($('telaEntrada'));

// ---------- Vistas ----------
// Todos os ecrãs são fixos. Na Época e na Estatística desliza só o conteúdo, por baixo do título
const guardaCorrer = (v, faz) => { const y = v.querySelector('.desl')?.scrollTop || 0; faz(); const d = v.querySelector('.desl'); if (d) d.scrollTop = y; };
// Marca o separador e leva a luz do fundo para o sítio dele, sem esperar pela troca do conteúdo
const marcaVista = v => {
  document.querySelectorAll('#nav button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (v === 'hoje' && user) { sel = null; luz(proximo); } document.body.dataset.v = v;
};
const mudaJa = v => {
  vista = v; marcaVista(v); for (const x of ['hoje', 'epoca', 'sorte', 'grupo']) $('v-' + x).hidden = x !== v;
  document.querySelectorAll('.desl').forEach(d => d.scrollTop = 0); if (v === 'hoje' && user) { assJogo = ''; desenhaHoje(jogos()); centra(false); }
};
// Como entre jogos: só o conteúdo sai e entra, a luz do fundo nunca para
function mudaVista(v) {
  const m = document.querySelector('main'); clearTimeout(mudaVista.t); if (v === vista || calma.matches) { m.classList.remove('troca'); return mudaJa(v); }
  marcaVista(v); m.classList.add('troca'); mudaVista.t = setTimeout(() => { mudaJa(v); m.offsetWidth; m.classList.remove('troca'); }, 170);
}
$('nav').onclick = e => { const b = e.target.closest('[data-v]'); if (b) mudaVista(b.dataset.v); };

const botoesLocal = (sel, nao = 'Não vi') => Object.entries(LOCAIS).map(([k, t]) => `<button type="button" class="local" data-l="${k}" aria-pressed="${sel === k}">${icone(k)}${k === 'nao' ? nao : t}</button>`).join('');
const porRegistar = js => js.filter(j => j.gf != null && !j.log?.local);

// Estádio de cada jogo fora. Se o adversário não estiver aqui, mostra-se só a competição
const RECINTO = { 'Estrela da Amadora': 'José Gomes', 'Rio Ave': 'Estádio dos Arcos', 'Famalicão': 'Municipal de Famalicão', 'Braga': 'Municipal de Braga', 'Lens': 'Bollaert-Delelis', 'Casa Pia': 'Municipal de Rio Maior', 'Shakhtar': 'Stamford Bridge', 'FC Porto': 'Estádio do Dragão', 'Roma': 'Olímpico de Roma', 'Gil Vicente': 'Cidade de Barcelos', 'Benfica': 'Estádio da Luz', 'Manchester City': 'Etihad Stadium' };
const recinto = j => j.onde === 'casa' ? 'José Alvalade' : j.id === 'j2027-01-05' ? 'Municipal de Leiria' : j.onde === 'fora' ? RECINTO[j.adv] : '';
const compEstadio = j => { const r = recinto(j); return `<span class="ce">${esc(j.comp)}${r ? ' |' : ''}</span>${r ? ` <span class="ce">${esc(r)}</span>` : ''}`; };
// Equipa da casa sempre primeiro
const equipas = j => { const e = ['Sporting', j.adv]; if (j.onde === 'fora') e.reverse(); return e; };
const verbo = j => j.onde === 'neutro' ? (j.gf == null ? 'joga com' : 'jogou com') : j.gf == null ? 'recebe' : 'recebeu';
const frente = (j, tag = 'h1') => { const [a, b] = equipas(j); return `<${tag} class="x">${esc(a)}<small>${verbo(j)}</small>${esc(b)}</${tag}>`; };

const juntos = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l.at(-1);
const linhaP = (a, t, v) => `<button class="lp" data-a="${a}"><span>${t}</span><b>${v}</b><i></i></button>`;
// ---------- Hoje ----------
// O jogo escolhido em cima, a montanha da época a meio e uma ação em baixo
const COMP = { 'Liga Portugal': ['liga', 'Liga'], 'Liga dos Campeões': ['champions', 'Champions'], 'Taça de Portugal': ['taca', 'Taça'], 'Taça da Liga': ['tacaliga', 'Taça da Liga'] };
const comp = j => COMP[j.comp] || ['outra', j.comp];
const selo = j => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#k-${comp(j)[0]}"/></svg>`;
const COR = { v: '#2fd68d', e: '#a3b1aa', d: '#ff6f61', x: '#ffffff8a' };
// Cor de cada adversário. A luz da equipa da casa fica à esquerda e a de fora à direita
const LUZ = { 'Estoril Praia': '#ffce1f #1450be', 'Arouca': '#ffce1f #1450be', 'Atlético CP': '#ffce1f #1450be', 'Barcelona': '#a51446 #1446be', 'Roma': '#aa192d #f5aa28', 'Galatasaray': '#b4142d #f7a81b', 'Lens': '#d7141e #ffcd14', 'Marítimo': '#d2142d #0a8246', 'Estrela da Amadora': '#d2142d #0a8246', 'Gil Vicente': '#d2142d #1446be', 'Alverca': '#d2142d #1446be', 'Benfica': '#d7141e', 'Santa Clara': '#d21926', 'Braga': '#d2142d', 'Manchester United': '#d7140f', 'FC Porto': '#0056d6', 'Famalicão': '#1a56c4', 'Manchester City': '#5aaae6', 'Shakhtar': '#f07d00', 'Vitória SC': '#8b9490', 'Nacional': '#8b9490', 'Rio Ave': '#8b9490', 'Moreirense': '#8b9490', 'Casa Pia': '#6f7874', 'Académico de Viseu': '#6f7874', 'LASK': '#6f7874' };
// "r g b" da cor principal e da segunda; a segunda só existe quando se vê num fundo escuro (branco e preto ficam de fora)
const luzes = j => (LUZ[j?.adv] || '#6f7874').split(' ').map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(' '));
// A ficha e o registo de um jogo usam as mesmas cores, nos mesmos sítios
const cores = (id, j) => { const [c, k] = luzes(j), d = $(id); d.style.setProperty('--c', c); d.style.setProperty('--k', k || c); d.classList.toggle('duas', !!k); };
let proximo = null, sel = null, corLuz = '', assCam = '', assJogo = '';
const escolhido = js => js.find(j => j.id === sel) || proximo;
const horaVota = j => j.onde === 'casa' && j.hora && aberto(j) && perfil?.grupo && !espErro;
function luz(j) {
  const [c, k] = luzes(j), h = c + k, L = $('luz');
  // Vindo de outro separador, a luz do adversário está apagada e aparece já do lado certo
  if (document.body.dataset.v !== 'hoje') L.classList.toggle('fora', j?.onde === 'fora');
  if (h !== corLuz) { // A cor nova nasce no lado onde está a antiga, para mudarem de cor enquanto trocam de lado
    corLuz = h; const n = document.createElement('i'), v = [...document.querySelectorAll('.l2')]; n.className = k ? 'l2 duas' : 'l2'; n.style.cssText = `--c:${c};--k:${k || c};opacity:0`;
    L.append(n); n.offsetWidth; n.style.opacity = 1; for (const x of v) { x.style.opacity = 0; setTimeout(() => x.remove(), 1200); }
  }
  L.classList.toggle('fora', j?.onde === 'fora');
}
// O que se lê em grande: contador, palpite ou resultado, com uma linha por baixo
function numero(j) {
  if (j.gf != null) { const l = j.log; return [marcador(j), !l?.local ? 'Ainda não disseste onde viste' : l.local === 'nao' ? 'Não viste este jogo' : `Viste ${NO[l.local]}${l.nota ? ', nota ' + l.nota : ''}`]; }
  if (!j.hora) return [Math.max(0, Math.ceil((quando(j) - new Date()) / 86400000)) + ' dias', 'Hora por confirmar'];
  const s = Math.floor((quando(j) - new Date()) / 1000); if (s > 0) return [hms(s * 1000), ''];
  if (horaVota(j)) { const m = meus[j.id]; return m != null ? [mil(m), `é o teu palpite, podes mudar até às ${horas(fecho(j))}`] : [hms(fecho(j) - new Date()), 'para dares o teu palpite']; }
  return s > -7200 ? ['A jogar', 'Regista no fim'] : ['Como correu?', ''];
}
const NO = { estadio: 'no estádio', casa: 'no sofá', cafe: 'no café', nao: '' };
function acoes(j) {
  const l = j.log, volta = proximo ? `<button class="bt vazio volta" data-a="volta" inert>${proximo.data === hojeStr() ? 'Voltar a hoje' : 'Próximo jogo'}</button>` : '', b = (a, t, k = 'ouro') => volta + `<button class="bt ${k}" data-a="${a}">${t}</button>`;
  if (j.gf != null) return l?.local ? b('abre', 'Ver ficha') : b('abre', 'Registar');
  if (comecou(j)) return horaVota(j) ? (meus[j.id] != null ? b('palpite', 'Mudar palpite', 'vazio') : b('palpite', 'Quantos estão no estádio?')) : b('abre', 'Registar o jogo');
  if (!l?.local) return b('mudar', 'Onde vais ver?');
  const q = l.local !== 'nao' && l.quem?.length ? ' com ' + juntos(l.quem) : '';
  return b('mudar', `${icone(l.local)}<span>${esc(l.local === 'nao' ? 'Não vais ver' : NO[l.local].replace('n', 'N'))}${q ? `<i class="cq">${esc(q)}</i>` : ''}</span>`, 'vazio');
}
function pintaJogo(js) {
  const j = escolhido(js), J = $('jdentro'), Q = $('acao'); let h, a; Q.inert = !pronto; luz(j);
  if (!j) { h = '<h1 class="x">Sem jogos marcados</h1><p class="l">Quando houver data, adiciona o próximo jogo e ele aparece aqui.</p>'; a = '<button class="bt ouro" data-a="novo">Adicionar jogo</button>'; }
  else {
    const hj = j.data === hojeStr(), dep = j.gf == null && comecou(j), [n, s] = numero(j), d = hj ? 'Hoje' : dia(j);
    h = `<p class="q">${dep && horaVota(j) ? 'A jogar' : dep && new Date() - quando(j) > 7200000 ? 'Acabou' : esc(d) + (j.gf == null && j.hora ? ', ' + esc(j.hora) : '')}</p>${frente(j)}<p class="l">${compEstadio(j)}</p><p class="c" id="hConta">${esc(n)}</p><p class="l" id="hSub">${esc(s)}</p>`; a = acoes(j);
  }
  const k = [j?.id, a, !!j && comecou(j), j?.gf].join('|'); if (k === assJogo) return relogio(); const primeiro = !assJogo; assJogo = k;
  const f = () => { J.innerHTML = h; Q.innerHTML = a; marcaVolta(); cabe(); relogio(); };
  if (primeiro || calma.matches || document.body.classList.contains('nacapa')) return f();
  clearTimeout(pintaJogo.t); $('v-hoje').classList.add('muda'); pintaJogo.t = setTimeout(() => { f(); $('v-hoje').classList.remove('muda'); }, 190);
}
// Nomes compridos encolhem até caberem
function cabe() { const x = $('jdentro').querySelector('.x'), J = $('jogo'); if (!x || !J.clientHeight) return; x.style.fontSize = ''; let t = parseFloat(getComputedStyle(x).fontSize); while (t > 26 && (x.scrollWidth > x.clientWidth || $('jdentro').offsetHeight > J.clientHeight)) x.style.fontSize = (t -= 2) + 'px'; }
function relogio() {
  const pcs = document.querySelectorAll('.pconta'), pc = pcs.length && proxCasa(); if (pc) for (const e of pcs) e.textContent = hms((aberto(pc) ? fecho(pc) : quando(pc)) - new Date());
  const c = $('hConta'), j = c && vista === 'hoje' && escolhido(jogos()); if (!j || j.gf != null || !j.hora || $('v-hoje').classList.contains('muda')) return;
  const [n, s] = numero(j); if (c.textContent !== n) c.textContent = n; if ($('hSub').textContent !== s) $('hSub').textContent = s;
}
// Curva suave que passa por todos os pontos
const curva = P => P.map((p, i) => { if (!i) return `M${p[0]} ${p[1]}`; const a = P[i - 1], m = ((a[0] + p[0]) / 2).toFixed(1); return `C${m} ${a[1]} ${m} ${p[1]} ${p[0]} ${p[1]}`; }).join('');
// Três alturas: vitória em cima, empate a meio, derrota em baixo
const altura = j => j.gf == null ? 0 : 2.7 * Math.sign(j.gf - j.ga);
function desenhaCam(js) {
  const meio = $('cam').clientWidth / 2; if (!meio) return; $('luz').style.setProperty('--fim', $('cam').offsetTop + 'px'); // as luzes acabam onde o caminho começa
  const k = JSON.stringify(js.map(j => [j.id, j.adv, j.comp, j.gf, j.ga])) + proximo?.id + '|' + meio; if (k === assCam || !js.length) return; const novo = !assCam; assCam = k;
  const w = 92, P = js.map((j, i) => [meio + i * w, 70 - altura(j) * 11]), W = meio * 2 + (js.length - 1) * w, ip = proximo ? js.findIndex(j => j.id === proximo.id) : js.length - 1; $('fio').style.width = W + 'px';
  const st = js.slice(0, ip + 1).map((j, i) => `<stop offset="${ip ? i / ip : 0}" stop-color="${j.gf == null ? '#fff' : COR[letra(j)]}"/>`).join('');
  // A linha interrompe-se à volta de cada ícone
  $('fio').innerHTML = `<svg width="${W}" height="186" aria-hidden="true"><defs><linearGradient id="gl" gradientUnits="userSpaceOnUse" x1="${P[0][0]}" x2="${P[ip][0] + .1}" y1="0" y2="0">${st}</linearGradient><mask id="fu" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="186"><rect width="${W}" height="186" fill="#fff" stroke="none"/>${P.map(p => `<circle class="bu" cx="${p[0]}" cy="${p[1]}" r="19" fill="#000" stroke="none"/>`).join('')}</mask></defs><g mask="url(#fu)"><path d="${curva(P.slice(0, ip + 1))}" stroke="url(#gl)" opacity=".8"/><path d="${curva(P.slice(ip))}" stroke="#ffffff70" stroke-dasharray=".1 7"/></g></svg>`
    + js.map((j, i) => { const px = j.id === proximo?.id, hj = px && j.data === hojeStr(), estado = px ? 'próximo jogo' : j.gf == null ? 'por jogar' : { v: 'vitória', e: 'empate', d: 'derrota' }[letra(j)] + ' ' + marcador(j);
      return `<button class="p${px ? ' hj' : j.gf == null ? ' fut' : ''}" data-id="${esc(j.id)}" style="left:${P[i][0]}px;--y:${P[i][1]}px;--c:${px ? '#fff' : COR[letra(j)]}" aria-label="${esc(j.adv)}, ${esc(comp(j)[1])}, ${ONDE[j.onde]?.toLowerCase() || ''}, ${esc(dia(j))}, ${estado}"><b>${selo(j)}</b><span>${hj ? 'Hoje' : esc(j.adv)}<small>${esc(comp(j)[1])}<br>${j.onde}</small></span></button>`; }).join('');
  marcaSel(); if (novo || !sel) centra(false);
}
function marcaSel() { const id = sel || proximo?.id, bu = document.querySelectorAll('.bu'); document.querySelectorAll('.p').forEach((p, i) => { const s = p.dataset.id === id; p.classList.toggle('sel', s); p.setAttribute('aria-pressed', s); bu[i].setAttribute('r', s ? 25 : 19); }); }
// Onde a montanha tem de estar para o ícone do jogo escolhido (ou do próximo) ficar no centro do ecrã
function alvo() { const c = $('cam'), p = c.querySelector('.p.sel') || c.querySelector('.p:last-child'); return p ? Math.max(0, Math.min(c.scrollWidth - c.clientWidth, parseFloat(p.style.left) - c.clientWidth / 2)) : 0; }
function centra(suave) { $('cam').scrollTo({ left: alvo(), behavior: suave && !calma.matches ? 'smooth' : 'instant' }); }
const longe = () => $('cam').clientWidth > 0 && Math.abs($('cam').scrollLeft - alvo()) > 60;
function marcaVolta() { const b = $('acao').querySelector('.volta'); if (!b) return; const on = !!sel || longe(); if (b.classList.contains('on') !== on) { b.classList.toggle('on', on); b.inert = !on; } }
function escolhe(id) { sel = id === proximo?.id ? null : id; pintaJogo(jogos()); marcaSel(); centra(true); }
function desenhaHoje(js) { proximo = js.find(j => j.gf == null) || null; if (sel && (sel === proximo?.id || !js.some(j => j.id === sel))) sel = null; desenhaCam(js); marcaSel(); pintaJogo(js); lembra(js); }
$('cam').addEventListener('scroll', marcaVolta, { passive: true });
$('fio').onclick = e => { const p = e.target.closest('.p'); if (p) escolhe(p.dataset.id); };
$('acao').onclick = e => {
  const a = e.target.closest('button')?.dataset.a; if (!a || !pronto) return; const j = escolhido(jogos());
  if (a === 'volta') escolhe(proximo.id); else if (a === 'novo') abreNovo(); else if (a === 'mudar') abreIda(j); else if (a === 'palpite') abrePalpite(j); else abre(j.id);
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && user && vista === 'hoje' && !janela() && (sel || longe())) { sel = null; desenhaHoje(jogos()); centra(false); } });
// Só na primeira vez: lembra que há jogos antigos por registar
function lembra(js) {
  if (!pronto || vista !== 'hoje' || document.body.classList.contains('nacapa') || janela()) return; const n = porRegistar(js).length; let ja = 1; try { ja = localStorage.getItem('dj-lembra'); if (n > 2 && !ja) localStorage.setItem('dj-lembra', 1); } catch { /* sem memória, não lembra */ }
  if (n > 2 && !ja) { avisa(`Tens ${n} jogos desta época para registar.`); const b = document.createElement('button'); b.textContent = 'Começar'; b.onclick = () => { avisa(''); abreMonte(); }; $('aviso').append(' ', b); }
}
function celebra(id) { const b = document.querySelector(`.p[data-id="${id}"]`); if (b) { b.classList.add('novo'); setTimeout(() => b.classList.remove('novo'), 1500); } }

// ---------- Palpites de espectadores ----------
// Só nos jogos em casa. Abrem no apito inicial e fecham 75 minutos depois, no início da segunda parte,
// porque o número oficial costuma ser anunciado no estádio por volta do minuto 67
const JANELA = 75 * 60000;
let esp = {}, paraEsp = null, meus = {}, espErro = '';
// Números já escolhidos, por pessoa. Só existem com as regras novas do Firebase; com as antigas, só se sabe quem já palpitou
const escolhas = id => Object.entries(esp[id]?.nums || {}).map(([u, n]) => ({ u, n, nome: nomeDe(u) })).sort((a, b) => a.n - b.n);
const doutros = id => escolhas(id).filter(x => x.u !== user?.uid);
const mil = n => Number(n).toLocaleString('pt-PT', { useGrouping: 'always' });
const fecho = j => esp[j.id]?.fecho?.toDate?.() || new Date(+quando(j) + JANELA);
const proxCasa = () => jogos().find(j => j.onde === 'casa' && j.hora && fecho(j) > new Date());
const aberto = j => quando(j) <= new Date() && fecho(j) > new Date();
const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), z = n => String(n).padStart(2, '0'); return s > 172800 ? Math.floor(s / 86400) + ' dias' : `${h ? h + 'h ' : ''}${z(Math.floor(s / 60) % 60)}m ${z(s % 60)}s`; };
const horas = d => d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
const refEsp = id => F.doc(fs, 'grupos', perfil.grupo, 'espectadores', id);
const nomeDe = (uid, alt) => membros.find(m => m.id === uid)?.nome || alt || 'Alguém';
const vencedores = d => {
  const v = Object.entries(d?.votos || {}); if (!Number.isInteger(d?.oficial) || v.length < 2) return [];
  const m = Math.min(...v.map(([, x]) => Math.abs(x.n - d.oficial))); return v.filter(([, x]) => Math.abs(x.n - d.oficial) === m).map(([u]) => u);
};
const porFechar = () => jogos().filter(j => esp[j.id] && esp[j.id].oficial == null && fecho(j) <= new Date());
const textoConta = c => aberto(c) ? 'Fecham daqui a' : 'Abrem daqui a';
const redesenha = () => { if (user && !janela()) desenha(); };
function ligaEsp() {
  const cod = perfil.grupo, uid = user.uid; paraEsp?.(); esp = {}; meus = {}; espErro = '';
  paraEsp = F.onSnapshot(F.collection(fs, 'grupos', cod, 'espectadores'), s => {
    esp = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
    for (const id of Object.keys(esp)) if (esp[id].nums?.[uid] != null) meus[id] = esp[id].nums[uid];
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
  $('pTit').textContent = oficial ? 'Quantos estiveram?' : 'Quantos estão no estádio?'; $('pRoda').hidden = oficial; $('pCampo').hidden = !oficial;
  $('pTxt').textContent = oficial ? `${equipas(j).join(' x ')}, ${dia(j)}. Põe o número oficial e a app dá o ponto a quem ficou mais perto.` : `De 1 000 em 1 000. Podes mudar até às ${horas(fecho(j))}, mas não para um número que já tenha dono.`;
  $('pNum').value = d?.oficial == null ? '' : mil(d.oficial); $('pErro').textContent = ''; $('pOk').disabled = false; $('pOk').textContent = 'Guardar';
  if (!oficial) montaRoda();
  $('dPalpite').showModal(); if (!oficial) { const v = Math.round((meus[j.id] ?? 30000) / 1000) * 1000; vaiRoda(livre(v) ? v : perto(v, -1000)); marcaRoda(); }
  if (oficial) try { const x = d.votos || await lerVotos(j.id); if (pj === j) $('pLista').innerHTML = votosHtml(x); } catch (e) { console.error(e); $('pErro').textContent = 'Não consegui ler os palpites. Verifica a ligação.'; }
}
// Roda dos milhares: os números dos outros ficam à vista, riscados, e a roda não para neles
const PMIN = 1000, PMAX = 60000, PL = $('pLst'); let pv = 30000, donos = {};
const livre = n => !donos[n], perto = (n, d) => { let k = n; while (donos[k]) k += d; return k; };
const vaiRoda = (n, s) => PL.scrollTo({ top: (n - PMIN) / 1000 * 60, behavior: s && !calma.matches ? 'smooth' : 'instant' });
function montaRoda() {
  donos = Object.fromEntries(doutros(pj.id).map(x => [x.n, x.nome])); let h = '';
  for (let n = PMIN; n <= PMAX; n += 1000) h += `<li role="option" data-n="${n}"${donos[n] ? ` class="oc" aria-disabled="true" data-q="${esc(donos[n])}"` : ''}>${donos[n] ? `<s>${mil(n)}</s>` : mil(n)}</li>`;
  const t = PL.scrollTop; PL.innerHTML = h; PL.scrollTop = t;
  const o = doutros(pj.id), ja = (esp[pj.id]?.ja || []).filter(u => u !== user.uid).map(u => nomeDe(u));
  $('pLista').innerHTML = o.length ? `<p class="donos">${o.map(x => `<span>${esc(x.nome)}<b>${mil(x.n)}</b></span>`).join('')}</p>` : ja.length ? `<p class="donos"><span>Já ${ja.length === 1 ? 'deu' : 'deram'} palpite: ${esc(juntos(ja))}</span></p>` : '';
}
function marcaRoda() { const n = Math.min(PMAX, Math.max(PMIN, PMIN + Math.round(PL.scrollTop / 60) * 1000)), l = livre(n); if (l) pv = n; for (const x of PL.children) { const s = l && +x.dataset.n === n; x.classList.toggle('eu', s); x.setAttribute('aria-selected', s); } if (!pOficial) $('pOk').disabled = !l; }
PL.onscroll = marcaRoda;
const andaRoda = d => { const n = perto(pv + d, d); if (n >= PMIN && n <= PMAX) vaiRoda(n, true); };
$('pMenos').onclick = () => andaRoda(-1000); $('pMais').onclick = () => andaRoda(1000);
PL.onkeydown = e => { const d = { ArrowUp: -1000, ArrowDown: 1000 }[e.key]; if (d) { e.preventDefault(); andaRoda(d); } };
$('pNum').oninput = e => { const d = e.target.value.replace(/\D/g, '').slice(0, 6); e.target.value = d ? mil(+d) : ''; };
$('pFecha').onclick = () => $('dPalpite').close();
// O número e quem o escolheu gravam-se juntos: se dois escolherem ao mesmo tempo, fica quem chegar primeiro
async function gravaPalpite(j, n) {
  const uid = user.uid, ref = refEsp(j.id), meu = F.doc(fs, 'grupos', perfil.grupo, 'espectadores', j.id, 'palpites', uid);
  if (!esp[j.id]) await F.setDoc(ref, { fecho: F.Timestamp.fromDate(new Date(+quando(j) + JANELA)), ja: [] }).catch(async x => { if (!(await F.getDoc(ref)).exists()) throw x; });
  try {
    await F.runTransaction(fs, async t => {
      const d = (await t.get(ref)).data(), o = Object.entries(d.nums || {}).find(([u, x]) => u !== uid && x === n);
      if (o) throw { code: 'tomado', nome: nomeDe(o[0]), nums: d.nums };
      if (d.nums?.[uid] === n) return;
      t.update(ref, { ja: F.arrayUnion(uid), ['nums.' + uid]: n }); t.set(meu, { nome: perfil.nome, n });
    });
  } catch (e) {
    if (e.code !== 'permission-denied') throw e;
    // Regras antigas no Firebase: guarda como antes, sem mostrar os números
    await F.setDoc(meu, { nome: perfil.nome, n }); if (!esp[j.id]?.ja?.includes(uid)) await F.updateDoc(ref, { ja: F.arrayUnion(uid) });
  }
}
$('fPalpite').onsubmit = async e => {
  e.preventDefault(); const erro = t => $('pErro').textContent = t, n = pOficial ? parseInt($('pNum').value.replace(/\D/g, ''), 10) : pv, j = pj;
  if (!Number.isInteger(n) || n < 1 || n > 150000) return erro('Escreve um número entre 1 e 150 000.');
  if (!navigator.onLine) return erro('Precisas de rede para isto, para ser justo para todos.');
  if (!pOficial) {
    if (!aberto(j)) return erro(quando(j) > new Date() ? 'Os palpites só abrem no apito inicial.' : 'Os palpites para este jogo já fecharam.');
    if (!livre(n)) return; let tomado = null; erro('');
    const ok = await grava(() => gravaPalpite(j, n).catch(x => { if (x.code !== 'tomado') throw x; tomado = x; }), erro); if (!ok) return;
    if (tomado) { esp = { ...esp, [j.id]: { ...esp[j.id], nums: tomado.nums } }; montaRoda(); const v = perto(n, n > PMIN + 5000 ? -1000 : 1000); vaiRoda(v, true); return erro(`${tomado.nome} acabou de escolher ${mil(n)}. Ficas com ${mil(v)}?`); }
    meus[j.id] = n; guardado('dPalpite', $('pOk')); desenha(); return;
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
  $('qTit').textContent = eu && !outros.length ? 'O ponto é teu!' : g.length > 1 ? 'Um ponto para cada!' : `Ponto para ${outros.join(' e ')}!`;
  const f = Math.abs(d.votos[g[0]].n - d.oficial); const quem = eu ? (outros.length ? `Tu e ${juntos(outros)}` : '') : juntos(outros), q1 = g.length > 1; $('qMais').textContent = q1 ? `${quem} ${f ? 'falharam por ' + mil(f) : 'acertaram em cheio'}.` : eu ? (f ? `Falhaste por ${mil(f)}.` : 'Acertaste em cheio.') : f ? `Falhou por ${mil(f)}.` : 'Acertou em cheio.';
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
  const f = porFechar().at(-1), p = proxCasa(), l = pontos(), nome = u => nomeDe(u, Object.values(esp).find(x => x.votos?.[u])?.votos[u].nome), m = p && meus[p.id], ab = p && aberto(p), h = historico().length;
  const o = p ? doutros(p.id) : [], ja = p ? (esp[p.id]?.ja || []).filter(u => u !== user.uid) : [], quem = !ab ? '' : o.length ? o.map(x => `<span class="ce">${esc(x.nome)} ${mil(x.n)}</span>`).join(' | ') : ja.length ? `Já ${ja.length === 1 ? 'deu' : 'deram'} palpite: ${esc(juntos(ja.map(u => nomeDe(u))))}` : '';
  const c = f && !ab ? `<p>Palpites fechados</p><span class="c">À espera</span><h3>${esc(f.adv)}</h3><p>O ponto sai sozinho com o número oficial</p><button class="lig" data-of="${esc(f.id)}">Escrever eu o número</button>`
    : !p ? '<p>Ainda não há outro jogo em casa marcado.</p>'
    : m != null && ab ? `<p>O teu palpite</p><span class="c">${mil(m)}</span><h3>${esc(p.adv)}</h3><p>Fecham daqui a <span class="pconta"></span>${quem ? '<br>' + quem : ''}</p><button class="bt vazio" data-pa="${esc(p.id)}">Mudar palpite</button>`
    : `<p>${ab ? 'Fecham' : 'Abrem'} daqui a</p><span class="c pconta"></span><h3>${esc(p.adv)}</h3><p>${ab ? quem || 'Ainda ninguém palpitou' : esc(quandoTxt(p))}</p>${ab ? `<button class="bt ouro" data-pa="${esc(p.id)}">Dar palpite</button>` : ''}`;
  return `<div class="palpite">${c}</div>
    <div class="rank">${l.map(x => `<div class="pos"><span class="lu">${l[0].p ? x.lugar : ''}</span><h3>${esc(nome(x.u))}${x.u === user.uid ? '<small>tu</small>' : ''}</h3><span class="pt" aria-label="${x.p} ${x.p === 1 ? 'ponto' : 'pontos'}">${x.p}</span></div>`).join('')}</div>
    ${h ? linhaP('hist', 'Jogos anteriores', h) : ''}`;
}
function abreHist() {
  $('hiLista').innerHTML = historico().map(j => `<div class="bloco"><p class="cima"><span>${esc(j.adv)}, ${esc(curto(j))}</span><button class="lig" data-of="${esc(j.id)}" aria-label="Corrigir o número de espectadores">${mil(esp[j.id].oficial)} espectadores</button></p>${votosHtml(esp[j.id].votos || {}, esp[j.id].oficial, vencedores(esp[j.id]))}</div>`).join(''); $('dHist').showModal();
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
  const pas = js.filter(j => j.gf != null || comecou(j)).reverse(), fut = js.filter(j => j.gf == null && !comecou(j)), falta = porRegistar(js).length, c = conta(pas.filter(j => j.gf != null));
  const linha = j => {
    const l = j.log, f = j.gf == null && !comecou(j), o = j.data === hojeStr() ? 'Hoje' : curto(j);
    const s = f ? [o, (ONDE[j.onde] || '').toLowerCase(), l?.local && (l.local === 'nao' ? 'não vais ver' : NO[l.local] + (l.quem?.length ? ' com ' + juntos(l.quem) : ''))] : l?.local ? [o, l.local === 'nao' ? 'não viste' : NO[l.local] + (l.quem?.length ? ' com ' + juntos(l.quem) : ''), l.nota && 'nota ' + l.nota] : null;
    return `<button data-id="${esc(j.id)}"><span class="se" style="color:${COR[letra(j)]}">${selo(j)}</span><span><strong>${esc(j.adv)}</strong><small${s ? '' : ' class="falta"'}>${s ? esc(s.filter(Boolean).join(', ')) : 'Por registar'}</small></span><span class="${j.gf == null ? 'hora' : 'gs'}">${j.gf == null ? esc(j.hora || '') : marcador(j)}</span></button>`;
  };
  guardaCorrer($('v-epoca'), () => $('v-epoca').innerHTML = `<div class="tg"><h2>Época</h2><button class="mais" data-a="novo" aria-label="Adicionar jogo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>
    <div class="desl"><p class="intro">${c.v} vitórias em ${plural(c.n)}</p>
    ${falta ? `<button class="bt ouro largo" data-a="monte">Registar ${falta === 1 ? 'o que falta' : 'os ' + falta + ' que faltam'}</button>` : ''}
    ${fut.length ? `<h3 class="gr">A seguir</h3><div class="lista">${fut.map(linha).join('')}</div>` : ''}
    <h3 class="gr">Já jogados</h3><div class="lista">${pas.map(linha).join('')}</div>
    <p class="fino">Resultados e calendário recolhidos a 22 de dezembro de 2026. Os seguintes são registados por ti.</p></div>`);
}
$('v-epoca').onclick = e => { const b = e.target.closest('button'); if (!b || !pronto) return; if (b.dataset.a === 'monte') abreMonte(); else if (b.dataset.a === 'novo') abreNovo(); else if (b.dataset.id) abre(b.dataset.id); };

// ---------- Estatística ----------
const LETRA = { v: 'V', e: 'E', d: 'D' };
const placar = j => `${j.adv} ${marcador(j)}`;
const media = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
let assSorte = '';
const carta_ = (t, corpo, sub = '') => `<section class="ct"><h3>${t}</h3>${sub ? `<p class="sb">${sub}</p>` : ''}${corpo}</section>`;
// Barras de percentagem de vitórias, sempre na mesma escala de 0 a 100
const barras = l => `<div class="brs">${l.map(([t, c]) => `<div><p><b>${esc(t)}</b><span>${c.v} de ${c.n}</span><strong>${c.p}%</strong></p><div class="tr"><i style="width:${c.p}%"></i></div></div>`).join('')}</div>`;
const serie = (l, f) => { let m = 0, a = 0; for (const j of l) { a = f(letra(j)) ? a + 1 : 0; m = Math.max(m, a); } return [m, a]; };
// A época inteira numa linha: a altura é a diferença de golos
function pontosSerra(l, W, H) { const m = 7, dx = l.length > 1 ? (W - 2 * m) / (l.length - 1) : 0, e = H / 9.6; return l.map((j, i) => [+(l.length > 1 ? m + i * dx : W / 2).toFixed(1), +(H * .63 - Math.max(-3, Math.min(5, j.gf - j.ga)) * e).toFixed(1)]); }
function serra(l) { const P = pontosSerra(l, 342, 104), r = l.length > 40 ? 3 : 4.5; return `<svg class="serra" viewBox="0 0 342 104" role="img" aria-label="Diferença de golos em cada jogo"><path d="M0 65.500H342" stroke="#ffffff29" stroke-width="1"/><path d="${curva(P)}" stroke="#ffffff80" stroke-width="1.500"/>${l.map((j, i) => `<circle cx="${P[i][0]}" cy="${P[i][1]}" r="${r}" fill="${COR[letra(j)]}" stroke="none"/>`).join('')}</svg>`; }
function desenhaSorte(js) {
  const ass = JSON.stringify(js.map(j => [j.id, j.gf, j.ga, j.log])) + pronto; if (ass === assSorte) return; assSorte = ass;
  // A época conta com todos os jogos; o que é da pessoa conta só com os que ela viu
  const l = js.filter(j => j.gf != null), S = l.filter(viu), falta = porRegistar(js).length, c = conta(l), soma = (x, k) => x.reduce((s, j) => s + j[k], 0);
  const e = l.filter(j => letra(j) === 'e').length, d = c.n - c.v - e, res = [['v', c.v, 'vitória', 'vitórias'], ['e', e, 'empate', 'empates'], ['d', d, 'derrota', 'derrotas']];
  const tres = x => `<div class="tres">${x.map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>`, dl = x => `<dl>${x.map(([t, v]) => `<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  const cards = [`<section class="ct lg2">${tres([[c.n, 'jogos'], [c.p + '%', 'vitórias'], [soma(l, 'gf'), 'golos']])}
    <div class="pilha" role="img" aria-label="${res.map(r => r[1] + ' ' + r[3]).join(', ')}">${res.filter(r => r[1]).map(r => `<i class="${r[0]}" style="flex:${r[1]}"></i>`).join('')}</div><p class="lgd">${res.map(r => `<span><i class="${r[0]}"></i><b>${r[1]}</b> ${r[1] === 1 ? r[2] : r[3]}</span>`).join('')}</p></section>`,
    carta_('A montanha da época', serra(l), 'Cada ponto é um jogo. Quanto mais alto, maior a diferença de golos.')];
  if (!S.length) cards.push(carta_('A tua época', falta ? '<button class="bt ouro largo" data-a="monte">Registar jogos</button>' : '', 'Diz onde viste cada jogo e aparecem aqui as tuas idas ao estádio, a companhia e as tuas escolhas.'));
  else {
    const E = S.filter(j => j.log.local === 'estadio'), O = S.filter(j => j.log.local !== 'estadio'), a = conta(E), b = conta(O);
    const sitios = ['estadio', 'casa', 'cafe'].map(k => [LOCAIS[k], conta(S.filter(j => j.log.local === k))]).filter(x => x[1].n);
    const frase = a.n < 3 || b.n < 3 ? '' : a.p > b.p ? 'O Sporting ganha mais contigo lá.' : a.p < b.p ? 'O Sporting ganha mais quando vês de longe.' : 'Lá ou de longe, dá no mesmo.';
    cards.push(carta_('Tu no estádio', (E.length ? tres([[a.n, a.n === 1 ? 'vez' : 'vezes'], [a.p + '%', 'vitórias'], [soma(E, 'gf'), 'golos ao vivo']]) : '') + `<div class="sit">${barras(sitios)}</div>`, E.length ? frase : 'Ainda não registaste nenhuma ida esta época.'));
    const g = {}; S.forEach(j => (j.log.quem || []).forEach(q => { const k = q.toLocaleLowerCase('pt'); (g[k] ??= { t: q, l: [] }).l.push(j); }));
    const p = Object.values(g).map(x => [x.t, conta(x.l)]).sort((x, y) => y[1].n - x[1].n || y[1].p - x[1].p).slice(0, 6);
    cards.push(carta_('Com quem', p.length ? barras(p) : '', p.length ? 'Vitórias do Sporting com cada companhia.' : 'Junta a companhia a um jogo, na Época, e ela aparece aqui.'));
    const R = S.filter(j => j.log.nota), m = {}; S.forEach(j => j.log.mvp && (m[j.log.mvp] = (m[j.log.mvp] || 0) + 1));
    const mm = Object.entries(m).sort((x, y) => y[1] - x[1]), o = [...R].sort((x, y) => y.log.nota - x.log.nota || (y.gf - y.ga) - (x.gf - x.ga)), me = mm.filter(x => x[1] === mm[0][1]);
    const esc_ = [o.length && ['O teu jogo', `${placar(o[0])}, nota ${o[0].log.nota}`], o.length > 1 && o.at(-1).log.nota < 6 && ['A maior desilusão', `${placar(o.at(-1))}, nota ${o.at(-1).log.nota}`], me.length && ['O teu jogador', me.length > 2 ? 'Empate entre ' + me.length : `${me.map(x => x[0]).join(' e ')} (${me[0][1]})`]].filter(Boolean);
    cards.push(carta_('As tuas escolhas', esc_.length ? (R.length ? `<div class="nts">${R.slice(-12).map(j => `<button data-id="${esc(j.id)}" aria-label="${esc(placar(j))}, nota ${+j.log.nota}"><b>${+j.log.nota}</b><i class="${letra(j)}" style="height:${+j.log.nota * 9}px"></i></button>`).join('')}</div>` : '') + dl(esc_) : '', R.length ? `Nota média de ${num(media(R.map(j => j.log.nota)))} em ${plural(R.length)}. A cor é a do resultado.` : esc_.length ? '' : 'Dá nota aos jogos e escolhe o melhor em campo, na Época.'));
  }
  cards.push(carta_('Em casa e fora', barras([['casa', 'Em casa'], ['fora', 'Fora'], ['neutro', 'Campo neutro']].map(([k, t]) => [t, conta(l.filter(j => j.onde === k))]).filter(x => x[1].n))));
  const cs = [...new Set(l.map(j => j.comp))].map(k => { const x = l.filter(j => j.comp === k), y = conta(x), z = x.filter(j => letra(j) === 'e').length; return [k, y.n, y.v, z, y.n - y.v - z]; }).sort((a, b) => b[1] - a[1]);
  cards.push(carta_('Por competição', `<table><thead><tr><th scope="col">Competição</th>${[['J', 'Jogos'], ['V', 'Vitórias'], ['E', 'Empates'], ['D', 'Derrotas']].map(([a, b]) => `<th scope="col"><abbr title="${b}">${a}</abbr></th>`).join('')}</tr></thead><tbody>${cs.map(r => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map(n => `<td>${n}</td>`).join('')}</tr>`).join('')}</tbody></table>`));
  const dif = [...l].sort((a, b) => (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf), mv = dif[0], pd = dif.at(-1), [sp] = serie(l, x => x !== 'd'), [sv] = serie(l, x => x === 'v');
  cards.push(carta_('Recordes', dl([letra(mv) === 'v' && ['Maior vitória', placar(mv)], letra(pd) === 'd' && ['Pior derrota', placar(pd)], ['Vitórias seguidas', sv], ['Maior série sem perder', sp], ['Sem sofrer golos', plural(l.filter(j => !j.ga).length)]].filter(Boolean))));
  guardaCorrer($('v-sorte'), () => $('v-sorte').innerHTML = `<div class="tg"><h2>Estatística</h2></div><div class="papel desl">${cards.join('')}<button class="bt ouro largo" data-a="partilha">Partilhar a minha época</button></div>`);
}
$('v-sorte').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const { a, id } = b.dataset;
  if (a === 'monte') abreMonte(); else if (a === 'partilha') partilha(b); else if (id) abre(id);
};

// Cartão para partilhar, com a montanha da época
async function cartao() {
  const l = jogos().filter(j => j.gf != null), x = conta(l), idas = l.filter(j => j.log?.local === 'estadio').length, c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, g = c.getContext('2d');
  await Promise.all([250, 600].map(p => document.fonts.load(p + ' 100px Geist'))); g.fillStyle = '#07100d'; g.fillRect(0, 0, W, H);
  for (const [cx, cy, r, k] of [[0, 190, 850, '0,168,107'], [1100, 820, 800, '255,210,31']]) { const q = g.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, `rgba(${k},${k[0] === '0' ? .65 : .42})`); q.addColorStop(1, `rgba(${k},0)`); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  const txt = (t, tx, y, f, cor = '#fff', ls = 0) => { g.font = f + ' Geist, sans-serif'; g.fillStyle = cor; g.letterSpacing = ls + 'px'; g.fillText(t, tx, y); };
  txt('A minha época', 88, 230, '600 128px', '#fff', -6);
  g.save(); g.translate(78, 390); g.scale(2.7, 2.7); g.strokeStyle = '#ffffff29'; g.lineWidth = 1; g.stroke(new Path2D('M0 94.500H342')); g.strokeStyle = '#ffffff80'; g.lineWidth = 1.5; const P = pontosSerra(l, 342, 150); g.stroke(new Path2D(curva(P))); l.forEach((j, i) => { g.fillStyle = COR[letra(j)]; g.beginPath(); g.arc(P[i][0], P[i][1], 4.500, 0, 7); g.fill(); }); g.restore();
  [idas ? [idas, idas === 1 ? 'ida ao estádio' : 'idas ao estádio', 88] : [x.n, 'jogos', 88], [x.p + '%', 'vitórias', 440], [l.reduce((s, j) => s + j.gf, 0), 'golos', 800]].forEach(([n, t, tx]) => { txt(n, tx - 6, 1080, '250 168px', '#fff', -10); txt(t, tx, 1140, '400 42px', '#ffffffb8'); });
  txt('Dia de Jogo', 88, 1270, '600 48px', '#fff', -1);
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

// ---------- Nota do grupo ----------
// notas/{jogo} diz só quem já deu nota (ja: pessoa -> hora). A nota em si está em notas/{jogo}/de/{pessoa}, e o Firebase só a mostra a quem já deu a sua
let quemDeu = {}, notasDe = {}, paraNotas = null, notasErro = '', notasCertas = false, logsCertos = false;
const refNota = id => F.doc(fs, 'grupos', perfil.grupo, 'notas', id);
const partilhavel = j => j.gf != null && viu(j) && j.log.nota && j.log.part;
const outrosDeram = id => Object.keys(quemDeu[id] || {}).filter(u => u !== user?.uid && membros.some(m => m.id === u));
const jaDei = id => !!quemDeu[id]?.[user?.uid];
function ligaNotas() {
  const cod = perfil.grupo; paraNotas?.(); quemDeu = {}; notasDe = {}; notasErro = ''; notasCertas = false;
  paraNotas = F.onSnapshot(F.collection(fs, 'grupos', cod, 'notas'), { includeMetadataChanges: true }, s => {
    // Enquanto a minha nota não chegar ao servidor, ele ainda não mostra as dos outros
    quemDeu = Object.fromEntries(s.docs.map(d => [d.id, d.metadata.hasPendingWrites ? quemDeu[d.id] : d.data().ja]).filter(x => x[1]));
    notasCertas = !s.metadata.fromCache && !s.metadata.hasPendingWrites; if (notasCertas) sincNotas(jogos());
    if ($('dBilhete').open && bj) leNotas(bj.id).then(() => pintaNotas()); redesenha();
  }, e => { console.error(e); notasErro = e.code === 'permission-denied' ? 'A nota do grupo fica ativa quando quem gere a app publicar as regras novas no Firebase.' : 'Não consegui ler as notas do grupo.'; redesenha(); });
}
// Leva para o grupo as notas partilhadas e tira de lá as que foram apagadas
let aSinc = false;
async function sincNotas(js) {
  if (aSinc || !notasCertas || !logsCertos || !pronto || !grupo || !navigator.onLine) return; aSinc = true; const uid = user.uid;
  try {
    for (const j of js.filter(j => partilhavel(j) && quemDeu[j.id]?.[uid] !== j.log.part)) {
      const b = F.writeBatch(fs); b.set(F.doc(refNota(j.id), 'de', uid), { nome: perfil.nome, nota: j.log.nota, mvp: (j.log.mvp || '').slice(0, 60) }); b.set(refNota(j.id), { ja: { [uid]: j.log.part } }, { merge: true }); await b.commit();
    }
    for (const id of Object.keys(quemDeu)) if (quemDeu[id][uid] && !js.some(j => j.id === id && partilhavel(j))) await tiraNota(id);
  } catch (e) { console.error(e); } finally { aSinc = false; }
}
function tiraNota(id) { const b = F.writeBatch(fs); b.delete(F.doc(refNota(id), 'de', user.uid)); b.update(refNota(id), { ['ja.' + user.uid]: F.deleteField() }); return b.commit(); }
const tiraNotas = async () => { for (const id of Object.keys(quemDeu)) if (quemDeu[id][user.uid]) await tiraNota(id); };
async function leNotas(id) {
  if (!jaDei(id)) { delete notasDe[id]; return false; } const v = JSON.stringify(quemDeu[id]); if (notasDe[id]?.v === v) return false;
  const antes = notasDe[id]; notasDe[id] = { v, l: antes?.l || null };
  try { const l = (await F.getDocs(F.collection(refNota(id), 'de'))).docs.map(d => ({ ...d.data(), u: d.id })); if (notasDe[id]?.v === v) notasDe[id].l = l; return true; }
  catch (e) { console.error(e); if (notasDe[id]?.v === v) notasDe[id].v = ''; return false; }
}
let aLer = false;
async function leTodas() { if (aLer || notasErro) return; aLer = true; try { const r = await Promise.all(Object.keys(quemDeu).map(leNotas)); if (r.some(Boolean)) redesenha(); } finally { aLer = false; } }
const mediaDe = l => media(l.map(x => x.nota));
const notasHtml = l => `<ul class="votos">${[...l].sort((a, b) => b.nota - a.nota).map(x => `<li><span>${x.u === user.uid ? 'Tu' : esc(nomeDe(x.u, x.nome))}</span><b>${+x.nota}</b>${x.mvp ? `<small>${esc(x.mvp)}</small>` : ''}</li>`).join('')}</ul>`;
const deram = id => { const o = outrosDeram(id).map(u => nomeDe(u)); return o.length ? `${juntos(o)} já ${o.length === 1 ? 'deu' : 'deram'} nota.` : ''; };
// Na ficha do jogo
function pintaNotas() {
  const c = $('bGrupo'); if (!c || !bj) return; const l = notasDe[bj.id]?.l, o = outrosDeram(bj.id);
  c.innerHTML = !grupo || notasErro || !viu(bj) ? '' : jaDei(bj.id) ? (l?.length > 1 ? `<h3>Nota do grupo<b>${num(mediaDe(l))}</b></h3>${notasHtml(l)}` : l && !o.length ? '<p class="fino">Do grupo, só tu deste nota.</p>' : '') : o.length ? `<p>${esc(deram(bj.id))}<br>${bj.log.nota ? 'A tua ainda só tu a vês.' : 'Dá a tua para veres.'}</p><button class="lig" data-da>${bj.log.nota ? 'Partilhar a minha' : 'Dar nota'}</button>` : '';
}
async function daNota(id) {
  const j = jogos().find(x => x.id === id); if (!j || !pronto) return;
  if (viu(j) && j.log.nota && !j.log.part) { const d = { ...j.log, part: Date.now() }; if (await poeLog(id, d, t => avisa(t))) { logs = { ...logs, [id]: d }; desenha(); sincNotas(jogos()); } }
  else { $('dBilhete').close(); abreFluxo(id, viu(j) && j.gf != null ? 'nota' : 'onde'); }
}
const antigas = () => jogos().filter(j => j.gf != null && viu(j) && j.log.nota && !j.log.part);
async function partilhaAntigas(b) { b.disabled = true; for (const j of antigas()) { const d = { ...j.log, part: Date.now() }; if (!await poeLog(j.id, d, t => avisa(t))) break; logs = { ...logs, [j.id]: d }; } desenha(); sincNotas(jogos()); }
function abreNotas() {
  const l = jogos().filter(j => notasDe[j.id]?.l).reverse();
  $('noLista').innerHTML = l.map(j => `<div class="bloco"><p class="cima"><span>${esc(placar(j))}, ${esc(curto(j))}</span><span>média ${num(mediaDe(notasDe[j.id].l))}</span></p>${notasHtml(notasDe[j.id].l)}</div>`).join(''); $('dNotas').showModal();
}
// Quem acerta melhor nos palpites: erro médio e para que lado foge
function olho() {
  const t = {}; for (const [id, d] of Object.entries(esp)) if (id !== 'inicio' && Number.isInteger(d.oficial)) for (const [u, x] of Object.entries(d.votos || {})) (t[u] ??= { u, nome: x.nome, d: [], id: [] }, t[u].d.push(x.n - d.oficial), t[u].id.push(id));
  return Object.values(t).map(x => ({ ...x, erro: Math.round(media(x.d.map(Math.abs))), lado: Math.round(media(x.d)) })).sort((a, b) => a.erro - b.erro);
}
function grupoHtml() {
  const js = jogos(), pos = (i, u, nome, em, v) => `<div class="pos"><span class="lu">${i}</span><h3>${esc(nome)}${u === user.uid ? '<small>tu</small>' : ''}<em>${em}</em></h3><span class="pt">${v}</span></div>`, s = [];
  // Último jogo
  if (notasErro) s.push(carta_('Nota do grupo', '', esc(notasErro)));
  else {
    const j = js.filter(x => (x.gf != null || new Date() - quando(x) > 6600000) && x.log?.local !== 'nao').at(-1), l = j && notasDe[j.id]?.l;
    if (j) s.push(carta_(esc(j.gf == null ? j.adv : placar(j)), jaDei(j.id) ? (l ? notasHtml(l) : '') : `<button class="bt ouro largo" data-nota="${esc(j.id)}">${j.log?.nota ? 'Partilhar a minha nota' : 'Dar nota'}</button>`,
      jaDei(j.id) ? (l?.length > 1 ? `Média do grupo: ${num(mediaDe(l))}` : 'Do grupo, só tu deste nota.') : outrosDeram(j.id).length ? esc(deram(j.id)) + ' Dá a tua para veres.' : 'Ainda ninguém deu nota.'));
    let fora = 0; try { fora = localStorage.getItem('dj-antigas') === user.uid; } catch { /* sem memória */ } const an = antigas().filter(x => x.id !== j?.id).length;
    if (an && !fora) s.push(carta_(an === 1 ? 'Tens 1 nota de antes' : `Tens ${an} notas de antes`, '<div class="dois"><button class="bt vazio" data-a="dispensa">Agora não</button><button class="bt ouro" data-a="antigas">Partilhar</button></div>', 'Só tu as vês. Se as partilhares, contam para o jogo e o jogador do ano.'));
    const N = js.filter(x => notasDe[x.id]?.l), com = N.filter(x => notasDe[x.id].l.length > 1).sort((a, b) => mediaDe(notasDe[b.id].l) - mediaDe(notasDe[a.id].l)), v = {};
    for (const x of N) for (const n of notasDe[x.id].l) if (n.mvp) v[n.mvp] = (v[n.mvp] || 0) + 1;
    const mv = Object.entries(v).sort((a, b) => b[1] - a[1]), me = mv.filter(x => x[1] === mv[0][1]);
    if (com.length) s.push(carta_('Os melhores do ano', `<dl><div><dt>Jogo</dt><dd>${esc(placar(com[0]))}, média ${num(mediaDe(notasDe[com[0].id].l))}</dd></div>${me.length ? `<div><dt>Jogador</dt><dd>${me.length > 2 ? 'Empate entre ' + me.length : `${esc(me.map(x => x[0]).join(' e '))}, ${me[0][1] === 1 ? '1 voto' : me[0][1] + ' votos'}`}</dd></div>` : ''}</dl>${linhaP('notas', 'Todas as notas', N.length)}`, 'Contam os jogos a que já deste nota.'));
  }
  const e = membros.filter(m => Number.isInteger(m.nE)).sort((a, b) => b.nE - a.nE || b.vE / b.nE - a.vE / a.nE), sem = membros.filter(m => !Number.isInteger(m.nE)).map(m => m.nome);
  s.push(carta_('Quem vai mais ao estádio', e.map(m => pos(1 + e.filter(x => x.nE > m.nE).length, m.id, m.nome, m.nE ? `${Math.round(100 * m.vE / m.nE)}% de vitórias lá` : 'Ainda não foi esta época', m.nE)).join(''), !e.length ? 'Fica ativo quando quem gere a app publicar as regras novas no Firebase.' : sem.length ? `Falta ${esc(juntos(sem))} abrir a versão nova da app.` : ''));
  const o = olho(), todos = o.flatMap(x => x.d.map((d, i) => ({ x, d: Math.abs(d), id: x.id[i] }))).sort((a, b) => a.d - b.d)[0], jt = todos && js.find(x => x.id === todos.id);
  s.push(carta_('Quem tem melhor olho', o.map(x => pos(1 + o.filter(y => y.erro < x.erro).length, x.u, nomeDe(x.u, x.nome), Math.abs(x.lado) < 500 ? 'Não foge para nenhum lado' : x.lado > 0 ? 'Costuma dizer a mais' : 'Costuma dizer a menos', mil(x.erro))).join('') + (todos ? `<dl><div><dt>O mais certeiro</dt><dd>${esc(nomeDe(todos.x.u, todos.x.nome))}, ${todos.d ? 'a ' + mil(todos.d) : 'em cheio'}${jt ? ' (' + esc(jt.adv) + ')' : ''}</dd></div></dl>` : ''), o.length ? 'Erro médio nos palpites, em espectadores.' : 'Aparece depois do primeiro jogo com palpites e número oficial.'));
  return `<div class="desl">${s.join('')}</div>`;
}

// ---------- Grupo ----------
let convite = '', aba = 'palpites';
const erroG = t => { $('gErro').textContent = $('ogErro').textContent = t; if (t && !janela()) avisa(t); };
document.querySelectorAll('[data-fecha]').forEach(b => b.onclick = () => b.closest('dialog').close());
function abreEntraG(novo) { erroG(''); $('egTit').textContent = novo ? 'Criar um grupo' : 'Entrar num grupo'; $('fCria').hidden = !novo; $('fJunta').hidden = novo; $('gCod').value = convite; $('dEntraG').showModal(); }
function abreOpG() { erroG(''); $('ogTit').textContent = grupo?.nome || 'O teu grupo'; $('gCodigo').textContent = perfil.grupo; $('gSai').textContent = 'Sair do grupo'; $('gSai').dataset.c = ''; $('dOpG').showModal(); }
$('v-grupo').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const { a, aba: ab, pa, of } = b.dataset, j = jogos().find(x => x.id === (pa || of));
  if (ab) { aba = ab; desenhaGrupo(); const r = $('v-grupo').querySelector('.rank,.desl'); if (r) r.scrollTop = 0; } else if (b.dataset.nota) daNota(b.dataset.nota); else if (a === 'notas') abreNotas(); else if (a === 'antigas') partilhaAntigas(b); else if (a === 'dispensa') { try { localStorage.setItem('dj-antigas', user.uid); } catch { /* sem memória */ } desenhaGrupo(); } else if (j) abrePalpite(j, !!of); else if (a === 'criar') abreEntraG(true); else if (a === 'entrar') abreEntraG(false); else if (a === 'opcoes') abreOpG(); else if (a === 'hist') abreHist();
};
function desenhaGrupo() {
  const v = $('v-grupo'), corre = v.querySelector('.rank,.desl')?.scrollTop || 0;
  if (!perfil?.grupo) {
    const c = proxCasa();
    v.innerHTML = `<div class="tg"><h2>Palpites</h2></div><p class="intro">Quantos espectadores estão no estádio? Nos jogos em casa, quem ficar mais perto ganha 1 ponto.</p>${c ? `<div class="palpite"><p>${textoConta(c)}</p><span class="c pconta"></span><h3>${esc(c.adv)}</h3><p>${esc(quandoTxt(c))}</p></div>` : ''}
      <div class="fundo"><button class="bt ouro" data-a="criar">Criar um grupo</button><button class="bt vazio" data-a="entrar">Tenho um código</button></div>`;
    return relogio();
  }
  v.innerHTML = `<div class="tg"><h2>${esc(grupo?.nome || 'O teu grupo')}</h2><button class="mais" data-a="opcoes" aria-label="Opções do grupo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/></svg></button></div><div class="seg abas">${[['palpites', 'Palpites'], ['grupo', 'Grupo']].map(([k, t]) => `<button data-aba="${k}" aria-pressed="${aba === k}">${t}</button>`).join('')}</div>${aba === 'palpites' ? palpitesHtml() : grupoHtml()}`;
  const r = v.querySelector('.rank,.desl'); if (r) r.scrollTop = corre; relogio(); if (aba === 'grupo' && vista === 'grupo') leTodas();
}
$('fJunta').onsubmit = junta; $('fCria').onsubmit = cria;
$('gConvida').onclick = () => convida(); $('gSai').onclick = () => saiGrupo(); $('gPontos').onclick = () => { $('dOpG').close(); abrePontos(); };
let ultimo = '';
async function sincroniza(js) {
  if (!pronto || !perfil?.grupo || !grupo) return;
  const f = js.filter(j => j.gf != null && j.log?.local), s = conta(f.filter(viu)), n = conta(f.filter(j => !viu(j)));
  const es = conta(f.filter(j => j.log.local === 'estadio')), b = { nome: perfil.nome, nS: s.n, vS: s.v, nN: n.n, vN: n.v }, d = { ...b, nE: es.n, vE: es.v }, k = perfil.grupo + JSON.stringify(d);
  if (k === ultimo) return; ultimo = k;
  const r = F.doc(fs, 'grupos', perfil.grupo, 'membros', user.uid);
  // Com as regras antigas do Firebase, as idas ao estádio ainda não passam
  try { await F.setDoc(r, d).catch(e => { if (e.code !== 'permission-denied') throw e; return F.setDoc(r, b); }); } catch (e) { console.error(e); ultimo = ''; }
}
async function ligaGrupo() {
  paraGrupo?.(); paraGrupo = null; paraEsp?.(); paraEsp = null; paraNotas?.(); paraNotas = null; quemDeu = {}; notasDe = {}; notasCertas = false; esp = {}; meus = {}; membros = []; grupo = null; ultimo = ''; desenhaGrupo();
  const cod = perfil?.grupo, uid = user?.uid; if (!cod) return;
  try {
    const g = await F.getDoc(F.doc(fs, 'grupos', cod)); if (user?.uid !== uid || perfil?.grupo !== cod) return;
    if (!g.exists()) return erroG('Este grupo já não existe.');
    grupo = g.data();
    const eu = F.doc(fs, 'grupos', cod, 'membros', uid); // A linha própria tem de existir antes de ler as dos outros
    if (!(await F.getDoc(eu).catch(() => null))?.exists()) await F.setDoc(eu, { nome: perfil.nome, nS: 0, vS: 0, nN: 0, vN: 0 });
    if (user?.uid !== uid || perfil?.grupo !== cod) return;
    paraGrupo = F.onSnapshot(F.collection(fs, 'grupos', cod, 'membros'), s => { membros = s.docs.map(d => ({ ...d.data(), id: d.id })); desenhaGrupo(); }, e => { console.error(e); erroG('Não consegui ler a classificação.'); });
    ligaEsp(); ligaNotas(); desenha();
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
  try { if (navigator.share) return await navigator.share({ title: 'Dia de Jogo', text: `Junta-te ao grupo ${grupo?.nome || ''} no Dia de Jogo`, url }); await navigator.clipboard.writeText(url); avisa('Link copiado. Envia-o aos teus amigos.'); }
  catch (e) { if (e.name !== 'AbortError') erroG('Copia este link: ' + url); }
}
async function saiGrupo() {
  const b = $('gSai'); if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = 'Confirmar saída'; return; }
  const c = perfil.grupo, p = { ...perfil, grupo: null }; paraGrupo?.(); paraGrupo = null; paraEsp?.(); paraEsp = null; paraNotas?.(); paraNotas = null; notasCertas = false;
  if (await grava(async () => { await tiraNotas(); await F.deleteDoc(F.doc(fs, 'grupos', c, 'membros', user.uid)); await gravaPerfil(p); }, erroG)) perfil = p; $('dOpG').close(); ligaGrupo();
}

function desenha() {
  if (!user) return; const js = jogos();
  $('bConta').textContent = (perfil?.nome || user.email || '?')[0].toUpperCase();
  desenhaHoje(js); desenhaEpoca(js); desenhaSorte(js); desenhaGrupo(); sincroniza(js); sincNotas(js); if (pronto) copia.poe(user.uid);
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
  fx = { j, d: { quem: [], com: '', mvp: '', nota: null, ...structuredClone(j.log || {}), ...rascunhos.get(id) }, p: passo }; passo_.i = null; cores('dFluxo', j); $('dFluxo').showModal(); passo_();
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
    c.innerHTML = `<div class="golos">${l.map(([k, t]) => `<div><p>${esc(t)}</p><button type="button" data-g="${k}" data-s="-1" aria-label="Menos um golo, ${esc(t)}">−</button><span class="n" id="g-${k}" aria-live="polite">${d[k] ?? 0}</span><button type="button" class="sim" data-g="${k}" data-s="1" aria-label="Mais um golo, ${esc(t)}">+</button></div>`).join('')}</div>`;
    d.gf ??= 0; d.ga ??= 0;
  }
  if (p === 'nota') {
    c.innerHTML = `<div class="nota"><span class="n" id="notaN">${d.nota ?? '?'}</span><p id="notaT">${d.nota ? NOTAS[d.nota] : 'Arrasta para dar nota'}</p></div><input type="range" id="notaR" min="1" max="10" step="1" value="${d.nota ?? 5}" aria-label="Nota do jogo">${grupo && !notasErro ? '<p class="fino meio">Cada pessoa do grupo só vê a tua nota e o teu melhor em campo depois de dar a sua.</p>' : ''}`;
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
async function guardaFluxo(botao) {
  const { j, d } = fx; if (!d.local) return;
  const fim = j.gf != null || comecou(j), limpo = { local: d.local, nota: d.nota ?? null, mvp: (d.mvp || '').trim(), quem: d.quem, com: (d.com || '').trim(), part: null };
  if (d.local === 'nao') Object.assign(limpo, { nota: null, mvp: '', quem: [] });
  if (!j.oficial && fim && Number.isInteger(d.gf) && Number.isInteger(d.ga)) { limpo.gf = d.gf; limpo.ga = d.ga; }
  // Só vai para o grupo a nota dada ou mudada agora; as de antes continuam privadas até a pessoa as partilhar
  if (limpo.nota) limpo.part = j.log?.nota === limpo.nota && (j.log.mvp || '') === limpo.mvp ? j.log.part ?? null : grupo && !notasErro ? Date.now() : null;
  $('fSeg').disabled = $('fJa').disabled = true;
  const ok = await poeLog(j.id, limpo, t => $('fErro').textContent = t); $('fSeg').disabled = $('fJa').disabled = false;
  if (!ok) return; const era = efeito(d.local, j.id); logs = { ...logs, [j.id]: limpo }; const novo = !j.log?.local || j.gf == null; fx = null; rascunhos.delete(j.id); guardado('dFluxo', botao); desenha();
  if (fim && vista === 'hoje') setTimeout(() => celebra(j.id), 850);
  // Acabou de dar nota e há mais: mostra logo as dos outros
  if (limpo.part && limpo.part !== j.log?.part && !notasErro && outrosDeram(j.id).length) return setTimeout(() => { if (!janela()) abreBilhete(jogos().find(x => x.id === j.id)); }, 1650);
  if (ok === 'ok') avisa(fim && novo ? impacto(jogos().find(x => x.id === j.id), era) : 'Guardado.');
}
$('fFluxo').onsubmit = e => { e.preventDefault(); const ps = passos(), i = ps.indexOf(fx.p); if (i < ps.length - 1) { fx.p = ps[i + 1]; passo_(); } else guardaFluxo($('fSeg')); };
$('fJa').onclick = () => guardaFluxo($('fJa'));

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
  $('mCarta').innerHTML = j ? `<div class="carta">${frente(j, 'h3')}<span class="n">${marcador(j)}</span><p>${esc(dia(j))}<br>${compEstadio(j)}</p></div>` : `<div class="carta"><p>O teu caminho tem agora todos os jogos. Podes juntar notas e companhia a cada um na Época.</p><button type="button" class="bt ouro" id="mVer" style="margin-top:24px">Ver estatísticas</button></div>`;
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
  bj = j; const l = j.log; cores('dBilhete', j);
  const par = (a, b) => b ? `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>` : '';
  $('bCorpo').innerHTML = `<p class="q">${esc(dia(j, { weekday: 'long', day: 'numeric', month: 'long' }).replace('-feira', '').replace(/^./, x => x.toUpperCase()))}</p>${frente(j, 'h2')}<span class="n">${marcador(j)}</span><p class="l">${compEstadio(j)}</p>${l.com ? `<p class="fr">${esc(l.com)}</p>` : ''}<dl>${par('Onde viste', l.local === 'nao' ? 'Não viste' : NO[l.local].replace('n', 'N'))}${par('Com quem', l.quem?.length && juntos(l.quem))}${par('Nota', l.nota && `${l.nota}, ${NOTAS[l.nota].toLowerCase()}`)}${par('Melhor em campo', l.mvp)}</dl><div id="bGrupo"></div>`; pintaNotas(); leNotas(j.id).then(() => pintaNotas());

  $('bErro').textContent = ''; $('bApaga').textContent = 'Apagar'; $('dBilhete').showModal();
}
$('bCorpo').onclick = async e => { if (e.target.closest('[data-da]')) { await daNota(bj.id); bj = jogos().find(x => x.id === bj.id) || bj; pintaNotas(); } };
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
    paraNotas?.();paraNotas=null;notasCertas=false;if(perfil?.grupo){await tiraNotas();await F.deleteDoc(F.doc(fs,'grupos',perfil.grupo,'membros',user.uid))}
    for(const c of ['logs','jogos'])for(const d of (await F.getDocs(F.collection(fs,'utilizadores',user.uid,c))).docs)await F.deleteDoc(d.ref);
    await F.deleteDoc(F.doc(fs,'utilizadores',user.uid));await A.deleteUser(user);await limpaAparelho()}
  catch(e){console.error(e);erroC(ERROS[e.code]||'Não consegui apagar tudo. Recarrega a página e tenta outra vez.')}finally{b.disabled=false}};

// ---------- Entrada ----------
const ERROS={'auth/invalid-credential':'Email ou palavra-passe errados.','auth/wrong-password':'Email ou palavra-passe errados.','auth/user-not-found':'Email ou palavra-passe errados.','auth/missing-password':'Escreve a palavra-passe.','auth/invalid-email':'Esse email não parece válido.','auth/email-already-in-use':'Já existe uma conta com esse email. Entra em vez de criar.','auth/weak-password':'A palavra-passe tem de ter pelo menos 6 caracteres.','auth/password-does-not-meet-requirements':'Escolhe uma palavra-passe mais forte.','auth/too-many-requests':'Demasiadas tentativas. Espera uns minutos.','auth/network-request-failed':'Sem ligação à internet.','auth/operation-not-allowed':'A entrada por email ainda não está ativa no Firebase.'};
let criar = false;
function formulario(c) {
  criar = c; $('eInicio').hidden = true; $('fEntrada').hidden = false; $('lbNome').hidden = !c; $('eOk').textContent = $('eTit').textContent = c ? 'Criar conta' : 'Entrar'; $('entrada').classList.add('form');
  $('eTroca').textContent = c ? 'Já tenho conta' : 'Criar conta'; $('eEsqueci').hidden = c; $('ePass').autocomplete = c ? 'new-password' : 'current-password'; $('eMsg').textContent = '';
}
$('eVolta').onclick = () => { $('entrada').classList.remove('form'); $('fEntrada').hidden = true; $('eInicio').hidden = false; };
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
  for (const f of paraDados) f(); paraDados = []; paraGrupo?.(); paraGrupo = null; paraEsp?.(); paraEsp = null; paraNotas?.(); paraNotas = null; quemDeu = {}; notasDe = {}; notasCertas = false; esp = {}; meus = {}; assCam = assJogo = ''; sel = null; proximo = null; aba = 'palpites'; logs = {}; extra = []; pronto = false; logsCertos = false; perfil = null; grupo = null; membros = []; ultimo = ''; assSorte = ''; avisa('');
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
}
// Da capa para a app: a bola passa por nós, a luz fica e o Hoje entra por baixo
function passaCapa() {
  if ($('entrada').hidden) return; const b = document.body, fim = () => { $('entrada').hidden = true; capa.mostra(false); b.classList.remove('parte'); if (user) lembra(jogos()); };
  if (calma.matches) { b.classList.remove('nacapa'); return fim(); }
  b.classList.add('parte'); capa.parte(); setTimeout(() => { b.classList.remove('nacapa'); centra(false); cabe(); }, 260); entra.t = setTimeout(fim, 760);
}
async function entra(u) {
  limpa(); user = u; if (!u) $('eCarrega').hidden = true; clearTimeout(entra.t);
  if (!u) { document.body.classList.add('nacapa'); document.body.classList.remove('parte'); $('entrada').classList.remove('form'); $('entrada').hidden = $('eInicio').hidden = false; $('fEntrada').hidden = true; $('app').hidden = true; capa.mostra(true); return; }
  const c = copia.le(u.uid); if (c) { logs = c.logs || {}; extra = c.extra || []; }
  $('app').hidden = false; vista = ''; mudaJa('hoje'); desenha(); centra(false); passaCapa();
  const uid = u.uid, t = setTimeout(() => { if (Object.keys(logs).length) { pronto = true; desenha(); avisa('Rede fraca. Estás a ver os registos guardados no telemóvel.'); } else avisa('Os registos estão a demorar a carregar. Verifica a ligação à internet.', true); }, 7000);
  const erro = e => { console.error(e); clearTimeout(t); avisa('Não consegui ler os teus registos. Recarrega a página.', true); };
  const ok = {}, chega = (k, s) => { if (!s.metadata.fromCache || (!navigator.onLine && !s.empty)) ok[k] = 1; if (k === 'a' && ok.a && !navigator.onLine) ok.b = 1; if (ok.a && ok.b) { clearTimeout(t); if (!pronto) avisa(''); pronto = true; } if (!$('dMonte').open) desenha(); };
  const ouve = (c, k, f) => paraDados.push(F.onSnapshot(F.collection(fs, 'utilizadores', uid, c), { includeMetadataChanges: true }, s => { f(s); chega(k, s); }, erro));
  paraDados.push(() => clearTimeout(t));
  const vazio = s => s.metadata.fromCache && s.empty && !pronto; // Ainda não é a resposta verdadeira
  ouve('logs', 'a', s => (logsCertos = !s.metadata.fromCache, vazio(s)) || (logs = Object.fromEntries(s.docs.map(d => [d.id, d.data()]))));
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
addEventListener('resize', () => { if (user) { cabe(); desenhaCam(jogos()); centra(false); } }); document.fonts?.ready.then(() => user && cabe());
$('entrada').hidden || capa.mostra(true);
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
