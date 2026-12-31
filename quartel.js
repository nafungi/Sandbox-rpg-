// Vila Central: muralha afastada, quartel de treino (reutilizável em outras vilas) e mercado em frente ao castelo. Carrega depois de mapas.js.
const RAIO_CENTRAL = 21;
const ehCentral = v => !!v && !!G.central && G.central.v === v.id;
Object.assign(DC, { ALOJ: 50, BONECO: 51, ARMAS: 52, ESTANDARTE: 53, BANCA: 54, FONTEV: 57 }); // bancas: 54 a 56
// quartel 9x7: posições a partir do canto de cima à esquerda
const QUARTEL = { w: 9, h: 7, general: [7, 1], bonecos: [[2, 3], [5, 3], [7, 3], [2, 5], [5, 5], [7, 5]], pecas: [[3, 0, DC.ALOJ], [0, 1, DC.ARMAS], [6, 0, DC.ESTANDARTE], [8, 0, DC.ARMAS]] };
// mercado, taverna e loja: posições a partir do centro da vila (o castelo fica ao norte)
const MERCADO = { bancas: [[-3, 4], [3, 4], [-6, 6], [6, 6], [-3, 8], [3, 8]], loja: [9, 4], taverna: [-9, 4], fonte: [0, 6], quartel: [7, -10] };
const noPlano = (v, x, y) => { const vx = v.x | 0, vy = v.y | 0, dx = x - vx, dy = y - vy, [qx, qy] = MERCADO.quartel; return Math.abs(dx) <= 11 && dy >= 2 && dy <= 10 || dx >= qx - 1 && dx <= qx + QUARTEL.w && dy >= qy - 1 && dy <= qy + QUARTEL.h; };
const reservado = j => { const v = G.central && vils.get(G.central.v); return !!v && noPlano(v, X(j), Y(j)); };
const vaga = ([a, b], v) => at((v.x | 0) + a, (v.y | 0) + b);
const chaoBom = j => ter[j] >= 3 && ter[j] <= 7 && !fire[j];
const sobrepor = j => !obj[j] || obj[j] === OB.ROAD || obj[j] === OB.FLOWER || obj[j] === OB.BUSH || obj[j] === OB.ROCK || isTree(obj[j]);
function poeDeco(j, id, v) { if (chaoBom(j) && sobrepor(j)) { obj[j] = OB.DECO; od[j] = id; own[j] = v.id; } }
// ergue o quartel de uma vila com o canto em j (serve para a vila do jogador também)
function erguerQuartel(v, j) { v.quartel = j; for (const [a, b, id] of [...QUARTEL.pecas, ...QUARTEL.bonecos.map(([a, b]) => [a, b, DC.BONECO])]) poeDeco(at(X(j) + a, Y(j) + b), id, v); }
function planoCentral(v) {
  const vx = v.x | 0, vy = v.y | 0, casas = G.myHouses || {};
  if (v.plano !== 1) { // primeira vez: abre o espaço e replanta as casas mais espalhadas
    for (let dy = -RAIO_CENTRAL; dy <= RAIO_CENTRAL; dy++) for (let dx = -RAIO_CENTRAL; dx <= RAIO_CENTRAL; dx++) {
      if (!inside(vx + dx, vy + dy) || vy + dy >= SH) continue; const j = at(vx + dx, vy + dy), o = obj[j];
      const decorativa = o === OB.DECO && od[j] >= DC.CASA0 && od[j] < DC.CASA0 + 4;
      if (decorativa || noPlano(v, vx + dx, vy + dy) && !casas[j] && (o === OB.HOUSE || o === OB.FARM || o === OB.DECO || isBuilding(o) || isTree(o) || o === OB.BUSH || o === OB.ROCK || o === OB.FLOWER)) obj[j] = 0;
    }
    if (v.ig > 0 && noPlano(v, X(v.ig), Y(v.ig))) v.ig = 0; // a igreja muda de lugar
    for (const k of Object.keys(v)) if (k.startsWith('_npc')) delete v[k];
    v.plano = 1; v.feito = 0; delete v._shop; delete v._inn;
  }
  erguerQuartel(v, vaga(MERCADO.quartel, v));
  for (const [n, p] of MERCADO.bancas.entries()) poeDeco(vaga(p, v), DC.BANCA + n % 3, v);
  const f = vaga(MERCADO.fonte, v); if (obj[f] === OB.DECO && od[f] === DC.FONTE) od[f] = DC.FONTEV; else poeDeco(f, DC.FONTEV, v);
  for (let dy = 0; dy <= 12; dy++) for (let dx = -11; dx <= 11; dx++) if (naPraca(v, vx + dx, vy + dy)) { const j = at(vx + dx, vy + dy); if (isTree(obj[j]) || obj[j] === OB.BUSH || obj[j] === OB.ROCK) obj[j] = 0; } // nada brota na terra batida
  for (const p of [MERCADO.loja, MERCADO.taverna]) { const j = vaga(p, v); for (const k of [j - 1, j, j + 1]) if (obj[k] && sobrepor(k)) obj[k] = 0; }
}
// ---- treino e compras ----
function treina(u, v, i) {
  const c = clock(); if (!v.quartel || c < .04 || c > .52 || u.id % 4 === 0) return false;
  const n = QUARTEL.bonecos.length, k = (u.id >> 1) % n, [a, b] = QUARTEL.bonecos[k], lado = u.id % 2 ? 1 : -1;
  const x = X(v.quartel) + a + lado, y = Y(v.quartel) + b;
  if (Math.hypot(x + .5 - u.x, y + .5 - u.y) > 1.1) return go(u, find(i, u.k, t => t === at(x, y), 2500), 'ir treinar', 1);
  u.act = 'treinar'; u.path = null; u.w = 9; u.dir = lado > 0 ? 2 : 0; u.hit = G.t;
  if (rnd() < .3) puff(x - lado + .5, y + .2, '#e8c860', 3, .6);
  return true;
}
// rodas de conversa: a feira primeiro, depois as ruas; quanto mais gente, mais rodas
const RODAS = [[-4, 6], [4, 6], [0, 9], [-9, 7], [9, 7], [0, -12], [-12, 0], [12, 1]];
function compras(u, v, i) {
  const c = clock(), turno = G.t / 1600 | 0; if (c < .05 || c > .6 || (u.id + turno) % 3 === 0) return false;
  const sorte = u.id * 7 + turno * 3, quantas = Math.max(2, Math.min(RODAS.length, Math.round((v.pop || 0) / 8)));
  if (sorte % 3 === 0) { // comprar numa banca, na loja ou na taverna
    const l = [...MERCADO.bancas, MERCADO.loja, MERCADO.taverna], [a, b] = l[sorte % l.length], j = at((v.x | 0) + a + (u.id % 3) - 1, (v.y | 0) + b + 1);
    if (rnd() < .2) emote(u, pick(['balao', 'feliz', 'pao']));
    return goNear(u, i, j, 1, 'comprar', 90);
  }
  const [a, b] = RODAS[sorte % quantas], ang = (u.id % 6) * 1.047, x = (v.x | 0) + a + .5 + Math.cos(ang) * 1.3, y = (v.y | 0) + b + .7 + Math.sin(ang);
  if (Math.hypot(x - u.x, y - u.y) > 1) { const j = at(x | 0, y | 0); return go(u, find(i, u.k, t => t === j, 3000), 'ir conversar', 1); }
  stepTo(u, x, y, .2); u.act = 'conversar'; u.path = null; u.w = 60; u.dir = Math.cos(ang) > 0 ? 2 : 0;
  if (rnd() < .2) emote(u, pick(['fala', 'fala', 'feliz', 'nota']));
  return true;
}
// ---- desenho ----
// praça redonda: terra batida com borda irregular, pedrinhas, florzinhas, trilho de pedra no meio e roda de pedra no chafariz
const PRACA = { dy: 6, rx: 11, ry: 5.6 };
const naPraca = (v, x, y, f = 1) => ((x - (v.x | 0)) / (PRACA.rx * f)) ** 2 + ((y - (v.y | 0) - PRACA.dy) / (PRACA.ry * f)) ** 2 <= 1;
const naFeira = (x, y) => { const v = G.central && vils.get(G.central.v); return !!v && naPraca(v, x, y); };
let pracaArt = null;
function chaoPraca() {
  if (pracaArt) return pracaArt;
  const w = (PRACA.rx * 2 + 2) * T, h = (PRACA.ry * 2 + 2) * T | 0, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const b = (cor, x, y, a, l) => { g.fillStyle = cor; g.fillRect(x, y, a, l); }, mx = w / 2, my = h / 2;
  const d = (x, y) => { const a = x - mx, q = y - my, t = Math.atan2(q, a); return Math.hypot(a / (PRACA.rx * T), q / (PRACA.ry * T)) * (1 + .05 * Math.sin(t * 7) + .03 * Math.sin(t * 17)); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = d(x, y), n = h2(x, y, 71), m = h2(x >> 2, y >> 2, 72);
    if (r < .86 || r < .95 && n < (.95 - r) * 11) b(n < .08 ? '#a87c4c' : n > .94 ? '#d9b47c' : m < .3 ? '#b98f5a' : '#c49a63', x, y, 1, 1);
    else if (r < 1.04 && n < (1.04 - r) * 4) b(n < .1 ? '#8f8a4a' : '#a58c55', x, y, 1, 1); }
  const pedra = (x, y, a, l) => { b('#6f6878', x, y + 1, a, l); b('#aaa3b4', x, y, a, l); b('#d2ccda', x, y, a - 1, 1); };
  for (let n = 0; n < 130; n++) { const x = h2(n, 1, 73) * w | 0, y = h2(n, 2, 73) * h | 0; if (d(x, y) < .92) pedra(x, y, h2(n, 3, 73) < .25 ? 3 : 2, 1); }
  for (let n = 0; n < 150; n++) { const t = h2(n, 4, 74) * 6.283, r = .84 + h2(n, 5, 74) * .22, x = mx + Math.cos(t) * r * PRACA.rx * T | 0, y = my + Math.sin(t) * r * PRACA.ry * T | 0;
    if (Math.abs(x - mx) < 8) continue; b('#4f8f3a', x, y, 1, 3); b('#6fb04a', x - 1, y + 1, 1, 2); b('#6fb04a', x + 1, y + 1, 1, 2);
    if (n % 2) { const cor = ['#fff1f6', '#ff8ac8', '#ffd23f', '#c79bff'][n % 4 + (n % 8 > 3 ? 0 : 0)] || '#ff8ac8'; b(cor, x - 1, y - 1, 3, 1); b(cor, x, y - 2, 1, 3); b('#ffb02e', x, y - 1, 1, 1); } }
  // trilho de pedra do castelo ao portão e roda de pedra em volta do chafariz
  for (let y = 2; y < h - 6; y += 4) for (let k = 0; k < 2; k++) { const x = mx - 7 + k * 7 + (h2(k, y, 75) * 2 | 0) + ((y >> 2) % 2); if (d(x + 3, y) < 1.02) pedra(x, y, 5, 3); }
  const fy = my + (MERCADO.fonte[1] - PRACA.dy) * T + 1;
  for (const [raio, qt] of [[19, 26], [14, 19], [9, 12]]) for (let n = 0; n < qt; n++) { const t = n / qt * 6.283 + raio; pedra(Math.round(mx + Math.cos(t) * raio - 2), Math.round(fy + Math.sin(t) * raio * .7 - 1), 4, 3); }
  return pracaArt = c;
}
function drawChaoCidade() {
  for (const v of vils.values()) {
    if (ehCentral(v) && cidade(v)) { const c = chaoPraca(); cx.drawImage(c, (v.x | 0) * T + 4 - (c.width >> 1), ((v.y | 0) + PRACA.dy) * T + 4 - (c.height >> 1)); }
    const q = v.quartel; if (!q) continue;
    const x0 = X(q) * T - 3, y0 = Y(q) * T - 2, w = QUARTEL.w * T + 6, h = QUARTEL.h * T + 4;
    cx.fillStyle = '#c9a56a'; cx.fillRect(x0, y0, w, h); cx.fillStyle = '#b8905a';
    for (let n = 0; n < 60; n++) cx.fillRect(x0 + (n * 37) % (w - 2), y0 + (n * 23) % (h - 1), 2, 1);
    const pau = (x, y) => { cx.fillStyle = '#3a2430'; cx.fillRect(x, y - 4, 3, 6); cx.fillStyle = '#a5703c'; cx.fillRect(x + 1, y - 3, 1, 4); };
    cx.fillStyle = '#7a4a2a'; cx.fillRect(x0, y0 - 2, w, 1); cx.fillRect(x0, y0 + h - 2, 20, 1); cx.fillRect(x0 + 36, y0 + h - 2, w - 36, 1); cx.fillRect(x0, y0, 1, 14); cx.fillRect(x0, y0 + 32, 1, h - 32); cx.fillRect(x0 + w - 1, y0, 1, h);
    for (let a = 0; a < w; a += 6) { pau(x0 + a, y0); if (a < 18 || a > 34) pau(x0 + a, y0 + h); }
    for (let b = 6; b < h; b += 6) { pau(x0 + w - 2, y0 + b); if (b < 14 || b > 32) pau(x0 - 1, y0 + b); }
  }
}
const decoAntes = decoSprites; decoArt = null;
decoSprites = function () {
  const a = decoAntes(); if (typeof igTela !== 'function') { setTimeout(() => decoArt = null); return a; } // igreja.js ainda não carregou
  a[DC.ALOJ] = igTela(40, 28, (r, trap) => { // alojamento de pedra e madeira, telhado vermelho
    r('#b9b2c4', 3, 13, 34, 13); r('#dcd8e8', 3, 13, 34, 1); r('#8d86a0', 33, 13, 4, 13); trap('#b0483a', 20, 3, 13, 12, 19); for (let y = 5; y < 13; y += 3) r('#8c3433', 6, y, 28, 1);
    r('#7a4a2a', 17, 17, 7, 9); r('#3a2440', 20, 17, 1, 9); for (const x of [6, 11, 27, 31]) { r('#ffd98a', x, 17, 3, 4); r('#3a2440', x + 1, 17, 1, 4); }
    r('#ffd23f', 18, 8, 5, 5); r('#b0483a', 20, 9, 1, 3); r('#8d86a0', 3, 25, 34, 1);
  });
  a[DC.BONECO] = igTela(12, 15, r => { // boneco de palha na estaca
    r('#7a4a2a', 5, 8, 2, 7); r('#54301f', 3, 13, 6, 1); r('#7a4a2a', 1, 6, 10, 1); r('#e8c860', 3, 5, 6, 5); r('#c9a040', 3, 8, 6, 1); r('#e8c860', 4, 1, 4, 4); r('#c9a040', 4, 4, 4, 1); r('#e8c860', 1, 5, 2, 3); r('#e8c860', 9, 5, 2, 3); r('#c0394b', 5, 6, 2, 2);
  });
  a[DC.ARMAS] = igTela(14, 13, r => { // cavalete de armas
    r('#7a4a2a', 1, 8, 12, 2); r('#7a4a2a', 2, 8, 1, 5); r('#7a4a2a', 11, 8, 1, 5); for (const x of [3, 7, 10]) { r('#c3c8d6', x, 1, 1, 9); r('#ffd23f', x - 1, 10, 3, 1); } r('#eef0f8', 3, 0, 1, 2);
  });
  a[DC.ESTANDARTE] = igTela(12, 22, r => { r('#7a4a2a', 2, 1, 1, 21); r('#ffd23f', 1, 0, 3, 2); r('#c0394b', 3, 3, 8, 9); r('#c0394b', 3, 12, 3, 2); r('#c0394b', 8, 12, 3, 2); r('#ffd23f', 6, 5, 2, 5); r('#ffd23f', 5, 6, 4, 2); });
  [['#c0394b', '#fff1d0'], ['#35618f', '#dcecff'], ['#2f7a52', '#f4e8a8']].forEach(([t, l], n) => { a[DC.BANCA + n] = igTela(18, 17, r => { // banca de feira com toldo listrado
    r('#7a4a2a', 2, 6, 1, 11); r('#7a4a2a', 15, 6, 1, 11); r('#a5703c', 1, 11, 16, 5); r('#54301f', 1, 14, 16, 1);
    for (let x = 0; x < 16; x += 2) { r(x % 4 ? l : t, x + 1, 2, 2, 5); r(x % 4 ? l : t, x + 1, 7, 1, 1); }
    for (const [x, c] of [[3, ['#ff5a5a', '#ffd23f', '#8fd14f'][n]], [7, ['#e8b060', '#c79bff', '#ff8a2b'][n]], [11, ['#8fd14f', '#5ec8f2', '#ff5a5a'][n]]]) { r(c, x, 9, 3, 2); r(c, x + 1, 8, 1, 1); }
  }); });
  a[DC.FONTEV] = igTela(24, 22, (r, trap, bola) => { // chafariz redondo de pedra
    bola('#8d86a0', 12, 16, 10, 4); bola('#d2ccda', 12, 15, 10, 4); bola('#5ec8f2', 12, 15, 8, 2); r('#bfeeff', 7, 15, 3, 1); r('#bfeeff', 15, 16, 3, 1);
    r('#b9b2c4', 10, 7, 4, 9); r('#8d86a0', 13, 7, 1, 9); bola('#d2ccda', 12, 7, 5, 2); bola('#5ec8f2', 12, 6, 3, 1); r('#bfeeff', 11, 1, 2, 5); for (const x of [6, 17]) { r('#bfeeff', x, 8, 1, 2); r('#5ec8f2', x, 11, 1, 3); }
  });
  return a;
};
