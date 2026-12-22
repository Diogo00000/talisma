// O caminho da época: passa por todos os jogos, com casa à esquerda e fora à direita
// Tudo se mede em relação à largura da coluna
export const escala = w => Math.min(1.3, w / 148);
export const faixaX = (onde, w) => w / 2 + ({ casa: -1, fora: 1 }[onde] ?? 0) * 34 * escala(w);

// Curva entre duas paragens; do mesmo lado, faz uma barriga para dentro
function curva(a, b, w) {
  const k = (b.y - a.y) * 0.62, dentro = Math.abs(a.x - b.x) < 5 ? (a.x < w / 2 ? 1 : -1) * w * 0.05 : 0;
  const c1 = { x: a.x + dentro, y: a.y + k }, c2 = { x: b.x + dentro, y: b.y - k }, p = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, u = 1 - t, f = n => u * u * u * a[n] + 3 * u * u * t * c1[n] + 3 * u * t * t * c2[n] + t * t * t * b[n];
    p.push({ x: f('x'), y: f('y') });
  }
  return p;
}

export function desenhaCaminho(tela, paragens, w, h, estilo) {
  const d = Math.min(2, devicePixelRatio || 1);
  tela.width = Math.round(w * d); tela.height = Math.round(h * d); tela.style.height = h + 'px';
  const g = tela.getContext('2d'); g.scale(d, d); if (!paragens.length) return;
  g.lineJoin = 'round'; const z = escala(w) * 0.5;
  const pts = [{ x: paragens[0].x, y: 0, i: 0 }, { x: paragens[0].x, y: paragens[0].y, i: 0 }];
  for (let i = 1; i < paragens.length; i++) curva(paragens[i - 1], paragens[i], w).slice(1).forEach((p, k) => pts.push({ ...p, i: k < 30 ? i - 1 : i }));
  const ultimo = paragens.filter(p => p.res !== 'x').length - 1, feito = pts.filter(p => p.i <= ultimo), resto = pts.filter(p => p.i > ultimo);
  const linha = (l, cor, larg, trac = []) => { if (l.length < 2) return; g.strokeStyle = cor; g.lineWidth = larg * z; g.setLineDash(trac.map(x => x * z)); g.beginPath(); l.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); g.setLineDash([]); };
  if (estilo === 'relvado') { // Relva cortada às faixas, com as linhas brancas do campo
    linha(feito, '#eef4ee', 58); linha(feito, '#1c9a5b', 52); linha(feito, '#23ad68', 52, [32, 32]);
  } else if (estilo === 'placar') linha(feito, '#eef4ee', 9);
  else if (estilo === 'luzes') { linha(feito, '#00180f', 50); linha(feito, '#ffffff66', 4, [18, 20]); }
  else { // Camisola: riscas largas, na cor do resultado de cada jogo
    linha(feito, '#eef4ee', 54); let s = [], ant = 0;
    const pinta = () => { linha(s, { v: '#0b8f55', e: '#b9c9c0', d: '#14201b' }[paragens[ant].res], 54, [17, 17]); };
    for (const p of feito) { if (p.i !== ant) { pinta(); s = [s.at(-1)]; ant = p.i; } s.push(p); } pinta();
  }
  g.lineCap = 'round'; linha(resto, '#eef4ee', 8, [1, 18]); g.lineCap = 'butt';
}
