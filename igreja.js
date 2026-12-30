// Fé de cada reino, um templo por vila. Humanos: igreja, Padre Bento com passagens dos Evangelhos, cruzes à beira das estradas e o sino.
// Elfos: Árvore-Mãe. Anões: Grande Forja e ancestrais. Orcs: espíritos da guerra (crenças inventadas, com uma bênção pequena).
// v.ig = casa da porta do templo. O sacerdote não é uma unidade, então não luta nem pode ser atacado.
const IG_LUGARES = [];
for (let y = -20; y <= 20; y++) for (let x = -20; x <= 20; x++) if (Math.abs(x) >= 4 || y >= 4) IG_LUGARES.push([x, y]);
IG_LUGARES.sort((a, b) => Math.hypot(a[0], a[1] - 5) - Math.hypot(b[0], b[1] - 5));
const IG_PADRE = 5; // casas à direita da porta
const IG_PE = []; // o que o templo e o sacerdote ocupam
for (let y = -2; y <= 0; y++) for (let x = -3; x <= (y ? 3 : IG_PADRE); x++) IG_PE.push([x, y]);
const igCasa = v => v.ig > 0 && v.r < 4;
function igLivre(v, x, y) {
  if (x < 5 || y < 10 || x > W - 7 || y > SH - 3) return false;
  return IG_PE.every(([a, b]) => { const j = at(x + a, y + b), o = obj[j]; return ter[j] >= 3 && ter[j] <= 7 && (!own[j] || own[j] === v.id) && (!o || isTree(o) || o === OB.FLOWER || o === OB.BUSH || o === OB.ROCK); });
}
function igrejaTick() {
  if (G.t % 100 !== 1) return;
  for (const v of vils.values()) {
    if (v.r > 3 || v.y >= SH) continue;
    const vx = v.x | 0, vy = v.y | 0, lojas = [shopSpot(v), tavernSpot(v)];
    const serve = (x, y) => igLivre(v, x, y) && lojas.every(s => s < 0 || Math.abs(X(s) - x - 1) > 5 || Math.abs(Y(s) - y + 1) > 2) && (!muroDe(v) || IG_PE.every(([a, b]) => Math.round(formaMuro(v.r, x + a - vx, y + b - vy)) !== muroR(v))) && IG_PE.every(([a, b]) => !noCastelo(x + a - vx, y + b - vy));
    if (v.ig > 0 && serve(X(v.ig), Y(v.ig))) { igLimpa(v); continue; }
    const p = IG_LUGARES.find(([a, b]) => serve(vx + a, vy + b));
    v.ig = p ? at(vx + p[0], vy + p[1]) : 0; if (v.ig) igLimpa(v);
  }
}
function igLimpa(v) { for (const [a, b] of IG_PE) { const j = at(X(v.ig) + a, Y(v.ig) + b); if (obj[j]) { obj[j] = 0; redraw(X(j), Y(j), 1); } } }
// casas e construções não são erguidas em cima da igreja
function igrejaOcupa(j) { for (const v of vils.values()) if (igCasa(v) && X(j) - X(v.ig) >= -5 && X(j) - X(v.ig) <= IG_PADRE + 1 && Y(j) - Y(v.ig) >= -3 && Y(j) - Y(v.ig) <= 1) return true; return false; }

// ---------- desenho ----------
let igArt = null;
// pincel: retângulos, trapézios e elipses em pixels inteiros; o contorno escuro é posto depois em volta de tudo
function igTela(w, h, desenha) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const r = (cor, x, y, a, b) => { g.fillStyle = cor; g.fillRect(x, y, a, b); };
  const trap = (cor, mx, y0, y1, m0, m1) => { for (let y = y0; y <= y1; y++) { const m = Math.round(m0 + (m1 - m0) * (y - y0) / Math.max(1, y1 - y0)); r(cor, mx - m, y, m * 2, 1); } };
  const bola = (cor, mx, my, rx, ry) => { for (let y = -ry; y <= ry; y++) { const m = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + .4)) ** 2))); r(cor, mx - m, my + y, m * 2, 1); } };
  desenha(r, trap, bola);
  const d = g.getImageData(0, 0, w, h), p = d.data, cheio = [];
  for (let i = 0; i < w * h; i++) cheio[i] = p[i * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!cheio[i] && (x && cheio[i - 1] || x < w - 1 && cheio[i + 1] || cheio[i - w] || cheio[i + w])) p.set([36, 22, 38, 255], i * 4); }
  g.putImageData(d, 0, 0); return c;
}
// humanos: igreja de pedra com torre, sino, rosácea, vitrais e contrafortes
function igIgreja() {
  return igTela(58, 76, (r, trap, bola) => {
    const pedra = '#eadfc6', luz = '#fbf3de', sombra = '#c5b597', junta = '#b3a284', telha = '#b0483a', telha2 = '#8c3433', ouro = '#ffd84a', ouro2 = '#c99a2e', vid = '#5ec8f2';
    const parede = (x, y, a, b) => { r(pedra, x, y, a, b); r(luz, x, y, 2, b); r(sombra, x + a - 3, y, 3, b); for (let j = y + 3; j < y + b; j += 4) for (let i = x + 2 + (j % 8 ? 0 : 4); i < x + a - 3; i += 8) r(junta, i, j, 3, 1); };
    const janela = (x, y) => { r('#7a6a55', x, y + 1, 5, 10); r('#7a6a55', x + 1, y, 3, 1); r(vid, x + 1, y + 2, 3, 8); r('#ff8ad8', x + 1, y + 4, 3, 2); r(ouro, x + 1, y + 7, 3, 1); r('#dff6ff', x + 1, y + 2, 1, 2); r('#7a6a55', x + 2, y + 1, 1, 10); r(luz, x - 1, y + 11, 7, 1); };
    // alas com telhado em fileiras de telhas
    for (let n = 0; n < 16; n++) { const x = 14 - Math.round(n * .8), y = 35 + n; r(n % 3 === 2 ? telha2 : telha, x, y, 58 - 2 * x, 1); if (n % 3 === 0) for (let i = x + (n % 2 ? 1 : 4); i < 56 - x; i += 6) r('#cf6650', i, y, 2, 1); }
    r(luz, 2, 51, 54, 1); parede(3, 52, 52, 20);
    // contrafortes
    for (const x of [2, 15, 39, 52]) { r(sombra, x, 55, 4, 17); r(pedra, x, 55, 2, 17); r(luz, x, 53, 4, 2); }
    for (const x of [8, 45]) janela(x, 56);
    // torre
    parede(19, 22, 20, 50); r(luz, 17, 34, 24, 2); r(junta, 17, 36, 24, 1); r(luz, 17, 21, 24, 2);
    r('#3a2440', 24, 25, 10, 9); r('#3a2440', 25, 24, 8, 1); r(ouro, 28, 26, 2, 1); r(ouro, 27, 27, 4, 3); r(ouro, 26, 30, 6, 1); r('#fff2a8', 27, 27, 1, 3); r(ouro2, 28, 31, 2, 2);
    // telhado pontudo e cruz
    trap(telha, 29, 7, 20, 1, 12); for (let y = 10; y < 21; y += 3) r(telha2, 29 - Math.round((y - 7) * .85), y, Math.round((y - 7) * 1.7), 1); r('#d8705a', 27, 10, 1, 9);
    r(ouro, 28, 0, 2, 8); r(ouro, 25, 2, 8, 2); r('#fff2a8', 28, 0, 1, 2);
    // rosácea
    bola('#7a6a55', 29, 43, 6, 5); bola(vid, 29, 43, 4, 3); r('#ff8ad8', 25, 43, 8, 1); r('#ff8ad8', 28, 40, 2, 7); r(ouro, 28, 42, 2, 3);
    // porta em arco com degraus
    r('#7a6a55', 22, 58, 14, 14); r('#7a6a55', 24, 55, 10, 3); r('#7a4a2a', 24, 59, 10, 13); r('#7a4a2a', 26, 57, 6, 2);
    for (const x of [26, 31]) r('#5c3620', x, 58, 1, 14); r('#3a2440', 29, 57, 1, 15); r(ouro, 27, 65, 1, 2); r(ouro, 31, 65, 1, 2);
    r(sombra, 20, 72, 18, 2); r(junta, 18, 74, 22, 1);
    // floreiras
    for (const x of [7, 44]) { r('#8a5a30', x, 69, 8, 3); for (let i = 0; i < 4; i++) { r('#3f9438', x + i * 2, 68, 2, 1); r(i % 2 ? '#ff5a6e' : '#fff2a8', x + i * 2, 67, 1, 1); } }
  });
}
// elfos: a Árvore-Mãe, com raízes, santuário de luz no tronco, pilares de pedra e lanternas
function igArvore() {
  return igTela(68, 76, (r, trap, bola) => {
    const casca = '#8a5a34', casca2 = '#6b4228', casca3 = '#a9744a', f0 = '#1f6e52', f1 = '#2f9a66', f2 = '#52bd73', f3 = '#93e092';
    // tronco largo, raízes e galhos
    trap(casca, 34, 40, 72, 7, 12); r(casca3, 27, 44, 3, 26); r(casca2, 40, 42, 4, 30);
    for (const [x, y, a] of [[18, 70, 8], [14, 72, 7], [42, 70, 8], [47, 72, 7], [28, 73, 5], [37, 73, 6]]) { r(casca, x, y, a, 2); r(casca2, x, y + 1, a, 1); }
    for (let n = 0; n < 8; n++) { r(casca, 24 - n, 43 - n, 5, 2); r(casca2, 40 + n, 43 - n, 5, 2); }
    for (const x of [31, 37]) for (let y = 42; y < 56; y += 5) r(casca2, x, y + (x % 2), 1, 3);
    // copa em cachos
    for (const [x, y, rx, ry] of [[34, 18, 22, 16], [16, 27, 15, 11], [52, 27, 15, 11], [24, 14, 14, 11], [45, 13, 14, 11], [34, 30, 17, 10]]) { bola(f0, x, y + 2, rx, ry); bola(f1, x - 1, y, rx - 1, ry - 2); bola(f2, x - 4, y - 3, Math.round(rx * .55), Math.round(ry * .45)); }
    for (let k = 0; k < 90; k++) { const x = 13 + (k * 37) % 42, y = 9 + (k * 23) % 24; r(k % 4 ? f2 : f3, x, y, 2, 1); if (k % 3 === 0) r(f0, x + 2, y + 2, 2, 1); }
    for (const [x, y] of [[13, 22], [25, 9], [43, 7], [55, 23], [34, 22], [48, 33], [21, 34]]) { r('#ffd6f0', x, y, 2, 2); r('#fff', x, y, 1, 1); }
    // lanternas penduradas
    for (const [x, y] of [[9, 37], [19, 40], [49, 40], [59, 37]]) { r(casca2, x + 1, y - 3, 1, 4); r('#fff6b8', x, y + 1, 3, 3); r('#ffd84a', x, y + 3, 3, 1); }
    // santuário no tronco
    r('#2b4a3a', 29, 58, 10, 15); r('#2b4a3a', 31, 55, 6, 3); r('#bff8ff', 31, 60, 6, 13); r('#bff8ff', 32, 58, 4, 2); r('#fff', 33, 62, 2, 9); r('#2f9a66', 33, 57, 2, 2);
    for (const [x, y] of [[28, 57], [39, 57], [30, 54], [37, 54]]) r(f2, x, y, 2, 3);
    // pedras rúnicas, flores e cogumelos
    for (const x of [3, 59]) { r('#c3bca6', x, 62, 6, 12); r('#c3bca6', x + 1, 60, 4, 2); r('#e4ddc6', x, 62, 2, 12); r('#5ef0c8', x + 2, 64, 2, 2); r('#5ef0c8', x + 3, 67, 1, 3); r(f1, x, 72, 6, 2); }
    for (const [x, c] of [[11, '#ff8ac8'], [23, '#fff2a8'], [44, '#c9a6ff'], [55, '#ff8ac8']]) { r(f1, x + 1, 72, 1, 3); r(c, x, 70, 3, 2); }
  });
}
// anões: a Grande Forja, salão de pedra com chaminé, fornalha, bigorna e estátuas dos ancestrais
function igForja() {
  return igTela(64, 68, (r, trap, bola) => {
    const p0 = '#5e5a6b', p1 = '#8b8796', p2 = '#aeaab8', ouro = '#ffd84a', cobre = '#c9732f';
    const blocos = (x, y, a, b) => { r(p1, x, y, a, b); r(p2, x, y, a, 1); r(p2, x, y, 2, b); r(p0, x + a - 3, y, 3, b); for (let j = y + 5; j < y + b; j += 5) { r(p0, x, j, a, 1); for (let i = x + 3 + (j % 10 ? 0 : 4); i < x + a - 2; i += 9) r(p0, i, j - 4, 1, 4); } };
    // chaminé
    blocos(42, 4, 10, 26); r(p2, 40, 2, 14, 4); r('#2b2638', 43, 2, 8, 2);
    // telhado de montanha, com pico
    trap('#6d4a86', 32, 12, 30, 6, 29); for (let y = 16; y <= 30; y += 4) r('#4f3466', 32 - Math.round(6 + (y - 12) * 1.28), y, Math.round(12 + (y - 12) * 2.56), 1);
    trap('#8a63a6', 24, 14, 28, 1, 6); r(ouro, 5, 30, 54, 2); r(cobre, 5, 32, 54, 1);
    // brasão: martelo
    bola(p0, 32, 22, 8, 7); bola(ouro, 32, 22, 6, 5); r('#7a4a2a', 31, 21, 2, 7); r(p0, 28, 19, 8, 3);
    // corpo
    blocos(7, 33, 50, 30);
    // colunas
    for (const x of [4, 52]) { blocos(x, 33, 8, 30); r(ouro, x - 1, 33, 10, 2); r(p2, x - 1, 61, 10, 3); }
    // portal da fornalha
    r(p0, 20, 40, 24, 23); r(p0, 23, 36, 18, 4); r(ouro, 23, 36, 18, 1); r(cobre, 20, 40, 3, 2); r(cobre, 41, 40, 3, 2); r('#2b1620', 23, 41, 18, 22); r('#2b1620', 25, 39, 14, 2); r('#6e2420', 25, 55, 14, 8); r('#c9472f', 27, 59, 10, 4);
    // estátuas dos ancestrais
    for (const x of [13, 45]) { r(p2, x + 1, 42, 4, 4); r(p0, x + 2, 43, 1, 1); r(p0, x + 4, 43, 1, 1); r(ouro, x + 1, 41, 4, 1); r('#dedbe6', x, 46, 6, 6); r('#dedbe6', x + 1, 52, 4, 2); r(p2, x, 52, 1, 7); r(p2, x + 5, 52, 1, 7); r(p0, x - 1, 59, 8, 3); }
    // degraus e bigorna
    r(p0, 10, 63, 44, 2); r(p1, 8, 65, 48, 2);
    r('#d5dae2', 25, 55, 14, 3); r('#d5dae2', 22, 55, 3, 2); r('#9aa2b0', 29, 58, 6, 3); r('#9aa2b0', 26, 61, 12, 3); r('#7a4a2a', 40, 56, 2, 8); r('#9aa2b0', 38, 54, 6, 3);
  });
}
// orcs: santuário dos espíritos, com o grande totem, crânios, estandartes, tendas, tambores e fogueiras
function igTotem() {
  return igTela(68, 74, (r, trap, bola) => {
    const m0 = '#5a3420', m1 = '#8a5530', m2 = '#b07442', couro = '#b56b42', couro2 = '#8a4a30', verm = '#c9472f', osso = '#f4ecd8', osso2 = '#cfc3a4', ouro = '#ffd84a';
    // chão batido e paliçada
    bola('#9a7a52', 34, 68, 32, 5);
    for (const x of [1, 6, 11, 53, 58, 63]) { r(m1, x, 52 - (x % 3), 4, 16 + (x % 3)); r(m2, x, 52 - (x % 3), 1, 16); trap(m2, x + 2, 49 - (x % 3), 51 - (x % 3), 1, 2); }
    // tendas de couro
    for (const mx of [13, 55]) { trap(couro, mx, 40, 66, 1, 12); for (let n = 0; n < 26; n++) { r(couro2, mx + Math.round(n * .2), 40 + n, 2, 1); r(couro2, mx - Math.round(n * .45), 40 + n, 1, 1); } trap('#3a2028', mx, 53, 66, 1, 5); r(m0, mx - 2, 35, 1, 6); r(m0, mx + 1, 36, 1, 5); r(osso, mx - 7, 56, 3, 1); r(osso, mx + 5, 56, 3, 1); }
    // grande totem: três rostos empilhados
    r(m1, 27, 16, 14, 50); r(m2, 27, 16, 3, 50); r(m0, 37, 16, 4, 50);
    for (const [y, c] of [[19, verm], [34, '#4f8a3c'], [49, '#3d6fa8']]) { r(m0, 26, y - 3, 16, 2); r(c, 29, y, 10, 3); r(m0, 29, y + 2, 4, 3); r(m0, 35, y + 2, 4, 3); r(ouro, 30, y + 3, 2, 1); r(ouro, 36, y + 3, 2, 1); r(m2, 33, y + 4, 2, 4); r('#2b1620', 30, y + 8, 8, 3); r(osso, 30, y + 8, 1, 2); r(osso, 37, y + 8, 1, 2); r(osso, 33, y + 10, 2, 1); }
    // asas do totem
    for (let n = 0; n < 13; n++) { r(n % 3 ? verm : ouro, 25 - n, 29 + Math.round(n * .3), 1, 7 - (n >> 2)); r(n % 3 ? verm : ouro, 42 + n, 29 + Math.round(n * .3), 1, 7 - (n >> 2)); }
    // crânio de fera com chifres
    bola(osso, 34, 9, 7, 6); r(osso, 30, 13, 8, 4); r(osso2, 37, 6, 3, 8); r('#2b1620', 29, 8, 3, 3); r('#2b1620', 36, 8, 3, 3); r('#2b1620', 33, 12, 2, 2); r(osso2, 31, 15, 1, 2); r(osso2, 34, 15, 1, 2); r(osso2, 36, 15, 1, 2);
    for (let n = 0; n < 9; n++) { const y = 8 - Math.round(n * n / 11); r(osso, 27 - n, y, 2, 3 - (n >> 3)); r(osso, 39 + n, y, 2, 3 - (n >> 3)); }
    // estandartes
    for (const x of [21, 45]) { r(m0, x, 40, 2, 27); r(osso, x - 1, 37, 4, 3); r(verm, x === 21 ? x - 4 : x + 2, 42, 4, 11); r(ouro, x === 21 ? x - 3 : x + 3, 45, 2, 3); }
    // tambores e pedras da fogueira
    for (const x of [18, 42]) { r(couro2, x, 63, 9, 8); r(osso, x, 61, 9, 3); r(ouro, x, 66, 9, 1); for (let i = 1; i < 9; i += 3) r(m0, x + i, 64, 1, 7); }
    for (const x of [29, 32, 36]) r('#8b8796', x, 70, 3, 2);
  });
}
function igSprites() {
  if (igArt) return igArt;
  const padre = spr(['..hhhh..', '..hssh..', '..sese..', '..kwwk..', '.kkyykk.', '.skyykb.', '..kkkk..', '..kkkk..'], { h: '#8a8a92', s: '#e8b88a', e: '#241626', k: '#2b2638', w: '#ffffff', y: '#ffd84a', b: '#a8433a' });
  const cruz = spr(['..kk..', '.kwwk.', 'kkwwkk', 'kwwwwk', 'kkwwkk', '.kwwk.', '.kwwk.', 'kssssk'], { k: '#241626', w: '#b07a45', s: '#8d8a96' });
  const druida = spr(['...ll...', '..hssh..', '.ssesess', '..hggh..', '.gggyggw', '.sgggggw', '..gggg.w', '..gggg.w'], { l: '#7ed68f', h: '#f2e6a0', s: '#f3d2ae', e: '#241626', g: '#2f9e6a', y: '#fffbd0', w: '#8a5a30' });
  const ferreiro = spr(['..mmmm..', '.mssssm.', '.bsesebm', '.bbbbbbm', 'pbbbbbpw', 'sppbbpsw', '..kk.kk.'], { m: '#c9ced4', s: '#e8a878', e: '#241626', b: '#c9682f', p: '#7a4a8a', k: '#2b2638', w: '#8a5a30' });
  const xama = spr(['r.r..r.r', '.rffffr.', '..vevev.', '..vwvwv.', 'vvbbbbvw', 'vvbyybvw', '.vbbbbvw', '..bbbb.w', '..v..v.w'], { r: '#d93a2c', f: '#f4ecd8', v: '#5d9e45', e: '#241626', w: '#f4ecd8', b: '#6b4429', y: '#ffd84a' });
  return igArt = { templos: [igIgreja(), igArvore(), igForja(), igTotem()], gente: [padre, druida, ferreiro, xama], cruz };
}
// o que se mexe em cada templo: velas e vitrais à noite, fumaça, brasas, chamas e luzes dos espíritos
function igVida(r, px, py) {
  const noite = typeof escuro === 'function' ? escuro() : 0, brilho = (cor, x, y, raio, a) => { cx.globalAlpha = a * .35; cx.fillStyle = cor; cx.fillRect(px + x - raio, py + y - raio, raio * 2, raio * 2); cx.globalAlpha = a; cx.fillRect(px + x - 1, py + y - 1, 2, 2); cx.globalAlpha = 1; };
  const sobe = (cor, x, y, n, alt, lado, t) => { for (let k = 0; k < n; k++) { const q = (frame / t + k / n) % 1; cx.globalAlpha = 1 - q; cx.fillStyle = cor; cx.fillRect(Math.round(px + x + Math.sin(q * 7 + k * 2) * lado), Math.round(py + y - q * alt), t > 80 ? 3 : 1, t > 80 ? 3 : 1); } cx.globalAlpha = 1; };
  const chama = (x, y) => { const f = S.fire[((frame >> 3) + x) % 2]; cx.drawImage(f, px + x - (f.width >> 1), py + y - f.height); };
  if (r === 0 && noite > .25) { for (const [x, y] of [[10, 61], [47, 61], [29, 43]]) brilho('#ffe27a', x, y, 4, .7 + .1 * Math.sin(frame / 20 + x)); }
  if (r === 1) { brilho('#bff8ff', 34, 65, 7, .5 + .25 * Math.sin(frame / 18)); sobe('#fffbd0', 14, 60, 4, 34, 8, 70); sobe('#bff8ff', 54, 60, 4, 34, 8, 76); if (noite > .25) for (const [x, y] of [[10, 39], [20, 42], [50, 42], [60, 39]]) brilho('#fff6b8', x, y, 4, .8); }
  if (r === 2) { sobe('#d9d5e0', 46, 1, 4, 18, 4, 110); chama(28, 55); chama(36, 55); brilho('#ff8a1f', 32, 50, 9, .3 + .15 * Math.sin(frame / 9)); sobe('#ffd84a', 32, 50, 5, 18, 7, 45); }
  if (r === 3) { chama(34, 71); chama(3, 50); chama(65, 50); brilho('#ff8a1f', 34, 67, 7, .25 + .1 * Math.sin(frame / 8)); sobe('#7dffb0', 34, 30, 5, 34, 16, 90); }
}
let igHumanas = [], igTemplos = [], igQuadro = -1;
function drawFe(y, x0, x1) {
  if (igQuadro !== frame) { igQuadro = frame; igTemplos = [...vils.values()].filter(v => v.r < 4 && v.y < SH); igHumanas = igTemplos.filter(v => v.r === 0); }
  if (!igTemplos.length) return;
  const A = igSprites();
  // cruzes pelo caminho: beira de estrada perto das vilas humanas (lugar fixo, nada é salvo)
  for (let x = x0; x <= x1; x++) {
    const i = y * W + x; if (y >= SH || obj[i] || ter[i] < 3 || ter[i] > 7 || h2(x, y, 57) > .045) continue;
    if (obj[i - 1] !== OB.ROAD && obj[i + 1] !== OB.ROAD && obj[i - W] !== OB.ROAD && obj[i + W] !== OB.ROAD) continue;
    if (!igHumanas.some(v => Math.hypot(v.x - x, v.y - y) < muroR(v) + 12) || igrejaOcupa(i)) continue;
    cx.fillStyle = 'rgba(30,20,60,.22)'; cx.fillRect(x * T + 1, y * T + 7, 7, 2); cx.drawImage(A.cruz, x * T + 1, y * T);
  }
  for (const v of igTemplos) {
    if (!v.ig || Y(v.ig) !== y) continue;
    const c = A.templos[v.r], px = X(v.ig) * T + 4 - (c.width >> 1), py = y * T + 8 - c.height;
    cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(px + 3, py + c.height - 3, c.width - 4, 5); cx.drawImage(c, px, py);
    igVida(v.r, px, py);
    const qx = (X(v.ig) + IG_PADRE) * T + 4, qy = y * T + 8;
    cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(qx - 4, qy - 1, 9, 2); const s = A.gente[v.r]; cx.drawImage(s, qx - (s.width >> 1), qy - s.height);
    if (typeof nomeFixo === 'function') nomeFixo(FES[v.r].nome, qx, qy - s.height - 1);
  }
}

// ---------- conversa e sino ----------
const PALAVRAS = [
  ['Jesus disse: “Amarás o teu próximo como a ti mesmo.” (Mateus 22:39)', 'Comece por quem está ao seu lado.'],
  ['Jesus disse: “Eu sou a luz do mundo; quem me segue não andará em trevas.” (João 8:12)', 'Nenhuma noite é longa demais.'],
  ['Jesus disse: “Eu sou o caminho, e a verdade, e a vida.” (João 14:6)', 'Quem se perde pode sempre voltar.'],
  ['Jesus disse: “Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei.” (Mateus 11:28)', 'Descanse um pouco, viajante.'],
  ['Jesus disse: “Bem-aventurados os pacificadores, porque eles serão chamados filhos de Deus.” (Mateus 5:9)', 'A paz também pede coragem.'],
  ['Jesus disse: “Pedi, e dar-se-vos-á; buscai, e encontrareis; batei, e abrir-se-vos-á.” (Mateus 7:7)', 'Não desista de procurar.'],
  ['Jesus disse: “Que vos ameis uns aos outros; como eu vos amei a vós.” (João 13:34)', 'É assim que se reconhece um bom coração.'],
  ['Jesus disse: “Eu sou o bom Pastor; o bom Pastor dá a sua vida pelas ovelhas.” (João 10:11)', 'Proteja os que não podem se proteger.'],
  ['“Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.” (João 3:16)', 'Guarde isto consigo.'],
  ['Jesus disse: “Eis que eu estou convosco todos os dias, até à consumação dos séculos.” (Mateus 28:20)', 'Você não caminha sozinho.']
];
const FES = [
  { nome: 'Padre Bento', som: 'bell' },
  { nome: 'Druida Ilwen', som: 'chime', falas: ['A Árvore-Mãe lembra de cada semente.', 'Plante antes de colher, e a mata cuidará de você.', 'As raízes unem os que já foram aos que ainda virão.', 'Ouça o vento nas folhas: ele cura quem tem paciência.'], bencao: 'Cura da Árvore-Mãe' },
  { nome: 'Guardião Borin', som: 'anvil', falas: ['O fogo da Grande Forja nunca se apaga.', 'Nossos ancestrais martelaram o mundo. Honre o trabalho deles.', 'Aço bom se prova no calor; anão bom também.', 'Deixe sua arma junto à bigorna e peça força aos antigos.'], bencao: 'Arma abençoada (60 s)' },
  { nome: 'Xamã Urgak', som: 'drum', falas: ['Os tambores chamam os antepassados. Ouça!', 'O espírito da guerra ri dos covardes.', 'Cada totem guarda o nome de um guerreiro.', 'Antes da batalha, lembre por quem você luta.'], bencao: 'Força dos espíritos (25 s)' }
];
let igPalavra = 0, feCasa = 0;
const padreFala = () => { if (!feCasa) { const [p, e] = PALAVRAS[igPalavra % PALAVRAS.length]; return `${p} ${e}`; } const l = FES[feCasa].falas; return l[igPalavra % l.length]; };
const feVila = u => u && u.y < SH ? [...vils.values()].find(v => igCasa(v) && Math.hypot(X(v.ig) + IG_PADRE + .5 - u.x, Y(v.ig) + .8 - u.y) < 3.5) : null;
const padrePerto = u => { const v = feVila(u); if (v) feCasa = v.r; return !!v; };
function padreRetrato() { const q = document.createElement('canvas'); q.width = q.height = 11; const g = q.getContext('2d'); g.fillStyle = '#4d3159'; g.fillRect(0, 0, 11, 11); g.drawImage(igSprites().gente[feCasa], 1, 2); return q.toDataURL(); }
const padreAcoes = () => [[feCasa ? 'Outra fala' : 'Outra passagem', () => { igPalavra++; }], feCasa ? [FES[feCasa].bencao, () => cmd('fe')] : ['Tocar o sino', () => playSnd(EFFECT, 'bell', 3)]];
// bênção pequena dos templos (roda no anfitrião), uma a cada 2 minutos
function bencaoFe(p, u) {
  const v = feVila(u); if (!v || !v.r) return tell(p, 'Chegue perto do sacerdote');
  if (u.feT > G.t) return tell(p, `Os espíritos descansam: espere ${Math.ceil((u.feT - G.t) / 20)} s`);
  u.feT = G.t + 2400;
  if (v.r === 1) { u.hp = maxHp(u); u.ef = {}; u.sick = 0; }
  else { u.feAtk = v.r === 2 ? 1.15 : 1.25; u.feAte = G.t + (v.r === 2 ? 1200 : 500); }
  puff(u.x, u.y - .6, ['', '#7ed68f', '#ffd84a', '#d93a2c'][v.r], 16, 1); tell(p, FES[v.r].bencao);
}

if (typeof EFFECT !== 'undefined') Object.assign(EFFECT, {
  bell: t => [0, 1.1, 2.2].forEach(d => [[392, .16], [784, .07], [1175, .035]].forEach(([f, v]) => tone(f, 1.5, 'sine', v, t + d, sfxG))),
  chime: t => [880, 1109, 1319].forEach((f, n) => tone(f, .9, 'sine', .06, t + n * .25, sfxG)),
  anvil: t => [0, .45].forEach(d => [1500, 2350].forEach(f => tone(f, .25, 'triangle', .05, t + d, sfxG))),
  drum: t => [0, .35, .55, .9].forEach(d => tone(70, .22, 'sine', .3, t + d, sfxG))
});
let sinoPerto = null, sinoDia = null;
// o som do templo toca ao chegar perto; o sino da igreja também ao amanhecer
function sinoTick() {
  if (typeof cam === 'undefined' || typeof cv === 'undefined' || under) return;
  const x = cam.x / T, y = cam.y / T, v = [...vils.values()].find(v => igCasa(v) && Math.hypot(X(v.ig) - x, Y(v.ig) - y) < 9), dia = nightness() < .3;
  if (v && (sinoPerto !== v.r || !v.r && dia && sinoDia === false)) playSnd(EFFECT, FES[v.r].som, 45);
  sinoPerto = v ? v.r : null; sinoDia = dia;
}
if (typeof document !== 'undefined' && typeof EFFECT !== 'undefined') setInterval(sinoTick, 1000);
