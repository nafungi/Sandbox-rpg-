// Criaturas voadoras desenhadas por formas (dragão, dragão ancião, grifo, fênix) e o balrog.
// Cada quadro é pintado pixel a pixel, ganha contorno e fica guardado. Carrega depois de render.js.
const CRIA_Q = 8, criaCache = new Map();

// pincel de pixels: coordenadas do desenho (0,0 = meio do corpo), multiplicadas por k
function pintor(k, x0, y0, x1, y1) {
  const W_ = Math.ceil((x1 - x0) * k) + 2, H_ = Math.ceil((y1 - y0) * k) + 2, c = document.createElement('canvas'); c.width = W_; c.height = H_;
  const g = c.getContext('2d'), ox = 1 - x0 * k, oy = 1 - y0 * k, P = p => [p[0] * k + ox, p[1] * k + oy];
  const poli = (col, pts) => {
    const q = pts.map(P), ys = q.map(p => p[1]); g.fillStyle = col;
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs = [];
      for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], m = y + .5; if (a[1] <= m !== b[1] <= m) xs.push(a[0] + (m - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); if (b > a) g.fillRect(a, y, b - a, 1); }
    }
  };
  const disco = (col, x, y, rx, ry = rx) => { const [cx_, cy_] = P([x, y]), a = Math.max(.6, rx * k), b = Math.max(.6, ry * k); g.fillStyle = col; for (let py = Math.floor(cy_ - b); py <= cy_ + b; py++) { const t = (py + .5 - cy_) / b; if (Math.abs(t) > 1) continue; const d = a * Math.sqrt(1 - t * t), i = Math.round(cx_ - d), f = Math.round(cx_ + d); g.fillRect(i, py, Math.max(1, f - i), 1); } };
  // traço que afina de r0 a r1 passando pelos pontos
  const traco = (col, pts, r0, r1 = r0) => { const n = pts.length - 1; for (let s = 0; s < n; s++) { const a = pts[s], b = pts[s + 1], passos = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * k) + 1; for (let i = 0; i <= passos; i++) { const t = i / passos; disco(col, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r0 + (r1 - r0) * (s + t) / n); } } };
  const fim = () => {
    const d = g.getImageData(0, 0, W_, H_), a = d.data, cheio = new Uint8Array(W_ * H_); for (let i = 0; i < W_ * H_; i++) cheio[i] = a[i * 4 + 3] > 127 ? 1 : 0;
    g.fillStyle = OUT; for (let y = 0; y < H_; y++) for (let x = 0; x < W_; x++) { const i = y * W_ + x; if (!cheio[i] && (x && cheio[i - 1] || x < W_ - 1 && cheio[i + 1] || y && cheio[i - W_] || y < H_ - 1 && cheio[i + W_])) g.fillRect(x, y, 1, 1); }
    c.ox = ox; c.oy = oy; return c;
  };
  return { poli, disco, traco, fim };
}
// a batida: alto, meio, baixo, meio
function batida(keys, q) { const t = q / CRIA_Q * keys.length, i = t | 0, f = t - i, a = keys[i % keys.length], b = keys[(i + 1) % keys.length]; return a.map((p, n) => [p[0] + (b[n][0] - p[0]) * f, p[1] + (b[n][1] - p[1]) * f]); }
const soma = (o, p, s = 1) => [o[0] + p[0] * s, o[1] + p[1] * s];
// asa de couro: cotovelo, punho, pontas dos dedos e base
const ASA_COURO = [
  [[-2, -10], [1, -20], [-9, -28], [-18, -22], [-21, -13], [-18, -5], [-11, 0]],
  [[-7, -7], [-8, -13], [-28, -15], [-28, -6], [-24, 0], [-18, 3], [-11, 1]],
  [[-4, 3], [-4, 9], [-17, 23], [-21, 15], [-21, 8], [-17, 4], [-10, 0]],
  [[-7, -6], [-8, -11], [-26, -9], [-25, -2], [-22, 2], [-17, 4], [-11, 1]]
];
function asaCouro(B, om, q, esc, membrana, dobra, osso, garra) {
  const p = batida(ASA_COURO, q).map(v => soma(om, v, esc)), [cot, pun, t1, t2, t3, t4, base] = p, tips = [t1, t2, t3, t4];
  const borda = [om, cot, pun];
  tips.forEach((t, i) => { borda.push(t); const n = tips[i + 1] || base, m = [(t[0] + n[0]) / 2, (t[1] + n[1]) / 2]; borda.push([m[0] + (pun[0] - m[0]) * .22, m[1] + (pun[1] - m[1]) * .22]); });
  borda.push(base); B.poli(membrana, borda);
  for (let i = 0; i < 3; i++) B.poli(dobra, [pun, tips[i], [(tips[i][0] + tips[i + 1][0] + pun[0]) / 3, (tips[i][1] + tips[i + 1][1] + pun[1]) / 3]]);
  B.traco(osso, [om, cot, pun], 1.4 * esc, .9 * esc); for (const t of tips) B.traco(osso, [pun, t], .5);
  B.traco(garra, [pun, soma(pun, [3, -3], esc)], .6, .3);
}
// asa de penas: três camadas, penas longas nas pontas
const ASA_PENA = [
  [[-2, -12], [-4, -27], [-17, -18]],
  [[-9, -9], [-27, -14], [-22, 0]],
  [[-5, 7], [-14, 22], [-18, 7]],
  [[-8, -8], [-25, -8], [-21, 3]]
];
function asaPena(B, om, q, esc, c1, c2, c3) {
  const [w, t, b] = batida(ASA_PENA, q).map(v => soma(om, v, esc)), mix = (a, c, f) => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f];
  for (let i = 0; i < 7; i++) { // penas longas, separadas na ponta
    const f = i / 6, raiz = mix(w, om, f * .85), ponta = i < 3 ? mix(t, b, i / 3) : mix(b, soma(om, [-9, 2], esc), (i - 3) / 4);
    B.traco(i % 2 ? c1 : c2, [raiz, mix(raiz, ponta, .75), ponta], 1.9 * esc, .5);
  }
  B.poli(c2, [om, w, mix(w, t, .55), mix(om, b, .6)]);
  B.poli(c3, [om, w, mix(w, t, .25), mix(om, b, .3)]);
  B.traco(c3, [om, w], 1.6 * esc, 1.1 * esc);
}

function artDragao(B, q, C) {
  const s = Math.sin(q / CRIA_Q * 6.283), bob = -s;
  asaCouro(B, [4, -3 + bob], (q + 0) % CRIA_Q, .85, C.asaT, C.asaT, C.escuro, C.chifre);
  B.traco(C.escuro, [[1, 3 + bob], [3, 8 + bob], [6, 9 + bob]], 2, 1); // pernas de trás do lado de lá
  B.traco(C.corpo, [[-8, 1 + bob], [-16, 5], [-23, 4 + s * 2], [-29, -1 + s * 3]], 4, .7);
  B.poli(C.chifre, [[-28, -1 + s * 3], [-34, -6 + s * 3], [-31, 0 + s * 3], [-34, 4 + s * 3]]);
  B.disco(C.corpo, -1, bob, 10.5, 6.5);
  B.traco(C.corpo, [[6, -1 + bob], [12, -5 + bob], [14, -10 + bob], [18, -12 + bob]], 4.5, 2.6);
  B.traco(C.barriga, [[-8, 4 + bob], [0, 5 + bob], [8, 2 + bob], [14, -3 + bob], [16, -8 + bob]], 1.6, 1);
  for (let x = -7; x < 9; x += 3) B.traco(C.sombra, [[x, 4 + bob], [x + 1, 6 + bob]], .4);
  for (const [x, y] of [[-12, -1], [-7, -5], [-2, -6], [3, -6], [9, -7], [12, -11]]) B.poli(C.chifre, [[x - 2, y + 1 + bob], [x - 2.5, y - 3 + bob], [x + 1, y + bob]]);
  // cabeça: focinho longo, mandíbula que abre e dois chifres
  const h = bob - 12;
  B.traco(C.chifre, [[18, h - 2], [13, h - 6], [9, h - 6]], 1.4, .4);
  B.poli(C.corpo, [[15, h - 3], [22, h - 4], [30, h], [30, h + 1.5], [21, h + 2], [16, h + 3]]);
  B.poli(C.sombra, [[18, h + 2], [28, h + 3 + (s > 0 ? 1.5 : 0)], [27, h + 4.5 + (s > 0 ? 1.5 : 0)], [18, h + 5]]);
  B.disco(C.olho, 21, h - 1.5, 1.2); B.disco(OUT, 21.6, h - 1.5, .5); B.disco(C.sombra, 28, h - .5, .6);
  B.traco(C.chifre, [[19, h - 4], [15, h - 9], [11, h - 10]], 1.2, .4);
  B.traco(C.corpo, [[-5, 4 + bob], [-6, 9 + bob], [-2, 11 + bob]], 2.6, 1.2); B.traco(C.corpo, [[7, 3 + bob], [9, 7 + bob], [13, 8 + bob]], 1.8, 1);
  for (const [x, y] of [[-1, 12], [14, 9]]) B.traco(C.chifre, [[x - 1, y + bob], [x + 1, y + 1 + bob]], .5);
  asaCouro(B, [0, -3 + bob], q, 1, C.asa, C.asaL, C.corpo, C.chifre);
}
// o dragão lendário: dois pares de asas em camadas, coroa de chifres, placas, peito em brasa e cauda com lâminas
function artAnciao(B, q, C) {
  const s = Math.sin(q / CRIA_Q * 6.283), bob = -s * 1.2, onda = n => Math.sin(q / CRIA_Q * 6.283 + n) * 2.5;
  asaCouro(B, [5, -4 + bob], q, 1.08, C.asaT, '#24101c', C.escuro, C.ouro);
  B.traco(C.escuro, [[0, 3 + bob], [2, 10 + bob], [6, 11 + bob]], 2.6, 1.2); B.traco(C.escuro, [[9, 2 + bob], [13, 8 + bob]], 1.8, 1);
  const cauda = [[-9, 1 + bob], [-17, 7], [-25, 9 + onda(1)], [-32, 4 + onda(2)], [-37, -4 + onda(3)]];
  B.traco(C.corpo, cauda, 5, .8);
  for (let i = 1; i < 4; i++) { const [x, y] = cauda[i]; B.poli(C.ouro, [[x - 1, y - 2], [x - 3, y - 7 + i], [x + 3, y - 2]]); }
  const [tx, ty] = cauda[4]; B.poli(C.ouro, [[tx - 1, ty + 1], [tx - 6, ty - 8], [tx + 1, ty - 4], [tx + 6, ty - 9], [tx + 3, ty + 1]]);
  B.disco(C.corpo, -1, bob, 12, 8);
  B.traco(C.corpo, [[6, -2 + bob], [13, -5 + bob], [13, -12 + bob], [18, -17 + bob], [22, -17 + bob]], 5.5, 3);
  B.traco(C.barriga, [[-10, 5 + bob], [-1, 6 + bob], [8, 3 + bob], [14, -3 + bob], [15, -10 + bob], [19, -14 + bob]], 2.4, 1.2);
  for (let x = -9; x < 10; x += 3) B.traco(C.sombra, [[x, 4 + bob], [x + 1.5, 8 + bob]], .4);
  B.disco('#ff5a1f', 9, 1 + bob, 3 + s * .8); B.disco('#ffd23f', 9.5, 1 + bob, 1.6 + s * .6); B.disco('#fff5c0', 10, 1 + bob, .7);
  for (const [x, y] of [[-6, -2], [-1, -4], [4, -3], [-3, 1], [1, 0], [-8, 1]]) B.traco(C.sombra, [[x, y + bob], [x + 1.5, y + 1 + bob], [x + 3, y + bob]], .35);
  for (const [x, y, a] of [[-12, -1, 5], [-8, -6, 7], [-3, -8, 8], [2, -8, 7], [8, -8, 6], [9, -13, 6], [13, -18, 5]]) B.poli(C.ouro, [[x - 2.5, y + 1 + bob], [x - 4, y - a + bob], [x + 1.5, y + bob]]);
  const h = bob - 18, boca = s > 0 ? 2.5 : .5;
  B.traco(C.ouro, [[21, h - 2], [15, h - 5], [9, h - 4], [6, h]], 1.6, .4); // chifre de carneiro do lado de lá
  B.poli(C.corpo, [[18, h - 4], [26, h - 6], [30, h - 3], [37, h - 1], [37, h + 2], [26, h + 2], [20, h + 4]]);
  B.poli(C.sombra, [[21, h + 2], [35, h + 3 + boca], [33, h + 5 + boca], [20, h + 6]]);
  if (boca > 1) B.poli('#ff6a1f', [[26, h + 2.2], [36, h + 2.5], [34, h + 2.8 + boca * .6]]);
  for (let x = 27; x < 36; x += 3) B.poli('#fff5e4', [[x, h + 1.8], [x + .8, h + 3.8], [x + 1.6, h + 1.8]]);
  B.disco(C.olho, 26, h - 2, 1.7, 1.2); B.disco(OUT, 26.6, h - 2, .5, 1.2); B.poli(C.sombra, [[22, h - 4], [30, h - 4], [30, h - 3]]);
  B.traco(C.ouro, [[23, h - 5], [19, h - 11], [12, h - 13], [7, h - 11]], 1.8, .4);
  B.traco(C.ouro, [[27, h - 5], [26, h - 10], [22, h - 14]], 1.1, .3); B.traco(C.ouro, [[35, h - 1], [37, h - 5]], .9, .3);
  B.traco(C.ouro, [[22, h + 5], [18, h + 9]], .8, .3); B.traco(C.ouro, [[26, h + 6 + boca / 2], [24, h + 10 + boca / 2]], .7, .3);
  B.traco(C.corpo, [[-6, 4 + bob], [-9, 11 + bob], [-3, 13 + bob]], 3.4, 1.6); B.traco(C.corpo, [[6, 4 + bob], [9, 10 + bob], [15, 11 + bob]], 2.4, 1.3);
  for (const [x, y] of [[-3, 14], [15, 12]]) for (let i = 0; i < 3; i++) B.traco(C.ouro, [[x + i * 1.6 - 1, y + bob], [x + i * 1.6, y + 2.5 + bob]], .45, .3);
  asaCouro(B, [-1, -4 + bob], q, 1.28, C.asa, C.asaL, C.corpo, C.ouro);
}
function artGrifo(B, q, C) {
  const s = Math.sin(q / CRIA_Q * 6.283), bob = -s;
  asaPena(B, [3, -3 + bob], q, .85, C.penaT, C.penaT, C.penaT);
  B.traco(C.pelo2, [[-5, 3 + bob], [-7, 9 + bob]], 2, 1.4); B.traco(C.bico2, [[7, 3 + bob], [9, 9 + bob]], 1.2, .8);
  B.traco(C.pelo, [[-9, -1 + bob], [-17, 3], [-21, -1 + s * 2], [-23, -6 + s * 2]], 1.4, 1); // rabo de leão com tufo
  B.disco(C.tufo, -23.5, -8 + s * 2, 2.4, 3.2);
  B.disco(C.pelo, -5, 1 + bob, 7, 6); B.disco(C.pelo, 1, bob, 8, 5.5);
  B.disco(C.peito, 7, -1 + bob, 5.5, 5.5); B.traco(C.peito, [[7, -3 + bob], [13, -9 + bob]], 4.5, 3.6);
  for (const [x, y] of [[4, 2], [7, 3], [9, 0]]) B.poli(C.peito, [[x - 1, y + bob], [x, y + 4 + bob], [x + 2, y + bob]]);
  const h = bob - 11;
  B.disco(C.peito, 14, h, 4.6, 4.4);
  B.poli(C.peito, [[10, h - 2], [8, h - 9], [14, h - 4]]); // tufo da orelha
  B.poli(C.bico, [[17, h - 2.5], [21, h - 1.5], [23, h + 1], [22, h + 4], [21, h + 1.5], [17, h + 2]]);
  B.poli(C.bico2, [[17, h + 2], [21, h + 1.8], [19, h + 3.5]]);
  B.disco(C.bico, 15.5, h - 1, 1.4); B.disco(OUT, 16, h - 1, .7); B.traco(C.tufo, [[13, h - 3], [18, h - 3]], .4);
  B.traco(C.pelo, [[-6, 4 + bob], [-10, 9 + bob], [-7, 11 + bob]], 2.8, 1.8); // pata de leão
  B.traco(C.bico, [[8, 4 + bob], [11, 9 + bob]], 1.3, 1); for (let i = -1; i < 2; i++) B.traco(C.bico, [[11, 9 + bob], [12 + i * 2, 12 + bob]], .55, .35); // garra de águia
  asaPena(B, [1, -3 + bob], q, 1, C.pena, C.pena2, C.pena3);
}
function artFenix(B, q, C) {
  const s = Math.sin(q / CRIA_Q * 6.283), bob = -s;
  asaPena(B, [3, -3 + bob], q, .95, C.penaT, C.penaT, C.penaT);
  for (let n = -1; n < 2; n++) { const o = Math.sin(q / CRIA_Q * 6.283 + n * 2) * 3; B.traco(n ? C.pena2 : C.pena3, [[-5, 1 + bob], [-15, 4 + n * 4], [-24, 6 + n * 6 + o], [-32, 3 + n * 8 + o]], 2.2, .5); B.disco(C.pena3, -32, 3 + n * 8 + o, 2); }
  B.disco(C.pelo, 0, bob, 8, 5); B.traco(C.pelo, [[4, -1 + bob], [10, -8 + bob], [13, -11 + bob]], 3.5, 2.4); B.disco(C.peito, 3, 1 + bob, 4, 3.5);
  const h = bob - 12;
  B.disco(C.pelo, 14, h, 3.6); for (let n = 0; n < 3; n++) B.traco(C.pena3, [[13 - n, h - 2], [8 - n * 2, h - 7 - n + s]], .9, .3);
  B.poli(C.bico, [[17, h - 1.5], [22, h + 1], [17, h + 2]]); B.disco('#fff5c0', 15, h - 1, 1);
  asaPena(B, [1, -3 + bob], q, 1.12, C.pena, C.pena2, C.pena3);
}

const CRIA = { // [desenho, cores, tamanho, caixa]
  dragao: [artDragao, { corpo: '#b8323f', sombra: '#7d1f33', escuro: '#5e1a2c', barriga: '#f2c077', chifre: '#fff0cc', olho: '#ffe14a', asa: '#8c2448', asaL: '#a8355a', asaT: '#4e1530' }, .82, [-37, -33, 33, 26]],
  anciao: [artAnciao, { corpo: '#3b2a4a', sombra: '#21152e', escuro: '#1c1228', barriga: '#c9893a', ouro: '#ffd23f', olho: '#ff4a2a', asa: '#7a1f3d', asaL: '#b0362f', asaT: '#43102c' }, 1.2, [-45, -42, 40, 34]],
  grifo: [artGrifo, { pelo: '#c98f45', pelo2: '#8a5c2c', tufo: '#6a4222', peito: '#f7f1e3', bico: '#ffc22e', bico2: '#c98a1e', pena: '#8a5a34', pena2: '#b98550', pena3: '#e8cf9e', penaT: '#54361f' }, .78, [-33, -34, 26, 27]],
  grifoOuro: [artGrifo, { pelo: '#f0b63a', pelo2: '#a87418', tufo: '#fff0a8', peito: '#fff7d6', bico: '#ff8a2b', bico2: '#b95a14', pena: '#d99a1e', pena2: '#ffd23f', pena3: '#fff0a8', penaT: '#8f6410' }, 1.05, [-33, -34, 26, 27]],
  fenix: [artFenix, { pelo: '#ff6a1f', peito: '#ffd23f', bico: '#fff0a8', pena: '#d6263a', pena2: '#ff6a1f', pena3: '#ffd23f', penaT: '#8f1b33' }, 1.05, [-37, -36, 27, 30]]
};
function criaQuadro(nome, q, esq) {
  const key = nome + q + (esq ? 'e' : 'd'); let c = criaCache.get(key); if (c) return c;
  const [arte, cores, k, cx_] = CRIA[nome], B = pintor(k, ...cx_); arte(B, q, cores); c = B.fim();
  if (esq) { const d = criaQuadro(nome, q, false), f = flip(d); f.ox = d.width - d.ox; f.oy = d.oy; c = f; }
  criaCache.set(key, c); return c;
}
function criaModelo(u) {
  if (u.k === K.GRIFO) return 'grifo';
  const n = u.n || '';
  return u.anciao || n === 'Dragão Ancião' || n === 'Cinzavelha' ? 'anciao' : n === 'Grifo Dourado' ? 'grifoOuro' : n === 'Fênix Ancestral' ? 'fenix' : 'dragao';
}
// desenha o quadro com o meio do corpo em (x, y); esc menor que 1 para filhotes
function criaDesenha(nome, x, y, q, esq, esc = 1) {
  const c = criaQuadro(nome, q, esq);
  cx.drawImage(c, Math.round(x - c.ox * esc), Math.round(y - c.oy * esc), Math.round(c.width * esc), Math.round(c.height * esc));
}
// voando: sombra no chão, corpo no alto, barra de vida
function drawVoando(u) {
  const x = Math.round(u.x * T), y = Math.round(u.y * T), nome = criaModelo(u), grande = nome === 'anciao';
  const esc = u.age < 1.5 ? .55 : u.ally ? .8 : 1, alto = (grande ? 24 : 17) * esc + Math.round(Math.sin((frame + u.id * 7) / 11) * 2), q = ((frame + u.id * 5) / (grande ? 7 : 5) | 0) % CRIA_Q;
  cx.fillStyle = 'rgba(30,20,60,.25)'; cx.beginPath(); cx.ellipse(x, y + 1, (grande ? 20 : 11) * esc, (grande ? 4 : 2.5) * esc, 0, 0, 7); cx.fill();
  if (u.hidden > G.t) cx.globalAlpha = .4; criaDesenha(nome, x, y - alto, q, u.dir === 2, esc); cx.globalAlpha = 1;
  const topo = y - alto - (grande ? 36 : 22) * esc;
  if (u.ef) { let n = 0; for (const id in u.ef) if (u.ef[id][0] > G.t) { cx.fillStyle = EFEITOS[id][1]; cx.fillRect(x - 5 + n++ * 3, topo - 3, 2, 2); } }
  if (u.frozen > G.t) { cx.fillStyle = 'rgba(160,225,255,.45)'; cx.fillRect(x - 9, y - alto - 8, 18, 16); }
  if (typeof fase6Marcas === 'function') fase6Marcas(u, x, y - alto + 8, 20);
  const mh = maxHp(u), big = u.boss || u.champ || u.eterno || u.mini;
  if (u.hp < mh * (big ? 1.01 : .7)) { const bw = big ? 26 : 10, bh = big ? 3 : 1, bx = x - bw / 2; cx.fillStyle = OUT; cx.fillRect(bx - 1, topo - 1, bw + 2, bh + 2); cx.fillStyle = '#e8404f'; cx.fillRect(bx, topo, Math.max(1, bw * u.hp / mh), bh); nivelTag(bx + bw + 2, topo + bh + 1, u.nv); }
}

// ---- balrog (Balbog): de frente, chifres curvos, juba de fogo e asas de sombra que batem ----
function artBalrog(B, q) {
  const s = Math.sin(q / CRIA_Q * 6.283), bob = s * .8, PELE = '#35202a', LUZ = '#54303a', SOMBRA = '#1e1018', OSSO = '#d9c7a8', FOGO = '#ff6a1f', OURO = '#ffd23f';
  for (const l of [-1, 1]) { // asas
    const P = (x, y) => [x * l, y], sobe = s * 9;
    const om = P(8, -10 + bob), cot = P(19, -22 - sobe * .5), pun = P(25, -32 - sobe), t1 = P(43, -24 - sobe * 1.2), t2 = P(39, -10 - sobe * .7), t3 = P(31, 2 - sobe * .3), base = P(11, 4);
    B.poli('#3d1226', [om, cot, pun, t1, P(35, -20 - sobe * .9), t2, P(29, -11 - sobe * .6), t3, P(20, -5 - sobe * .2), base]);
    B.poli('#6a1c24', [om, pun, P(29, -11 - sobe * .6), P(20, -5 - sobe * .2)]);
    B.traco(SOMBRA, [om, cot, pun], 2.4, 1.3); for (const t of [t1, t2, t3]) { B.traco(SOMBRA, [pun, t], .8); B.disco(FOGO, t[0], t[1], 1.3); B.disco(OURO, t[0], t[1] - .5, .6); }
    B.traco(OSSO, [pun, P(27, -38 - sobe)], 1, .3);
  }
  // juba de fogo atrás da cabeça e dos ombros
  for (let i = -4; i <= 4; i++) { const a = 11 + (4 - Math.abs(i)) * 2 + Math.sin(q / CRIA_Q * 6.283 * 2 + i * 2) * 3; B.poli('#e8402a', [[i * 3 - 3, -14 + bob], [i * 3.6, -14 - a + bob], [i * 3 + 3, -14 + bob]]); B.poli(FOGO, [[i * 3 - 2, -14 + bob], [i * 3.2, -12 - a * .7 + bob], [i * 3 + 2, -14 + bob]]); }
  for (const l of [-1, 1]) { // pernas com cascos
    B.traco(SOMBRA, [[5 * l, 7], [10 * l, 13], [7 * l, 19], [8 * l, 22]], 4.5, 2.4);
    B.poli('#0f0810', [[4 * l, 21], [13 * l, 24], [4 * l, 24]]);
  }
  // tronco largo em V, peitoral e rachaduras em brasa
  B.poli(PELE, [[-15, -13 + bob], [-7, -17 + bob], [7, -17 + bob], [15, -13 + bob], [10, -1 + bob], [7, 10], [-7, 10], [-10, -1 + bob]]);
  for (const l of [-1, 1]) { B.disco(LUZ, 6 * l, -10 + bob, 6, 4); B.traco(FOGO, [[1 * l, -6 + bob], [5 * l, -5 + bob], [9 * l, -8 + bob]], .45); B.traco(FOGO, [[3 * l, 2 + bob], [6 * l, 0], [7 * l, 5]], .4); }
  B.traco(FOGO, [[0, -13 + bob], [0, 4]], .7); B.traco(OURO, [[0, -10 + bob], [0, -3 + bob]], .5);
  for (const y of [-2, 2, 6]) B.traco(SOMBRA, [[-4, y], [4, y]], .4);
  B.poli('#4a2f22', [[-9, 8], [9, 8], [10, 11], [-10, 11]]); B.poli('#6a1c24', [[-4, 11], [4, 11], [2, 18 + s], [-2, 17 - s]]); B.disco(OSSO, 0, 9.5, 2);
  for (const l of [-1, 1]) { // braços e ombreiras
    B.disco(PELE, 15 * l, -11 + bob, 6, 5.5); B.disco(LUZ, 15 * l, -13 + bob, 4, 2.5);
    B.poli(OSSO, [[14 * l, -15 + bob], [20 * l, -22 + bob], [19 * l, -13 + bob]]);
    B.traco(PELE, [[17 * l, -9 + bob], [21 * l, -1 + bob], [19 * l, 6 + bob]], 3.8, 2.6); B.disco(LUZ, 19 * l, 7 + bob, 3.4);
    B.traco(FOGO, [[18 * l, -6 + bob], [21 * l, -1 + bob]], .45);
    for (let i = -1; i < 2; i++) B.traco(OSSO, [[(19 + i * 2) * l, 9 + bob], [(19 + i * 2.6) * l, 12 + bob]], .5, .3);
  }
  // cabeça baixa, chifres enrolados, olhos e boca em chamas
  const h = -19 + bob;
  for (const l of [-1, 1]) B.traco(OSSO, [[5 * l, h - 3], [12 * l, h - 6], [19 * l, h - 5], [23 * l, h - 10], [22 * l, h - 17]], 2, .3); // chifres abertos para os lados
  B.poli(PELE, [[-7, h - 5], [0, h - 8], [7, h - 5], [6, h + 3], [3, h + 8], [-3, h + 8], [-6, h + 3]]);
  B.poli(SOMBRA, [[-7, h - 3], [0, h], [7, h - 3], [7, h - 1], [0, h + 2], [-7, h - 1]]);
  for (const l of [-1, 1]) { B.poli(OURO, [[1.5 * l, h + 1.5], [5.5 * l, h - .5], [4 * l, h + 2.5]]); }
  B.poli(FOGO, [[-4, h + 4], [4, h + 4], [2, h + 7], [-2, h + 7]]); B.poli(OURO, [[-2, h + 4.5], [2, h + 4.5], [0, h + 6]]);
  for (const x of [-3.5, -1, 1.5]) { B.poli('#fff5e4', [[x, h + 3.5], [x + 1, h + 5.5], [x + 2, h + 3.5]]); }
}
function balrogQuadro(q) {
  let c = criaCache.get('balrog' + q); if (!c) { const B = pintor(1.15, -47, -52, 47, 27); artBalrog(B, q); c = B.fim(); criaCache.set('balrog' + q, c); }
  return c;
}
// espada de chamas (punho na base)
let balrogEsp = null;
function balrogEspada() {
  if (balrogEsp) return balrogEsp;
  const B = pintor(1, -7, -36, 7, 7);
  B.poli('#ff6a1f', [[-2, -5], [-5, -12], [-2, -14], [-5, -21], [-2, -23], [-3, -30], [3, -35], [3, -28], [6, -24], [3, -20], [6, -15], [3, -11], [4, -5]]);
  B.poli('#ffd23f', [[-1, -5], [-2, -15], [0, -24], [1, -31], [2, -22], [1, -14], [2, -5]]); B.traco('#fff5c0', [[0, -6], [.5, -22]], .4);
  B.traco('#2a1a24', [[-6, -6], [0, -3], [6, -6]], 1.3); B.traco('#4a2f22', [[0, -3], [0, 4]], 1.3); B.disco('#d9c7a8', 0, 5.5, 1.6);
  return balrogEsp = B.fim();
}
// ícones pequenos (no máximo 30 px) para botões
function criaIcone(img, tinta) {
  const c = document.createElement('canvas'), z = Math.min(30 / img.width, 30 / img.height, 2); c.width = Math.max(1, Math.round(img.width * z)); c.height = Math.max(1, Math.round(img.height * z));
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, c.width, c.height);
  if (tinta) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .45; g.fillStyle = tinta; g.fillRect(0, 0, c.width, c.height); }
  return c;
}
