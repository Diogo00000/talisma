// O cachecol da entrada, com física de tecido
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

// ---------- Modelos ----------
// Cada modelo diz a cor de um ponto a partir da coluna e da carreira
const COLS = 20, OURO = '#f4bb35', ESCURO = '#0b3b28';
// Cabeça de leão, desenhada para esta app. Só metade: a outra é o espelho
const LEAO = ['......#.##', '...#.#####', '..########', '.##oo#####', '.#oxoo####', '.##ooooo##', '####oooooo', '.###oooooo', '####oxxxoo', '###ooo#xoo', '####ooooox', '.###ooooox', '####oooooo', '###oooooxx', '####oo##xx', '.###o####x', '####o###xx', '.###oo#xx#', '..###oo###', '.#####oooo', '...#####oo', '..#.######', '.....#.###', '........##'];
const pontoLeao = (x, r) => ({ '#': CREME, o: OURO, x: ESCURO }[LEAO[r]?.[x < 10 ? x : 19 - x]]);
const ALGARISMOS = { 2: ['111', '001', '111', '100', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '001', '010', '010'] };
const algarismos = (txt, x, r) => { const d = x < 10 ? 0 : 1, k = x - 1 - d * 10, l = Math.floor(r / 4); return k >= 0 && k < 8 && l < 5 && ALGARISMOS[txt[d]][l][k < 3 ? 0 : k < 5 ? 1 : 2] === '1'; };
export const MODELOS = {
  riscas: (x, r) => Math.floor(r / 7) % 2 ? CREME : VERDE,
  leao: (x, r) => { const k = r % 42; return k < 12 ? (Math.floor(k / 3) % 2 ? VERDE : CREME) : pontoLeao(x, k - 15) || VERDE; },
  metades: (x, r) => { const k = Math.floor(r / 28) % 2, e = x < 10; if (x === 9 || x === 10) return OURO; return e === !k ? VERDE : CREME; },
  leaoClaro: (x, r) => { const k = r % 56; if (k < 28) { const c = pontoLeao(x, k - 2), m = Math.min(x, 19 - x); return c === CREME && !(m > 4 && k > 10 && k < 21) ? VERDE : c || CREME; } return Math.floor((k - 28) / 7) % 2 ? CREME : VERDE; },
  epoca: (x, r) => { const k = r % 84; if (k >= 4 && k < 24 && algarismos('26', x, k - 4)) return CREME; if (k >= 28 && k < 48 && algarismos('27', x, k - 28)) return CREME; if (k >= 54) return pontoLeao(x, k - 57) || (k < 56 || k > 81 ? CREME : VERDE); return VERDE; }
};

// Textura completa, com franjas transparentes no fim
// "razao" é a altura a dividir pela largura do cachecol, para o desenho não sair esticado
const PERIODO = { riscas: 14, leao: 42, metades: 56, leaoClaro: 56, epoca: 84 }, REMATE = { leao: 12, epoca: 0 };
export function textura(modelo, razao) {
  const w = 16, h = 12, franja = 100, CARREIRAS = Math.round((razao * COLS * w - franja) / h), c = document.createElement('canvas'), fim = CARREIRAS * h;
  const P = PERIODO[modelo], acerto = ((REMATE[modelo] || 0) - CARREIRAS % P + P) % P, cor = (x, r) => MODELOS[modelo](x, r + acerto);
  c.width = COLS * w; c.height = fim + franja; const g = c.getContext('2d');
  for (let r = 0; r < CARREIRAS; r++) for (let x = 0; x < COLS; x++) {
    const k = cor(x, r); g.fillStyle = mistura(k, '#000000', 0.5); g.fillRect(x * w, r * h, w + 0.5, h + 0.5); g.drawImage(ponto(k, w, h), x * w, r * h - h * 0.25);
  }
  for (let i = 0; i < 16; i++) {
    const px = (i + 0.5) * c.width / 16, k = i % 2 ? CREME : VERDE, comp = franja * (0.8 + 0.17 * Math.sin(i * 2.3));
    for (const [d, t] of [[-4, 0.25], [0, 0], [4, 0.18]]) {
      g.strokeStyle = mistura(k, '#000000', t); g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(px + d, fim - 4); g.quadraticCurveTo(px + d * 2.2, fim + comp * 0.5, px + d * 1.4, fim + comp); g.stroke();
    }
    g.fillStyle = mistura(k, '#000000', 0.12); g.beginPath(); g.ellipse(px, fim + 10, 8, 9, 0, 0, 7); g.fill();
  }
  return { tela: c, alto: c.height };
}

const VS = `attribute vec3 p;attribute vec2 uv;attribute vec3 n;uniform vec2 tela;uniform vec2 desl;varying vec2 t;varying vec3 nn;
void main(){t=uv;nn=n;float s=1.+p.z/1100.;vec2 q=(p.xy-tela*.5)*s+tela*.5+desl;gl_Position=vec4(q.x/tela.x*2.-1.,1.-q.y/tela.y*2.,-p.z/900.,1.);}`;
const FS = `precision mediump float;varying vec2 t;varying vec3 nn;uniform sampler2D m;uniform float sombra;uniform vec3 banda;
void main(){vec4 c=texture2D(m,t);if(c.a<.05)discard;if(sombra>0.){gl_FragColor=vec4(0.,0.,0.,sombra*c.a);return;}
vec3 n=normalize(nn);float av=1.;if(n.z<0.){n=-n;av=.74;}float l=dot(n,normalize(vec3(-.55,-.25,.8)));float luz=.42+.78*max(l,0.);
float b=smoothstep(banda.x-.002,banda.x+.002,t.y)*(1.-smoothstep(banda.y-.002,banda.y+.002,t.y))*banda.z;
vec3 k=c.rgb*luz*av*(1.+b*.55)+b*vec3(.10,.09,.02)*c.a;gl_FragColor=vec4(k,c.a);}`;

const NX = 9, NY = 46, PASSO = 1 / 120;

export class Cachecol {
  constructor(tela, { medidas, pinta = textura, area = tela, haste = null }) {
    Object.assign(this, { tela, medidas, pinta, area, haste, rolo: null, ang: 0, av: 0, quadro: 0, calmo: 0, banda: [0, 0, 0], alvo: 0, ativo: false, resto: 0, t: 0 });
    this.parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (this.gl) this.prepara();
    new ResizeObserver(() => this.mede()).observe(tela);
    document.addEventListener('visibilitychange', () => this.ciclo());
    tela.addEventListener('webglcontextlost', e => e.preventDefault());
    tela.addEventListener('webglcontextrestored', () => { this.prepara(); this.poe(this.k, true); });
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
  poe(modelo, forca) {
    if (modelo === this.k && !forca) return;
    this.k = modelo; this.raz = this.m ? this.m.comp / this.m.larg : 0;
    if (!this.raz) return this.mede();
    this.tex = this.pinta(modelo, this.raz);
    if (!this.gl) return this.plano();
    const g = this.gl; g.bindTexture(g.TEXTURE_2D, this.tx);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.tex.tela);
    for (const [a, b] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, a, b);
    this.desenha();
  }
  // Antes de cair, o pano está enrolado na haste
  guarda() { this.rolo = { l: 15, v: 0, t: 0, preso: true }; this.ang = this.av = 0; if (this.m) { this.enrola(); this.desenha(); } this.ciclo(); }

  mede() {
    const w = this.tela.clientWidth, h = this.tela.clientHeight;
    if (!w || !h) return;
    const d = Math.min(2, devicePixelRatio || 1);
    if (this.tela.width !== Math.round(w * d) || this.tela.height !== Math.round(h * d)) { this.tela.width = Math.round(w * d); this.tela.height = Math.round(h * d); }
    const m = this.medidas(w, h), nova = [w, h, m.x, m.larg, m.comp, m.y || 0].map(Math.round).join();
    if (nova !== this.med) {
      this.med = nova; this.m = m; this.W = w; this.H = h;
      const N = NX * NY; this.P = new Float32Array(N * 3); this.Q = new Float32Array(N * 3);
      this.dx = m.larg / (NX - 1); this.dy = m.comp / (NY - 1);
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
        const i = (y * NX + x) * 3;
        this.P[i] = m.x + (x - (NX - 1) / 2) * this.dx * 0.95; this.P[i + 1] = (m.y ?? -14) + y * this.dy; this.P[i + 2] = Math.sin(x * 1.5) * (this.haste ? (y ? 5 : 0) : 9);
      }
      this.Q.set(this.P);
      if (this.rolo) this.enrola(); else for (let k = 0; k < 150; k++) this.passo();
    }
    if (this.k && Math.abs(this.raz - this.m.comp / this.m.larg) > 0.02) this.poe(this.k, true);
    if (this.gl) this.desenha(); else this.plano();
    this.ciclo();
  }
  // O pano solta-se da haste, desenrola-se com a gravidade e fica a baloiçar
  cai() {
    if (this.parado) this.rolo = null; else this.rolo = { l: 15, v: 0, t: 0 };
    this.ang = this.av = 0; this.calmo = 0; this.med = ''; this.mede();
  }
  // Põe cada fila no sítio: as já soltas pendem da haste, as outras estão no rolo
  enrola() {
    const { P, Q, m, dx, dy, rolo } = this, L = rolo.l, total = m.comp;
    for (let y = 0; y < NY; y++) {
      const s = y * dy, solto = Math.min(1, L / 60), onda = Math.min(1, s / 80) * solto;
      let Y = s, Z = 0;
      if (s > L) { // Espiral: quanto mais pano por soltar, mais grosso é o rolo
        const fora = Math.sqrt(36 + (total - L) * 0.42); let r = fora, a = 0, resto = s - L; while (resto > 0) { const c = Math.min(resto, 2); a += c / r; r = Math.max(5, r - 0.05 * c); resto -= c; }
        Y = L + r * Math.sin(a); Z = fora - r * Math.cos(a);
      }
      for (let x = 0; x < NX; x++) { const i = (y * NX + x) * 3; Q[i] = P[i]; Q[i + 1] = P[i + 1]; Q[i + 2] = P[i + 2]; P[i] = m.x + (x - (NX - 1) / 2) * dx * (0.98 - 0.03 * onda); P[i + 1] = m.y + Y; P[i + 2] = Z + Math.sin(x * 1.5 + s * 0.01) * 5 * onda; }
    }
  }
  desenrola() {
    const r = this.rolo; if (r.preso) return; r.t += PASSO; if (r.t < 0.35) return; // Um instante preso, para se perceber
    r.v += 1500 * PASSO; r.l += r.v * PASSO;
    if (r.l < this.m.comp) return this.enrola();
    r.l = this.m.comp; this.enrola(); this.rolo = null; // Chegou ao fim: o puxão passa para a física do tecido
    const { P, Q } = this; for (let i = NX; i < NX * NY; i++) { const k = i * 3, f = (i / NX | 0) / NY; Q[k] = P[k] - 0.5 * f; Q[k + 1] = P[k + 1] + 1.4 * f; Q[k + 2] = P[k + 2] - 2.6 * f * f; }
  }
  // A haste está sempre no sítio; só se inclina um pouco com o peso do tecido
  segura() {
    const { m, P, dx } = this, d = PASSO; let cx = 0; for (let x = 0; x < NX; x++) cx += P[((NY - 1) * NX + x) * 3] / NX;
    const alvo = Math.max(-0.12, Math.min(0.12, -(cx - m.x) / m.comp * 0.35));
    this.av += ((alvo - this.ang) * 45 - this.av * 5) * d; this.ang += this.av * d;
    const c = Math.cos(this.ang), s = Math.sin(this.ang);
    for (let x = 0; x < NX; x++) { const u = (x - (NX - 1) / 2) * dx * 0.98; P[x * 3] = m.x + u * c; P[x * 3 + 1] = m.y + u * s; P[x * 3 + 2] = 0; }
  }
  passo() {
    if (this.rolo) return this.desenrola();
    if (this.haste) this.segura();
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
    if (this.haste && this.m) this.haste(this.m, this.ang);
    if (!this.tex || !this.P) return;
    const { gl: g, P, dados: D } = this;
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = y * NX + x, k = i * 8, a = P.subarray(i * 3, i * 3 + 3);
      const e = (y * NX + Math.max(0, x - 1)) * 3, f = (y * NX + Math.min(NX - 1, x + 1)) * 3, c = (Math.max(0, y - 1) * NX + x) * 3, b = (Math.min(NY - 1, y + 1) * NX + x) * 3;
      const ux = P[f] - P[e], uy = P[f + 1] - P[e + 1], uz = (P[f + 2] - P[e + 2]) * 1.7, vx = P[b] - P[c], vy = P[b + 1] - P[c + 1], vz = (P[b + 2] - P[c + 2]) * 1.7;
      D[k] = a[0]; D[k + 1] = a[1]; D[k + 2] = a[2]; D[k + 3] = x / (NX - 1); D[k + 4] = y / (NY - 1);
      D[k + 5] = uy * vz - uz * vy; D[k + 6] = uz * vx - ux * vz; D[k + 7] = ux * vy - uy * vx;
    }
    g.viewport(0, 0, this.tela.width, this.tela.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.disable(g.DEPTH_TEST);
    g.bindBuffer(g.ARRAY_BUFFER, this.vb); g.bufferData(g.ARRAY_BUFFER, D, g.DYNAMIC_DRAW);
    g.uniform2f(this.u.tela, this.W, this.H); g.uniform3f(this.u.banda, ...this.banda);
    for (const [x, y, s] of [[26, 16, 0.1], [20, 12, 0.1], [14, 8, 0.12]]) { g.uniform2f(this.u.desl, x, y); g.uniform1f(this.u.sombra, s * (this.rolo ? Math.min(1, this.rolo.l / this.m.comp) : 1)); g.drawElements(g.TRIANGLES, this.n, g.UNSIGNED_SHORT, 0); }
    g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.uniform2f(this.u.desl, 0, 0); g.uniform1f(this.u.sombra, 0); g.drawElements(g.TRIANGLES, this.n, g.UNSIGNED_SHORT, 0);
  }
  // Volta a pintar o tecido (o contador muda a cada segundo) sem mexer na física
  repinta() {
    if (!this.gl || !this.raz || !this.tex) return; this.tex = this.pinta(this.k, this.raz);
    const g = this.gl; g.bindTexture(g.TEXTURE_2D, this.tx); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.tex.tela);
    if (!this.r) this.desenha();
  }
  // Sem WebGL, mostra o cachecol direito
  plano() { if (!this.tex) return; const g = this.tela.getContext('2d'); if (!g) return; const d = this.tela.width / this.W; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, this.W, this.H); g.drawImage(this.tex.tela, this.m.x - this.m.larg / 2, 0, this.m.larg, this.m.comp); }
  mostra(sim) { this.ativo = sim; if (sim) this.mede(); this.ciclo(); }
  ciclo() {
    const corre = this.ativo && !this.rolo?.preso && !document.hidden && this.gl && this.P;
    if (!corre) { cancelAnimationFrame(this.r); this.r = 0; return; }
    if (this.r) return;
    let antes = performance.now();
    const f = agora => {
      let d = Math.min(0.05, (agora - antes) / 1000) + this.resto; antes = agora;
      if (!this.parado || this.mao) while (d >= PASSO) { this.passo(); d -= PASSO; }
      this.resto = this.parado ? 0 : d; this.banda[2] += (this.alvo - this.banda[2]) * 0.16;
      // Em repouso, metade dos quadros chega e poupa bateria
      this.calmo = this.mao || this.rolo ? 0 : this.calmo + 1; if (!this.haste || this.calmo < 400 || this.quadro++ % 2) this.desenha();
      this.r = requestAnimationFrame(f);
    };
    this.r = requestAnimationFrame(f);
  }

  empurra(f) { if (!this.P || this.parado || this.rolo) return; for (let i = NX; i < NX * NY; i++) this.Q[i * 3] += f * ((i / NX | 0) / NY) * 0.5; }
  perto(e) {
    if (!this.P || !this.tex || this.rolo) return null;
    const r = this.tela.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let m = 1e9, i = 0;
    for (let k = 0; k < NX * NY; k++) { const s = 1 + this.P[k * 3 + 2] / 1100, d = Math.hypot((this.P[k * 3] - this.W / 2) * s + this.W / 2 - x, (this.P[k * 3 + 1] - this.H / 2) * s + this.H / 2 - y); if (d < m) { m = d; i = k; } }
    if (m > Math.max(36, this.dx, this.dy)) return null; // Folga para o dedo
    return { i, x, y };
  }
  liga() {
    const c = this.area; let ini = null;
    const passa = e => {
      const p = this.perto(e);
      c.style.cursor = p ? (this.mao ? 'grabbing' : 'grab') : '';
      return p;
    };
    const larga = () => { this.mao = null; ini = null; };
    c.addEventListener('pointerdown', e => { const p = passa(e); if (!p || !this.gl) return; ini = { ...p, cx: e.clientX, cy: e.clientY }; if (p.i >= NX) this.mao = { i: p.i, x: p.x, y: p.y }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (this.mao) { const r = this.tela.getBoundingClientRect(); this.mao.x = e.clientX - r.left; this.mao.y = e.clientY - r.top; } passa(e); });
    c.addEventListener('pointerup', e => { const toque = ini && Math.hypot(e.clientX - ini.cx, e.clientY - ini.cy) < 8; larga(); if (toque) this.empurra(3); });
    c.addEventListener('pointercancel', larga); c.addEventListener('pointerleave', () => { if (!this.mao) larga(); });
  }
}
