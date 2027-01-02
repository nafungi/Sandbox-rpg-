// Desenho do mundo na tela.
const T = 8, PW = W * T, PH = H * T;
const cv = document.getElementById('game'), cx = cv.getContext('2d');
const land = document.createElement('canvas'); land.width = PW; land.height = PH; const lg = land.getContext('2d');
const bord = document.createElement('canvas'); bord.width = PW; bord.height = PH; const bg = bord.getContext('2d');
const cam = { x: PW / 2, y: PH / 2, s: 3 }; let dpr = 1, frame = 0;
function cor_(c) { const n = parseInt(c.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; }
const RGB = [ // [base, claro, escuro]
  ['#236f9f', '#2878a8', '#1f6793'], ['#2f8bbd', '#3896c7', '#2a81b2'], ['#58b7d3', '#74c9dd', '#4babca'],
  ['#efd598', '#fae6b8', '#dcbd7c'], ['#cfc05f', '#e0d379', '#b9a84c'], ['#7cc653', '#96d968', '#69b248'],
  ['#5aa84c', '#70bc58', '#4a9445'], ['#eaf3f9', '#ffffff', '#cfe0ec'], ['#949ab0', '#adb3c6', '#7b8199'], ['#c3c8d8', '#f4f7fc', '#a4aabf'],
  ['#241a33', '#2e2240', '#1c1428'], ['#5b4d66', '#6a5b76', '#4d4058'], ['#77856a', '#8a977a', '#66745c'], ['#2f4a45', '#3b5a50', '#243a3a'], ['#434f2c', '#4f5d36', '#374220'], ['#6e5138', '#84654a', '#553d2a']
].map(r => r.map(c => { const n = parseInt(c.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; }));
// cores próprias de cada mapa novo (o que não estiver aqui usa a cor normal)
const cor = c => { const n = parseInt(c.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
const REGPAL = [
  { 1: ['#14454a', '#1b565a', '#10383e'], 3: ['#8f9a7a', '#a3ad8a', '#747f64'], 4: ['#6a7a50', '#7a8a5c', '#566440'], 5: ['#3f6a48', '#4a7a52', '#33583c'], 6: ['#2c5240', '#356048', '#234234'], 14: ['#2c3f28', '#374d31', '#22331f'] },
  { 2: ['#6a58c8', '#8a78e0', '#5846b0'], 4: ['#b59ad0', '#cbb0e4', '#977cb4'], 5: ['#4aa878', '#60c08c', '#3a9066'], 6: ['#2f7a6a', '#3c8e7a', '#246256'], 9: ['#24382c', '#345040', '#182820'] },
  { 10: ['#5a525e', '#6c6472', '#48424c'], 11: ['#9a8272', '#ac9482', '#846e60'], 13: ['#4a2a5a', '#5a3670', '#3a2048'] },
  { 0: ['#8fc8f0', '#c4e4fa', '#7ab4e4'], 3: ['#d8c89a', '#ecdcb0', '#bca878'] },
  { 9: ['#5f7a50', '#70905c', '#4e6642'], 3: ['#d9c9a0', '#e8d8b0', '#bfae84'], 4: ['#c4b490', '#d6c6a2', '#a89870'] },
  { 9: ['#1f4a38', '#2a5c46', '#163a2c'], 5: ['#6cc87a', '#86dc90', '#56ac66'] },
  { 9: ['#5a5668', '#6e6a7e', '#474354'], 4: ['#a8a0a0', '#bab2b2', '#8e8686'], 12: ['#77707a', '#8a838e', '#615a66'] },
  { 9: ['#3a2420', '#4c302a', '#2c1a18'], 4: ['#a87c4a', '#ba8e5a', '#8a6238'], 3: ['#c49a64', '#d4aa74', '#a48050'] }
].map(m => { const o = []; for (const t in m) o[t] = m[t].map(cor); return o; });
const hex = c => { const n = parseInt(c.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
const CLIFF = [hex('#5f647c'), hex('#50546b'), hex('#6f748c')], SHORE = [hex('#a5764a'), hex('#8a5d3c')], FOAM = hex('#d3f3f6'), SHADE = hex('#3f7f42');
const LAVAC = ['#4a1c24', '#a8301f', '#e8531f', '#ff8a2b', '#ffc23f'].map(cor_), BASAL = [['#4b3b44', '#5f4d55', '#3b2e37'], ['#5f4650', '#795b60', '#48343f'], ['#775560', '#957072', '#5a404c'], ['#8f6868', '#ad857b', '#6c4c54'], ['#2c2029', '#3a2a33']].map(a => a.map(cor_));
const LIFT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 0, 0, 0, 0, 0];
let under = 0; // qual mapa está na tela
const layer = () => under >= 3 ? { x: regX(under - 3) * T, y: regY(under - 3) * T, w: MW * T, h: MH * T } : under === 2 ? { y: SH * T, h: (UY - SH) * T } : under ? { y: UY * T, h: (H - UY) * T } : { y: 0, h: SH * T };
// deslocamento por pixel: transforma as bordas quadradas dos tiles em contornos orgânicos
const jx = new Int8Array(PW * PH), jy = new Int8Array(PW * PH);
for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const i = y * PW + x; jx[i] = Math.round((noise(x / 7, y / 7, 11) - .5) * 11 + (noise(x / 2.5, y / 2.5, 13) - .5) * 3); jy[i] = Math.round((noise(x / 7, y / 7, 12) - .5) * 11 + (noise(x / 2.5, y / 2.5, 14) - .5) * 3); }
function terAt(x, y) {
  if (x < 0) x = 0; else if (x >= PW) x = PW - 1; if (y < 0) y = 0; else if (y >= PH) y = PH - 1;
  const i = y * PW + x, q = y >= UY * T && y < MY * T ? 1 : 0; let a = x + (jx[i] >> q) >> 3, b = y + (jy[i] >> q) >> 3;
  if (a < 0) a = 0; else if (a >= W) a = W - 1; if (b < 0) b = 0; else if (b >= H) b = H - 1; return ter[b * W + a];
}
function paintLand(x0 = 0, y0 = 0, x1 = W - 1, y1 = H - 1) {
  x0 = Math.max(0, x0) * T; y0 = Math.max(0, y0) * T; x1 = Math.min(W, x1 + 1) * T; y1 = Math.min(H, y1 + 1) * T; if (x1 <= x0 || y1 <= y0) return;
  const w = x1 - x0, h = y1 - y0, im = lg.createImageData(w, h), px = new Uint32Array(im.data.buffer);
  const pad = 6, bw = w + pad * 2, B = new Uint8Array(bw * (h + pad * 2));
  for (let y = 0; y < h + pad * 2; y++) for (let x = 0; x < bw; x++) B[y * bw + x] = terAt(x0 + x - pad, y0 + y - pad);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x0 + x, Y = y0 + y, k = (y + pad) * bw + x + pad, t = B[k], P = Y >= MY * T && REGPAL[regAt(X >> 3, Y >> 3)] && REGPAL[regAt(X >> 3, Y >> 3)][t] || RGB[t], r = h2(X, Y, 5); let c = P[0];
    if (t <= 2) {
      const up1 = B[k - bw], up3 = B[k - bw * 3];
      if (up1 > 2) c = SHORE[0]; else if (B[k - bw * 2] > 2 || up3 > 2) c = SHORE[1];
      else if (B[k - 1] > 2 || B[k + 1] > 2 || B[k + bw] > 2 || B[k - bw * 4] > 2) c = FOAM;
      else if (Y % 4 === 0 && h2(X >> 2, Y >> 2, 9) > .93) c = P[1]; else if ((X + Y & 1) && noise(X / 18, Y / 12, 21) > .6) c = P[2];
    } else if (t === 11 && Y < SH * T) { // lava: como a água, com crosta escura nas beiradas
      if (B[k - bw] !== 11 || B[k - 1] !== 11 || B[k + 1] !== 11 || B[k + bw] !== 11) c = LAVAC[0];
      else if (B[k - bw * 3] !== 11 || B[k - 3] !== 11 || B[k + 3] !== 11 || B[k + bw * 3] !== 11) c = LAVAC[1];
      else { const n = noise(X / 6, Y / 4, 47); c = LAVAC[n > .66 ? 4 : n > .48 ? 3 : n < .28 ? 1 : 2]; }
    } else if (t === 10 && Y < SH * T) { // basalto: a montanha do vulcão (com degraus) e a rocha que a lava deixa
      const alt = (xx, yy) => { let a = 0; for (const c_ of G.vulcoes || []) { const d = Math.hypot(xx / T - c_ % W - .5, (yy / T - (c_ / W | 0) - .5) * 1.33) + (noise(xx / 9, yy / 9, 63) - .5) * 1.6; a = Math.max(a, d < 2.4 ? 3 : d < 3.8 ? 2 : d < 5.2 ? 1 : 0); } return a; };
      const n = alt(X, Y), risco = noise(X / 3, Y / 9, 67);
      c = BASAL[Math.min(3, n)][risco > .66 ? 1 : risco < .34 ? 2 : 0];
      if (alt(X, Y + 3) < n || B[k + bw * 3] !== 10 && B[k + bw * 3] !== 11) c = BASAL[4][h2(X >> 1, 0, 3) > .6 ? 1 : 0];
      else if (alt(X, Y - 2) < n || B[k - bw] !== 10 && B[k - bw] !== 11) c = BASAL[Math.min(3, n)][1];
      else if (alt(X - 2, Y) < n) c = BASAL[Math.min(3, n)][1]; else if (alt(X + 3, Y) < n) c = BASAL[4][0];
    } else if (t === 15) { // cratera: chão mais baixo, com barranco em cima e borda clara embaixo
      if (B[k - bw * 3] !== 15) c = P[2]; else if (B[k + bw * 2] !== 15) c = P[1]; else if (r > .93) c = P[r > .97 ? 1 : 2];
    } else {
      const tone = noise(X / 13, Y / 13, 33); if (tone > .64 && (X + Y & 1 || tone > .7)) c = P[1]; else if (tone < .33 && (X + Y & 1 || tone < .27)) c = P[2];
      const cell = h2(X >> 2, Y >> 2, 7), a = X & 3, b = Y & 3;
      if (t >= 4 && t <= 6) { if (cell > .84 && (b === 1 && (a === 0 || a === 2) || b === 2 && a === 1)) c = P[2]; else if (cell < .06 && a === 1 && b < 2) c = P[1]; }
      else if (t === 3 || t === 7) { if (cell > .88 && b === 1 && a < 3) c = P[2]; }
      else { if (cell > .7 && a + b === 3) c = P[2]; if (cell < .2 && a === b && a < 3) c = P[1]; if (r > .985) c = P[2]; }
      if (t >= 8 && t <= 10) {
        const L = n => LIFT[B[k + n]] < LIFT[t];
        if (L(bw) || L(bw * 2) || L(bw * 3) || L(bw * 4)) c = CLIFF[h2(X >> 1, 0, 3) > .6 ? 2 : h2(X, Y >> 2, 4) > .7 ? 1 : 0];
        else if (L(bw * 5)) c = P[1];
        if (L(-bw) || L(-1)) c = P[1]; if (L(1)) c = P[2];
      } else {
        if (LIFT[B[k - bw]] || LIFT[B[k - bw * 2]]) c = t === 5 || t === 6 || t === 4 ? SHADE : P[2];
        else if (t === 6 && B[k + bw] < 6 && B[k + bw] > 2) c = P[2];
      }
    }
    px[y * w + x] = c;
  }
  lg.putImageData(im, x0, y0);
}
function paintBorders() {
  bg.clearRect(0, 0, PW, PH);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, o = own[i]; if (!o) continue; const v = vils.get(o); if (!v) continue;
    bg.fillStyle = POVO(v.r).col; const X = x * T, Y = y * T;
    for (let d = 0; d < T; d += 4) { if (own[i - W] !== o) bg.fillRect(X + d, Y, 2, 1); if (own[i + W] !== o) bg.fillRect(X + d, Y + 7, 2, 1); if (own[i - 1] !== o) bg.fillRect(X, Y + d, 1, 2); if (own[i + 1] !== o) bg.fillRect(X + 7, Y + d, 1, 2); }
  }
  terrDirty = false;
}
const clouds = Array.from({ length: 7 }, (_, i) => ({ x: i * 210, y: h2(i, 1, 2) * SH * T, w: 60 + h2(i, 2, 2) * 50 }));
function clampCam() {
  const room = under === 2 && roomOf(meUnit());
  if (room) { // a sala fica no meio da tela; só acompanha o herói se não couber
    const meio = (v, ini, tam, tela) => tela >= tam ? ini + tam / 2 : Math.max(ini + tela / 2, Math.min(ini + tam - tela / 2, v));
    cam.x = meio(cam.x, roomX(room.slot) * T, ROOM_W * T, cv.width / cam.s); cam.y = meio(cam.y, ROOM_Y * T, ROOM_H * T, cv.height / cam.s); return;
  }
  const w = cv.width / cam.s / 2, h = cv.height / cam.s / 2, L = layer(), Lx = L.x || 0, Lw = L.w || PW; cam.x = w * 2 >= Lw ? Lx + Lw / 2 : Math.max(Lx + w - 30, Math.min(Lx + Lw - w + Math.max(30, cam.padx || 0), cam.x)); cam.y = h * 2 >= L.h ? L.y + L.h / 2 : Math.max(L.y + h - 60, Math.min(L.y + L.h - h + Math.max(90, cam.pad || 0), cam.y)); }
const view = () => { const s = cam.s; return { ox: Math.round(cv.width / 2 - cam.x * s), oy: Math.round(cv.height / 2 - cam.y * s), s }; };
function toWorld(px, py) { const v = view(); return [(px * dpr - v.ox) / v.s / T, (py * dpr - v.oy) / v.s / T]; } // px, py já no referencial da tela do jogo
// estrada de terra batida: faz parte do solo (pinta o próprio tile, sem grama); cada pedaço se liga aos vizinhos
const ESTRADA = {};
function estradaTile(mask, v) { // mask: 1 norte, 2 leste, 4 sul, 8 oeste; cache de 16 formas x 2 variações
  const key = mask * 2 + v; if (ESTRADA[key]) return ESTRADA[key];
  const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d');
  const m0 = 2, m1 = 5, cor = (px, py) => { const j = h2(px, py, 80 + v) < .18 ? 1 : 0, a = m0 - j, b = m1 + j;
    return (mask & 1 || py >= a) && (mask & 4 || py <= b) && (mask & 8 || px >= a) && (mask & 2 || px <= b); };
  for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) {
    if (!cor(px, py)) continue; const n = h2(px, py, 82 + v), borda = !cor(px - 1, py) || !cor(px + 1, py) || !cor(px, py - 1) || !cor(px, py + 1);
    g.fillStyle = borda ? '#8a6a40' : n < .12 ? '#9c7a48' : n > .9 ? '#d0aa74' : n > .85 ? '#a9a39a' : '#b8925c'; g.fillRect(px, py, 1, 1);
  }
  return ESTRADA[key] = c;
}
function drawRoad(x, y) {
  const joins = o => o === OB.ROAD || o === OB.HOUSE || o === OB.CAMP || o >= OB.HOSPITAL && o <= OB.WELL, liga = (a, b) => inside(a, b) && joins(obj[b * W + a]);
  const mask = (liga(x, y - 1) ? 1 : 0) | (liga(x + 1, y) ? 2 : 0) | (liga(x, y + 1) ? 4 : 0) | (liga(x - 1, y) ? 8 : 0);
  cx.drawImage(estradaTile(mask, h2(x, y, 81) < .5 ? 0 : 1), x * T, y * T);
}
function objSprite(o, i) {
  if (o === OB.HOUSE && typeof criaCasaSprite === 'function') { const s = criaCasaSprite(i); if (s) return s; }
  const vr = (vils.get(own[i]) || {}).r, vk = vr < 4 ? vr : 0; if (o === OB.HOSPITAL) return od[i] >= 4 ? S.vb.torre[od[i] - 4 & 3] : S.vb.hospital[vk]; if (o === OB.BARN) return S.vb.barn[vk]; if (o === OB.SMITHY) return S.vb.smithy[vk]; if (o === OB.WELL) return S.vb.well[vk];
  if (o === OB.ORE) return S.ore[od[i] & 3];
  const k = od[i]; switch (o) {
    case OB.OAK: return S.oak[k % 3]; case OB.PINE: return S.pine[ter[i] === 7 ? 1 : 0]; case OB.PALM: return S.palm; case OB.CACTUS: return S.cactus;
    case OB.BUSH: return S.bush[k ? 1 : 0]; case OB.ROCK: return S.rock; case OB.FLOWER: return S.flower[k % 3]; case OB.FARM: return S.farms[povoRoca(i)][Math.min(3, k / 67 | 0)];
    case OB.TOMB: return S.tomb[k % 2]; case OB.DARKTREE: return S.dark[k % 2]; case OB.REED: return S.reed; case OB.CRYSTAL: return S.crystal[k % 2]; case OB.HOUSE: return S.build[(k & 7) % 4][Math.min(3, k >> 3)]; case OB.CAMP: { const v = vils.get(own[i]); if (!v) return S.camp; if (G.central && G.central.v === v.id) return S.castle[0]; if (v.r === FREE) return S.square; const q = G.realms[v.r]; return q.cap === v.id ? S.castle[v.r] : q.lvl ? S.square : S.camp; } default: return S.ruin;
  }
}
// muralha redonda, um portão em cada lado, material de cada povo; caída, vira entulho
const MURO_MAT = [ // humanos pedra, elfos mármore vivo, anões rocha escura, orcs madeira
  { c: '#aaa3bd', l: '#e8e4f2', s: '#77718a', alt: 7 }, { c: '#dcead0', l: '#ffffff', s: '#57b07a', alt: 8 },
  { c: '#6e5f58', l: '#9a887c', s: '#d9782b', alt: 6 }, { c: '#8a5a30', l: '#c99a62', s: '#4f3020', alt: 8 }], muroAneis = {};
function anelMuro(R) {
  if (muroAneis[R]) return muroAneis[R]; const linhas = {}, raio = R * T, n = Math.round(6.283 * raio / 2.5);
  for (let k = 0; k < n; k++) {
    const a = k / n * 6.283, x = Math.round(Math.cos(a) * raio), y = Math.round(Math.sin(a) * raio); if (Math.abs(x) <= 10 || Math.abs(y) <= 10) continue;
    const l = Math.floor((y + 4) / T), torre = Math.abs(x) <= 14 || Math.abs(y) <= 14 || Math.abs(Math.abs(x) - Math.abs(y)) < 3;
    (linhas[l] || (linhas[l] = [])).push([x, y, k, torre]);
  }
  for (const l in linhas) linhas[l].sort((a, b) => a[1] - b[1]);
  return muroAneis[R] = linhas;
}
// orcs: quadrada, com estacas tortas e desiguais
function quadroMuro(R) {
  if (muroAneis['q' + R]) return muroAneis['q' + R]; const linhas = {}, raio = R * T, acaso = n => (Math.imul(n + 7, 2654435761) >>> 24) / 256;
  let k = 0;
  for (let lado = 0; lado < 4; lado++) for (let p = -raio; p < raio; p += 4 + (acaso(k) * 4 | 0), k++) {
    if (Math.abs(p) <= 10) continue; const torto = (acaso(k + 99) * 3 | 0) - 1;
    const [x, y] = lado === 0 ? [p, -raio + torto] : lado === 1 ? [raio + torto, p] : lado === 2 ? [-p, raio + torto] : [-raio + torto, -p];
    const l = Math.floor((y + 4) / T); (linhas[l] || (linhas[l] = [])).push([x, y, k, false]);
  }
  for (const l in linhas) linhas[l].sort((a, b) => a[1] - b[1]);
  return muroAneis['q' + R] = linhas;
}
// elfos em hexágono, anões em quadrado: estacas seguidas em cada lado
function poliMuro(R, povo) {
  const chave = 'p' + povo + ':' + R; if (muroAneis[chave]) return muroAneis[chave];
  const linhas = {}, r = R * T, h = r * .866, V = povo === 1 ? [[r, 0], [r / 2, h], [-r / 2, h], [-r, 0], [-r / 2, -h], [r / 2, -h]] : [[r, r], [-r, r], [-r, -r], [r, -r]];
  let k = 0;
  V.forEach(([ax, ay], i) => {
    const [bx, by] = V[(i + 1) % V.length], n = Math.round(Math.hypot(bx - ax, by - ay) / 2.5);
    for (let s = 0; s < n; s++, k++) {
      const x = Math.round(ax + (bx - ax) * s / n), y = Math.round(ay + (by - ay) * s / n); if (Math.abs(x) <= 10 || Math.abs(y) <= 10 && povo !== 1) continue;
      if (povo === 1 && Math.abs(y) <= 10 && Math.abs(x) > r - 8) continue; // portões leste e oeste nas pontas
      const l = Math.floor((y + 4) / T), torre = s < 2 || s > n - 2 || Math.abs(x) <= 14 || Math.abs(y) <= 14;
      (linhas[l] || (linhas[l] = [])).push([x, y, k, torre]);
    }
  });
  for (const l in linhas) linhas[l].sort((a, b) => a[1] - b[1]);
  return muroAneis[chave] = linhas;
}
// lavoura com a planta do povo e cerca nas bordas: madeira, sebe florida, pedra ou estacas com ossos
const povoRoca = i => { const r = (vils.get(own[i]) || {}).r; return r < 4 ? r : 0; };
const CERCA = [['#b98a55', '#6b4a2b'], ['#2f9a5a', '#ff9ad5'], ['#a8aec0', '#666c84'], ['#5a3a26', '#fff0d0']];
function drawLavoura(i, x, y) {
  const r = povoRoca(i), px = x * T, py = y * T, [a, b] = CERCA[r];
  cx.drawImage(S.farms[r][Math.min(3, od[i] / 67 | 0)], px, py + 1);
  const fora = j => obj[j] !== OB.FARM && obj[j] !== OB.BARN && obj[j] !== OB.ROAD;
  if (fora(i - W)) { cx.fillStyle = a; cx.fillRect(px, py, T, 1); cx.fillStyle = b; cx.fillRect(px + 1, py - 1, 1, 2); cx.fillRect(px + 5, py - 1, 1, 2); }
  if (fora(i + W)) { cx.fillStyle = a; cx.fillRect(px, py + 7, T, 1); cx.fillStyle = b; cx.fillRect(px + 1, py + 6, 1, 2); cx.fillRect(px + 5, py + 6, 1, 2); }
  cx.fillStyle = b;
  if (fora(i - 1)) { cx.fillRect(px - 1, py + 1, 1, 2); cx.fillRect(px - 1, py + 5, 1, 2); }
  if (fora(i + 1)) { cx.fillRect(px + T, py + 1, 1, 2); cx.fillRect(px + T, py + 5, 1, 2); }
}
const MADEIRA = { c: '#8a5a34', s: '#6b4226', l: '#c89a62' }; // vilas menores: paliçada torta, mesma resistência da pedra
function drawMuro(cx_, cy_, n, vida, y, R, povo, madeira) {
  const pts = (povo === 3 ? quadroMuro(R) : povo === 1 || povo === 2 ? poliMuro(R, povo) : anelMuro(R))[y - cy_]; if (!pts) return; const M = madeira ? MADEIRA : MURO_MAT[povo] || MURO_MAT[0];
  const lista = [];
  for (const [dx, dy, k, torre] of pts) {
    const px = cx_ * T + 4 + dx - 2, base = cy_ * T + 4 + dy + 3; if (!inside(px / T, base / T) || ter[at(px / T, base / T)] <= 2) continue;
    if (vida <= 0 || vida < .5 && k % 5 < 2) { if (k % 2) { cx.fillStyle = OUT; cx.fillRect(px, base - 3, 4, 3); cx.fillStyle = M.c; cx.fillRect(px + 1, base - 2, 2, 2); } continue; }
    lista.push([px, base, k, torre, M.alt + n * 2 + (torre ? 4 : 0)]);
  }
  if (madeira) { // estacas tortas, cada uma um pouco fora da linha
    for (const [px0, base0, k] of lista) {
      const q = k * 13 + cx_ * 7 + cy_ * 3, px = px0 + q % 5 - 2, base = base0 + (q * 3 >> 1) % 3 - 1, h = 4 + n + q % 4, ponta = px + 1 + q % 3 - 1;
      cx.fillStyle = OUT; cx.fillRect(px, base - h, 4, h + 1); cx.fillRect(ponta, base - h - 2, 3, 2);
      cx.fillStyle = q % 3 ? M.c : M.s; cx.fillRect(px + 1, base - h, 2, h); cx.fillStyle = M.l; cx.fillRect(ponta + 1, base - h - 1, 1, 1);
      if (q % 4 === 0) { cx.fillStyle = OUT; cx.fillRect(px, base - (h >> 1), 4, 1); } // amarração
    }
    return;
  }
  if (povo === 3) { // orcs: estacas baixas, cada uma de um tamanho, algumas com a ponta torta
    for (const [px, base, k] of lista) {
      const h = 3 + n + (k * 7 + 3) % 4, ponta = px + 1 + (k * 5 % 3 ? 0 : k % 2 ? 1 : -1);
      cx.fillStyle = OUT; cx.fillRect(px, base - h, 4, h + 1); cx.fillRect(ponta, base - h - 2, 2, 2);
      cx.fillStyle = k % 3 ? M.c : M.s; cx.fillRect(px + 1, base - h, 2, h); cx.fillStyle = M.l; cx.fillRect(ponta, base - h - 1, 1, 2);
    }
    return;
  }
  cx.fillStyle = OUT; for (const [px, base, , , h] of lista) cx.fillRect(px - 1, base - h - 1, 6, h + 2);
  for (const [px, base, k, torre, h] of lista) {
    cx.fillStyle = M.c; cx.fillRect(px, base - h, 4, h);
    cx.fillStyle = M.l;
    if (povo === 1) { cx.fillRect(px, base - h, 4, 2); cx.fillRect(px + 1, base - h - 3, 1, 3); cx.fillStyle = M.s; cx.fillRect(px + (k % 3), base - 3 - k % 5, 2, 2); }
    else if (povo === 2) { cx.fillRect(px, base - h, 4, 2); cx.fillStyle = M.s; cx.fillRect(px, base - h + 3, 4, 1); cx.fillStyle = 'rgba(20,10,30,.4)'; cx.fillRect(px, base - 4, 4, 1); if (k % 3 === 0) cx.fillRect(px, base - 4, 1, 4); }
    else { if (k % 2 === 0) cx.fillRect(px, base - h - 3, 3, 3); cx.fillStyle = M.s; cx.fillRect(px, base - (h >> 1), 4, 1); if (k % 3 === 0) cx.fillRect(px + 2, base - (h >> 1), 1, h >> 1); }
  }
}
const LOAD = [, '#b5763f', '#ff4f6d', '#c9cedb'];
let hover = null, sel = null;
function draw() {
  if (G.hitStop > 0) G.hitStop--; else frame++; if (terrDirty) paintBorders(); if (G.repaint) { paintLand(...G.repaint); G.repaint = null; miniDirty = true; }
  clampCam(); const v = view(), s = v.s; let sx = 0, sy = 0; if (G.shake > 0 && !calm) { G.shake--; sx = (rnd() - .5) * G.shake * s / 3 | 0; sy = (rnd() - .5) * G.shake * s / 3 | 0; }
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.imageSmoothingEnabled = false; cx.fillStyle = under === 6 ? '#8fc8f0' : under === 4 ? '#1f4a34' : under === 5 ? '#4a4450' : under === 3 ? '#14454a' : under ? '#1c1428' : '#236f9f'; cx.fillRect(0, 0, cv.width, cv.height);
  const L = layer();
  cx.setTransform(s, 0, 0, s, v.ox + sx, v.oy + sy); const Lx = L.x || 0, Lw = L.w || PW; cx.drawImage(land, Lx, L.y, Lw, L.h, Lx, L.y, Lw, L.h); cx.globalAlpha = .75; cx.drawImage(bord, Lx, L.y, Lw, L.h, Lx, L.y, Lw, L.h); cx.globalAlpha = 1; // só a camada atual
  const x0 = Math.max(Lx / T, (-v.ox / s / T | 0) - 1), y0 = Math.max(L.y / T, (-v.oy / s / T | 0) - 1), x1 = Math.min((Lx + Lw) / T - 1, ((cv.width - v.ox) / s / T | 0) + 1), y1 = Math.min((L.y + L.h) / T - 1, ((cv.height - v.oy) / s / T | 0) + 2);
  const here = under === 2 && roomOf(meUnit()); if (under === 2) drawHouse(here);
  if (under !== 2 && !under && G.evil) evilCastle(G.evil.x * T + T / 2, G.evil.y * T + T / 2);
  if (under === 6) { // Reino Alto: nuvens em volta das ilhas
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (ter[y * W + x] === TER.ABYSS && h2(x, y, 61) > .9) { const px = x * T + ((frame >> 3) + y * 5) % 16 - 8, py = y * T; cx.fillStyle = 'rgba(196,228,250,.9)'; cx.fillRect(px - 4, py + 3, 20, 5); cx.fillStyle = 'rgba(255,255,255,.92)'; cx.fillRect(px, py, 11, 7); cx.fillRect(px - 5, py + 3, 20, 3); }
  }
  if (!under) for (let y = y0; y <= Math.min(y1, SH - 1); y++) for (let x = x0; x <= x1; x++) { // lava borbulhando
    if (ter[y * W + x] !== TER.CAVE) continue; const f = ((calm ? 0 : frame >> 4) + x * 7 + y * 13) % 11;
    if (f < 3) { cx.fillStyle = f === 1 ? '#fff0a0' : '#ffd23f'; cx.fillRect(x * T + (x * 5 + y) % 5, y * T + (y * 3 + x) % 5, f === 1 ? 3 : 2, f === 1 ? 3 : 2); }
  }
  // brilho da água
  cx.fillStyle = '#c9eef5'; const wt = calm ? 0 : frame >> 4;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (under !== 2 && ter[y * W + x] <= 2 && h2(x, y, wt + (x * 7 + y * 3 >> 3)) > .985) cx.fillRect(x * T + 2, y * T + 4, 4, 1);
  const rows = Array.from({ length: H }, () => []); for (const u of units) if ((under !== 2 || here && roomOf(u) === here) && !u.lie && !emCasa(u) && u.x >= x0 - 1 && u.x <= x1 + 2 && u.y >= y0 - 1 && u.y <= y1 + 1) rows[u.y | 0].push(u);
  if (here) for (const u of genteDe(here)) (rows[u.y | 0] || []).push(u);
  if (!under) for (const v of vils.values()) { const b = barcoDe(v); if (b >= 0) { const s = barcoSprite(v.r < 4 ? v.r : 0); cx.drawImage(s, X(b) * T - (s.width >> 1) + 4, Y(b) * T - 7 + ((frame >> 4) + v.id & 1)); } }
  const stalls = new Map(); for (const v of under ? [] : vils.values()) { for (const [i, s] of [[shopSpot(v), S.shop], [tavernSpot(v), S.tavern]]) if (i >= 0) { const y = Y(i); (stalls.get(y) || stalls.set(y, []).get(y)).push([X(i), i, s]); } }
  if (!under && G.mer && G.mer.i !== undefined) { const i = G.mer.i, y = Y(i); (stalls.get(y) || stalls.set(y, []).get(y)).push([X(i), i, S.merc]); }
  if (under !== 2) for (const c of G.corpos || []) if (c.x >= x0 - 1 && c.x <= x1 + 2 && rows[c.y | 0]) rows[c.y | 0].push({ corpo: c, x: c.x, y: c.y });
  if (under !== 2) for (const r of G.restos || []) if (r.x >= x0 - 1 && r.x <= x1 + 2 && rows[r.y | 0]) rows[r.y | 0].push({ resto: r, x: r.x, y: r.y | 0 });
  if ((!under || under === 5) && typeof fixosNoMapa === 'function') for (const u of fixosNoMapa()) if (u.x >= x0 - 1 && u.x <= x1 + 2) (rows[u.y | 0] || []).push(u);
  const muros = under ? [] : [...vils.values()].filter(v => muroDe(v)).map(v => [v, muroDe(v), muroVida(v) / muroMax(v), muroR(v), v.r < 4 ? v.r : 0, !cidade(v)]);
  const castelos_ = under ? [] : [...vils.values()].filter(cidade);
  const props = new Map(); if (!under) for (const v of vils.values()) if (v.roca && obj[v.roca] === OB.BARN) props.set(v.roca + 2, v.r < 4 ? v.r : 0);
  if (!under && typeof drawChaoCidade === 'function') drawChaoCidade();
  for (let y = y0; y <= y1; y++) {
    if (under === 2) { if (rows[y]) { rows[y].sort((a, b) => a.y - b.y); for (const u of rows[y]) drawUnit(u); } continue; }
    for (let x = x0; x <= x1; x++) { const o = obj[y * W + x]; if (o === OB.FARM) drawLavoura(y * W + x, x, y); else if (o === OB.ROAD) { if (under || typeof naFeira !== 'function' || !naFeira(x, y)) drawRoad(x, y); } else if (!o) natChao(y * W + x, x, y); if (props.has(y * W + x) && (!o || o === OB.FARM)) { const p = S.rocaProp[props.get(y * W + x)]; cx.drawImage(p, x * T, y * T + 8 - p.height); } }
    for (let x = x0; x <= x1; x++) {
      const i = y * W + x, o = obj[i]; if (o === OB.ROAD) continue;
      if (o === OB.DECO) { drawDeco(i, x, y); continue; } if (o === OB.PORTAL) { drawPorta(i, x, y); continue; } if (o === OB.CAMP && castelos_.some(v => own[i] === v.id && Math.abs(x - v.x) < 2 && Math.abs(y - v.y) < 2)) continue; if (o === OB.CHEST) cx.drawImage(S.chest, x * T, y * T); else if (o === OB.TORCH) cx.drawImage(S.torch[(frame + x >> 3) % 2], x * T, y * T - 3); else if (o === OB.STAIRS) cx.drawImage(S.stairs, x * T - 4, y * T - 7); else if (o === OB.EXIT) cx.drawImage(S.exit, x * T - 2, y * T - 6); else if (o === OB.WEB || o === OB.BONES) cx.drawImage(o === OB.WEB ? S.web : S.bones, x * T, y * T); else if (o && o !== OB.FARM) {
        const sp = natArvore(o, i, x, y) || objSprite(o, i), wob = o < 9 ? (h2(x, y, 3) * 5 | 0) - 2 : 0, px = x * T + 4 - (sp.width >> 1) + wob, py = y * T + 8 - sp.height + (o < 9 ? h2(x, y, 4) * 3 | 0 : 0);
        if (o !== OB.FLOWER) { cx.fillStyle = 'rgba(30,20,60,.22)'; cx.fillRect(px + 1, py + sp.height - 2, sp.width, 2); }
        cx.drawImage(sp, px, py); if (sp === S.camp) cx.drawImage(S.fire[(frame >> 3) % 2], x * T, y * T - 3);
      }
      if (fire[i]) { cx.drawImage(S.fire[(frame + x * 5 >> 3) % 2], x * T, y * T); const fu = (frame * .6 + x * 13 + y * 7) % 28; cx.fillStyle = `rgba(70,66,80,${(.45 - fu / 70).toFixed(2)})`; cx.fillRect(x * T + 5 + (fu / 9 | 0), y * T - (fu / 2 | 0), 3, 2); } // fumaça de cada chama
    }
    for (const [v, n, vida, R, povo, madeira] of muros) drawMuro(v.x | 0, v.y | 0, n, vida, y, R, povo, madeira);
    for (const v of castelos_) if (y === Math.min(v.y | 0, y1)) { const c = casteloCidade(v.r < 4 ? v.r : 0), px = (v.x | 0) * T + 4 - (c.width >> 1), py = (v.y | 0) * T + 8 - c.height; cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(px + 2, py + c.height - 3, c.width, 4); cx.drawImage(c, px, py); }
    if (!under && typeof drawFe === 'function') drawFe(y, x0, x1, y1);
    if (!under && typeof drawTorre === 'function') drawTorre(y, x0, x1, y1);
    if (!under && typeof drawPredios === 'function') drawPredios(y, x0, x1, y1);
    if (!under && typeof drawObras === 'function') drawObras(y, x0, x1);
    for (const [x, i, s] of stalls.get(y) || []) cx.drawImage(s, x * T - 4, y * T - 4);
    rows[y].sort((a, b) => a.y - b.y); for (const u of rows[y]) { drawUnit(u); if (!u.corpo && temEf(u, 'queim')) cx.drawImage(S.fire[(frame >> 3) % 2], u.x * T - 4 | 0, u.y * T - 8 | 0); }
  }
  if (!under) { vidaCenario(x0, y0, x1, y1); clima(); }
  if (!calm && !under) { cx.fillStyle = 'rgba(22,30,70,.11)'; for (const c of clouds) { c.x += .06; if (c.x > PW + 80) c.x = -140; for (let k = 0; k < 5; k++) cx.fillRect(Math.round(c.x + [14, 6, 0, 8, 22][k]), Math.round(c.y + k * 7), Math.round(c.w - [34, 12, 0, 10, 40][k]), 7); } }
  for (const f of fx) drawFx(f, s);
  if (!under) for (const M of G.marcos || []) { cx.font = '6px sans-serif'; cx.textAlign = 'center'; const x = M.x * T, y = M.y * T - 22; cx.fillStyle = OUT; cx.fillText(M.n, x + 1, y + 1); cx.fillStyle = M.v ? '#cbb8e8' : '#ffe98a'; cx.fillText(M.n, x, y); }
  const goal = G.saga && SAGA.chapters[G.saga.ch]; if (goal) { const x = goal[1] * T + T / 2, y = goal[2] * T + T / 2; cx.fillStyle = 'rgba(255,207,90,.35)'; cx.fillRect(x - 3, y - 70, 6, 70); cx.fillStyle = '#ffcf5a'; cx.fillRect(x - 3, y - 80 + (frame >> 3) % 3, 6, 6); }
  for (const h of haz) { const x = h.x * T, y = h.y * T; if (h.k === 'p') cx.drawImage(S.portal[(frame >> 3) % 2], x - 7 | 0, y - 9 | 0); else if (h.k === 't') for (let n = 0; n < 9; n++) { cx.fillStyle = n % 2 ? 'rgba(230,240,250,.8)' : 'rgba(150,165,190,.8)'; const w = 5 + n * 2.6, o = Math.sin(frame / 5 + n * .7) * (2 + n * .4); cx.fillRect(x - w / 2 + o | 0, y - n * 4 | 0, w | 0, 3); } }
  if (under === 1 && mode === 'aventura') { const u = meUnit(); if (u) { const x = u.x * T, y = u.y * T, g = cx.createRadialGradient(x, y, 34, x, y, 120); g.addColorStop(0, 'rgba(12,6,22,0)'); g.addColorStop(1, 'rgba(12,6,22,.9)'); cx.fillStyle = g; cx.fillRect(x - 900, y - 900, 1800, 1800); } }
  if (joy) { cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = 'rgba(255,245,228,.25)'; cx.fillRect(joy.x - 40, joy.y - 40, 80, 80); cx.fillStyle = 'rgba(255,245,228,.8)'; cx.fillRect(joy.x + joy.a * 28 - 14, joy.y + joy.b * 28 - 14, 28, 28); cx.setTransform(s, 0, 0, s, v.ox + sx, v.oy + sy); }
  if (mode === 'criar' && hover && tool.r !== undefined) { const r = tool.one ? .5 : brush - .5; cx.strokeStyle = '#fff5e4'; cx.lineWidth = 1; const a = Math.floor(hover[0]), b = Math.floor(hover[1]); cx.strokeRect((a + .5 - r) * T - .5, (b + .5 - r) * T - .5, r * 2 * T + 1, r * 2 * T + 1); }
  if (sel && sel.u && sel.u.hp > 0) {
    const u = sel.u;
    if (!u.cri) { cx.strokeStyle = '#ffffff'; cx.lineWidth = 1; cx.strokeRect(Math.round(u.x * T) - 6.5, Math.round(u.y * T) - 11.5, 13, 14); }
  }
  if (mode === 'deus' && tool.id === 'marchar' && pincelMarcha.r < 99 && !pincelMarcha.um) { // o círculo da marcha e os monstros que ele pega
    const P = pincelMarcha, c = P.de ? [P.de[0] + .5, P.de[1] + .5] : hover || toWorld(VW / 2, VH / 2);
    cx.strokeStyle = '#e08bff'; cx.fillStyle = 'rgba(192,77,255,.16)'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(c[0] * T, c[1] * T, P.r * T, 0, 7); cx.fill(); cx.stroke();
    for (const u of units) if (u.mal && !u.wb && !u.escolta && !u.totem && dist(u.x, u.y, c[0], c[1]) <= P.r) cx.strokeRect(u.x * T - 6, u.y * T - 11, 12, 13);
  }
  // acampamentos (com os renascimentos que restam), descorrupção em andamento e espíritos
  const andar = y => y >= MY ? under : y >= UY ? 1 : y >= SH ? 2 : 0;
  if (!under) { for (const v of vils.values()) { if (v.cat > 0 && v.forte > G.t && dominioRei() >= CATA_DOMINIO) drawCata(...cataPos(v), 0); if (v.bx && v.forte > G.t) drawBalaoGuerra(v); } if (G.evil && G.evil.cat) drawCata(G.evil.cat.x, G.evil.cat.y, 1); }
  for (const c of G.camps || []) { if (andar(c.y) !== under) continue; const x = Math.round(c.x * T), y = Math.round(c.y * T) + 3; drawBarraca(c, x, y); cx.font = '7px monospace'; cx.textAlign = 'center'; cx.fillStyle = OUT; cx.fillText(`${c.n}/${CAMP_USES}`, x + 1, y - 25); cx.fillStyle = '#fff'; cx.fillText(`${c.n}/${CAMP_USES}`, x, y - 26); cx.textAlign = 'left'; }
  for (const u of units) if (u.puri && andar(u.y) === under) { const x = Math.round(u.x * T), y = Math.round(u.y * T) - 18, k = Math.max(0, Math.min(1, 1 - (u.puri.t - G.t) / PURI_T)); cx.fillStyle = OUT; cx.fillRect(x - 10, y, 20, 4); cx.fillStyle = '#ffe98a'; cx.fillRect(x - 9, y + 1, 18 * k, 2); }
  for (const q of net.guest ? [net.p] : PL.values()) if (q && q.dead === 2 && q.sp && andar(q.sp.y) === under) { const f = S.unit[q.race || 0][0], x = Math.round(q.sp.x * T), y = Math.round(q.sp.y * T) - (frame >> 4) % 2; cx.globalAlpha = .55; cx.drawImage(f, x - (f.width >> 1), y - f.height + 1); cx.globalAlpha = 1; }
  for (const u of units) if (u.bencao > G.t) { cx.fillStyle = '#ff4a5e'; const x = u.x * T | 0, y = (u.y * T | 0) - 15 - (frame >> 3) % 2; cx.fillRect(x - 1, y - 2, 2, 6); cx.fillRect(x - 3, y, 6, 2); }
  if (typeof drawVilaPrevia === 'function') drawVilaPrevia();
  drawTarget(); drawSeta(); drawSetasGrupo(); if (typeof setaMissao === 'function') setaMissao(); if (typeof setaTesouro === 'function') setaTesouro();
  nightTint(); if (!under) luzCasas(x0, y0, x1, y1); labels(v); bubbles(v);
}
const JOB_HAT = j => ({ campones: 'straw', mago: 'hat', soldado: 'soldier', mineiro: 'miner', artesao: 'cap', cacador: 'straw' })[j];
// quadros do povo com a roupa de campo do ofício (uma vez por povo e ofício)
const JOB_FRAMES = {};
function jobFrames(k, job) {
  const key = k + job; if (JOB_FRAMES[key]) return JOB_FRAMES[key];
  return JOB_FRAMES[key] = S.unit[k].map(c => { const e = document.createElement('canvas'); e.width = c.width; e.height = c.height; const g = e.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .45; g.fillStyle = JOB_COL[job]; g.fillRect(0, 0, e.width, e.height); return e; });
}
let casteloImg = null;
function casteloSprite() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 116; const g = c.getContext('2d');
  const b = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const pedra = (x, y, w, h, base, luz) => { // bloco com contorno, tijolos e um lado iluminado
    b(OUT, x - 1, y - 1, w + 2, h + 2); b(base, x, y, w, h);
    for (let r = 0; r * 6 < h; r++) { const yy = y + r * 6; if (r * 6 + 5 < h) b('#1f1630', x, yy + 5, w, 1); for (let a = (r % 2 ? 4 : 9); a < w; a += 10) b('#1f1630', x + a, yy, 1, Math.min(5, h - r * 6)); }
    b(luz, x, y, 2, h); b('#1a1228', x + w - 2, y, 2, h);
  };
  const ameias = (x, y, w, col) => { for (let a = 0; a + 5 <= w; a += 9) { b(OUT, x + a - 1, y - 7, 7, 8); b(col, x + a, y - 6, 5, 7); } };
  const telhado = (cx0, y, meia, alt) => { for (let r = 0; r < alt; r++) { const m = Math.round(meia * (r + 1) / alt); b(OUT, cx0 - m - 1, y - alt + r, m * 2 + 2, 1); b(r % 4 === 3 ? '#5e1d49' : '#8a2f6b', cx0 - m, y - alt + r, m * 2, 1); b('#b8468f', cx0 - m, y - alt + r, Math.min(2, m), 1); } b(OUT, cx0 - 1, y - alt - 8, 2, 8); b('#c04dff', cx0 + 1, y - alt - 8, 7, 4); };
  const janela = (x, y) => { b(OUT, x - 1, y - 1, 7, 11); b('#c04dff', x, y + 1, 5, 8); b('#c04dff', x + 1, y, 3, 1); b('#f0c4ff', x + 1, y + 2, 2, 3); b(OUT, x + 2, y, 1, 9); };
  pedra(22, 58, 84, 56, '#2f2344', '#4a3868'); ameias(22, 58, 84, '#3b2d54'); // muralha
  pedra(44, 32, 40, 30, '#3b2d54', '#57437c'); ameias(44, 32, 40, '#3b2d54'); telhado(64, 26, 17, 17); janela(51, 41); janela(72, 41); // torre do meio
  for (const x of [4, 104]) { pedra(x, 44, 20, 70, '#3b2d54', '#57437c'); b(OUT, x - 3, 40, 26, 8); b('#4a3868', x - 2, 41, 24, 6); ameias(x - 2, 41, 24, '#4a3868'); telhado(x + 10, 34, 12, 24); janela(x + 8, 56); janela(x + 8, 82); }
  b(OUT, 49, 78, 30, 36); b(OUT, 53, 74, 22, 4); b('#140d20', 51, 80, 26, 34); b('#140d20', 55, 76, 18, 4); // portão em arco
  for (let x = 54; x < 76; x += 5) b('#6b5a70', x, 80, 1, 30); for (let y = 86; y < 110; y += 7) b('#6b5a70', 52, y, 24, 1);
  b(OUT, 58, 63, 12, 12); b('#e8e2d0', 59, 64, 10, 7); b('#e8e2d0', 61, 71, 6, 3); b('#e8404f', 61, 67, 2, 2); b('#e8404f', 65, 67, 2, 2); b(OUT, 62, 72, 1, 2); b(OUT, 65, 72, 1, 2); // caveira
  for (const x of [30, 90]) { b(OUT, x - 1, 66, 10, 24); b('#8a2f6b', x, 67, 8, 18); b('#8a2f6b', x, 85, 3, 4); b('#8a2f6b', x + 5, 85, 3, 4); b('#ffd23f', x + 2, 72, 4, 4); b('#ffd23f', x + 3, 76, 2, 3); } // estandartes
  b(OUT, 46, 113, 36, 3); b('#57437c', 47, 113, 34, 2); // degrau
  return c;
}
function evilCastle(x, y) { // castelo atrás do rei do mal
  const x0 = Math.round(x) - 64, y0 = Math.round(y) - 112;
  cx.drawImage(casteloImg || (casteloImg = casteloSprite()), x0, y0);
  for (const a of [45, 80]) { const f = (frame >> 3) + a & 1; cx.fillStyle = '#4a2f22'; cx.fillRect(x0 + a, y0 + 92, 3, 7); cx.fillStyle = '#c04dff'; cx.fillRect(x0 + a, y0 + 86 + f, 3, 6 - f); cx.fillStyle = '#f0c4ff'; cx.fillRect(x0 + a + 1, y0 + 89, 1, 3); } // tochas
}
// um barco para cada povo: humanos (vela branca), elfos (longo, vela de folha), anões (curto e reforçado), orcs (grande, espinhos e vela rasgada)
const BARCOS = [
  [['......n......', '......nww....', '......nwwww..', '......nwwwww.', '......nwwww..', '......n......', 'bbbbbbbbbbbbb', '.bBBBBBBBBBb.', '..bbbbbbbbb..'], { n: '#6b4a2f', w: '#f3ead7', b: '#8a5a3a', B: '#5e3b26' }],
  [['.......n.......', '......gnG......', '.....ggnGG.....', '....gggnGGG....', '.....ggnGG.....', 'y......n......y', 'yy............y', '.yyyyyyyyyyyyy.', '...YYYYYYYYY...'], { n: '#8a6b3f', g: '#8fd14f', G: '#4f9a3c', y: '#e3c27a', Y: '#a8844a' }],
  [['....n......', '....noooo..', '....noooo..', '....n......', 'kk..n....kk', 'kbbbbbbbbbk', 'kBkBBkBBkBk', 'kbbbbbbbbbk', '.kkkkkkkkk.'], { n: '#4a3a30', o: '#e08a35', k: '#8b93a0', b: '#7a4f33', B: '#56341f' }],
  [['.......n.......', '.....rrnrrrr...', '.....rrnrkrrr..', '.....rrnrrrr...', '.....r.n.r.r...', 'w......n......w', 'wdddddddddddddw', '.dDwDDwDDwDDDd.', '..ddddddddddd..'], { n: '#3b2a22', r: '#b32f2f', k: '#2a1414', w: '#e8e2d0', d: '#4a3328', D: '#2e1f19' }]
];
const barcoImgs = [], barcoSprite = k => barcoImgs[k] || (barcoImgs[k] = spr(...BARCOS[k]));
// humanos: ouro e rubi; elfos: fina, de prata e folhas; anões: larga e pesada; orcs: de ossos
const COROAS = [
  [['y..y..y', 'yy.y.yy', 'yyyyyyy', 'yryryry'], { y: '#ffd23f', r: '#e8402a' }],
  [['...g...', 'g..w..g', '.g.w.g.', 'wwgwgww'], { w: '#dfeee8', g: '#5fc24a' }],
  [['y.yyy.y', 'yyyyyyyyy', 'ybyybyyby', 'ooooooooo'], { y: '#e0a526', o: '#9a6a1e', b: '#4fb0ff' }],
  [['w.....w', 'ww.w.ww', '.w.w.w.', 'kkkrkkk'], { w: '#e8e2d0', k: '#3b2a22', r: '#b32f2f' }]
];
const coroas = [], coroa = r => coroas[r] || (coroas[r] = spr(...COROAS[r < 4 ? r : 0]));
// pegadas molhadas: quem sai da água e pisa no chão deixa marcas que secam em poucos segundos
const PEG = [];
function molhado(u) {
  if (u.k > 3 || calm || u.corpo) return;
  const t = terAt(u.x | 0, u.y | 0);
  if (t === undefined) return;
  if (t < 3) { u.agua = frame; return; }
  if (u.moving && u.agua !== undefined && frame - u.agua < 420 && frame % 7 === 0) { PEG.push({ x: u.x, y: u.y, f: frame, d: u.dir }); if (PEG.length > 160) PEG.shift(); }
}
function pegadasDesenha() {
  for (let k = PEG.length - 1; k >= 0; k--) {
    const p = PEG[k], idade = frame - p.f; if (idade > 360) { PEG.splice(k, 1); continue; }
    const a = (.85 * (1 - idade / 360)).toFixed(2), px = p.x * T + (p.d === 2 ? 2 : -2) | 0, py = p.y * T + 6 | 0;
    cx.fillStyle = `rgba(30,60,110,${a})`; cx.fillRect(px, py, 2, 2); cx.fillRect(px + 2, py + 3, 2, 2);
  }
}
// poças nas trilhas e no chão firme enquanto chove
function pocas(x0, y0, x1, y1) {
  if (!chovendo()) return;
  let n = 0;
  for (let k = 0; k < 400 && n < 14; k++) {
    const tx = x0 + h2(k, 11, 37) * (x1 - x0) | 0, ty = y0 + h2(k, 12, 41) * (y1 - y0) | 0, t = terAt(tx, ty);
    if (t !== 4 && t !== 5 && t !== 6) continue;
    n++; const px = tx * T, py = ty * T + 6;
    cx.fillStyle = 'rgba(96,140,196,.75)'; cx.fillRect(px + 1, py, 14, 5); cx.fillRect(px + 3, py - 1, 10, 1); cx.fillRect(px + 3, py + 5, 10, 1);
    cx.fillStyle = 'rgba(200,225,250,.8)'; cx.fillRect(px + 3, py + 1, 5, 1);
    if ((frame + k * 11) % 50 < 8) { cx.fillStyle = 'rgba(240,250,255,.95)'; cx.fillRect(px + 7 + k % 4, py + 2, 3, 1); }
  }
}
// patinhos nadando nos rios (do tamanho das galinhas) com filhotes, e pintinhos perto das vilas
function patosEFilhotes(x0, y0, x1, y1) {
  if (escuro() > .5) return;
  for (let k = 0; k < 24; k++) {
    const tx = x0 + h2(k, 13, 43) * (x1 - x0) | 0, ty = y0 + h2(k, 14, 47) * (y1 - y0) | 0;
    if (terAt(tx, ty) !== 2) continue;
    const px = tx * T + 3, py = ty * T + 9 + ((frame >> 5) + k & 1);
    cx.fillStyle = '#f4f1e8'; cx.fillRect(px, py, 5, 2); cx.fillRect(px + 4, py - 2, 2, 2);
    cx.fillStyle = '#2f9a5a'; cx.fillRect(px + 4, py - 3, 2, 1); cx.fillStyle = '#ffb02e'; cx.fillRect(px + 6, py - 1, 1, 1);
    if (k % 3 === 0) { const fx = px - 4 - ((frame >> 4) % 3); cx.fillStyle = '#ffe066'; cx.fillRect(fx, py + 1, 2, 2); cx.fillRect(fx - 3, py + 2, 2, 2); }
  }
}
// crianças brincando de bola e um cachorro perto de cada vila (de dia)
// crianças de verdade (os mesmos desenhos pequenos dos NPCs de cada raça) brincando perto das vilas, de dia.
// Cada raça tem 3 brincadeiras com interação: bola (passam e voltam), pega-pega (uma persegue a outra) e ciranda (de mãos dadas).
// A brincadeira troca a cada 10 s, e cada vila começa numa diferente.
const BRINCA = [['Bola na praça', 'Pega-pega', 'Ciranda'], ['Bola de flor', 'Pique entre as árvores', 'Roda das folhas'], ['Pedrinhas', 'Pique na mina', 'Roda de pedra'], ['Bola de couro', 'Pega-pega com grito', 'Roda de guerra']];
const lutaPerto = v => v.alarme > G.t || units.some(w => w.hit && G.t - w.hit < 100 && dist(w.x, w.y, v.x, v.y) < 11);
function criancasECaes(x0, y0, x1, y1) {
  if (escuro() > .5) return;
  for (const v of vils.values()) {
    if (v.x < x0 || v.x > x1 || v.y < y0 || v.y > y1) continue;
    if (lutaPerto(v) || mortoPerto(v.x + .5, v.y + 1, 5)) continue; // com luta ou morto por perto as crianças somem
    const r = v.r < 4 ? v.r : 0, frames = S.unit[r], cx0 = v.x * T + 10, cy0 = v.y * T + 16, jogo = (frame / 600 + v.id | 0) % 3, s = v.id % 7;
    const kid = (px, py, dx, hop) => { const f = frames[(dx < 0 ? 2 : 0) + ((frame >> 4) & 1)], w = Math.round(f.width * .7), h = Math.round(f.height * .7); cx.drawImage(f, (px | 0) - (w >> 1), (py | 0) - h - hop, w, h); };
    const ball = (px, py) => { cx.fillStyle = '#ffd23f'; cx.fillRect(px | 0, py | 0, 2, 2); };
    if (jogo === 0) { // bola: uma joga para a outra, que pega e joga de volta
      const t = (frame / 25 + s) % 2, toB = t < 1, p = toB ? t : 2 - t, ax = cx0 - 9, bx = cx0 + 9, hop = (Math.sin(frame / 12) > .6) ? 2 : 0;
      kid(ax, cy0, toB ? 1 : -1, toB ? hop : 0); kid(bx, cy0, toB ? -1 : 1, toB ? 0 : hop);
      ball(ax + (bx - ax) * p, cy0 - 4 - Math.sin(p * Math.PI) * 5);
    } else if (jogo === 1) { // pega-pega: uma persegue a outra em volta
      const a = frame / 22 + s, bx = cx0 + Math.cos(a) * 10, by = cy0 + Math.sin(a) * 4, ax = cx0 + Math.cos(a - .6) * 10, ay = cy0 + Math.sin(a - .6) * 4;
      kid(ax, ay, bx - ax, 0); kid(bx, by, bx - ax, Math.abs(Math.sin(frame / 10)) * 2 | 0);
    } else { // ciranda: três de mãos dadas girando
      const a = frame / 30 + s, pts = [0, 1, 2].map(k => [cx0 + Math.cos(a + k * 2.09) * 8, cy0 + Math.sin(a + k * 2.09) * 4]);
      cx.fillStyle = '#c9a15a'; for (let k = 0; k < 3; k++) { const [x1_, y1_] = pts[k], [x2_, y2_] = pts[(k + 1) % 3]; cx.fillRect(Math.min(x1_, x2_) | 0, (y1_ + y2_) / 2 | 0, Math.abs(x2_ - x1_) | 0 || 1, 1); }
      for (const [px, py] of pts) kid(px, py, cx0 - px, 0);
    }
  }
}
// bardo: chapéu com pena na cor do povo, alaúde e notas subindo, para ser achado de longe
function drawBardo(u, x, y, h) {
  const top = y - h + 2, cor = RACES[u.k].col, P = (c, a, b, w, t) => { cx.fillStyle = c; cx.fillRect(x + a, b, w, t); };
  P(OUT, -5, top - 1, 10, 3); P(cor, -4, top, 8, 1); P(OUT, -3, top - 4, 6, 4); P(cor, -2, top - 3, 4, 3); P('#fff5d6', 2, top - 6, 1, 3); P('#ff4f6d', 3, top - 7, 2, 2);
  P(OUT, -5, y - 6, 5, 7); P(OUT, -6, y - 5, 7, 5); P('#d08f4a', -4, y - 5, 3, 5); P('#d08f4a', -5, y - 4, 5, 3); P('#5a3222', -3, y - 4, 2, 2); P('#6b4a2b', 1, y - 7, 2, 2); P('#6b4a2b', 3, y - 9, 2, 2);
  for (let n = 0; n < 2; n++) { const q = ((frame + u.id * 17) / 90 + n / 2) % 1, a = (n ? -9 : 6) + Math.round(Math.sin(q * 6) * 2), b = top - 4 - Math.round(q * 12);
    cx.globalAlpha = 1 - q * .7; P(OUT, a - 1, b - 1, 5, 7); P('#ffe14a', a, b + 3, 2, 2); P('#ffe14a', a + 1, b, 1, 3); P('#ffe14a', a + 2, b, 1, 2); cx.globalAlpha = 1; }
}
// quem entrou em casa (à noite, na chuva, em ataque) não é desenhado
const emCasa = u => u.k < 4 && !u.pl && u.hidden > G.t;
function drawUnit(u) {
  molhado(u);
  if (u.k > 3 && BEASTS[u.k - 4] && BEASTS[u.k - 4].cria) return drawCriatura(u);
  if (u.pet && G.vest && G.vest[u.id] && G.vest[u.id].pet) return criaDesenhaDados(G.vest[u.id].pet, u.x * T, u.y * T, u.dir === 2);
  if (u.mt && !u.fixo && !u.corpo && typeof drawMontado === 'function') return drawMontado(u);
  // morador com balão: desenhado como montado (herói dentro da cesta, balão acima); drawUnit.morBal evita repetir a chamada
  if (!u.mt && drawUnit.morBal !== u && !u.fixo && !u.corpo && typeof drawMontado === 'function' && typeof moradorBalao === 'function' && moradorBalao(u)) { drawUnit.morBal = u; u.mt = 7; try { drawMontado(u); } finally { u.mt = 0; drawUnit.morBal = null; } return; }
  if (u.resto) return drawResto(u.resto);
  if (u.corpo) return drawCorpo(u.corpo);
  if (u.fixo) return drawFixo(u);
  if (u.alma) return drawAlma(u);
  if (u.coveiro || G.coveiros && G.coveiros[u.k] === u.id) return drawCoveiro(u);
  if (u.abis) return drawColosso(u);
  if (ehAlmas(u)) return drawAlmas(u);
  if (!under && !u.swim && !u.boat && typeof papelReal === 'function' && papelReal(u)) return drawReal(u);
  if (G.evil && u.id === G.evil.guarda) return drawGuarda(u);
  if (u.totem) return drawTotem(u);
  if (u.feit || u.voa) return drawServo(u);
  if (u.wb && u.k === K.GHOST) return drawKing(u);
  if ((u.k === K.DRAGON || u.k === K.GRIFO) && !drawUnit.ar) return drawVoando(u);
  if ((u.mini || u.boss && u.k >= K.BRUXA) && !drawUnit.g) { const k_ = u.mini ? 1.6 : 1.35; cx.save(); cx.translate(u.x * T, u.y * T); cx.scale(k_, k_); cx.translate(-u.x * T, -u.y * T); drawUnit.g = 1; drawUnit(u); drawUnit.g = 0; cx.restore(); return; }
  if (u.wb && WBOSS[u.k]) { const B = WBOSS[u.k], ev = u.k === K.GHOST, f = S.unit[ev ? K.DEMON : u.k][u.dir + (u.moving ? (G.t >> 2) % 2 : 0)], x = Math.round(u.x * T), y = Math.round(u.y * T), m = ev ? 5 : 3, w = f.width * m, h = f.height * m, r = Math.max(0, Math.min(1, u.hp / maxHp(u)));
    cx.fillStyle = B.col; cx.globalAlpha = .2 + .1 * Math.sin(frame / 8); cx.fillRect(x - (w >> 1) - 3, y - h, w + 6, h + 5); cx.globalAlpha = 1; cx.drawImage(f, x - (w >> 1), y - h + 4, w, h);
    if (ev && !pertoDoRei(u)) return;
    cx.fillStyle = OUT; cx.fillRect(x - 17, y - h - 4, 34, 4); cx.fillStyle = '#e8404f'; cx.fillRect(x - 16, y - h - 3, Math.round(32 * r), 2); cx.font = '5px sans-serif'; cx.textAlign = 'center'; cx.fillStyle = OUT; nivelTag(x + 18, y - h - 1, u.nv); const nm = ev && G.saga ? SAGA.king : B.n; cx.fillText(nm, x + 1, y - h - 6); cx.fillStyle = B.col; cx.fillText(nm, x, y - h - 7); return; }
  if (u.clerigo) { const hx = Math.round(u.x * T), hy = Math.round(u.y * T) - 17; cx.fillStyle = ['#ffe98a', '#b7ffd0', '#c9e4ff', '#ffb02e'][u.k] || '#ffe98a'; cx.fillRect(hx - 3, hy, 6, 1); cx.fillRect(hx - 4, hy + 1, 1, 1); cx.fillRect(hx + 3, hy + 1, 1, 1); cx.fillRect(hx - 3, hy + 2, 6, 1); } // auréola do clérigo, cor de cada povo
  if (u.lider && u.equipe) { const bx = Math.round(u.x * T) + 4, by = Math.round(u.y * T) - 20; cx.fillStyle = OUT; cx.fillRect(bx, by, 1, 12); cx.fillStyle = '#e0454a'; cx.fillRect(bx + 1, by, 6, 4); } // bandeira do líder da equipe
  if (u.shield > G.t) { cx.fillStyle = 'rgba(255,233,138,.45)'; cx.fillRect(Math.round(u.x * T) - 6, Math.round(u.y * T) - 12, 12, 14); }
  const wk = u.moving && !u.hitPose; let f = (u.k < 4 && u.ar ? S.gear[u.k][u.ar] : u.k < 4 && u.mix >= 0 && S.mix[u.k][u.mix] || (u.k < 4 && JOB_COL[u.job] ? jobFrames(u.k, u.job) : S.unit[u.k]))[u.dir + (wk ? (G.t + u.id >> 1) % 2 : 0)], baby = u.age < (u.k < 4 ? 9 : 1.5);
  // herói de perfil: mesmos quadros de andar dos outros bonecos, com o visual escolhido
  const hq = u.k < 4 && !baby && typeof Herois !== 'undefined' ? Herois.quadros(u) : null; if (hq) f = hq[u.dir + (wk ? (G.t + u.id >> 1) % 2 : 0)];
  const x = Math.round(u.x * T), y = Math.round(u.y * T) - (u.act === 'dançar' ? ((frame >> 3) + u.id & 1) * 2 : 0), w = baby && !(u.k > 3 && (kind(u.k).water || isMon(u.k))) ? Math.round(f.width * .7) : f.width, h = baby && !(u.k > 3 && (kind(u.k).water || isMon(u.k))) ? Math.round(f.height * .7) : f.height, wet = (u.act === 'nadar' || u.swim) && ter[at(u.x, u.y)] < 3;
  if (u.boat && u.k < 4 && !under && ter[at(u.x, u.y)] <= 2) { const bob = frame >> 4 & 1, c = barcoSprite(u.k), top = f.height - 4; cx.drawImage(c, 0, 0, c.width, 6, x - (c.width >> 1) + (u.dir === 2 ? 6 : -6), y + bob - 10, c.width, 6); cx.drawImage(f, 0, 0, f.width, top, x - (f.width >> 1), y + bob - top - 1, f.width, top); cx.drawImage(c, 0, 6, c.width, c.height - 6, x - (c.width >> 1), y + bob - 2, c.width, c.height - 6); return; }
  if (u.k > 3 && kind(u.k).water) { cx.globalAlpha = .85; cx.drawImage(f, x - (w >> 1), y - h + 3); cx.globalAlpha = 1; cx.fillStyle = '#d3f3f6'; cx.fillRect(x - (w >> 1) - 1, y + 2, w + 2, 1); return; }
  if (u.frozen > G.t) { cx.fillStyle = 'rgba(160,225,255,.6)'; cx.fillRect(x - 6, y - 11, 12, 13); }
  if (u.ef) { let n = 0; for (const id in u.ef) if (u.ef[id][0] > G.t) { cx.fillStyle = EFEITOS[id][1]; cx.fillRect(x - 5 + n++ * 3, y - h - 3, 2, 2); } }
  if (wet) { cx.drawImage(f, 0, 0, f.width, 6, x - (w >> 1), y - 5, w, 6); return; }
  if (!drawUnit.ar) { cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(x - 3, y, 7, 2); }
  const lunge = u.hit && G.t - u.hit < 3 ? (u.dir ? -2 : 2) : 0;
  if (u.hidden > G.t) cx.globalAlpha = .4; else if (u.k === K.GHOST) cx.globalAlpha = .7; if (u.k < 4 && !baby) lookBack(cx, u, x + lunge, y, u.dir === 2); cx.drawImage(f, x - (w >> 1) + lunge, y - h + 2, w, h); if (u.k < 4 && !baby) lookFront(cx, u, x + lunge, y, u.dir === 2); cx.globalAlpha = 1;
  if (typeof fase6Marcas === 'function') fase6Marcas(u, x, y, h);
  if (G.vest && G.vest[u.id] && G.vest[u.id].enf && !baby && typeof drawEnfeites === 'function') drawEnfeites(G.vest[u.id].enf, u.dir === 2, x + lunge, y, h);
  const A = u.k < 4 && u.ar ? ARMORS[u.ar] : null; if (A && A.helm) cx.drawImage(S.helm[A.helm], x - 4 + lunge, y - h + 1 - (A.helm === 'hat' || A.helm === 'dragon' ? 3 : 1));
  if (u.wp && S.wp[u.wp]) { const s = S.wp[u.wp], left = u.dir === 2, lift = u.hit && G.t - u.hit < 4 ? 3 : 0; cx.save(); cx.translate(x + (left ? -4 : 4) + lunge, y - 4 - lift); if (left) cx.scale(-1, 1); cx.drawImage(s, -1, -(s.height >> 1) - 1); cx.restore(); }
  if (u.nk && !baby) { cx.fillStyle = JEWELRY[u.nk - 1].col; cx.fillRect(x - 2, y - h + 9, 4, 1); }
  if (u.rg && !baby) { cx.fillStyle = JEWELRY[u.rg - 1].col; cx.fillRect(x + (u.dir === 2 ? -6 : 5) + lunge, y - 4, 1, 1); }
  const tl = u.k < 4 ? TOOL_OF[u.job] || 0 : 0; if (tl && !baby) cx.drawImage(S.tool[tl], x + (u.dir === 2 ? -9 : 4) + lunge, y - 5);
  const M = u.wp && WEAPONS[u.wp] && WEAPONS[u.wp].myth ? WEAPONS[u.wp].col : null;
  if (M) { cx.fillStyle = M; cx.globalAlpha = .22 + .1 * Math.sin(frame / 8); cx.fillRect(x - 6, y - h + 1, 12, h); cx.globalAlpha = 1; for (let n = 0; n < 5; n++) { const q = (frame / 40 + n / 5) % 1; cx.globalAlpha = 1 - q; cx.fillRect(Math.round(x + Math.sin(n * 2.4 + frame / 23) * 7), Math.round(y - q * (h + 6)), 1, 2); } cx.globalAlpha = 1; }
  if (u.party && u.pl !== meId()) { cx.fillStyle = '#8df0d0'; cx.fillRect(x - 2, y + 3, 4, 1); }
  if (u.bardo && !baby && !(u.hidden > G.t)) drawBardo(u, x + lunge, y, h);
  if (u.job && JOB_HAT(u.job) && !baby && !(A && A.helm)) cx.drawImage(S[JOB_HAT(u.job)], x - (S[JOB_HAT(u.job)].width >> 1), y - h - (u.job === 'mago' ? 1 : 0)); else if (u.k < 4 && (G.realms[u.k].king === u.id || G.realms[u.k].queen === u.id || isRoyal(u) || reiMenor(u))) cx.drawImage(coroa(u.k), x - (coroa(u.k).width >> 1), y - h - (G.realms[u.k].queen === u.id ? 0 : 2));
  if (u.m && !u.pl) { const me_ = meUnit(); if (me_ && u.mate !== me_.id && podeCasar(memDe(u, me_.pl))) { cx.font = 'bold 9px sans-serif'; cx.textAlign = 'center'; cx.fillStyle = OUT; cx.fillText('!', x + 1, y - h - 3); cx.fillStyle = '#ff7aa8'; cx.fillText('!', x, y - h - 4); } }
  if (u.pl) { const m = Math.round(Math.sin(frame / 12)); cx.fillStyle = OUT; cx.fillRect(x - 4, y - h - 9 + m, 8, 3); cx.fillRect(x - 3, y - h - 6 + m, 6, 1); cx.fillRect(x - 2, y - h - 5 + m, 4, 1); cx.fillStyle = u.pl === meId() ? '#ffffff' : '#ff6f61'; cx.fillRect(x - 3, y - h - 8 + m, 6, 1); cx.fillRect(x - 2, y - h - 7 + m, 4, 1); cx.fillRect(x - 1, y - h - 6 + m, 2, 1); }
  if (u.w > 0 && u.pl) { cx.fillStyle = OUT; cx.fillRect(x - 5, y + 3, 10, 2); cx.fillStyle = '#ffe14a'; cx.fillRect(x - 5, y + 3, Math.max(1, 10 - u.w / 3 | 0), 1); }
  if (u.carry) { cx.fillStyle = OUT; cx.fillRect(x - 3, y - h - 1, 6, 4); cx.fillStyle = LOAD[u.carry]; cx.fillRect(x - 2, y - h, 4, 2); }
  if (u.raid) { cx.fillStyle = OUT; cx.fillRect(x + 4, y - h - 4, 1, 8); cx.fillStyle = RACES[u.k].col; cx.fillRect(x + 5, y - h - 4, 4, 3); }
  const mh = maxHp(u), big = u.mini || u.boss || u.champ || u.eterno, chefe = ehChefe(u), nv = chefe ? u.nv || 1 : u.k < 4 && !u.pl ? u.lvl : 0; if (u.hp < (big ? mh : mh * .7) || chefe && nv > 1 || u.cacou && !u.pl) { const bw = big ? 22 : 8, bh = big ? 3 : 1, bx = x - bw / 2, by = y - h - (big ? 6 : 3); cx.fillStyle = OUT; cx.fillRect(bx - (big ? 1 : 0), by - (big ? 1 : 0), bw + (big ? 2 : 0), bh + (big ? 2 : 1)); cx.fillStyle = '#e8404f'; cx.fillRect(bx, by, Math.max(1, bw * u.hp / mh), bh); nivelTag(bx + bw + 2, by + bh + 1, nv); }
}
// nível discreto, à direita da barra de vida
function nivelTag(x, y, n) {
  if (!(n > 1)) return;
  cx.save(); cx.font = '5px sans-serif'; cx.textAlign = 'left'; cx.fillStyle = OUT; cx.fillText(n, x + 1, y + 1); cx.fillStyle = '#ffe98a'; cx.fillText(n, x, y); cx.restore();
}
// meteoro: rocha irregular com rachaduras em brasa e a face da frente incandescente
let meteoroArt = null;
function meteoroSprite() {
  const c = document.createElement('canvas'), N = 20; c.width = c.height = N; const g = c.getContext('2d'), m = new Uint8Array(N * N);
  const dentro = (x, y) => { const dx = x - 9.5, dy = y - 9.5, a = Math.atan2(dy, dx); return Math.hypot(dx, dy) < 7.6 + Math.sin(a * 3 + 1) * 1.1 + Math.sin(a * 5) * .8; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (dentro(x, y)) m[y * N + x] = 1;
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const i = y * N + x; if (!m[i]) continue;
    const frente = (9.5 - x) + (y - 9.5), borda = !m[i - 1] || !m[i + 1] || !m[i - N] || !m[i + N];
    g.fillStyle = borda ? frente > 3 ? '#ffd23f' : frente > -3 ? '#e8402a' : OUT : frente > 7 ? '#ff8a2b' : h2(x >> 1, y >> 1, 41) > .62 ? '#35233c' : frente > 1 ? '#7a4a4e' : '#56404c';
    g.fillRect(x, y, 1, 1);
  }
  for (const [x, y] of [[6, 11], [7, 10], [8, 10], [9, 9], [10, 10], [11, 11], [9, 8], [9, 7], [10, 6], [12, 11], [13, 9], [7, 13], [8, 14]]) { g.fillStyle = '#ff8a2b'; g.fillRect(x, y, 1, 1); }
  g.fillStyle = '#ffd23f'; g.fillRect(9, 9, 1, 1); g.fillRect(7, 10, 1, 1);
  return c;
}
function drawMeteoro(f, x, y) {
  const k = f.t, a = Math.round(x + k * 6), b = Math.round(y - k * 9);
  for (let n = 11; n > 0; n--) {
    const tremor = Math.sin(frame / 3 + n * 1.7) * n * .35, z = Math.max(2, 13 - n), X = a + n * 3 + tremor, Y = b - n * 4.3 + tremor * .6;
    cx.fillStyle = n > 8 ? '#75667e' : n > 6 ? '#c93a2c' : n > 3 ? '#ff8a2b' : '#ffd23f'; cx.globalAlpha = n > 8 ? .6 : 1;
    cx.fillRect(Math.round(X - z / 2), Math.round(Y - z / 4), z, Math.ceil(z / 2)); cx.fillRect(Math.round(X - z / 4), Math.round(Y - z / 2), Math.ceil(z / 2), z);
  }
  cx.globalAlpha = 1; cx.drawImage(meteoroArt || (meteoroArt = meteoroSprite()), a - 10, b - 10);
}
// árvore caindo: treme, tomba cada vez mais rápido com a copa atrasada, quica e levanta folhas e poeira
function drawQueda(f) {
  const q = 1 - f.t / f.m, o = f.o || OB.OAK, i = f.i, tx = X(i), ty = Y(i), d = f.d;
  const sp = natArvore(o, i, tx, ty) || objSprite(o, i), w = sp.width, h = sp.height;
  const px = tx * T + 4 + (o < 9 ? (h2(tx, ty, 3) * 5 | 0) - 2 : 0), py = ty * T + 8 + (o < 9 ? h2(tx, ty, 4) * 3 | 0 : 0); // mesma posição da árvore em pé
  let a = 0, copa = 0;
  if (q < .16) { a = Math.sin(q * 90) * .06; copa = Math.sin(q * 70) * 1.6; }
  else if (q < .66) { const p = (q - .16) / .5; a = 1.5 * Math.pow(p, 2.3); copa = -(1 - p) * p * 7 + Math.sin(p * 12) * .8; } // a copa fica para trás
  else if (q < .82) { const p = (q - .66) / .16; a = 1.5 - Math.sin(p * Math.PI) * .2; copa = Math.sin(p * 9) * 2 * (1 - p); }
  else a = 1.5;
  const alfa = q < .84 ? 1 : Math.max(0, (1 - q) / .16), meio = h * .62 | 0;
  cx.save(); cx.globalAlpha = alfa; cx.translate(px, py); cx.rotate(a * d);
  cx.drawImage(sp, 0, meio, w, h - meio, -(w >> 1), meio - h, w, h - meio); // tronco
  cx.drawImage(sp, 0, 0, w, meio, -(w >> 1) + Math.round(copa * d), -h, w, meio); // copa
  cx.restore();
  const folha = o === OB.DARKTREE ? ['#5a4a6e', '#3d3450'] : o === OB.PINE ? ['#2f6b4a', '#3f8f5a'] : ['#57a845', '#8fd14f'];
  if (q > .2) { // folhas soltas pelo caminho
    for (let n = 0; n < 8; n++) {
      const p = q - .2 - n * .045; if (p < 0) continue;
      const ang = Math.min(1.5, n * .2), r = h * .75, lx = px + d * Math.sin(ang) * r + Math.sin(p * 14 + n) * 3, ly = Math.min(py + (n % 3) - 1, py - Math.cos(ang) * r + p * p * 70 + p * 6);
      cx.globalAlpha = alfa; cx.fillStyle = folha[n & 1]; cx.fillRect(lx | 0, ly | 0, 2, n % 3 ? 1 : 2);
    }
  }
  if (q > .66) { // baque: poeira no chão e folhas espalhando
    const p = (q - .66) / .34;
    for (let n = 0; n < 9; n++) {
      const bx = px + d * h * (n / 9) + Math.sin(n * 7) * 2, lado = n & 1 ? 1 : -1;
      cx.globalAlpha = (1 - p) * .55; cx.fillStyle = n % 3 ? '#cbb794' : '#a8936f';
      cx.beginPath(); cx.arc(bx + lado * p * 5, py - p * (3 + n % 3 * 2), 1 + p * 3, 0, 7); cx.fill();
      if (n > 3) { cx.globalAlpha = 1 - p; cx.fillStyle = folha[n & 1]; cx.fillRect(px + d * h * .75 + lado * p * (4 + n) | 0, py - Math.sin(p * Math.PI) * (3 + n % 4 * 2) | 0, 2, 2); }
    }
  }
  cx.globalAlpha = 1;
}
function drawFx(f, s) {
  const x = f.x * T, y = f.y * T;
  if (f.k === 'v') return drawSpell(f);
  if (f.k === 'bal') return;
  if (f.k === 'z' && f.arc) { // flecha ou magia em arco
    const q = 1 - f.t / f.m, X2 = f.x2 * T, Y2 = f.y2 * T, p = q_ => [x + (X2 - x) * q_, y + (Y2 - y) * q_ - Math.sin(Math.max(0, q_) * Math.PI) * f.arc], [a, b] = p(q);
    for (let n = 1; n < 5; n++) { const [c, d] = p(q - n * .05); cx.fillStyle = f.c === 1 ? '#b7a0ff' : f.c === 2 ? '#ff8a2b' : '#c9a15a'; if (q > n * .05) cx.fillRect(c | 0, d | 0, f.c ? 3 : 2, f.c ? 3 : 2); }
    cx.fillStyle = f.c === 1 ? '#ffffff' : f.c === 2 ? '#ffd23f' : '#fff5e4'; cx.fillRect((a | 0) - 1, (b | 0) - 1, f.c ? 5 : 3, f.c ? 5 : 3); return;
  }
  if (f.k === 'arv') return drawQueda(f);
  if (f.k === 'agua') { const q = 1 - f.t / f.m; cx.save(); cx.strokeStyle = f.c || '#d3f3f6'; cx.lineWidth = 2; cx.globalAlpha = 1 - q; for (const k of [1, .6, .3]) { cx.beginPath(); cx.ellipse(x, y, q * 30 * k + 2, q * 18 * k + 1, 0, 0, 7); cx.stroke(); } cx.restore(); return; }
  if (f.k === 'z') { const t = 1 - f.t / f.m, X = f.x2 * T, Y = f.y2 * T; if (f.c === 3 || f.c === 4) { cx.fillStyle = f.c === 3 ? '#bfeaff' : '#ffe14a'; for (let n = 0; n <= 10; n++) { const q = n / 10, j = f.c === 4 && n % 10 ? (n % 2 ? 3 : -3) : 0; cx.fillRect(x + (X - x) * q + j - 1 | 0, y + (Y - y) * q + j - 1 | 0, 3, 3); } } else if (f.c === 2) { cx.fillStyle = '#ff8a2b'; for (let n = 0; n < 7; n++) cx.fillRect(x + (X - x) * Math.min(1, t + n * .09) - 2 | 0, y + (Y - y) * Math.min(1, t + n * .09) + Math.sin(n * 2 + f.t) * 3 - 2 | 0, 5, 5); } else { cx.fillStyle = f.c ? '#b7a0ff' : '#fff5d6'; for (let n = 0; n < 4; n++) cx.fillRect(x + (X - x) * t - (X - x) * n * .03 | 0, y + (Y - y) * t - (Y - y) * n * .03 | 0, f.c ? 3 : 2, f.c ? 3 : 1); } return; }
  if (f.k === 'p') { cx.fillStyle = f.col; const z = f.t > 10 ? 2 : 1; cx.fillRect(Math.round(x), Math.round(y), z, z); }
  else if (f.k === 'd') { cx.fillStyle = '#9fd4ff'; cx.fillRect(Math.round(x), Math.round(y - f.t * 3), 1, 4); }
  else if (f.k === 'b') { const R = rng(f.s); let a = x + 10, b = y - 130; while (b < y) { const n = a + (R() * 14 - 7) - (a - x) * .2, step = 9; cx.fillStyle = f.t > 5 ? '#ffffff' : '#ffe14a'; cx.fillRect(Math.round(Math.min(a, n)), Math.round(b), Math.abs(n - a) + 2 | 0, 2); cx.fillRect(Math.round(n), Math.round(b), 2, step); a = n; b += step; } }
  else if (f.k === 'm') drawMeteoro(f, x, y);
  else if (f.k === 'n') { const yy = Math.round(y - 14 - (f.m - f.t) * .4); cx.font = 'bold 7px monospace'; cx.textAlign = 'center'; cx.globalAlpha = Math.min(1, f.t / 12); cx.fillStyle = OUT; cx.fillText(f.v, Math.round(x) + 1, yy + 1); cx.fillStyle = f.c; cx.fillText(f.v, Math.round(x), yy); cx.globalAlpha = 1; cx.textAlign = 'left'; }
  else if (f.k === 'r') { const r = (f.m - f.t) * 2.6; cx.strokeStyle = `rgba(255,225,150,${f.t / f.m})`; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.stroke(); }
}
function stepFx() { for (const f of [...fx]) { if (f.k === 'v') { f.t--; stepSpell(f); continue; } if (f.k === 'm') { if (net.guest && --f.t === 0) { fx.push({ k: 'r', x: f.x, y: f.y, t: 18, m: 18 }); G.shake = 14; } continue; } f.t--; if (f.k === 'p') { f.x += f.vx; f.y += f.vy; f.vy += f.g ?? .004; } } fx = fx.filter(f => f.t > 0); }
// marca vermelha no alvo escolhido
function drawTarget() {
  // alvo: seta pequena na borda da tela, na direção do inimigo (não cobre o personagem)
  const p = mode === 'aventura' && (net.guest ? net.p : PL.get('eu')), t = p && p.target && byId.get(p.target); if (!t || t.hp <= 0) return;
  const v = view(), W = cv.width / dpr, H = cv.height / dpr, m = 28, sx = t.x * T * v.s / dpr + v.ox / dpr, sy = t.y * T * v.s / dpr + v.oy / dpr, dx = sx - W / 2, dy = sy - H / 2;
  if (sx > 0 && sx < W && sy > 0 && sy < H) { // alvo na tela: marca vermelha de cantos em volta dele (volta do sinalizador antigo)
    const x = Math.round(sx), y = Math.round(sy) - 4, r = 7 + (frame >> 4 & 1);
    cx.save(); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = '#ff2f4a';
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cx.fillRect(x + a * r - (a > 0 ? 3 : 0), y + b * r, 4, 1); cx.fillRect(x + a * r, y + b * r - (b > 0 ? 3 : 0), 1, 4); }
    cx.restore(); return;
  }
  if (!dx && !dy) return; // alvo fora da tela: seta na borda
  const k = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (H / 2 - m) / Math.abs(dy || 1e-6));
  cx.save(); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.translate(W / 2 + dx * k, H / 2 + dy * k); cx.rotate(Math.atan2(dy, dx)); cx.globalAlpha = .75;
  cx.beginPath(); cx.moveTo(7, 0); cx.lineTo(-4, -5); cx.lineTo(-1, 0); cx.lineTo(-4, 5); cx.closePath(); cx.fillStyle = '#ff2f4a'; cx.fill(); cx.restore();
}
// seta do botão Missões: aponta o local (ou o chefe); na borda da tela quando o local está fora dela
function drawSeta() {
  const t = seta && setaXY(); if (!t) return; const v = view(), W = cv.width / dpr, H = cv.height / dpr, m = 40;
  const tx = (t[0] * T * v.s + v.ox) / dpr, ty = (t[1] * T * v.s + v.oy) / dpr, fora = tx < m || tx > W - m || ty < m || ty > H - m;
  let ax = tx, ay = ty - 16, ang = Math.PI / 2;
  if (fora) { const dx = tx - W / 2, dy = ty - H / 2, k = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (H / 2 - m) / Math.abs(dy || 1e-6)); ang = Math.atan2(dy, dx); ax = W / 2 + dx * k; ay = H / 2 + dy * k; }
  const bob = Math.sin(frame / 6) * 3;
  cx.save(); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.translate(ax, ay); cx.rotate(ang); cx.translate(bob, 0);
  const tri = (g, w) => { cx.beginPath(); cx.moveTo(14 + w, 0); cx.lineTo(-6 - w, -9 - w); cx.lineTo(-2, 0); cx.lineTo(-6 - w, 9 + w); cx.closePath(); cx.fillStyle = g; cx.fill(); };
  tri('#1b1024', 3); tri('#ffe14a', 0); cx.restore();
}
// Marcadores de aliados: somente jogadores do grupo fora da tela, na mesma camada.
function posSetasGrupo(alvos, v, W, H, dpr, tile, camada) {
  const margin = Math.min(32, W / 4, H / 4), saida = [];
  for (const [x, y] of alvos) {
    if (!camada(y)) continue;
    const tx = (x * tile * v.s + v.ox) / dpr, ty = (y * tile * v.s + v.oy) / dpr;
    if (tx >= 0 && tx <= W && ty >= 0 && ty <= H) continue;
    const dx = tx - W / 2, dy = ty - H / 2;
    const k = Math.min((W / 2 - margin) / Math.abs(dx || 1e-6), (H / 2 - margin) / Math.abs(dy || 1e-6));
    const ax = W / 2 + dx * k, ay = H / 2 + dy * k;
    if (saida.some(a => Math.hypot(a[0] - ax, a[1] - ay) < 22)) continue;
    saida.push([ax, ay, Math.atan2(dy, dx)]);
  }
  return saida;
}
function drawSetasGrupo() {
  if (mode !== 'aventura' || typeof hudAlvosGrupo === 'undefined' || !hudAlvosGrupo.length) return;
  const arrows = posSetasGrupo(hudAlvosGrupo, view(), cv.width / dpr, cv.height / dpr, dpr, T, y => andar(y) === under);
  if (!arrows.length) return;
  cx.save(); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalAlpha = .78;
  for (const [x, y, ang] of arrows) {
    cx.save(); cx.translate(x, y); cx.rotate(ang);
    cx.beginPath(); cx.moveTo(8, 0); cx.lineTo(-5, -5); cx.lineTo(-2, 0); cx.lineTo(-5, 5); cx.closePath();
    cx.fillStyle = '#8df0d0'; cx.strokeStyle = '#231530'; cx.lineWidth = 2; cx.stroke(); cx.fill(); cx.restore();
  }
  cx.restore();
}
let boxes = [];
// a noite escurece um pouco o mapa
function nightTint() {
  if (under) return; const n = escuro(), q = season(), W_ = cv.width, H_ = cv.height;
  cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = ['rgba(150,255,170,.06)', 'rgba(255,210,90,.10)', 'rgba(230,120,30,.17)', 'rgba(225,238,255,.30)'][q]; cx.fillRect(0, 0, W_, H_);
  if (OPT.particulas && q !== 1) { // pétalas, folhas ou neve
    cx.fillStyle = ['#ffc2dc', '', '#e08a2e', '#ffffff'][q]; const z = Math.max(2, W_ / 220 | 0);
    for (let k = 0; k < (q === 3 ? 90 : 30); k++) { const sp = 1 + k % 3 * .5, x = (k * 137.5 + Math.sin(frame / 30 + k) * 18 + (q === 2 ? frame * .8 : 0)) % W_, y = (k * 71.3 + frame * sp) % H_; cx.fillRect(x, y, z, q === 3 ? z : z * .7); }
  }
  if (n) { cx.fillStyle = `rgba(10,14,60,${(n * .55).toFixed(3)})`; cx.fillRect(0, 0, W_, H_); }
  cx.restore();
}
// testes do Criador: cada efeito pode ser forçado ligado pelas opções (não é salvo)
const FORCA = { noite: 0, chuva: 0, neve: 0, neblina: 0, areia: 0, fumaca: 0, vaga: 0, passaro: 0 };
function escuro() { return FORCA.noite ? 1 : OPT.noite ? darkness() : 0; }
// chaminés: 3 casas por cidade e 1 por vila (escolhidas uma vez a cada 600 quadros de jogo)
let CHAMINES = new Set(), chamAt = -9999;
function chaminesDe() {
  if (G.t - chamAt < 600) return CHAMINES; chamAt = G.t; const por = new Map();
  for (let i = 0; i < W * SH; i++) { const o = own[i]; if (!o || obj[i] !== OB.HOUSE) continue; if (!por.has(o)) por.set(o, []); por.get(o).push(i); }
  CHAMINES = new Set(); for (const [id, lista] of por) { const v = vils.get(id); if (!v) continue; const k = cidade(v) ? 3 : 1; lista.sort((a, b) => h2(X(a), Y(a), 41) - h2(X(b), Y(b), 41)); for (const i of lista.slice(0, k)) CHAMINES.add(i); }
  return CHAMINES;
}
function fumaca(px, py, sp, n) { // fumaça subindo da chaminé da casa
  cx.save(); for (let k = 0; k < 3; k++) { const t = (frame + k * 30) % 90, r = 3 + t / 18; cx.globalAlpha = (1 - t / 90) * .9; cx.fillStyle = "#f2f2f8"; cx.fillRect((px + sp.width * .72 + Math.sin(t / 14 + k) * 2 + t * .02) | 0, (py - 2 - t * .3) | 0, r | 0, r | 0); }
  cx.restore();
}
// casas e castelos acesos à noite: janelas acesas exatamente sobre as janelas do desenho, e um halo redondo e suave
const JAN = new Map();
function janelasDe(sp) { // pixels amarelos da janela, lidos uma vez por desenho
  if (JAN.has(sp)) return JAN.get(sp); const L = [];
  if (sp.getContext) { const d = sp.getContext('2d').getImageData(0, 0, sp.width, sp.height).data;
    for (let p = 0; p < d.length; p += 4) if (d[p + 3] > 200 && d[p] >= 240 && d[p + 1] >= 200 && d[p + 2] <= 170) { const q = p >> 2; L.push([q % sp.width, q / sp.width | 0]); } }
  JAN.set(sp, L); return L;
}
function desenhaLuz(sp, px, py, n) {
  const mx = px + sp.width / 2, my = py + sp.height * .6, g = cx.createRadialGradient(mx, my, 2, mx, my, sp.width * .8);
  g.addColorStop(0, `rgba(255,190,100,${(.35 * n).toFixed(3)})`); g.addColorStop(1, 'rgba(255,190,100,0)');
  cx.globalAlpha = 1; cx.fillStyle = g; cx.fillRect(px - sp.width * .3, py - sp.height * .3, sp.width * 1.6, sp.height * 1.6);
  cx.globalAlpha = n; cx.fillStyle = '#fff3b0'; for (const [wx, wy] of janelasDe(sp)) cx.fillRect(px + wx, py + wy, 1, 1);
}
function luzCasas(x0, y0, x1, y1) {
  const n = escuro(), CH = chaminesDe();
  cx.save();
  for (let y = Math.max(0, y0 | 0); y <= y1 && y < H; y++) for (let x = Math.max(0, x0 | 0); x <= x1 && x < W; x++) {
    const i = y * W + x, o = obj[i]; if (o !== OB.HOUSE) continue;
    const sp = objSprite(o, i); if (!sp) continue;
    const px = x * T + 4 - (sp.width >> 1) + (o < 9 ? (h2(x, y, 3) * 5 | 0) - 2 : 0), py = y * T + 8 - sp.height + (o < 9 ? h2(x, y, 4) * 3 | 0 : 0);
    if (n >= .05 && h2(x, y, 51) < .5) desenhaLuz(sp, px, py, n); if (CH.has(i)) fumaca(px, py, sp, n); // só metade das casas acende, fixa por casa
  }
  for (const v of vils.values()) { // castelos das cidades, no mesmo lugar em que são desenhados
    if (v.x < x0 - 6 || v.x > x1 + 6 || v.y < y0 - 6 || v.y > y1 + 6 || !cidade(v)) continue;
    const c = casteloCidade(v.r < 4 ? v.r : 0); if (n >= .05) desenhaLuz(c, (v.x | 0) * T + 4 - (c.width >> 1), (v.y | 0) * T + 8 - c.height, n);
  }
  cx.restore();
}
// clima de tela cheia: chuva de tempos em tempos, neblina no pântano e neve nas terras geladas
function clima() {
  if (calm) return;
  const ctr = terAt(cam.x / T | 0, cam.y / T | 0), W_ = cv.width, H_ = cv.height, chove = chovendo() && (ctr !== TER.SNOW || FORCA.chuva || G.chuvaT > G.t), areia = FORCA.areia || (ctr === TER.SAND && (Math.floor(G.t / 3000) * 31) % 5 === 0);
  cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0);
  if (chove) { cx.strokeStyle = 'rgba(190,215,250,.7)'; cx.lineWidth = 1.5; cx.beginPath(); for (let k = 0; k < 130; k++) { const x = (k * 97.3 + frame * 3) % W_, y = (k * 53.1 + frame * 9) % H_; cx.moveTo(x, y); cx.lineTo(x - 4, y + 10); } cx.stroke(); }
  if (ctr === TER.SWAMP || FORCA.neblina) { cx.fillStyle = `rgba(200,225,200,${(.12 + .05 * Math.sin(frame / 90)).toFixed(3)})`; cx.fillRect(0, 0, W_, H_); }
  if (FORCA.neve || (ctr === TER.SNOW && season() !== 3)) { cx.fillStyle = '#ffffff'; for (let k = 0; k < 40; k++) { const x = (k * 137.5 + Math.sin(frame / 30 + k) * 14) % W_, y = (k * 71.3 + frame * (1 + k % 3 * .4)) % H_; cx.fillRect(x | 0, y | 0, 2, 2); } }
  if (areia) { cx.fillStyle = `rgba(214,170,100,${(.22 + .06 * Math.sin(frame / 25)).toFixed(3)})`; cx.fillRect(0, 0, W_, H_); cx.fillStyle = '#e8c27a'; for (let k = 0; k < 90; k++) { const x = (k * 53.7 + frame * 11) % W_, y = (k * 97.1 + Math.sin(frame / 9 + k) * 6) % H_; cx.fillRect(x | 0, y | 0, 4, 1); } }
  cx.restore();
}
// vida no cenário (em coordenadas do mundo): pássaros e borboletas de dia, vagalumes à noite e fumaça das chaminés
function vidaCenario(x0, y0, x1, y1) {
  const n = escuro(), q = season(), w = (x1 - x0) * T, h = (y1 - y0) * T;
  cx.save();
  if (!calm && (FORCA.passaro || n < .35) && q !== 3) { // pássaros cruzam o céu
    cx.fillStyle = '#3a3550';
    for (let k = 0; k < 3; k++) { const bx = x0 * T + (frame * .7 + k * w / 3) % w, by = y0 * T + h * (.12 + .2 * h2(k, 5, 11)) + Math.sin(frame / 20 + k) * 2, f = (frame >> 3) + k & 1; cx.fillRect(bx | 0, by | 0, 3, 1); cx.fillRect((bx - 1) | 0, (by - (f ? 1 : 0)) | 0, 1, 1); cx.fillRect((bx + 3) | 0, (by - (f ? 1 : 0)) | 0, 1, 1); }
    for (let k = 0; k < 3; k++) { // borboletas batendo as asas
      const bx = x0 * T + w * h2(k, 1, 7) + Math.sin(frame / 40 + k * 2) * 12, by = y0 * T + h * h2(k, 2, 9) + Math.cos(frame / 50 + k) * 6, f = (frame >> 3) & 1;
      cx.fillStyle = k % 2 ? '#ffd23f' : '#ff8ad8'; cx.fillRect(bx | 0, by | 0, f ? 2 : 1, 1); cx.fillRect((bx | 0) + (f ? 0 : 1), (by | 0) + 1, 1, 1);
    }
  }
  if (!calm) { pegadasDesenha(); pocas(x0, y0, x1, y1); criancasECaes(x0, y0, x1, y1); patosEFilhotes(x0, y0, x1, y1); }
  const j = G.mapas && G.mapas.porta[1], bxX = j !== undefined ? X(j) : 0, bxY = j !== undefined ? Y(j) : 0; // Floresta da Bruxa
  const vaga = (bx, by, a) => { cx.globalAlpha = a * .5; cx.fillStyle = '#eaff7a'; cx.fillRect((bx | 0) - 2, (by | 0) - 2, 5, 5); cx.globalAlpha = a; cx.fillStyle = '#fffbd0'; cx.fillRect(bx | 0, by | 0, 2, 2); };
  if (!calm && (FORCA.vaga || n > .3)) { // vagalumes piscando na grama, e mais em volta da Floresta da Bruxa
    for (let k = 0; k < 26; k++) vaga(x0 * T + w * h2(k, 3, 13) + Math.sin(frame / 60 + k) * 8, y0 * T + h * h2(k, 4, 17) + Math.cos(frame / 70 + k) * 6, .5 + .5 * Math.sin(frame / 14 + k * 1.7));
    if (j !== undefined) for (let k = 0; k < 30; k++) vaga((bxX + (h2(k, 6, 19) - .5) * 18 + Math.sin(frame / 50 + k) * 2) * T, (bxY + (h2(k, 7, 23) - .5) * 14 + Math.cos(frame / 60 + k) * 2) * T, .5 + .5 * Math.sin(frame / 12 + k * 2.3));
    cx.globalAlpha = 1;
  }
  if (!calm && j !== undefined) { // bichos pequenos andando na Floresta da Bruxa (de dia e de noite)
    cx.fillStyle = '#8a6a4a';
    for (let k = 0; k < 6; k++) { const bx = (bxX + (h2(k, 8, 29) - .5) * 16 + Math.sin(frame / 80 + k) * 3) * T, by = (bxY + (h2(k, 9, 31) - .5) * 12) * T + Math.sin(frame / 40 + k), f = (frame >> 4) & 1; cx.fillRect(bx | 0, by | 0, 4, 2); cx.fillRect((bx | 0) + 4, (by | 0) - 1, 2, 2); cx.fillRect((bx | 0) + (f ? 0 : 1), (by | 0) + 2, 1, 1); }
  }
  cx.restore();
}
const BAL_IC = {};
function bubbles(v) { cx.textAlign = 'left';
  if (!OPT.emoji) return;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.textBaseline = 'middle';
  for (const f of fx) { if (f.k !== 'bal') continue; const u = byId.get(f.id); if (!u || (u.y >= UY) !== !!under) continue;
    const X = (u.x * T * v.s + v.ox) / dpr, Y = ((u.y * T - 13) * v.s + v.oy) / dpr - 12, short = !f.txt, ic = f.ic && PIX[f.ic] && (BAL_IC[f.ic] ||= pixIcon(f.ic)), iw = ic ? (short ? 24 : 22) : 0; cx.font = '16px "Jersey 15", ui-monospace, monospace';
    const w = cx.measureText(f.txt).width + iw + 10, x = Math.round(X - w / 2), y = Math.round(Y - 11);
    cx.globalAlpha = .55; if (!short) { cx.fillStyle = 'rgba(255,245,228,.94)'; cx.fillRect(x, y, w, 22); cx.fillRect(Math.round(X) - 2, y + 22, 4, 3); cx.fillStyle = '#231530'; } if (ic) { cx.imageSmoothingEnabled = false; cx.drawImage(ic, short ? Math.round(X) - 12 : x + 3, y - (short ? 1 : 0), short ? 24 : 20, short ? 24 : 20); } cx.fillText(f.txt, x + 5 + iw, y + 12); cx.globalAlpha = 1;
  }
}
function labels(v) {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.font = '18px "Jersey 15", ui-monospace, monospace'; cx.textBaseline = 'middle'; cx.textAlign = 'left'; boxes = [];
  for (const q of under ? [] : [...vils.values()].sort((a, b) => b.pop - a.pop)) {
    const X = ((q.x + .5) * T * v.s + v.ox) / dpr, Y = ((q.y - .9) * T * v.s + v.oy) / dpr - 14, txt = q.n, num = String(q.pop), a = cx.measureText(txt).width, b = cx.measureText(num).width, w = a + b + 22, x = Math.round(X - w / 2), y = Math.round(Y - 10);
    if (x > cv.width / dpr || x + w < 0 || y > cv.height / dpr || y < -20 || boxes.some(o => x < o.x + o.w && x + w > o.x && y < o.y + 22 && y + 22 > o.y)) continue; boxes.push({ x, y, w, v: q });
    cx.fillStyle = 'rgba(35,21,48,.86)'; cx.fillRect(x, y, w, 20); cx.fillStyle = POVO(q.r).col; cx.fillRect(x, y, b + 10, 20); cx.fillStyle = '#ffffff'; cx.fillText(num, x + 5, y + 10.5); cx.fillStyle = '#fff5e4'; cx.fillText(txt, x + b + 16, y + 10.5);
    if (q.r < 4 ? G.realms[q.r].cap === q.id : G.central && G.central.v === q.id) { const c = coroa(q.r < 4 ? q.r : 0); cx.imageSmoothingEnabled = false; const cw = c.width * 3, ch = c.height * 3, a_ = x + (w - cw >> 1); cx.fillStyle = 'rgba(35,21,48,.86)'; cx.fillRect(a_ - 3, y - ch - 4, cw + 6, ch + 4); cx.drawImage(c, a_, y - ch - 1, cw, ch); }
  }
}
// minimapa
const mini = document.getElementById('mini'), mg = mini.getContext('2d'), mb = document.createElement('canvas'); mb.width = mini.width = W; mb.height = mini.height = H; const mbg = mb.getContext('2d'); let miniDirty = true;
function drawMini() {
  if (mini.height !== SH) mini.height = SH;
  if (miniDirty) { const im = mbg.createImageData(W, H), p = new Uint32Array(im.data.buffer); for (let i = 0; i < N; i++) p[i] = obj[i] === OB.ROAD ? hex('#c9a066') : isTree(obj[i]) ? hex('#3f8f45') : obj[i] === OB.DARKTREE ? hex('#1c3330') : i < W * SH && ter[i] === TER.CAVE ? hex('#f0602a') : i < W * SH && ter[i] === TER.ROCKU ? hex('#5f4650') : RGB[ter[i]][0]; mbg.putImageData(im, 0, 0); miniDirty = false; }
  const L_ = layer(), top = L_.y / T, rows = L_.h / T, left = (L_.x || 0) / T, cols = (L_.w || PW) / T, off = (SH - rows) >> 1, ofx = (W - cols) >> 1; mg.fillStyle = '#1c1428'; mg.fillRect(0, 0, W, SH); mg.drawImage(mb, left, top, cols, rows, ofx, off, cols, rows);
  for (const u of units) if ((u.k < 4 || under) && u.y >= top && u.y < top + rows && u.x >= left && u.x < left + cols) { mg.fillStyle = u.k < 4 ? RACES[u.k].col : '#ff6f61'; mg.fillRect((u.x | 0) - left + ofx, (u.y | 0) - top + off, 1, 1); }
  if (!under && G.mapas) for (let n = 0; n < 4; n++) { const i = G.mapas.porta[n]; if (i !== undefined) { mg.fillStyle = OUT; mg.fillRect(X(i) - 3, Y(i) - 3, 7, 7); mg.fillStyle = ['#6fe0d0', '#e08bff', '#d9a066', '#ffffff'][n]; mg.fillRect(X(i) - 2, Y(i) - 2, 5, 5); } }
  if (!under) { for (const v of vils.values()) { mg.fillStyle = OUT; mg.fillRect(v.x - 2, v.y - 2, 5, 5); mg.fillStyle = POVO(v.r).col; mg.fillRect(v.x - 1, v.y - 1, 3, 3); }
    for (const d of G.dens || []) { mg.fillStyle = OUT; mg.fillRect(d.x - 3, d.y - 3, 7, 7); mg.fillStyle = d.full ? '#b7a0ff' : '#6b5a70'; mg.fillRect(d.x - 2, d.y - 2, 5, 5); mg.fillStyle = OUT; mg.fillRect(d.x - 1, d.y, 3, 2); } }
  const v = view(); mg.strokeStyle = '#fff'; mg.lineWidth = 1; mg.strokeRect(Math.round(-v.ox / v.s / T) - left + ofx + .5, Math.round(-v.oy / v.s / T) - top + off + .5, Math.round(cv.width / v.s / T) - 1, Math.round(cv.height / v.s / T) - 1);
}

// ---- dentro dos prédios: piso, paredes, móveis e enfeites de cada povo ----
const DECOR = [ // humanos, elfos, anões, orcs, vilas livres
  { wall: '#7a5238', wall2: '#8f6445', floor: '#c99a62', line: '#a87c4a', rug: '#b0303c', extra: 'picture' },
  { wall: '#2f6b52', wall2: '#3f8566', floor: '#d8e6b8', line: '#b6c992', rug: '#2fb586', extra: 'vine' },
  { wall: '#575c6e', wall2: '#6b7084', floor: '#9a8a78', line: '#7d6e5e', rug: '#d9782b', extra: 'shield' },
  { wall: '#46291f', wall2: '#5c3a2e', floor: '#7f5f45', line: '#664a35', rug: '#8f1b33', extra: 'skull' },
  { wall: '#4a3c60', wall2: '#5d4d78', floor: '#b08d6f', line: '#8f7058', rug: '#6a48c8', extra: 'picture' }
];
// gente dentro das construções: [x, y, ofício ou roupa, passo] em casas da sala; passo = quanto anda
const GENTE = {
  taverna: [[4.5, 3.6, 'artesao', 1.6], [9.5, 5.8, 'campones', 0], [12.5, 5.8, 'mineiro', 0], [3.5, 8.8, 'soldado', 0], [8.5, 7.5, '', 2.5]],
  loja: [[9, 4.6, 'artesao', 2], [5, 8.5, '', 1.5], [13, 9, 'campones', 0]],
  hospital: [[4.6, 6, '', 0], [13.4, 10, 'campones', 0], [9, 8, '', 3]],
  torre: [[9, 4.4, 'mago', 1.2], [12, 9, '', 0]],
  ferraria: [[11, 4.6, 'artesao', 1], [5.5, 6.6, 'mineiro', .5], [12, 9, 'soldado', 1.5]],
  celeiro: [[7, 6, 'campones', 3], [11, 9, 'lenhador', 2]]
};
const gentes = {};
function genteDe(r) {
  const key = r.k + r.i + ':' + r.r, x0 = roomX(r.slot);
  const list = gentes[key] || (gentes[key] = (GENTE[r.k] || []).map(([x, y, job, passo], n) => {
    const povo = r.r < 4 && !(r.k === 'taverna' && n === 4) ? r.r : (r.i + n) % 4; // vilas livres e visitantes: povos misturados
    return { id: 1e8 + r.i * 8 + n, k: povo, x, y, bx: x, by: y, passo, job: job === 'soldado' ? 'soldado' : job, n: '', age: 24, lvl: 1, st: [5, 5, 5, 5, 5, 5], hp: 1e9, dir: n % 2 ? 2 : 0, act: '', w: 0, mix: -1 };
  }));
  for (const u of list) { const t = G.t / 45 + u.id % 97, anda = u.passo && Math.abs(Math.cos(t)) > .35; u.x = x0 + u.bx + Math.sin(t) * u.passo; u.y = ROOM_Y + u.by; u.moving = anda ? 1 : 0; if (anda) u.dir = Math.cos(t) > 0 ? 0 : 2; }
  return list;
}
function drawHouse(r) {
  cx.fillStyle = '#140d1f'; cx.fillRect(0, SH * T, PW, (UY - SH) * T); if (!r) return;
  const D = DECOR[r.r < 4 ? r.r : 4], ox = roomX(r.slot) * T, oy = ROOM_Y * T, f = frame >> 3;
  const R = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(ox + x, oy + y, w, h); };
  const wd = '#8a5a30', wd2 = '#6b4423', ink = '#2a1a2e';
  R(0, 0, ROOM_W * T, ROOM_H * T, D.wall); R(T, 3 * T, (ROOM_W - 2) * T, (ROOM_H - 4) * T, D.floor);
  for (let y = 3 * T + 7; y < (ROOM_H - 1) * T; y += 8) R(T, y, (ROOM_W - 2) * T, 1, D.line);
  for (let x = T; x < (ROOM_W - 1) * T; x += 16) R(x, 1, 1, 3 * T - 1, D.wall2);
  R(T, 3 * T - 2, (ROOM_W - 2) * T, 2, D.rug); R(8 * T, (ROOM_H - 1) * T, 2 * T, T, D.floor); R(8 * T, ROOM_H * T - 2, 2 * T, 2, '#ffd23f'); // porta
  for (const x of [T + 2, ROOM_W * T - T - 4]) { R(x, 30, 2, 5, wd2); R(x - 1, 27 - (f % 2), 4, 4, '#ff8a2b'); R(x, 28, 2, 2, '#ffe14a'); } // tochas
  for (const x of [7 * T + 2, 10 * T + 2]) { // enfeites de parede do povo
    if (D.extra === 'picture') { R(x, 6, 10, 9, '#ffd23f'); R(x + 1, 7, 8, 7, '#9fd8ff'); R(x + 1, 11, 8, 3, '#3fae5f'); }
    else if (D.extra === 'vine') for (let n = 0; n < 6; n++) { R(x + (n % 2) * 3, 2 + n * 3, 4, 3, '#58c98b'); if (n % 3 === 0) R(x + 1, 3 + n * 3, 2, 2, '#ff9ad0'); }
    else if (D.extra === 'shield') { R(x, 6, 9, 9, '#9aa3b5'); R(x + 3, 6, 3, 9, D.rug); R(x + 2, 15, 5, 2, '#9aa3b5'); }
    else { R(x + 1, 6, 8, 7, '#e8e0cc'); R(x + 2, 8, 2, 2, ink); R(x + 6, 8, 2, 2, ink); R(x + 3, 13, 4, 3, '#e8e0cc'); R(x - 2, 4, 3, 3, '#e8e0cc'); R(x + 9, 4, 3, 3, '#e8e0cc'); }
  }
  const st = myRoom();
  const moveis = layoutDe(r), u_ = r.held != null && meUnit(); // o móvel na mão acompanha o herói, mostrando onde vai cair
  for (const [n_, [k, gx0, gy0, gw, gh]] of moveis.entries()) {
    const [gx, gy] = u_ && n_ === r.held ? destino(r, u_, gw, gh) : [gx0, gy0];
    const x = gx * T, y = gy * T, w = gw * T, h = gh * T;
    if (k === 'rug') { R(x, y, w, h, D.rug); R(x + 2, y + 2, w - 4, h - 4, '#ffffff33'); R(x + 5, y + 5, w - 10, h - 10, D.rug); }
    else if (k === 'cauldron') { R(x + 1, y + 1, w - 2, h - 2, '#2a2430'); R(x, y, w, 3, '#4a4f60'); R(x + 3, y - 2 - (f % 2), 4, 3, '#8fd14f'); R(x + w - 7, y - 4 + (f % 2), 3, 3, '#b07bff'); }
    else if (k === 'crystal') { R(x + 2, y + h - 5, w - 4, 5, wd2); R(x + 4, y - 3, w - 8, h - 2, '#7fd4ff'); R(x + 5, y - 2, 3, 4, '#ffffff'); if (f % 4 < 2) R(x + w - 4, y - 5, 2, 2, '#e6b0ff'); }
    else if (k === 'table') { R(x, y - 2, w, h, wd); R(x, y + h - 3, w, 3, wd2); R(x + 4, y - 4, 3, 3, '#ffd23f'); R(x + w - 7, y - 3, 3, 2, '#e8404f'); }
    else if (k === 'velho') { if (typeof drawVelho === 'function') drawVelho(ox + x, oy + y, w); }
    else if (k === 'chair') { R(x + 2, y - 2, 4, 6, wd2); R(x + 1, y + 2, 6, 3, wd); }
    else if (k === 'counter') { R(x, y - 3, w, h + 3, wd); R(x, y - 3, w, 2, '#e0b070'); for (let n = x + 6; n < x + w - 3; n += 8) R(n, y + 2, 1, h - 3, wd2); R(x + 3, y - 6, 3, 3, '#ffd23f'); R(x + w - 7, y - 7, 3, 4, '#7fd4ff'); }
    else if (k === 'shelf') { R(x, y + 2, w, h - 2, wd2); for (let j = 0; j < 2; j++) { R(x, y + 7 + j * 7, w, 1, '#c99a62'); for (let n = 0; n < gw * 2 - 1; n++) R(x + 2 + n * 4, y + 3 + j * 7, 2, 4, ['#e8404f', '#ffd23f', '#7fd4ff', '#8fd14f', '#b07bff'][(n + j * 2) % 5]); } }
    else if (k === 'fireplace') { R(x, y, w, h, '#7d7a88'); R(x - 1, y, w + 2, 3, '#a9a6b4'); R(x + 4, y + 5, w - 8, h - 5, ink); R(x + 7, y + 10 - (f % 2), 4, 6 + (f % 2), '#ff8a2b'); R(x + 12, y + 11 + (f % 2), 4, 5, '#ffd23f'); }
    else if (k === 'barrel') { R(x + 1, y - 4, 6, 11, wd); R(x + 1, y - 2, 6, 1, ink); R(x + 1, y + 3, 6, 1, ink); }
    else if (k === 'crate') { R(x, y - 3, w, h + 3, '#c99a62'); R(x, y - 3, w, 2, wd2); R(x, y + h - 2, w, 2, wd2); R(x + w / 2 - 1, y - 3, 2, h + 3, wd2); }
    else if (k === 'plant') { R(x + 2, y + 2, 5, 5, '#b5532f'); R(x + 1, y - 4, 7, 6, '#3fae5f'); R(x + 3, y - 6, 3, 3, '#58c98b'); }
    else if (k === 'sickbed') { R(x, y - 2, w, h + 2, wd2); R(x + 1, y - 1, w - 2, h, '#f4f1ea'); R(x + 3, y, w - 6, 4, '#ffffff'); R(x + 1, y + 6, w - 2, h - 7, '#7fc9a0'); }
    else if (k === 'cross') { R(x, y + 2, w, h - 2, '#f4f1ea'); R(x + 6, y + 4, 4, 10, '#e8404f'); R(x + 3, y + 7, 10, 4, '#e8404f'); }
    else if (k === 'forge') { R(x, y - 6, w, h + 6, '#3a3340'); R(x + 4, y + 2, w - 8, h - 4, '#ff8a2b'); R(x + 8, y + 6 - (f % 2), w - 16, 6 + (f % 2), '#ffd23f'); R(x + 6, y - 14, 8, 8, '#2a2430'); }
    else if (k === 'anvil') { R(x, y - 1, 8, 3, '#9aa3b5'); R(x + 2, y + 2, 4, 3, '#6f778c'); R(x + 1, y + 5, 6, 2, '#4a4f60'); }
    else if (k === 'rack') { R(x, y + 4, w, 2, wd2); for (let n = 0; n < gw; n++) { R(x + 3 + n * 8, y + 2, 2, 12, '#dfe6f0'); R(x + 1 + n * 8, y + 11, 6, 2, wd); } }
    else if (k === 'hay') { R(x, y - 4, w, h + 4, '#e0b84a'); for (let n = 2; n < w - 2; n += 5) R(x + n, y - 3 + n % 3, 2, h, '#b8860b'); R(x, y + 3, w, 2, wd2); }
    else if (k === 'wardrobe') { R(x, y, w, h, wd2); R(x + 1, y + 2, w / 2 - 2, h - 4, wd); R(x + w / 2 + 1, y + 2, w / 2 - 2, h - 4, wd); R(x + w / 2 - 3, y + h / 2, 2, 2, '#ffd23f'); R(x + w / 2 + 1, y + h / 2, 2, 2, '#ffd23f'); }
    else if (k === 'bed') {
      R(x, y - 4, w, h + 4, wd2); R(x + 2, y - 2, w - 4, h, '#f4f1ea'); R(x + 4, y, 11, 6, '#ffffff'); R(x + w - 15, y, 11, 6, '#ffffff'); R(x + 2, y + 10, w - 4, h - 12, D.rug); R(x + 2, y + 10, w - 4, 2, '#ffffff');
      if (st.bed === r.i) { const u = meUnit(), m = st.mate && byId.get(st.mate), head = (who, hx) => { if (!who) return; const s = (who.mix >= 0 && S.mix[who.k][who.mix] || S.unit[who.k])[0]; cx.drawImage(s, 0, 0, s.width, 6, ox + hx, oy + y + 2, s.width, 8); }; head(u, x + 5); head(m, x + w - 15); if (m) { R(x + w / 2 - 2, y - 10 - (f % 4), 2, 2, '#ff5a8a'); R(x + w / 2 + 1, y - 10 - (f % 4), 2, 2, '#ff5a8a'); R(x + w / 2 - 2, y - 9 - (f % 4), 5, 2, '#ff5a8a'); R(x + w / 2 - 1, y - 7 - (f % 4), 3, 1, '#ff5a8a'); } }
    }
    else if (k === 'crib') { R(x, y - 3, w, h + 3, wd); R(x + 2, y - 2, w - 4, 5, '#f4f1ea'); for (let n = 1; n < w; n += 4) R(x + n, y - 3, 1, h + 3, wd2); const u = meUnit(), b = u && units.find(q => (q.par === u.id || q.par2 === u.id) && q.age < 3); if (b) { R(x + 5, y - 3, 5, 4, '#eab083'); R(x + 5, y - 4, 5, 2, RACES[b.k].col); } }
  }
  const keeper = { taverna: [4, 3], hospital: [8.5, 3], ferraria: [10.5, 4], loja: [8.5, 4] }[r.k];
  if (r.k === 'taverna' && typeof drawTaberneiro === 'function') drawTaberneiro(ox, oy);
  else if (keeper) { const s = S.unit[r.r < 4 ? r.r : 0][0]; cx.drawImage(s, ox + keeper[0] * T, oy + (keeper[1] + 1) * T - s.height - 2); }
}

// totem de nascimento: coluna de pedra com caveira de olhos acesos
let totemF = null;
const totemSprite = () => totemF || (totemF = spr(['.h......h.', '.hh.hh.hh.', '..hhhhhh..', '..hrhhrh..', '..hhhhhh..', '...hkkh...', '..gggggg..', '...gppg...', '...gggg...', '...gppg...', '...gggg...', '..gggggg..', '.GGGGGGGG.'], { h: '#e8e2d0', r: '#c04dff', k: '#2a1d3b', g: '#6f6a85', p: '#c04dff', G: '#4a3a64' }));
function drawCata(wx, wy, mal) { // base com rodas, braço de arremesso e pedra
  const x = Math.round(wx * T), y = Math.round(wy * T) + 4, p = (c, a, b, w, h) => { cx.fillStyle = c; cx.fillRect(x + a, y + b, w, h); }, mad = mal ? '#4a3348' : '#8a5a34';
  p('rgba(30,20,60,.25)', -9, 0, 18, 3); p(OUT, -9, -6, 18, 5); p(mad, -8, -5, 16, 3);
  for (const a of [-9, 4]) { p(OUT, a, -3, 5, 5); p(mal ? '#c04dff' : '#c9a227', a + 2, -1, 1, 1); }
  for (let n = 0; n < 8; n++) { p(OUT, -4 + n, -8 - n, 3, 3); p(mad, -3 + n, -7 - n, 1, 1); }
  p(OUT, 3, -19, 7, 6); p(mal ? '#ff4a5e' : '#8f95a8', 4, -18, 5, 4);
}
function drawBalaoGuerra(v) { // balão da defesa: o mesmo desenho da montaria, voando alto, com sombra no chão
  const s = balaoSprite(v.id % 4)[0], x = Math.round(v.bx / 16 * T), y = Math.round(v.by / 16 * T), alto = 34 + Math.round(Math.sin(frame / 25 + v.id) * 2);
  cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(x - 6, y - 1, 12, 3); cx.drawImage(s, x - (s.width >> 1), y - alto - s.height);
}
function drawTotem(u) {
  const f = totemSprite();
  const x = Math.round(u.x * T), y = Math.round(u.y * T) + 2, h = f.height + 4, r = Math.max(0, u.hp / maxHp(u));
  cx.fillStyle = '#c04dff'; cx.globalAlpha = .18 + .12 * Math.sin(frame / 8); cx.fillRect(x - 9, y - 4, 18, 6); cx.globalAlpha = 1;
  cx.drawImage(f, x - (f.width >> 1), y - f.height);
  cx.fillStyle = OUT; cx.fillRect(x - 9, y - h, 18, 3); cx.fillStyle = '#e8404f'; cx.fillRect(x - 8, y - h + 1, Math.round(16 * r), 1);
}

// feiticeiro de manto e capuz com cajado; demônio voador de asas abertas, acima da própria sombra
let servoF = null;
function servoSprites() {
  const feit = ['....pp....', '...pppp...', '..pppppp..', '..pkkkkp..', '..kvkkvk..', '..pkkkkp..', '.pPPyyPPp.', '.pPPPPPPp.', 'ppPPyyPPpp', '.pPPPPPPp.', 'pPPPPPPPPp'];
  const asa = [['r....................r', 'rr..................rr', 'rrr....h......h....rrr', 'rrrr...hh....hh...rrrr', 'rrrrrr.dddddddd.rrrrrr', '.rrrrrrdyddddydrrrrrr.', '..rr.rrddddddddrr.rr..', '.......ddDDDDdd.......', '........dDDDDd........', '........dd..dd........', '.......dd....dd.......'],
    ['......................', '.......h......h.......', '.......hh....hh.......', '.......dddddddd.......', '....rrrdyddddydrrr....', '..rrrrrddddddddrrrrr..', '.rrrrr.ddDDDDdd.rrrrr.', 'rrrr....dDDDDd....rrrr', 'rrr.....dd..dd.....rrr', 'rr.....dd....dd.....rr', 'r....................r']];
  const pal = { p: '#4a2a6b', P: '#2a1d3b', k: '#120c1c', v: '#7dff9a', y: '#ffd23f', r: '#8b1e3f', h: '#e8e2d0', d: '#c23b3b', D: '#7a1f2b' };
  return { feit: spr(feit, pal), voa: asa.map(l => spr(l, pal)) };
}
function drawServo(u) {
  const S2 = servoF || (servoF = servoSprites()), x = Math.round(u.x * T), y = Math.round(u.y * T) + 2, r = Math.max(0, u.hp / maxHp(u));
  const f = u.voa ? S2.voa[(G.t + u.id >> 2) % 2] : S2.feit, alto = u.voa ? 9 + Math.round(Math.sin((frame + u.id * 7) / 9) * 2) : 0;
  cx.fillStyle = 'rgba(30,20,60,.35)'; cx.fillRect(x - 5, y - 2, 10, 3);
  cx.save(); cx.translate(x, 0); if (u.dir === 2) cx.scale(-1, 1); cx.imageSmoothingEnabled = false; cx.drawImage(f, -(f.width >> 1), y - f.height - alto);
  if (u.feit) { cx.fillStyle = OUT; cx.fillRect(5, y - 15, 3, 15); cx.fillStyle = '#8a5a32'; cx.fillRect(6, y - 13, 1, 13); cx.fillStyle = frame >> 4 & 1 ? '#7dff9a' : '#c04dff'; cx.fillRect(5, y - 17, 3, 3); }
  cx.restore();
  if (r < 1) { cx.fillStyle = OUT; cx.fillRect(x - 7, y - f.height - alto - 4, 14, 3); cx.fillStyle = '#e8404f'; cx.fillRect(x - 6, y - f.height - alto - 3, Math.round(12 * r), 1); }
}

// o Guarda do Rei do Mal: cavaleiro negro com elmo de chifres, capa roxa, escudo e alabarda
let guardaFrames = null;
function guardaSprites() {
  const top = ['.h........h.', '.hh......hh.', '..hhkkkkhh..', '...kAAAAk...', '...krkkrk...', '...kAkkAk...', '.ppAAAAAApp.', 'pAAkaaaakAAp', 'pakkayyakkap', 'ppkAayyaAkpp', 'pp.kaaaak.pp', 'pp.yyyyyy.pp'];
  const legs = [['pp.kk..kk.pp', 'p..kk..kk..p', '..kkk..kkk..'], ['pp..kkkk..pp', 'p..kk..kk..p', '.kkk....kkk.']];
  const pal = { h: '#e8e2d0', k: '#2a1d3b', A: '#8d87a6', a: '#4a3a64', r: '#ff4a5e', p: '#7a2fb0', y: '#ffd23f' };
  return legs.map(l => spr([...top, ...l], pal));
}
function drawGuarda(u) {
  const f = (guardaFrames || (guardaFrames = guardaSprites()))[u.moving ? (G.t >> 2) % 2 : 0], x = Math.round(u.x * T), y = Math.round(u.y * T) + 2, w = Math.round(f.width * 1.5), h = Math.round(f.height * 1.5), r = Math.max(0, u.hp / maxHp(u));
  cx.fillStyle = 'rgba(30,20,60,.35)'; cx.fillRect(x - 9, y - 2, 18, 4);
  cx.save(); cx.translate(x, 0); if (u.dir === 2) cx.scale(-1, 1); cx.imageSmoothingEnabled = false; cx.drawImage(f, -(w >> 1), y - h, w, h);
  cx.fillStyle = OUT; cx.fillRect(8, y - 31, 4, 31); cx.fillStyle = '#8a5a32'; cx.fillRect(9, y - 26, 2, 25); cx.fillStyle = '#dfe6f0'; cx.fillRect(9, y - 32, 2, 7); cx.fillRect(11, y - 28, 4, 6); // alabarda
  cx.fillStyle = OUT; cx.fillRect(-14, y - 17, 9, 13); cx.fillStyle = '#4a3a64'; cx.fillRect(-13, y - 16, 7, 9); cx.fillRect(-12, y - 7, 5, 2); cx.fillStyle = '#c04dff'; cx.fillRect(-11, y - 15, 3, 8); cx.restore(); // escudo
  if (!pertoDoRei(u) && r > .999) return;
  cx.fillStyle = OUT; cx.fillRect(x - 15, y - h - 6, 30, 4); cx.fillStyle = '#e8404f'; cx.fillRect(x - 14, y - h - 5, Math.round(28 * r), 2); cx.font = '5px sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#fff'; cx.fillText('Guarda do Rei', x, y - h - 8);
}

// o Rei do Mal: um personagem como o herói, maior e cheio de detalhes
let kingFrames = null;
function kingSprites() {
  const top = ['.....eeee.....', '.....emem.....', '..y...yy...y..', '..yy.yyyy.yy..', '..yyryyryyry..', '..hhhhhhhhhh..', '..hhssssssh...', '.HhsmmssmmsH..', '.H.srwsswrs.H.', '....ssSSss....', '....sbbbbs....', '.aa..bbbb..aa.', 'aAAakkbbkkaAAa', 'aaaakkggkkaaaa', 'cc.skkgGkks.cc', 'ccsskkkkkkssc.', 'cc.ttyyyytt.cc', 'ccckkkkkkkkccc', 'cccpp....ppccc'];
  const legs = [['.cpp......pp.c', '..dd......dd..', '.ddd......ddd.'], ['.c.pp....pp.c.', '....dd..dd....', '...ddd..ddd...']];
  const pal = { y: '#ffd23f', r: '#e8402a', h: '#1f1430', H: '#4a3a64', s: '#c9b6d9', S: '#9a86b0', m: '#1f1430', w: '#ff4a5e', b: '#2a1d3b', a: '#6f6a85', A: '#b9b4cc', k: '#3b2d54', e: '#e8e2d0', g: '#c04dff', G: '#f2a8ff', t: '#8a2f6b', c: '#8a1f3d', p: '#241a38', d: '#12091c' };
  return legs.map(l => spr([...top, ...l], pal));
}
// a vida do Rei do Mal só aparece para o herói que chega perto
const pertoDoRei = u => { const m = mode === 'aventura' && meUnit(); return !!m && Math.hypot(m.x - u.x, m.y - u.y) < 10; };
function drawKing(u) {
  const f = (kingFrames || (kingFrames = kingSprites()))[u.moving ? (G.t >> 2) % 2 : 0], x = Math.round(u.x * T), y = Math.round(u.y * T) + 2, w = f.width * 2, h = f.height * 2, r = Math.max(0, u.hp / maxHp(u));
  cx.fillStyle = 'rgba(30,20,60,.35)'; cx.fillRect(x - 11, y - 3, 22, 5);
  cx.fillStyle = '#c04dff'; cx.globalAlpha = .16 + .08 * Math.sin(frame / 8); cx.fillRect(x - (w >> 1) - 2, y - h, w + 4, h); cx.globalAlpha = 1;
  cx.save(); cx.translate(x, 0); if (u.dir === 2) cx.scale(-1, 1); cx.drawImage(f, -(w >> 1), y - h, w, h);
  cx.fillStyle = '#dfe6f0'; cx.fillRect(13, y - 36, 3, 22); cx.fillStyle = '#c04dff'; cx.fillRect(14, y - 34, 1, 18); cx.fillStyle = '#ffd23f'; cx.fillRect(10, y - 15, 9, 2); cx.fillStyle = '#4a2f22'; cx.fillRect(13, y - 13, 3, 6); cx.restore(); // espada
  if (!pertoDoRei(u)) return;
  cx.fillStyle = OUT; cx.fillRect(x - 17, y - h - 6, 34, 4); cx.fillStyle = '#e8404f'; cx.fillRect(x - 16, y - h - 5, Math.round(32 * r), 2); cx.font = '5px sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#fff'; cx.fillText(u.n, x, y - h - 8); nivelTag(x + 18, y - h - 3, u.nv);
}
