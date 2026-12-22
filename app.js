import { Cachecol, tricota, textura, LA } from './cachecol.js?v=2';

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
const VERBO = { casa: 'Sporting recebe', fora: 'Sporting visita', neutro: 'Sporting joga com' };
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

// Pedaços de malha usados como quadrados e barras
const retalhos = {};
function retalho(res, local = 'casa', cols = 6, carr = 7) {
  const k = [res, local, cols, carr].join(); if (retalhos[k]) return retalhos[k];
  const c = document.createElement('canvas'), w = 10, h = 8; c.width = cols * w; c.height = carr * h;
  const g = c.getContext('2d'); tricota(g, [{ res, local }], { y: -h, w, h, cols, carreiras: carr + 1 });
  return retalhos[k] = c.toDataURL();
}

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
const poeLog = (id, d, erro) => grava(() => F.setDoc(cam('logs', id), d), erro, id);
const tiraLog = (id, erro) => grava(() => F.deleteDoc(cam('logs', id)), erro, id);
let tAviso;
const avisa = (t, fica) => { $('aviso').textContent = t; $('aviso').hidden = !t; clearTimeout(tAviso); if (t && !fica) tAviso = setTimeout(() => $('aviso').hidden = true, 6000); };

// ---------- Cachecol ----------
const etiqueta = (id, p) => {
  const e = $('etiqueta'), j = id && jogos().find(x => x.id === id);
  e.classList.toggle('on', !!j); if (!j) return;
  e.innerHTML = `<span>${esc(j.adv)} ${marcador(j)}</span>${esc(dia(j))}${j.log?.local ? ', ' + LOCAIS[j.log.local].toLowerCase() : ''}`;
  e.style.left = Math.max(e.offsetWidth + 34, p.x) + 'px'; e.style.top = Math.max(110, p.y) + 'px';
};
const cachecol = new Cachecol($('tela'), {
  medidas: (w, h) => w < 900 ? { x: w * 0.82, larg: Math.min(150, Math.max(98, w * 0.29)), comp: Math.max(260, ($('hPainel').offsetTop || h * 0.7) - 2) } : { x: w * 0.74, larg: Math.min(270, w * 0.19), comp: h * 0.9 },
  aoPassar: etiqueta, aoTocar: id => abre(id)
});
const capa = new Cachecol($('telaEntrada'), { medidas: (w, h) => w < 900 ? { x: w * 0.73, larg: w * 0.38, comp: h * 0.57 } : { x: w * 0.72, larg: Math.min(330, w * 0.22), comp: h * 0.92 } });
capa.poe(BASE.filter(j => j.oficial).map((j, i) => ({ id: j.id, res: letra(j), local: ['estadio', 'casa', 'cafe'][i % 3] })));

// ---------- Vistas ----------
function mudaVista(v) {
  const f = () => {
    vista = v; for (const x of ['hoje', 'epoca', 'sorte', 'grupo']) $('v-' + x).hidden = x !== v;
    document.querySelectorAll('#nav button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    scrollTo(0, 0); if (v === 'hoje' && user) desenhaHoje(jogos()); cachecol.mostra(v === 'hoje' && !!user);
  };
  document.startViewTransition && v !== vista ? document.startViewTransition(f) : f();
}
$('nav').onclick = e => { const b = e.target.closest('[data-v]'); if (b) mudaVista(b.dataset.v); };

const botoesLocal = (sel, nao = 'Não vi') => Object.entries(LOCAIS).map(([k, t]) => `<button type="button" class="local" data-l="${k}" aria-pressed="${sel === k}">${icone(k)}${k === 'nao' ? nao : t}</button>`).join('');
const porRegistar = js => js.filter(j => j.gf != null && !j.log?.local);

let proximo = null, ajuste = '';
function desenhaHoje(js) {
  const p = proximo = js.find(j => j.gf == null), falta = porRegistar(js).length;
  $('hPainel').inert = !pronto;
  const tira = falta ? `<button class="tira" data-a="monte"><span>${falta === 1 ? 'Há 1 jogo antigo' : `Há ${falta} jogos antigos`} por registar</span><b>Registar</b></button>` : '';
  if (!p) {
    $('hQuando').textContent = ''; $('hVerbo').textContent = 'Sem jogos'; $('hAdv').textContent = 'marcados'; $('hOnde').textContent = '';
    $('hPainel').innerHTML = `<button class="bt ouro" data-a="novo">Adicionar o próximo jogo</button>${tira}`;
  } else {
    const h = p.data === hojeStr();
    $('hQuando').textContent = (h ? 'Hoje' : dia(p, { weekday: 'long', day: 'numeric', month: 'long' })).replace(/^./, c => c.toUpperCase()) + (p.hora ? ', ' + p.hora : '');
    $('hVerbo').textContent = VERBO[p.onde]; $('hAdv').textContent = p.adv; $('hOnde').textContent = p.comp;
    $('hPainel').innerHTML = comecou(p)
      ? `<button class="bt ouro" data-a="registar">Registar o jogo</button>${tira}`
      : `<h3>Onde vais ver?</h3><div class="locais">${botoesLocal(p.log?.local, 'Não vou')}</div>` + (viu(p) ? `<button class="tira" data-a="quem"><span>${p.log.quem?.length ? 'Com ' + esc(p.log.quem.join(', ')) : 'Vais ver com alguém?'}</span><b>${p.log.quem?.length ? 'Mudar' : 'Dizer com quem'}</b></button>` : tira);
  }
  const k = [$('hAdv').textContent, innerWidth, innerHeight].join();
  if (k !== ajuste && $('hAdv').clientWidth) { // O nome ocupa toda a largura que tiver, sem partir palavras
    ajuste = k; const a = $('hAdv'); a.style.fontSize = ''; let s = parseFloat(getComputedStyle(a).fontSize);
    while (s > 40 && (a.scrollWidth > a.clientWidth || a.offsetHeight > s * 1.9)) a.style.fontSize = (s -= 3) + 'px';
  }
  cachecol.poe(js.filter(j => j.gf != null).map(malha)); if (!$('v-hoje').hidden && !$('app').hidden) cachecol.mede();
  relogio();
}
function relogio() {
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
  if (a === 'registar') return abreFluxo(proximo.id); if (a === 'quem') return abreFluxo(proximo.id, 'quem');
  if (b.dataset.l) { cachecol.empurra(2.5); poeLog(proximo.id, { ...proximo.log, local: b.dataset.l }, avisa); }
};

let telaRolo = null;
function desenhaEpoca(js) {
  const pas = js.filter(j => j.gf != null || comecou(j)).reverse(), fut = js.filter(j => j.gf == null && !comecou(j)), falta = porRegistar(js).length;
  const c = conta(pas.filter(j => j.gf != null)), v = pas.filter(viu).length;
  const linha = j => {
    const l = j.log, d = l?.local ? [LOCAIS[l.local], l.nota && 'nota ' + l.nota, l.quem?.length && 'com ' + l.quem.join(', ')].filter(Boolean).join(', ') : j.gf == null && !comecou(j) ? j.comp : 'Por registar';
    return `<button data-id="${esc(j.id)}"><span><strong>${esc(j.adv)}</strong><small>${esc(dia(j, { day: 'numeric', month: 'short' }))}, ${ONDE[j.onde]?.toLowerCase() || ''}</small><small class="${d === 'Por registar' ? 'falta' : ''}">${esc(d)}</small></span><span class="n ${j.gf == null ? 'hora' : ''}">${j.gf == null ? esc(j.hora || '') : marcador(j)}</span></button>`;
  };
  $('v-epoca').innerHTML = `<div class="topo"><h2>A tua época</h2><button class="bt vazio" data-a="novo" aria-label="Adicionar jogo">Adicionar</button></div>
    <p class="intro">${c.v} vitórias em ${plural(c.n)}. Viste ${v}.${falta ? ' O cachecol fica completo quando registares os que faltam.' : ''}</p>
    ${falta ? `<button class="bt ouro" data-a="monte" style="margin-bottom:26px">Registar ${falta === 1 ? 'o que falta' : 'os ' + falta + ' que faltam'}</button>` : ''}
    <div class="chave">${[['Ganhou', 'v', 'casa'], ['Empatou', 'e', 'casa'], ['Perdeu', 'd', 'casa'], ['No estádio', 'v', 'estadio'], ['No café', 'v', 'cafe'], ['Não vi', 'v', 'nao']].map(([t, r, l]) => `<span><img alt="" width="40" height="28" style="border-radius:4px;object-fit:cover" src="${retalho(r, l, 12, 8)}">${t}</span>`).join('')}</div>
    <svg class="agulhas" viewBox="0 0 150 34" aria-hidden="true"><path d="M4 8L146 26M146 8L4 26" stroke="#ffca3a" stroke-width="5" stroke-linecap="round"/><circle cx="6" cy="8" r="6" fill="#eef4ee"/><circle cx="144" cy="8" r="6" fill="#eef4ee"/></svg>
    <div class="rolo"><canvas id="rolo" aria-hidden="true"></canvas>${pas.map(linha).join('')}</div>
    ${fut.length ? `<h3 style="margin:44px 0 6px">A seguir</h3><div class="rolo futuro">${fut.map(linha).join('')}</div>` : ''}
    <p class="fino">Resultados e calendário recolhidos a 22 de dezembro de 2026. Os seguintes são registados por ti.</p>`;
  const k = JSON.stringify(pas.map(malha));
  if (telaRolo?.k !== k) {
    const t = document.createElement('canvas'), w = 16, carr = 14, h = 184 / carr; t.width = 13 * w; t.height = pas.length * 184;
    tricota(t.getContext('2d'), pas.map(malha), { w, h, cols: 13, carreiras: carr }); telaRolo = { k, t };
  }
  const r = $('rolo'); r.width = telaRolo.t.width; r.height = telaRolo.t.height; r.style.height = pas.length * 92 + 'px'; if (r.height) r.getContext('2d').drawImage(telaRolo.t, 0, 0);
}
$('v-epoca').onclick = e => { const b = e.target.closest('button'); if (!b || !pronto) return; if (b.dataset.a === 'monte') abreMonte(); else if (b.dataset.a === 'novo') abreNovo(); else if (b.dataset.id) abre(b.dataset.id); };

// O veredicto escolhe a comparação que os registos permitem
function veredicto(js) {
  const f = js.filter(j => j.gf != null && j.log?.local), S = f.filter(viu), N = f.filter(j => !viu(j)), E = S.filter(j => j.log.local === 'estadio'), C = S.filter(j => j.log.local === 'casa');
  let a, b, na, nb, t;
  if (S.length >= 3 && N.length >= 3) { [a, b, na, nb] = [S, N, 'Quando vês', 'Quando não vês']; t = ['És um talismã', 'Dás azar', 'Nem sorte nem azar']; }
  else if (E.length >= 3 && C.length >= 3) { [a, b, na, nb] = [E, C, 'No estádio', 'No sofá']; t = ['Fazes falta no estádio', 'Deixa-te estar no sofá', 'Estádio ou sofá, vai dar ao mesmo']; }
  else return { S };
  const x = conta(a), y = conta(b), d = x.p - y.p;
  return { S, a, b, na, nb, x, y, d, t: d >= 10 ? t[0] : d <= -10 ? t[1] : t[2] };
}
const quadrados = l => `<div class="quad">${l.map((j, i) => `<i style="--i:${i};background-image:url(${retalho(letra(j))})" title="${esc(j.adv)} ${marcador(j)}"></i>`).join('')}</div>`;
let assSorte = '';
function desenhaSorte(js) {
  const v = veredicto(js), S = v.S, ass = JSON.stringify(js.map(j => [j.id, j.gf, j.ga, j.log])) + pronto; if (ass === assSorte) return; assSorte = ass;
  if (!v.t) {
    $('v-sorte').innerHTML = `<h2>Ainda não há veredicto</h2><p class="intro">Preciso de 3 jogos vistos e 3 não vistos. Se nunca falhas um, comparo o estádio com o sofá: 3 de cada.</p>${porRegistar(js).length ? '<button class="bt ouro" data-a="monte">Registar jogos antigos</button>' : ''}`; return;
  }
  const lado = (t, c, l) => `<div class="lado"><p>${t}</p><span class="n">${c.p}%</span><p>${c.v} vitórias em ${plural(c.n)}</p>${quadrados(l)}</div>`;
  const g = {}; S.forEach(j => (j.log.quem || []).forEach(q => { const k = q.toLocaleLowerCase('pt'); (g[k] ??= { t: q, l: [] }).l.push(j); }));
  const gente = Object.values(g).map(x => ({ t: x.t, ...conta(x.l) })).sort((a, b) => b.n - a.n || b.p - a.p);
  let seq = 0; for (const j of [...S].reverse()) { if (letra(j) === 'd') break; seq++; }
  const golos = S.reduce((s, j) => s + j.gf, 0), melhor = [...S].sort((a, b) => (b.gf - b.ga) - (a.gf - a.ga))[0], R = S.filter(j => j.log.nota), mvp = {};
  S.forEach(j => j.log.mvp && (mvp[j.log.mvp] = (mvp[j.log.mvp] || 0) + 1)); const m = Object.entries(mvp).sort((a, b) => b[1] - a[1])[0];
  const factos = [[golos, 'golos do Sporting que viste'], [seq, seq === 1 ? 'jogo seguido sem perder contigo a ver' : 'jogos seguidos sem perder contigo a ver'], [marcador(melhor), `a maior vitória que viste (${esc(melhor.adv)})`], m ? [esc(m[0]), `o teu melhor em campo, ${m[1]} ${m[1] === 1 ? 'vez' : 'vezes'}`] : [num(golos / S.length), 'golos do Sporting por jogo, contigo a ver']];
  $('v-sorte').innerHTML = `<h2>${v.t}</h2><p class="intro">${v.d ? `O Sporting ganha ${Math.abs(v.d)} ${Math.abs(v.d) === 1 ? 'ponto percentual' : 'pontos percentuais'} ${v.d > 0 ? 'mais' : 'menos'} ${v.na[0].toLowerCase() + v.na.slice(1)}.` : 'A percentagem de vitórias é exatamente a mesma.'} É superstição, não é ciência.</p>
    <div class="lados">${lado(v.na, v.x, v.a)}${lado(v.nb, v.y, v.b)}</div>
    <button class="bt ouro" data-a="partilha" style="margin-bottom:44px">Partilhar o veredicto</button>
    <div class="bloco"><div class="fact">${factos.map(([n, t]) => `<div><span class="n">${n}</span><p>${t}</p></div>`).join('')}</div></div>
    <div class="bloco"><h3>Com quem dá mais sorte</h3>${gente.length ? `<div class="gente">${gente.map(x => `<div><p>${esc(x.t)}<span>${x.v} vitórias em ${plural(x.n)}</span></p><div class="fio"><i style="width:${x.p}%;background-image:url(${retalho('v', 'casa', 12, 4)})"></i></div></div>`).join('')}</div>` : '<p class="intro">Diz com quem viste cada jogo e descobre quem dá azar. Toca num jogo da Época para o editar.</p>'}</div>
    <div class="bloco"><h3>As tuas notas</h3>${R.length ? `<p class="intro" style="margin-bottom:0">Média de ${num(R.reduce((s, j) => s + j.log.nota, 0) / R.length)} em ${plural(R.length)}. Toca numa coluna para abrir o jogo.</p><div class="notas">${R.map(j => `<button data-id="${esc(j.id)}" aria-label="${esc(j.adv)}, nota ${+j.log.nota}">${+j.log.nota}<i style="height:${+j.log.nota * 15}px;background-image:url(${retalho(letra(j), 'casa', 3, 4)})"></i></button>`).join('')}</div>` : '<p class="intro">Dá nota a um jogo e ele aparece aqui.</p>'}</div>`;
}
$('v-sorte').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'monte') abreMonte(); else if (b.dataset.a === 'partilha') partilha(b); else if (b.dataset.id) abre(b.dataset.id); };

// Cartão para partilhar, desenhado com o cachecol da própria pessoa
async function cartao() {
  const js = jogos(), v = veredicto(js), c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, g = c.getContext('2d');
  await Promise.all(['900 100px "Sofia Sans Extra Condensed"', '700 40px "Sofia Sans"'].map(f => document.fonts.load(f)));
  const gr = g.createRadialGradient(900, 0, 50, 700, 300, 1300); gr.addColorStop(0, '#11815a'); gr.addColorStop(1, '#00382a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const t = textura(js.filter(j => j.gf != null).map(malha)).tela;
  g.save(); g.translate(880, -90); g.rotate(0.09); g.shadowColor = '#0009'; g.shadowBlur = 40; g.shadowOffsetX = 24; g.shadowOffsetY = 24; g.drawImage(t, -150, 0, 300, 1420); g.restore();
  g.fillStyle = '#eef4ee'; g.font = '900 150px "Sofia Sans Extra Condensed"';
  let l = '', y = 230; for (const p of v.t.split(' ')) { if (l && g.measureText(l + ' ' + p).width > 600) { g.fillText(l, 70, y); y += 132; l = p; } else l = l ? l + ' ' + p : p; } g.fillText(l, 70, y);
  let q = Math.max(y + 190, 800);
  for (const [n, x] of [[v.na, v.x], [v.nb, v.y]]) { g.font = '700 38px "Sofia Sans"'; g.fillStyle = '#eef4ee'; g.fillText(n, 74, q - 130); g.font = '900 170px "Sofia Sans Extra Condensed"'; g.fillStyle = '#ffca3a'; g.fillText(x.p + '%', 70, q); g.font = '400 34px "Sofia Sans"'; g.fillStyle = '#cfe9dc'; g.fillText(`${x.v} vitórias`, 350, q - 48); g.fillText(`em ${plural(x.n)}`, 350, q - 6); q += 250; }
  g.font = '900 64px "Sofia Sans Extra Condensed"'; g.fillStyle = '#eef4ee'; g.fillText('Talismã', 70, 1285);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
let blob = null;
async function partilha(b) {
  try {
    blob = blob?.k === assSorte ? blob : { k: assSorte, b: await cartao() };
    const f = new File([blob.b], 'talisma.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] });
    const a = document.createElement('a'), u = URL.createObjectURL(blob.b); a.href = u; a.download = 'talisma.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); avisa('Imagem guardada nas transferências.');
  } catch (e) { if (e.name === 'NotAllowedError') b.textContent = 'Imagem pronta, toca para partilhar'; else if (e.name !== 'AbortError') { console.error(e); avisa('Não consegui criar a imagem.'); } }
}

// ---------- Grupo ----------
let erroGrupo = '', convite = '';
const erroG = t => { erroGrupo = t; const e = $('gErro'); if (e) e.textContent = t; };
function desenhaGrupo() {
  const v = $('v-grupo'), tem = !!perfil?.grupo;
  if (!tem) {
    if ($('gCod')) return;
    v.innerHTML = `<h2>Quem dá mais sorte?</h2><p class="intro">Junta os amigos e vê com quem o Sporting ganha mais. O grupo só vê a tua alcunha e os teus totais, nunca notas, comentários ou companhia.</p><p class="erro" id="gErro" role="alert" style="margin-bottom:14px">${esc(erroGrupo)}</p>
      <div class="duo"><form id="fJunta" novalidate><h3>Tenho um código</h3><input id="gCod" aria-label="Código do grupo" maxlength="8" autocapitalize="characters" autocomplete="off" value="${esc(convite)}"><button class="bt ouro">Entrar no grupo</button></form>
      <form id="fCria" novalidate><h3>Criar um grupo</h3><input id="gNome" aria-label="Nome do grupo" placeholder="Nome do grupo" maxlength="40" autocomplete="off"><button class="bt vazio">Criar grupo</button></form></div>`;
    $('fJunta').onsubmit = junta; $('fCria').onsubmit = cria; return;
  }
  const l = membros.map(m => ({ ...m, ok: m.nS >= 5, p: m.nS ? Math.round(100 * m.vS / m.nS) : 0 })).sort((a, b) => b.ok - a.ok || (a.ok ? b.p - a.p : 0) || b.nS - a.nS || String(a.nome).localeCompare(b.nome, 'pt'));
  v.innerHTML = `<h2>${esc(grupo?.nome || 'O teu grupo')}</h2><p class="intro">Percentagem de vitórias do Sporting nos jogos que cada um viu. Entras na classificação com 5 jogos vistos.</p>
    ${l.map((m, i) => `<div class="pos${m.id === user?.uid ? ' eu' : ''}${m.ok && !i ? ' lider' : ''}"><span class="n">${m.ok ? i + 1 : ''}</span><div><h3>${esc(m.nome)}</h3><small>${m.ok ? `${+m.vS} vitórias em ${plural(+m.nS)}` : `Faltam ${5 - m.nS} para entrar`}</small></div><span class="n p">${m.ok ? m.p + '%' : ''}</span>${m.ok ? `<div class="fio"><i style="width:${m.p}%;background-image:url(${retalho('v', 'casa', 12, 4)})"></i></div>` : ''}</div>`).join('')}
    <div class="acoes"><button class="bt ouro" id="gConvida">Convidar amigos</button><button class="bt vazio" id="gSai">Sair do grupo</button></div><p>Código do grupo: <b id="gCodigo">${esc(perfil.grupo)}</b></p><p class="erro" id="gErro" role="alert">${esc(erroGrupo)}</p>`;
  $('gConvida').onclick = convida; $('gSai').onclick = saiGrupo;
}
let ultimo = '';
async function sincroniza(js) {
  if (!pronto || !perfil?.grupo || !grupo) return;
  const f = js.filter(j => j.gf != null && j.log?.local), s = conta(f.filter(viu)), n = conta(f.filter(j => !viu(j)));
  const d = { nome: perfil.nome, nS: s.n, vS: s.v, nN: n.n, vN: n.v }, k = perfil.grupo + JSON.stringify(d);
  if (k === ultimo) return; ultimo = k;
  try { await F.setDoc(F.doc(fs, 'grupos', perfil.grupo, 'membros', user.uid), d); } catch (e) { console.error(e); ultimo = ''; }
}
async function ligaGrupo() {
  paraGrupo?.(); paraGrupo = null; membros = []; grupo = null; ultimo = ''; $('v-grupo').innerHTML = ''; desenhaGrupo();
  const cod = perfil?.grupo, uid = user?.uid; if (!cod) return;
  try {
    const g = await F.getDoc(F.doc(fs, 'grupos', cod)); if (user?.uid !== uid || perfil?.grupo !== cod) return;
    if (!g.exists()) return erroG('Este grupo já não existe.');
    grupo = g.data();
    const eu = F.doc(fs, 'grupos', cod, 'membros', uid); // A linha própria tem de existir antes de ler as dos outros
    if (!(await F.getDoc(eu).catch(() => null))?.exists()) await F.setDoc(eu, { nome: perfil.nome, nS: 0, vS: 0, nN: 0, vN: 0 });
    if (user?.uid !== uid || perfil?.grupo !== cod) return;
    paraGrupo = F.onSnapshot(F.collection(fs, 'grupos', cod, 'membros'), s => { membros = s.docs.map(d => ({ ...d.data(), id: d.id })); desenhaGrupo(); }, e => { console.error(e); erroG('Não consegui ler a classificação.'); });
    desenha();
  } catch (e) { console.error(e); erroG('Não consegui abrir o grupo. Verifica a ligação.'); }
}
const gravaPerfil = d => F.setDoc(F.doc(fs, 'utilizadores', user.uid), d);
async function junta(e) {
  e.preventDefault(); erroG(''); const c = $('gCod').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{8}$/.test(c)) return erroG('O código tem 8 letras ou números.');
  let ha = false; if (!await grava(async () => { ha = (await F.getDoc(F.doc(fs, 'grupos', c))).exists(); }, erroG)) return;
  if (!ha) return erroG('Não encontrei nenhum grupo com esse código.');
  const p = { ...perfil, grupo: c }; if (await grava(() => gravaPerfil(p), erroG)) { perfil = p; convite = ''; history.replaceState(null, '', location.pathname); ligaGrupo(); }
}
async function cria(e) {
  e.preventDefault(); erroG(''); const nome = $('gNome').value.trim(); if (!nome) return erroG('Dá um nome ao grupo.');
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', c = [...crypto.getRandomValues(new Uint32Array(8))].map(x => abc[x % abc.length]).join(''), p = { ...perfil, grupo: c };
  if (await grava(async () => { await F.setDoc(F.doc(fs, 'grupos', c), { nome, criador: user.uid }); await gravaPerfil(p); }, erroG)) { perfil = p; ligaGrupo(); }
}
async function convida() {
  const url = location.origin + location.pathname + '#grupo-' + perfil.grupo;
  try { if (navigator.share) return await navigator.share({ title: 'Talismã', text: `Junta-te ao grupo ${grupo?.nome || ''} no Talismã`, url }); await navigator.clipboard.writeText(url); avisa('Link copiado. Envia-o aos teus amigos.'); }
  catch (e) { if (e.name !== 'AbortError') erroG('Copia este link: ' + url); }
}
async function saiGrupo() {
  const b = $('gSai'); if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = 'Confirmar saída'; return; }
  const c = perfil.grupo, p = { ...perfil, grupo: null }; paraGrupo?.(); paraGrupo = null;
  if (await grava(async () => { await F.deleteDoc(F.doc(fs, 'grupos', c, 'membros', user.uid)); await gravaPerfil(p); }, erroG)) perfil = p; ligaGrupo();
}

function desenha() {
  if (!user) return; const js = jogos();
  $('bConta').textContent = (perfil?.nome || user.email || '?')[0].toUpperCase();
  desenhaHoje(js); desenhaEpoca(js); desenhaSorte(js); desenhaGrupo(); sincroniza(js);
}

// ---------- Registo passo a passo ----------
let fx = null;
function passos() {
  const { j, d } = fx, fim = j.gf != null || comecou(j);
  const p = ['onde']; if (!j.oficial && fim) p.push('resultado'); if (d.local === 'nao') return p;
  if (fim) p.push('nota', 'mvp'); p.push('quem'); return p;
}
const TIT = { onde: 'Onde viste?', resultado: 'Como ficou?', nota: 'Que nota lhe dás?', mvp: 'Quem foi o melhor?', quem: 'Com quem?' };
function abreFluxo(id, passo = 'onde') {
  const j = jogos().find(x => x.id === id); if (!j || !pronto) return;
  fx = { j, d: { quem: [], com: '', mvp: '', nota: null, ...structuredClone(j.log || {}) }, p: passo }; $('dFluxo').showModal(); passo_();
}
function abre(id) { const j = jogos().find(x => x.id === id); if (!j || !pronto) return; j.log?.local && j.gf != null ? abreBilhete(j) : abreFluxo(id); }
const nomes = () => [...new Set(Object.values(logs).flatMap(l => l.quem || []))];
const lista = t => { const v = new Map(); t.split(',').map(x => x.trim()).filter(Boolean).forEach(x => { const k = x.toLocaleLowerCase('pt'); v.has(k) || v.set(k, x); }); return [...v.values()]; };
function passo_(foco = true) {
  const { j, d, p } = fx, ps = passos(), i = ps.indexOf(p), c = $('fCorpo'), fut = j.gf == null && !comecou(j);
  $('fProg').innerHTML = ps.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('');
  $('fVolta').style.visibility = i ? '' : 'hidden'; $('fErro').textContent = '';
  $('fJogoTxt').textContent = `${j.adv}, ${dia(j)}${j.oficial ? ', ' + marcador(j) : ''}`;
  $('fTit').textContent = p === 'onde' && fut ? 'Onde vais ver?' : TIT[p];
  const ult = i === ps.length - 1; $('fSeg').textContent = ult ? 'Guardar' : 'Continuar'; $('fJa').hidden = ult || !d.local; $('fSeg').disabled = p === 'onde' && !d.local;
  if (p === 'onde') c.innerHTML = `<div class="locais">${botoesLocal(d.local, fut ? 'Não vou' : 'Não vi')}</div>`;
  if (p === 'resultado') {
    const l = [['gf', 'Sporting'], ['ga', j.adv]]; if (j.onde === 'fora') l.reverse();
    c.innerHTML = `<div class="golos">${l.map(([k, t]) => `<div><p>${esc(t)}</p><span class="n" id="g-${k}" aria-live="polite">${d[k] ?? 0}</span><div><button type="button" data-g="${k}" data-s="-1" aria-label="Menos um golo, ${esc(t)}">−</button><button type="button" data-g="${k}" data-s="1" aria-label="Mais um golo, ${esc(t)}">+</button></div></div>`).join('')}</div>`;
    d.gf ??= 0; d.ga ??= 0;
  }
  if (p === 'nota') {
    c.innerHTML = `<div class="nota"><span class="n" id="notaN">${d.nota ?? '?'}</span><p id="notaT">${d.nota ? NOTAS[d.nota] : 'Arrasta para dar nota'}</p></div><input type="range" id="notaR" min="1" max="10" step="1" value="${d.nota ?? 5}" aria-label="Nota do jogo" style="--malha:url(${retalho('v', 'estadio', 12, 6)})">`;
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
async function guardaFluxo() {
  const { j, d } = fx; if (!d.local) return;
  const fim = j.gf != null || comecou(j), limpo = { local: d.local, nota: d.nota ?? null, mvp: (d.mvp || '').trim(), quem: d.quem, com: (d.com || '').trim() };
  if (d.local === 'nao') Object.assign(limpo, { nota: null, mvp: '', quem: [] });
  if (!j.oficial && fim && Number.isInteger(d.gf) && Number.isInteger(d.ga)) { limpo.gf = d.gf; limpo.ga = d.ga; }
  $('fSeg').disabled = $('fJa').disabled = true;
  const ok = await poeLog(j.id, limpo, t => $('fErro').textContent = t); $('fSeg').disabled = $('fJa').disabled = false;
  if (!ok) return; logs = { ...logs, [j.id]: limpo }; $('dFluxo').close(); desenha();
  if (fim && vista === 'hoje') setTimeout(() => cachecol.acende(j.id), 250); else if (fim) avisa('Guardado. O teu cachecol cresceu.'); 
}
$('fFluxo').onsubmit = e => { e.preventDefault(); const ps = passos(), i = ps.indexOf(fx.p); if (i < ps.length - 1) { fx.p = ps[i + 1]; passo_(); } else guardaFluxo(); };
$('fJa').onclick = guardaFluxo;

// ---------- Jogos antigos ----------
let monte = null;
function abreMonte() { if (!pronto) return; const l = porRegistar(jogos()).reverse(); if (!l.length) return; monte = { l, i: 0 }; $('mErro').textContent = ''; $('dMonte').showModal(); carta(); }
function carta() {
  const { l, i } = monte, j = l[i]; $('mVolta').style.visibility = i ? '' : 'hidden'; $('mProg').textContent = j ? `${i + 1} de ${l.length}` : '';
  $('mTit').textContent = j ? 'Onde viste este?' : 'Está tudo registado';
  $('mCarta').innerHTML = j ? `<div class="carta"><h3>${esc(j.adv)}</h3><span class="n">${marcador(j)}</span><p>${esc(dia(j))}, ${ONDE[j.onde].toLowerCase()}, ${esc(j.comp)}</p></div>` : `<div class="carta"><p>O teu cachecol tem agora todos os jogos. Podes juntar notas e companhia a cada um na Época.</p><button type="button" class="bt ouro" id="mVer" style="margin-top:24px">Ver se dou sorte</button></div>`;
  $('mLocais').innerHTML = j ? botoesLocal(logs[j.id]?.local) : ''; if (!j) $('mVer').onclick = () => { $('dMonte').close(); mudaVista('sorte'); };
}
$('mLocais').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; const j = monte.l[monte.i], d = { ...logs[j.id], local: b.dataset.l }; logs = { ...logs, [j.id]: d }; poeLog(j.id, d, t => $('mErro').textContent = `${j.adv}: ${t}`); monte.i++; carta(); };
$('mVolta').onclick = () => { monte.i--; carta(); }; $('mFecha').onclick = () => $('dMonte').close(); $('dMonte').onclose = () => desenha();

// ---------- Bilhete ----------
let bj = null;
function abreBilhete(j) {
  bj = j; const l = j.log, casa = ['Sporting', +j.gf], fora = [j.adv, +j.ga], eq = j.onde === 'fora' ? [fora, casa] : [casa, fora];
  $('bCorpo').innerHTML = `<div class="bilhete"><canvas width="880" height="168" aria-hidden="true"></canvas><div class="c"><p style="margin:0 0 14px">${esc(j.comp)}, ${esc(dia(j, { weekday: 'long', day: 'numeric', month: 'long' }))}</p><div class="eq">${eq.map(([n, g]) => `<h3>${esc(n)}</h3><span class="n">${g}</span>`).join('')}</div>${l.com ? `<p><q>${esc(l.com)}</q></p>` : ''}${l.quem?.length ? `<p>Com ${esc(l.quem.join(', '))}</p>` : ''}</div><div class="talao"><span><b>${LOCAIS[l.local]}</b><small>lugar</small></span>${l.nota ? `<span><b>${+l.nota} em 10</b><small>nota</small></span>` : ''}${l.mvp ? `<span><b>${esc(l.mvp)}</b><small>melhor em campo</small></span>` : ''}</div></div>`;
  tricota($('bCorpo').querySelector('canvas').getContext('2d'), [malha(j)], { w: 22, h: 24, cols: 40, carreiras: 7 });
  $('bErro').textContent = ''; $('bApaga').textContent = 'Apagar'; $('dBilhete').showModal();
}
$('bFecha').onclick = () => $('dBilhete').close(); $('bEdita').onclick = () => { $('dBilhete').close(); abreFluxo(bj.id); };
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
  if (await grava(() => F.setDoc(cam('jogos', id), d), t => $('nErro').textContent = t)) { extra = [...extra.filter(x => x.id !== id), { ...d, id, gf: null, ga: null }]; $('dNovo').close(); desenha(); avisa('Jogo adicionado.'); }
};

// ---------- Conta ----------
$('bConta').onclick=()=>{if(!user)return;$('cMail').textContent=user.email;$('cNome').value=perfil?.nome||'';$('cPass').value='';$('cErro').textContent='';$('dConta').showModal()};
$('cFecha').onclick=()=>$('dConta').close();
$('cSai').onclick=()=>{$('dConta').close();A.signOut(auth)};
const erroC=t=>$('cErro').textContent=t;
$('fConta').onsubmit=async e=>{e.preventDefault();const nome=$('cNome').value.trim();if(!nome)return erroC('Escreve uma alcunha.');
  const p={...perfil,nome};if(await grava(()=>gravaPerfil(p),erroC)){perfil=p;$('dConta').close();desenha()}};
const texto=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const golo=v=>Number.isInteger(v)&&v>=0&&v<=30;
$('cImporta').onclick=async()=>{let d;try{d=JSON.parse($('cImp').value)}catch{return erroC('O texto não está completo. Copia-o outra vez do princípio ao fim.')}
  const L2=Object.entries(d?.logs||{}).filter(([id,x])=>/^[jx]\d{4}-\d\d-\d\d$/.test(id)&&x&&Object.hasOwn(LOCAIS,x.local)).map(([id,x])=>['logs',id,{local:x.local,nota:Number.isInteger(x.nota)&&x.nota>=1&&x.nota<=10?x.nota:null,mvp:texto(x.mvp,60),quem:Array.isArray(x.quem)?x.quem.filter(q=>typeof q==='string').slice(0,20):[],com:texto(x.com,300),...(golo(x.gf)&&golo(x.ga)?{gf:x.gf,ga:x.ga}:{})}]);
  const J2=Object.entries(d?.jogos||{}).filter(([id,x])=>/^x\d{4}-\d\d-\d\d$/.test(id)&&x?.data===id.slice(1)&&x.adv&&Object.hasOwn(ONDE,x.onde)).map(([id,x])=>['jogos',id,{adv:texto(x.adv,50),comp:texto(x.comp,50),data:x.data,hora:/^\d\d:\d\d$/.test(x.hora)?x.hora:'',onde:x.onde}]);
  const T2=[...J2,...L2];if(!T2.length)return erroC('Não encontrei registos nesse texto.');
  if(await grava(async()=>{for(let i=0;i<T2.length;i+=400){const b=F.writeBatch(fs);T2.slice(i,i+400).forEach(([c,id,x])=>b.set(F.doc(fs,'utilizadores',user.uid,c,id),x));await b.commit()}},erroC)){$('cImp').value='';erroC(`Importei ${L2.length} registos.`)}};
$('cApaga').onclick=async()=>{erroC('');const b=$('cApaga');b.disabled=true;
  try{await A.reauthenticateWithCredential(user,A.EmailAuthProvider.credential(user.email,$('cPass').value));
    for(const f of paraDados)f();paraDados=[];paraGrupo?.();paraGrupo=null;pronto=false;
    if(perfil?.grupo)await F.deleteDoc(F.doc(fs,'grupos',perfil.grupo,'membros',user.uid));
    for(const c of ['logs','jogos'])for(const d of (await F.getDocs(F.collection(fs,'utilizadores',user.uid,c))).docs)await F.deleteDoc(d.ref);
    await F.deleteDoc(F.doc(fs,'utilizadores',user.uid));await A.deleteUser(user);$('dConta').close()}
  catch(e){console.error(e);erroC(ERROS[e.code]||'Não consegui apagar tudo. Recarrega a página e tenta outra vez.')}finally{b.disabled=false}};

// ---------- Entrada ----------
const ERROS={'auth/invalid-credential':'Email ou palavra-passe errados.','auth/wrong-password':'Email ou palavra-passe errados.','auth/user-not-found':'Email ou palavra-passe errados.','auth/missing-password':'Escreve a palavra-passe.','auth/invalid-email':'Esse email não parece válido.','auth/email-already-in-use':'Já existe uma conta com esse email. Entra em vez de criar.','auth/weak-password':'A palavra-passe tem de ter pelo menos 6 caracteres.','auth/password-does-not-meet-requirements':'Escolhe uma palavra-passe mais forte.','auth/too-many-requests':'Demasiadas tentativas. Espera uns minutos.','auth/network-request-failed':'Sem ligação à internet.','auth/operation-not-allowed':'A entrada por email ainda não está ativa no Firebase.'};
let criar = false;
function formulario(c) {
  criar = c; $('eInicio').hidden = true; $('fEntrada').hidden = false; $('lbNome').hidden = !c; $('eOk').textContent = c ? 'Criar conta' : 'Entrar';
  $('eTroca').textContent = c ? 'Já tenho conta' : 'Criar conta'; $('eEsqueci').hidden = c; $('ePass').autocomplete = c ? 'new-password' : 'current-password'; $('eMsg').textContent = ''; $(c ? 'eNome' : 'eMail').focus();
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
  for (const f of paraDados) f(); paraDados = []; paraGrupo?.(); paraGrupo = null; logs = {}; extra = []; pronto = false; perfil = null; grupo = null; membros = []; ultimo = ''; assSorte = ''; erroGrupo = ''; $('v-grupo').innerHTML = ''; avisa('');
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
}
async function entra(u) {
  limpa(); user = u; $('eCarrega').hidden = true; $('eInicio').hidden = !!u; $('fEntrada').hidden = true; $('entrada').hidden = !!u; $('app').hidden = !u; capa.mostra(!u);
  if (!u) { cachecol.mostra(false); return; }
  mudaVista('hoje'); desenha(); cachecol.mostra(true);
  const uid = u.uid, t = setTimeout(() => avisa('Os registos estão a demorar a carregar. Verifica a ligação à internet.', true), 10000);
  const erro = e => { console.error(e); clearTimeout(t); avisa('Não consegui ler os teus registos. Recarrega a página.', true); };
  const ok = {}, chega = (k, s) => { if (!s.metadata.fromCache) ok[k] = 1; if (ok.a && ok.b) { clearTimeout(t); if (!pronto) avisa(''); pronto = true; } if (!$('dMonte').open) desenha(); };
  const ouve = (c, k, f) => paraDados.push(F.onSnapshot(F.collection(fs, 'utilizadores', uid, c), { includeMetadataChanges: true }, s => { f(s); chega(k, s); }, erro));
  paraDados.push(() => clearTimeout(t));
  ouve('logs', 'a', s => logs = Object.fromEntries(s.docs.map(d => [d.id, d.data()])));
  ouve('jogos', 'b', s => extra = s.docs.map(d => ({ ...d.data(), id: d.id, gf: null, ga: null })).filter(j => /^\d{4}-\d\d-\d\d$/.test(j.data)));
  try {
    const s = await F.getDoc(F.doc(fs, 'utilizadores', uid)); if (user?.uid !== uid) return;
    if (s.exists()) perfil = s.data(); else { perfil = { nome: nomeNovo || u.email.split('@')[0].slice(0, 24), grupo: null }; await gravaPerfil(perfil); }
    nomeNovo = ''; const h = location.hash.match(/^#grupo-([A-Z0-9]{8})$/);
    if (h && !perfil.grupo) { convite = h[1]; mudaVista('grupo'); }
    await ligaGrupo(); desenha();
  } catch (e) { erro(e); }
}
setInterval(relogio, 1000);
let antes = ''; // Redesenha quando o jogo começa ou muda o dia
setInterval(() => { const k = hojeStr() + (proximo && comecou(proximo)); if (k !== antes) { if (user && !document.querySelector('dialog[open]')) { antes = k; desenha(); } } }, 5000);
addEventListener('resize', () => user && desenhaHoje(jogos())); document.fonts?.ready.then(() => { ajuste = ''; if (user) desenhaHoje(jogos()); });
$('entrada').hidden || capa.mostra(true);
(async()=>{
  const c=window.FIREBASE_CONFIG;
  if(!c?.apiKey)return $('eCarrega').textContent='Falta preencher o ficheiro config.js.';
  try{
    const v='https://www.gstatic.com/firebasejs/13.5.1/firebase-';
    const [app,a,f]=await Promise.all(['app','auth','firestore'].map(m=>import(v+m+'.js')));
    A=a;F=f;const ap=app.initializeApp(c);auth=A.getAuth(ap);fs=F.getFirestore(ap);auth.languageCode='pt';
    // Só para testes no computador
    if(window.EMULADOR&&location.hostname==='localhost'){A.connectAuthEmulator(auth,'http://localhost:9099',{disableWarnings:true});F.connectFirestoreEmulator(fs,'localhost',8080)}
    A.onAuthStateChanged(auth,entra);
  }catch(e){console.error(e);$('eCarrega').textContent='Não consegui ligar. Verifica a internet e recarrega a página.'}
})();
