// O galhardete do jogo: tecido de cetim com as cores dos dois clubes, franja dourada e a informação bordada
// Cores de cada adversário: fundo, risca, letras
const CORES = {
  'Estoril Praia': ['#ffd21f', '#0a3a8c', '#0a3a8c'], 'Benfica': ['#cf1229', '#ffffff', '#ffffff'], 'Santa Clara': ['#b80f2a', '#ffffff', '#ffffff'], 'Famalicão': ['#1b4fa3', '#ffffff', '#ffffff'],
  'Barcelona': ['#17337a', '#b01041', '#ffffff'], 'Manchester City': ['#74b2e2', '#ffffff', '#0f2a50'], 'Manchester United': ['#c70101', '#111111', '#ffffff'], 'FC Porto': ['#0b4ea6', '#ffffff', '#ffffff'],
  'Braga': ['#c8102e', '#ffffff', '#ffffff'], 'Vitória SC': ['#f4f4f0', '#111111', '#111111'], 'Marítimo': ['#c3162c', '#0b6b3a', '#ffffff'], 'Nacional': ['#f4f4f0', '#111111', '#111111'],
  'Rio Ave': ['#f4f4f0', '#0b7a45', '#0b5a35'], 'Gil Vicente': ['#c9152b', '#12306e', '#ffffff'], 'Arouca': ['#ffd21f', '#12306e', '#12306e'], 'Moreirense': ['#f4f4f0', '#0b7a45', '#0b5a35'],
  'Casa Pia': ['#1c1c1c', '#ffffff', '#ffffff'], 'Estrela da Amadora': ['#b9122b', '#0b7a45', '#ffffff'], 'Alverca': ['#b9122b', '#12306e', '#ffffff'], 'Académico de Viseu': ['#1c1c1c', '#ffffff', '#ffffff'],
  'Roma': ['#8e1f2f', '#f0a51e', '#ffffff'], 'Galatasaray': ['#a3182c', '#f7a81b', '#ffffff'], 'Lens': ['#e30613', '#ffd400', '#ffffff'], 'LASK': ['#1c1c1c', '#ffffff', '#ffffff'], 'Shakhtar': ['#f07d00', '#111111', '#111111']
};
const NEUTRO = ['#eef2ec', '#04241a', '#04241a'], VERDE = '#087a49', OURO = '#e9b43c';
const T = '"Sofia Sans Extra Condensed"', C = '"Sofia Sans"';
let tela = null, chave = '', fundo = null;

export function pintaGalhardete(i, raz) {
  const W = 640, H = Math.round(W * raz), [cor, risca, letra] = CORES[i.adv] || NEUTRO;
  tela ??= document.createElement('canvas'); if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; chave = ''; }
  const f = Math.min(1, H / 1130), m = 26, ponta = 190 * f, franja = 46 * f, yv = H - franja - ponta, bico = H - franja; // f encolhe tudo em ecrãs baixos
  const linhas = i.adv ? parte(i.adv) : [], g0 = tela.getContext('2d');
  // Medidas de cima para baixo; o espaço a mais é repartido pelos intervalos
  const tamA = i.adv ? cabe(g0, linhas, W - 2 * m - 50, 148 * f) : 0, altoA = linhas.length * tamA * 0.86, fixo = 64 * f + 146 * f + 70 * f + altoA + 60 * f, v = Math.max(0, yv + 70 * f - 40 * f - fixo) / 4.8;
  const yq = 40 * f + v * 0.8 + 46 * f, yS = yq + v * 0.8 + 18 * f + 146 * f, corte = yS + v * 0.7 + 40 * f, yA = corte + v * 0.9 + 30 * f + tamA * 0.74, yC = yA + (linhas.length - 1) * tamA * 0.86 + v * 0.7 + 40 * f;
  const k = [i.adv, i.quando, i.comp, i.est, H, document.fonts.check('900 20px ' + T)].join();
  if (k !== chave) {
    chave = k; fundo = document.createElement('canvas'); fundo.width = W; fundo.height = H; const g = fundo.getContext('2d');
    const forma = d => { g.beginPath(); g.moveTo(d, -5); g.lineTo(W - d, -5); g.lineTo(W - d, yv - d * 0.1); g.lineTo(W / 2, bico - d * 1.28); g.lineTo(d, yv - d * 0.1); g.closePath(); };
    // Franja nas duas arestas de baixo
    g.lineCap = 'round'; for (let n = 0; n <= 74; n++) { const t = n / 74, x = 8 + t * (W - 16), y = yv + (1 - Math.abs(t - 0.5) * 2) * ponta - 6; g.strokeStyle = n % 3 ? '#d79f2b' : '#f5cf68'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(n * 1.9) * 3, y + franja * (0.86 + 0.12 * Math.sin(n * 2.7))); g.stroke(); }
    g.save(); forma(6); g.clip();
    // Sporting em cima, adversário em baixo, cortados na diagonal
    const inc = 0.17, faixa = (a, b, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, corte + W * inc / 2 + a); g.lineTo(W, corte - W * inc / 2 + a); g.lineTo(W, b == null ? H : corte - W * inc / 2 + b); g.lineTo(0, b == null ? H : corte + W * inc / 2 + b); g.fill(); };
    g.fillStyle = VERDE; g.fillRect(0, 0, W, H);
    if (i.adv) { faixa(-22 * f, null, cor); faixa(-22 * f, -2 * f, '#ffffff'); faixa(-2 * f, 20 * f, risca); if (risca === '#ffffff') faixa(18 * f, 24 * f, cor); }
    // Trama do cetim e bainhas
    g.globalAlpha = 0.05; for (let y = 0; y < H; y += 4) { g.fillStyle = y % 8 ? '#fff' : '#000'; g.fillRect(0, y, W, 2); } g.globalAlpha = 1;
    g.restore(); forma(10); g.strokeStyle = OURO; g.lineWidth = 12; g.lineJoin = 'miter'; g.stroke(); forma(28); g.strokeStyle = '#ffffff66'; g.lineWidth = 2.5; g.setLineDash([10, 8]); g.stroke(); g.setLineDash([]);
    g.textAlign = 'center';
    if (i.quando) escreve(g, i.quando, W / 2, yq, `700 ${ajusta(g, i.quando, 700, 58 * f, C, W - 90)}px ${C}`, '#ffd45c');
    const tS = ajusta(g, 'Sporting', 900, 196 * f, T, W - 90); // O Sporting é sempre o nome maior
    escreve(g, i.adv ? 'Sporting' : 'Sem jogos', W / 2, yS, `900 ${i.adv ? tS : 166 * f}px ${T}`, '#ffffff'); if (!i.adv) escreve(g, 'marcados', W / 2, yS + 140 * f, `900 ${166 * f}px ${T}`, '#ffffff');
    linhas.forEach((l, n) => escreve(g, l, W / 2, yA + n * tamA * 0.86, `900 ${tamA}px ${T}`, letra));
    // "Competição | Estádio" numa linha; se não couber num tamanho legível, em duas
    const u = i.est ? `${i.comp} | ${i.est}` : i.comp, tc = ajusta(g, u, 700, 48 * f, C, W - 84);
    if (tc > 40 * f || !i.est) escreve(g, u, W / 2, yC + 20 * f, `700 ${tc}px ${C}`, letra);
    else [i.comp + ' |', i.est].forEach((t, n) => escreve(g, t, W / 2, yC + n * 48 * f, `700 ${ajusta(g, t, 700, 46 * f, C, W - 84)}px ${C}`, letra));
  }
  g0.clearRect(0, 0, W, H); g0.drawImage(fundo, 0, 0);
  return { tela, alto: H };
}
// Letra bordada: uma sombra curta dá o relevo da linha
function escreve(g, t, x, y, fonte, cor) { g.font = fonte; g.fillStyle = cor === '#ffffff' || cor === '#ffd45c' ? '#00000040' : '#ffffff40'; g.fillText(t, x + 2, y + 3); g.fillStyle = cor; g.fillText(t, x, y); }
const ajusta = (g, t, peso, tam, fam, larg) => { do g.font = `${peso} ${tam}px ${fam}`; while (g.measureText(t).width > larg && (tam -= 2) > 16); return tam; };
const cabe = (g, l, larg, tam) => Math.min(...l.map(t => ajusta(g, t, 900, tam, T, larg)));
// Nomes compridos em duas linhas equilibradas
function parte(n) { const p = n.split(' '); if (p.length < 2 || n.length < 9) return [n]; let m = [n], d = 1e9; for (let i = 1; i < p.length; i++) { const a = p.slice(0, i).join(' '), b = p.slice(i).join(' '), x = Math.max(a.length, b.length); if (x < d) { d = x; m = [a, b]; } } return m; }
