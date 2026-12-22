// O caminho da época, como uma linha de metro: casa à esquerda, fora à direita
// Tudo se mede em relação à largura da coluna
export const escala = w => Math.min(1.3, w / 172);
export const posX = (j, w) => w / 2 - 6 * escala(w) + ({ casa: -42, fora: 42 }[j.onde] ?? -20) * escala(w);
const CORES = { v: '#36d68a', e: '#cfdad3', d: '#ff6652' };

// Vertical, diagonal a 45 graus, vertical
function troco(a, b) {
  const r = Math.max(0, (b.y - a.y - Math.abs(b.x - a.x)) / 2);
  return [a, { x: a.x, y: a.y + r }, { x: b.x, y: b.y - r }, b];
}

export function desenhaCaminho(tela, par, w, h) {
  const d = Math.min(2, devicePixelRatio || 1);
  tela.width = Math.round(w * d); tela.height = Math.round(h * d); tela.style.height = h + 'px';
  const g = tela.getContext('2d'); g.scale(d, d); if (!par.length) return;
  g.lineJoin = 'round'; const z = escala(w), feitos = par.filter(p => p.res !== 'x').length;
  const linha = (l, cor, larg, trac = []) => { if (l.length < 2) return; g.strokeStyle = cor; g.lineWidth = larg * z; g.setLineDash(trac.map(x => x * z)); g.beginPath(); l.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); g.setLineDash([]); };
  const trocos = par.slice(1).map((p, i) => ({ p: troco(par[i], p), de: par[i], para: p, feito: i + 1 <= feitos })), ini = [{ x: par[0].x, y: 0 }, par[0]];
  if (feitos) {
    linha([...ini, ...trocos.filter(t => t.feito).flatMap(t => t.p)], '#00281b', 19); linha(ini, CORES[par[0].res], 11);
    // Cada troço passa da cor de um resultado para a do seguinte
    for (const t of trocos.filter(t => t.feito)) { const gr = g.createLinearGradient(0, t.de.y, 0, t.para.y); gr.addColorStop(0.3, CORES[t.de.res]); gr.addColorStop(0.7, CORES[t.para.res] || CORES[t.de.res]); linha(t.p, gr, 11); }
  }
  g.lineCap = 'round'; linha(trocos.filter(t => !t.feito).flatMap(t => t.p), '#eef4ee', 4, [0.500, 9]); g.lineCap = 'butt';
}
