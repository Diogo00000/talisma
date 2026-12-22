// O caminho da época. Cada estilo decide onde ficam as paragens e como se ligam
// Tudo se mede em relação à largura da coluna
export const escala = w => Math.min(1.3, w / 148);
export function posX(j, res, w, estilo) {
  const z = escala(w);
  if (estilo === 'forma') return w / 2 + ({ v: 40, d: -40 }[res] ?? 0) * z; // Vitória à direita, derrota à esquerda
  if (estilo === 'metro' && j.onde === 'neutro') return w / 2 - 20 * z; // Deixa espaço para o nome
  return w / 2 + ({ casa: -1, fora: 1 }[j.onde] ?? 0) * ({ metro: 42, bilhetes: 30 }[estilo] ?? 34) * z;
}

const bezier = (a, c1, c2, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, u = 1 - t, f = k => u * u * u * a[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * b[k]; return { x: f('x'), y: f('y') };
});
// Troço entre duas paragens
function troco(a, b, w, estilo) {
  const dy = b.y - a.y, dx = b.x - a.x, z = escala(w);
  if (estilo === 'metro') { // Vertical, diagonal a 45 graus, vertical
    const r = Math.max(0, (dy - Math.abs(dx)) / 2), q = [a, { x: a.x, y: a.y + r }, { x: b.x, y: b.y - r }, b], p = [];
    for (let k = 0; k < 3; k++) for (let i = 0; i < 20; i++) p.push({ x: q[k].x + (q[k + 1].x - q[k].x) * i / 20, y: q[k].y + (q[k + 1].y - q[k].y) * i / 20 });
    return [...p, b];
  }
  if (estilo === 'voo') { // Arco de uma bola que ressalta de um lado para o outro
    const f = (Math.abs(dx) < 5 ? (a.x < w / 2 ? 1 : -1) * 62 : dx > 0 ? 30 : -30) * z;
    return bezier(a, { x: a.x + f, y: a.y + dy * 0.12 }, { x: b.x + (Math.abs(dx) < 5 ? f : f * 0.6), y: b.y - dy * 0.7 }, b);
  }
  const k = dy * (estilo === 'forma' ? 0.5 : 0.62), dentro = Math.abs(dx) < 5 && estilo !== 'forma' ? (a.x < w / 2 ? 1 : -1) * w * 0.05 : 0;
  return bezier(a, { x: a.x + dentro, y: a.y + k }, { x: b.x + dentro, y: b.y - k }, b);
}

export function desenhaCaminho(tela, par, w, h, estilo, meses = []) {
  const d = Math.min(2, devicePixelRatio || 1);
  tela.width = Math.round(w * d); tela.height = Math.round(h * d); tela.style.height = h + 'px';
  const g = tela.getContext('2d'); g.scale(d, d); if (!par.length) return;
  g.lineJoin = 'round'; const z = escala(w);
  const linha = (l, cor, larg, trac = []) => { if (l.length < 2) return; g.strokeStyle = cor; g.lineWidth = larg * z; g.setLineDash(trac.map(x => x * z)); g.beginPath(); l.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); g.setLineDash([]); };
  const feitos = par.filter(p => p.res !== 'x').length, trocos = par.slice(1).map((p, i) => ({ p: troco(par[i], p, w, estilo), de: par[i], feito: i + 1 <= feitos }));
  // O caminho feito chega até ao próximo jogo; daí para a frente é só um pontilhado
  const ini = [{ x: par[0].x, y: 0 }, par[0]], feito = feitos ? [...ini, ...trocos.filter(t => t.feito).flatMap(t => t.p)] : [], resto = trocos.filter(t => !t.feito).flatMap(t => t.p);
  if (estilo === 'estrada') { linha(feito, '#00180f', 25); linha(feito, '#ffffff66', 2, [9, 10]); }
  // Cada troço passa da cor de um resultado para a do seguinte
  const CORES = { v: '#36d68a', e: '#cfdad3', d: '#ff6652' };
  const colorida = larg => { linha(ini, CORES[par[0].res], larg); for (const t of trocos.filter(t => t.feito)) { const a = t.p[0], b = t.p.at(-1), gr = g.createLinearGradient(0, a.y, 0, b.y), n = par[par.indexOf(t.de) + 1]; gr.addColorStop(0.3, CORES[t.de.res]); gr.addColorStop(0.7, CORES[n.res] || CORES[t.de.res]); linha(t.p, gr, larg); } };
  if (estilo === 'metro' && feitos) { linha(feito, '#00281b', 19); colorida(11); }
  if (estilo === 'tatica') {
    // Linhas do campo: cada mudança de mês é um meio-campo
    g.globalAlpha = 0.2; const m = 7 * z; linha([{ x: m, y: 0 }, { x: m, y: h }], '#fff', 1.500); linha([{ x: w - m, y: 0 }, { x: w - m, y: h }], '#fff', 1.500);
    for (const y of meses) { linha([{ x: m, y }, { x: w - m, y }], '#fff', 1.500); g.lineWidth = 1.5 * z; g.beginPath(); g.arc(w / 2, y, 27 * z, 0, 7); g.stroke(); } g.globalAlpha = 1;
    linha(feito, '#f4f8f4', 2.600, [9, 6]);
    for (const t of trocos.filter(t => t.feito)) { const a = t.p[33], b = t.p[36], r = Math.atan2(b.y - a.y, b.x - a.x); g.save(); g.translate(b.x, b.y); g.rotate(r); g.fillStyle = '#f4f8f4'; g.beginPath(); g.moveTo(7 * z, 0); g.lineTo(-5 * z, -6 * z); g.lineTo(-5 * z, 6 * z); g.fill(); g.restore(); }
  }
  if (estilo === 'bilhetes') { linha(feito, '#00180f66', 5); linha(feito, '#ffca3a', 2.500); }
  if (estilo === 'voo') for (const t of trocos.filter(t => t.feito)) for (let i = 4; i < 60; i += 4) { const p = t.p[i]; g.fillStyle = '#fff'; g.globalAlpha = 0.2 + 0.75 * i / 60; g.beginPath(); g.arc(p.x, p.y, (1.3 + 2.9 * i / 60) * z, 0, 7); g.fill(); g.globalAlpha = 1; }
  if (estilo === 'forma') {
    g.globalAlpha = 0.16; for (const x of [-40, 0, 40]) linha([{ x: w / 2 + x * z, y: 0 }, { x: w / 2 + x * z, y: h }], '#fff', 1.500); g.globalAlpha = 1;
    if (feitos) { linha(feito, '#00281b', 15); colorida(9); }
  }
  g.lineCap = 'round'; linha(resto, '#eef4ee', 4, [0.500, 9]); g.lineCap = 'butt';
}
