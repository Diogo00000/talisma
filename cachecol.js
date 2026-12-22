// O cachecol da época: cada jogo é um bloco de malha.
// Cor = resultado. Desenho da malha = onde a pessoa viu o jogo.
export const LA = { v: '#17a56b', e: '#eef4ee', d: '#14201b', x: '#6d8d7e' };
const CREME = '#eef4ee', VERDE = '#17a56b';

const mistura = (a, b, t) => {
  const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [p, q] = [n(a), n(b)];
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

// Cada ponto de malha é um "V" de lã; guarda-se um desenho por cor
const pontos = new Map();
function ponto(cor, w, h) {
  const k = cor + w + 'x' + h;
  if (pontos.has(k)) return pontos.get(k);
  const c = document.createElement('canvas');
  c.width = w; c.height = Math.ceil(h * 1.5);
  const g = c.getContext('2d');
  for (const s of [-1, 1]) {
    g.save();
    g.translate(w / 2 + s * w * 0.235, h * 0.75);
    g.rotate(-s * 0.5);
    const gr = g.createLinearGradient(-w * 0.25, 0, w * 0.25, 0);
    gr.addColorStop(0, mistura(cor, '#000000', 0.28));
    gr.addColorStop(0.45, mistura(cor, '#ffffff', 0.16));
    gr.addColorStop(1, mistura(cor, '#000000', 0.22));
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(0, 0, w * 0.235, h * 0.72, 0, 0, 7); g.fill();
    g.strokeStyle = mistura(cor, '#000000', 0.18); g.lineWidth = Math.max(0.5, w * 0.03);
    g.beginPath(); g.moveTo(-w * 0.05, -h * 0.5); g.lineTo(-w * 0.05, h * 0.5); g.stroke();
    g.restore();
  }
  pontos.set(k, c);
  return c;
}

// Cor de um ponto: x é a coluna, r a carreira dentro do jogo
export function corPonto(j, x, r, total) {
  const base = LA[j.local ? j.res : 'x'];
  const contra = j.res === 'e' && j.local ? VERDE : CREME;
  if (r === 0) return contra;
  if (j.local === 'estadio') {
    const alto = Math.min(4, total - 2), z = [0, 1, 2, 3, 2, 1][x % 6];
    if (r === Math.round((total - alto) / 2) + Math.min(z, alto - 1) + (total > 8 ? 1 : 0)) return contra;
  }
  if (j.local === 'cafe') { const m = Math.floor(total / 2); if ((r === m && x % 4 === 1) || (r === m + 2 && x % 4 === 3)) return contra; }
  if (j.local === 'nao') return mistura(base, j.res === 'd' ? '#3b4a43' : '#0a3325', (x + r) % 2 ? 0.62 : 0.4);
  return base;
}

export function tricota(g, jogos, { x = 0, y = 0, w, h, cols, carreiras }) {
  let cy = y;
  for (const j of jogos) for (let r = 0; r < carreiras; r++, cy += h) for (let c = 0; c < cols; c++) {
    const cor = corPonto(j, c, r, carreiras);
    g.fillStyle = mistura(cor, '#000000', 0.5);
    g.fillRect(x + c * w, cy, w + 0.5, h + 0.5);
    g.drawImage(ponto(cor, w, h), x + c * w, cy - h * 0.25);
  }
  return cy;
}

// Textura completa, com franjas transparentes no fim
export function textura(jogos) {
  const cols = 20, w = 16, carreiras = Math.max(5, Math.min(14, Math.round(165 / Math.max(1, jogos.length))));
  const h = 12, franja = 150, c = document.createElement('canvas');
  c.width = cols * w; c.height = jogos.length * carreiras * h + franja;
  const g = c.getContext('2d'), fim = tricota(g, jogos, { w, h, cols, carreiras });
  for (let i = 0; i < 16; i++) {
    const px = (i + 0.5) * c.width / 16, cor = i % 2 ? CREME : VERDE, comp = franja * (0.8 + 0.17 * Math.sin(i * 2.3));
    for (const [d, t] of [[-4, 0.25], [0, 0], [4, 0.18]]) {
      g.strokeStyle = mistura(cor, '#000000', t); g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(px + d, fim - 4); g.quadraticCurveTo(px + d * 2.2, fim + comp * 0.5, px + d * 1.4, fim + comp); g.stroke();
    }
    g.fillStyle = mistura(cor, '#000000', 0.12); g.beginPath(); g.ellipse(px, fim + 10, 8, 9, 0, 0, 7); g.fill();
  }
  return { tela: c, porJogo: carreiras * h, alto: c.height };
}

const VS = `attribute vec3 p;attribute vec2 uv;attribute vec3 n;uniform vec2 tela;uniform vec2 desl;varying vec2 t;varying vec3 nn;
void main(){t=uv;nn=n;float s=1.+p.z/1100.;vec2 q=(p.xy-tela*.5)*s+tela*.5+desl;gl_Position=vec4(q.x/tela.x*2.-1.,1.-q.y/tela.y*2.,0.,1.);}`;
const FS = `precision mediump float;varying vec2 t;varying vec3 nn;uniform sampler2D m;uniform float sombra;uniform vec3 banda;
void main(){vec4 c=texture2D(m,t);if(c.a<.05)discard;if(sombra>0.){gl_FragColor=vec4(0.,0.,0.,sombra*c.a);return;}
vec3 n=normalize(nn);float l=dot(n,normalize(vec3(-.55,-.25,.8)));float luz=.42+.78*max(l,0.);
float b=smoothstep(banda.x-.002,banda.x+.002,t.y)*(1.-smoothstep(banda.y-.002,banda.y+.002,t.y))*banda.z;
vec3 k=c.rgb*luz*(1.+b*.55)+b*vec3(.10,.09,.02)*c.a;gl_FragColor=vec4(k,c.a);}`;

const NX = 9, NY = 46, PASSO = 1 / 120;

export class Cachecol {
  constructor(tela, { medidas, aoPassar, aoTocar }) {
    Object.assign(this, { tela, medidas, aoPassar, aoTocar, jogos: [], banda: [0, 0, 0], alvo: 0, ativo: false, resto: 0, t: 0 });
    this.parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (this.gl) this.prepara();
    new ResizeObserver(() => this.mede()).observe(tela);
    document.addEventListener('visibilitychange', () => this.ciclo());
    tela.addEventListener('webglcontextlost', e => e.preventDefault());
    tela.addEventListener('webglcontextrestored', () => { this.prepara(); this.poe(this.jogos, true); });
    this.liga();
  }
  prepara() {
    const g = this.gl, s = (t, f) => { const o = g.createShader(t); g.shaderSource(o, f); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(o)); return o; };
    const p = this.prog = g.createProgram();
    g.attachShader(p, s(g.VERTEX_SHADER, VS)); g.attachShader(p, s(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); g.useProgram(p);
    this.u = Object.fromEntries(['tela', 'desl', 'sombra', 'banda'].map(n => [n, g.getUniformLocation(p, n)]));
    this.dados = new Float32Array(NX * NY * 8);
    this.vb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.vb);
    [['p', 3, 0], ['uv', 2, 12], ['n', 3, 20]].forEach(([n, c, o]) => { const a = g.getAttribLocation(p, n); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, c, g.FLOAT, false, 32, o); });
    const ix = [];
    for (let y = 0; y < NY - 1; y++) for (let x = 0; x < NX - 1; x++) { const a = y * NX + x; ix.push(a, a + 1, a + NX, a + 1, a + NX + 1, a + NX); }
    this.n = ix.length; g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), g.STATIC_DRAW);
    this.tx = g.createTexture(); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  }
  poe(jogos, forca) {
    const k = JSON.stringify(jogos.map(j => [j.id, j.res, j.local]));
    if (!jogos.length || (k === this.k && !forca)) return;
    this.k = k; this.jogos = jogos; this.tex = textura(jogos);
    if (!this.gl) return;
    const g = this.gl; g.bindTexture(g.TEXTURE_2D, this.tx);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.tex.tela);
    for (const [a, b] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, a, b);
    this.mede();
  }
  mede() {
    const w = this.tela.clientWidth, h = this.tela.clientHeight;
    if (!w || !h) return;
    const d = Math.min(2, devicePixelRatio || 1);
    if (this.tela.width !== Math.round(w * d) || this.tela.height !== Math.round(h * d)) { this.tela.width = Math.round(w * d); this.tela.height = Math.round(h * d); }
    const m = this.medidas(w, h), nova = [w, h, m.x, m.larg, m.comp].map(Math.round).join();
    if (nova !== this.med) {
      this.med = nova; this.m = m; this.W = w; this.H = h;
      const N = NX * NY; this.P = new Float32Array(N * 3); this.Q = new Float32Array(N * 3);
      this.dx = m.larg / (NX - 1); this.dy = m.comp / (NY - 1);
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
        const i = (y * NX + x) * 3;
        this.P[i] = m.x + (x - (NX - 1) / 2) * this.dx * 0.95; this.P[i + 1] = -14 + y * this.dy; this.P[i + 2] = Math.sin(x * 1.5) * 9;
      }
      this.Q.set(this.P);
      for (let k = 0; k < 150; k++) this.passo();
    }
    if (this.gl) this.desenha(); else this.plano();
    this.ciclo();
  }
  passo() {
    const { P, Q, dx, dy } = this, t = this.t += PASSO, g2 = 1500 * PASSO * PASSO;
    for (let i = NX; i < NX * NY; i++) {
      const k = i * 3, y = (i / NX | 0) / NY, vx = (P[k] - Q[k]) * 0.988, vy = (P[k + 1] - Q[k + 1]) * 0.988, vz = (P[k + 2] - Q[k + 2]) * 0.982;
      Q[k] = P[k]; Q[k + 1] = P[k + 1]; Q[k + 2] = P[k + 2];
      const brisa = Math.sin(t * 0.9) * 0.5 + Math.sin(t * 0.37 + 1) * 0.5;
      P[k] += vx + (brisa * 0.012 + Math.sin(t * 1.7 + y * 5) * 0.004) * y;
      P[k + 1] += vy + g2;
      P[k + 2] += vz + (Math.sin(t * 1.5 - y * 7 + (i % NX) * 0.35) * 0.02 + Math.sin(t * 2.6 - y * 13) * 0.009) * (0.25 + y);
    }
    if (this.mao) { const k = this.mao.i * 3; for (let d = -1; d <= 1; d++) { const c = this.mao.i + d; if (c % NX >= 0 && (c / NX | 0) === (this.mao.i / NX | 0)) { P[c * 3] += (this.mao.x + d * dx - P[c * 3]) * 0.35; P[c * 3 + 1] += (this.mao.y - P[c * 3 + 1]) * 0.35; } } P[k + 2] += 0.4; }
    const liga = (a, b, r, f = 1) => {
      const i = a * 3, j = b * 3, x = P[j] - P[i], y = P[j + 1] - P[i + 1], z = P[j + 2] - P[i + 2], l = Math.hypot(x, y, z) || 1, q = (l - r) / l * f;
      const pa = a < NX ? 0 : b < NX ? 1 : 0.5, pb = b < NX ? 0 : a < NX ? 1 : 0.5;
      P[i] += x * q * pa; P[i + 1] += y * q * pa; P[i + 2] += z * q * pa; P[j] -= x * q * pb; P[j + 1] -= y * q * pb; P[j + 2] -= z * q * pb;
    };
    for (let it = 0; it < 4; it++) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = y * NX + x;
      if (x < NX - 1 && y) liga(i, i + 1, dx);
      if (y < NY - 1) liga(i, i + NX, dy);
      if (y < NY - 1 && x < NX - 1) { const r = Math.hypot(dx, dy); liga(i, i + NX + 1, r, 0.35); liga(i + 1, i + NX, r, 0.35); }
      if (x < NX - 2 && y) liga(i, i + 2, dx * 2, 0.12);
    }
    // A lã não estica: ninguém fica mais longe do topo do que o seu comprimento
    for (let y = 1; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = (y * NX + x) * 3, o = x * 3, a = P[i] - P[o], b = P[i + 1] - P[o + 1], c = P[i + 2] - P[o + 2], l = Math.hypot(a, b, c), mx = y * dy * 1.02;
      if (l > mx) { const f = mx / l; P[i] = P[o] + a * f; P[i + 1] = P[o + 1] + b * f; P[i + 2] = P[o + 2] + c * f; }
    }
  }
  desenha() {
    if (!this.tex || !this.P) return;
    const { gl: g, P, dados: D } = this;
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = y * NX + x, k = i * 8, a = P.subarray(i * 3, i * 3 + 3);
      const e = (y * NX + Math.max(0, x - 1)) * 3, f = (y * NX + Math.min(NX - 1, x + 1)) * 3, c = (Math.max(0, y - 1) * NX + x) * 3, b = (Math.min(NY - 1, y + 1) * NX + x) * 3;
      const ux = P[f] - P[e], uy = P[f + 1] - P[e + 1], uz = (P[f + 2] - P[e + 2]) * 1.7, vx = P[b] - P[c], vy = P[b + 1] - P[c + 1], vz = (P[b + 2] - P[c + 2]) * 1.7;
      D[k] = a[0]; D[k + 1] = a[1]; D[k + 2] = a[2]; D[k + 3] = x / (NX - 1); D[k + 4] = y / (NY - 1);
      D[k + 5] = uy * vz - uz * vy; D[k + 6] = uz * vx - ux * vz; D[k + 7] = ux * vy - uy * vx;
    }
    g.viewport(0, 0, this.tela.width, this.tela.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.bindBuffer(g.ARRAY_BUFFER, this.vb); g.bufferData(g.ARRAY_BUFFER, D, g.DYNAMIC_DRAW);
    g.uniform2f(this.u.tela, this.W, this.H); g.uniform3f(this.u.banda, ...this.banda);
    for (const [x, y, s] of [[26, 16, 0.1], [20, 12, 0.1], [14, 8, 0.12]]) { g.uniform2f(this.u.desl, x, y); g.uniform1f(this.u.sombra, s); g.drawElements(g.TRIANGLES, this.n, g.UNSIGNED_SHORT, 0); }
    g.uniform2f(this.u.desl, 0, 0); g.uniform1f(this.u.sombra, 0); g.drawElements(g.TRIANGLES, this.n, g.UNSIGNED_SHORT, 0);
  }
  // Sem WebGL, mostra o cachecol direito
  plano() { if (!this.tex) return; const g = this.tela.getContext('2d'); if (!g) return; const d = this.tela.width / this.W; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, this.W, this.H); g.drawImage(this.tex.tela, this.m.x - this.m.larg / 2, 0, this.m.larg, this.m.comp); }
  mostra(sim) { this.ativo = sim; if (sim) this.mede(); this.ciclo(); }
  ciclo() {
    const corre = this.ativo && !document.hidden && this.gl && this.P;
    if (!corre) { cancelAnimationFrame(this.r); this.r = 0; return; }
    if (this.r) return;
    let antes = performance.now();
    const f = agora => {
      let d = Math.min(0.05, (agora - antes) / 1000) + this.resto; antes = agora;
      if (!this.parado || this.mao) while (d >= PASSO) { this.passo(); d -= PASSO; }
      this.resto = this.parado ? 0 : d; this.banda[2] += (this.alvo - this.banda[2]) * 0.16;
      this.desenha(); this.r = requestAnimationFrame(f);
    };
    this.r = requestAnimationFrame(f);
  }
  faixa(i) { const h = this.tex.porJogo / this.tex.alto; this.banda[0] = i * h; this.banda[1] = (i + 1) * h; }
  acende(id) {
    const i = this.jogos.findIndex(j => j.id === id); if (i < 0 || !this.P) return;
    this.faixa(i); this.banda[2] = 2.2; this.alvo = 0; this.empurra(3);
  }
  empurra(f) { if (!this.P || this.parado) return; for (let i = NX; i < NX * NY; i++) this.Q[i * 3] += f * ((i / NX | 0) / NY) * 0.5; }
  perto(e) {
    if (!this.P || !this.tex) return null;
    const r = this.tela.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let m = 1e9, i = 0;
    for (let k = 0; k < NX * NY; k++) { const s = 1 + this.P[k * 3 + 2] / 1100, d = Math.hypot((this.P[k * 3] - this.W / 2) * s + this.W / 2 - x, (this.P[k * 3 + 1] - this.H / 2) * s + this.H / 2 - y); if (d < m) { m = d; i = k; } }
    if (m > Math.max(this.dx, this.dy) * 1.3) return null;
    const ly = (i / NX | 0), v = (ly + (y - ((this.P[i * 3 + 1] - this.H / 2) + this.H / 2)) / this.dy) / (NY - 1);
    const n = Math.floor(v * this.tex.alto / this.tex.porJogo);
    return { i, x, y, n: n >= 0 && n < this.jogos.length ? n : -1 };
  }
  liga() {
    const c = this.tela; let ini = null;
    const passa = e => {
      const p = this.perto(e);
      if (p && p.n >= 0) { this.faixa(p.n); this.alvo = 1; } else this.alvo = 0;
      c.style.cursor = p ? (this.mao ? 'grabbing' : 'grab') : '';
      this.aoPassar?.(p && p.n >= 0 ? this.jogos[p.n].id : null, p); return p;
    };
    const larga = () => { this.mao = null; ini = null; this.alvo = 0; this.aoPassar?.(null); };
    c.addEventListener('pointerdown', e => { const p = passa(e); if (!p || !this.gl) return; ini = { ...p, cx: e.clientX, cy: e.clientY }; if (p.i >= NX) this.mao = { i: p.i, x: p.x, y: p.y }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (this.mao) { const r = c.getBoundingClientRect(); this.mao.x = e.clientX - r.left; this.mao.y = e.clientY - r.top; } passa(e); });
    c.addEventListener('pointerup', e => { const toque = ini && Math.hypot(e.clientX - ini.cx, e.clientY - ini.cy) < 8, n = ini?.n; larga(); if (toque && n >= 0) this.aoTocar?.(this.jogos[n].id); });
    c.addEventListener('pointercancel', larga); c.addEventListener('pointerleave', () => { if (!this.mao) larga(); });
  }
}
