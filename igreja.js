// Fé de cada reino, um templo por vila. Humanos: igreja, Padre Bento com passagens dos Evangelhos, cruzes à beira das estradas e o sino.
// Elfos: Árvore-Mãe. Anões: Grande Forja e ancestrais. Orcs: espíritos da guerra (crenças inventadas, com uma bênção pequena).
// v.ig = casa da porta do templo. O sacerdote não é uma unidade, então não luta nem pode ser atacado.
const IG_LUGARES = [];
for (let y = -20; y <= 20; y++) for (let x = -20; x <= 20; x++) if (Math.abs(x) >= 3 || y >= 3) IG_LUGARES.push([x, y]);
IG_LUGARES.sort((a, b) => Math.hypot(a[0], a[1] - 5) - Math.hypot(b[0], b[1] - 5));
const IG_PADRE = 3; // casas à direita da porta
const IG_PE = []; // o que o templo e o sacerdote ocupam
for (let y = -1; y <= 0; y++) for (let x = -2; x <= (y ? 2 : IG_PADRE); x++) IG_PE.push([x, y]);
const igCasa = v => v.ig > 0 && v.r < 4;
function igLivre(v, x, y) {
  if (x < 4 || y < 8 || x > W - 5 || y > SH - 3) return false;
  return IG_PE.every(([a, b]) => { const j = at(x + a, y + b), o = obj[j]; return ter[j] >= 3 && ter[j] <= 7 && (!own[j] || own[j] === v.id) && (!o || isTree(o) || o === OB.FLOWER || o === OB.BUSH || o === OB.ROCK); });
}
function igrejaTick() {
  if (G.t % 100 !== 1) return;
  for (const v of vils.values()) {
    if (v.r > 3 || v.y >= SH) continue;
    const vx = v.x | 0, vy = v.y | 0, lojas = [shopSpot(v), tavernSpot(v)];
    const serve = (x, y) => igLivre(v, x, y) && lojas.every(s => s < 0 || Math.abs(X(s) - x) > 4 || Math.abs(Y(s) - y + 1) > 2) && (!muroDe(v) || IG_PE.every(([a, b]) => Math.round(formaMuro(v.r, x + a - vx, y + b - vy)) !== muroR(v))) && IG_PE.every(([a, b]) => !noCastelo(x + a - vx, y + b - vy));
    if (v.ig > 0 && serve(X(v.ig), Y(v.ig))) { igLimpa(v); continue; }
    const p = IG_LUGARES.find(([a, b]) => serve(vx + a, vy + b));
    v.ig = p ? at(vx + p[0], vy + p[1]) : 0; if (v.ig) igLimpa(v);
  }
}
function igLimpa(v) { for (const [a, b] of IG_PE) { const j = at(X(v.ig) + a, Y(v.ig) + b); if (obj[j]) { obj[j] = 0; redraw(X(j), Y(j), 1); } } }
// casas e construções não são erguidas em cima da igreja
function igrejaOcupa(j) { for (const v of vils.values()) if (igCasa(v) && X(j) - X(v.ig) >= -4 && X(j) - X(v.ig) <= IG_PADRE + 1 && Y(j) - Y(v.ig) >= -2 && Y(j) - Y(v.ig) <= 1) return true; return false; }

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
// humanos: igreja de pedra com torre, sino, rosácea e vitrais
function igIgreja() {
  return igTela(40, 52, (r, trap, bola) => {
    const pedra = '#eadfc6', luz = '#fbf3de', sombra = '#c5b597', escura = '#7a6a55', telha = '#b0483a', telha2 = '#8c3433', ouro = '#ffd84a', vid = '#5ec8f2';
    const parede = (x, y, a, b) => { r(pedra, x, y, a, b); r(luz, x, y, 1, b); r(sombra, x + a - 2, y, 2, b); };
    for (let n = 0; n < 11; n++) { const x = 10 - Math.round(n * .8); r(n % 3 === 2 ? telha2 : telha, x, 24 + n, 40 - 2 * x, 1); }
    r(luz, 1, 35, 38, 1); parede(2, 36, 36, 13);
    for (const x of [1, 11, 27, 37]) { r(sombra, x, 39, 2, 10); r(luz, x, 38, 2, 1); }
    for (const x of [6, 31]) { r(escura, x, 39, 3, 1); r(escura, x - 1, 40, 5, 7); r(vid, x, 40, 3, 6); r('#ff8ad8', x, 42, 3, 1); r(ouro, x, 44, 3, 1); r(luz, x - 1, 47, 5, 1); }
    parede(13, 16, 14, 33); r(luz, 12, 24, 16, 1); r(luz, 12, 15, 16, 2);
    r('#3a2440', 17, 18, 6, 6); r('#3a2440', 18, 17, 4, 1); r(ouro, 19, 19, 2, 1); r(ouro, 18, 20, 4, 2); r(ouro, 17, 22, 6, 1); r('#c99a2e', 19, 23, 2, 1);
    trap(telha, 20, 6, 14, 1, 8); for (const y of [9, 12]) r(telha2, 20 - (y - 5), y, (y - 5) * 2, 1);
    r(ouro, 19, 0, 2, 7); r(ouro, 17, 2, 6, 2);
    bola(escura, 20, 30, 4, 3); bola(vid, 20, 30, 2, 2); r('#ff8ad8', 18, 30, 4, 1); r(ouro, 19, 29, 2, 3);
    r(escura, 15, 39, 10, 10); r(escura, 17, 37, 6, 2); r('#7a4a2a', 16, 40, 8, 9); r('#7a4a2a', 18, 38, 4, 2); r('#3a2440', 20, 38, 1, 11); r(ouro, 18, 44, 1, 2); r(ouro, 22, 44, 1, 2);
    r(sombra, 14, 49, 12, 1); r(escura, 13, 50, 14, 1);
  });
}
// elfos: a Árvore-Mãe, um carvalho grande como os do mapa, com raízes, porta de luz e lanternas
function igArvore() {
  return igTela(42, 50, (r, trap, bola) => {
    const l = '#8fd14f', g = '#4fa83d', d = '#2f7a3b', t = '#7a4a2a', T = '#54301f';
    // tronco à mostra, raízes
    trap(t, 21, 29, 47, 4, 6); r(T, 23, 29, 3, 19); r(T, 26, 43, 1, 5);
    r(t, 12, 47, 7, 2); r(T, 24, 47, 7, 2); r(t, 10, 48, 4, 1); r(T, 29, 48, 4, 1);
    // copa redonda, clara em cima à esquerda e escura embaixo
    const copa = [[21, 16, 14, 13], [11, 21, 10, 9], [31, 21, 10, 9], [15, 11, 9, 9], [28, 11, 9, 9], [21, 25, 12, 7]];
    for (const [x, y, rx, ry] of copa) bola(d, x, y + 1, rx, ry);
    for (const [x, y, rx, ry] of copa) bola(g, x - 1, y - 1, rx - 1, ry - 2);
    for (const [x, y, rx, ry] of [[14, 9, 6, 4], [24, 7, 5, 3], [9, 18, 4, 3], [20, 16, 5, 3], [31, 16, 4, 3]]) bola(l, x, y, rx, ry);
    for (const [x, y] of [[18, 21], [27, 22], [12, 26], [33, 25], [23, 12], [30, 9], [8, 23]]) { r(d, x, y, 3, 1); r(d, x + 1, y + 1, 1, 1); }
    // porta de luz no tronco
    r(T, 18, 39, 6, 9); r(T, 19, 38, 4, 1); r('#bff8ff', 19, 40, 4, 8); r('#fff', 20, 41, 1, 6);
    // flores
    for (const [x, c] of [[6, '#ff8ac8'], [33, '#fff2a8']]) { r(g, x + 1, 47, 1, 2); r(c, x, 45, 3, 2); }
  });
}
// anões: a Grande Forja, salão de pedra com chaminé, fornalha e bigorna
function igForja() {
  return igTela(42, 44, (r, trap, bola) => {
    const p0 = '#5e5a6b', p1 = '#8b8796', p2 = '#aeaab8', ouro = '#ffd84a';
    r(p1, 29, 3, 6, 17); r(p2, 29, 3, 2, 17); r(p2, 28, 2, 8, 2);
    trap('#6d4a86', 21, 8, 19, 4, 20); for (const y of [12, 16]) r('#4f3466', 21 - Math.round(4 + (y - 8) * 1.45), y, Math.round(8 + (y - 8) * 2.9), 1);
    r(ouro, 1, 20, 40, 1); r('#c9732f', 1, 21, 40, 1);
    bola(p0, 21, 14, 5, 4); bola(ouro, 21, 14, 3, 3); r('#7a4a2a', 20, 13, 2, 5); r(p0, 19, 12, 5, 2);
    r(p1, 4, 22, 34, 18); r(p0, 35, 22, 3, 18);
    for (let y = 27; y < 40; y += 5) r(p0, 4, y, 34, 1);
    for (const x of [2, 34]) { r(p1, x, 22, 6, 18); r(p2, x, 22, 2, 18); r(p0, x + 4, 22, 2, 18); r(ouro, x, 22, 6, 1); r(p2, x - 1, 39, 8, 2); }
    r(p0, 12, 26, 18, 15); r(p0, 14, 24, 14, 2); r(ouro, 14, 24, 14, 1); r('#2b1620', 14, 28, 14, 13); r('#2b1620', 16, 26, 10, 2); r('#6e2420', 15, 36, 12, 5);
    r(p0, 6, 40, 30, 1); r(p1, 4, 41, 34, 2);
    r('#d5dae2', 17, 36, 9, 2); r('#d5dae2', 15, 36, 2, 1); r('#9aa2b0', 19, 38, 4, 2); r('#9aa2b0', 17, 40, 8, 2);
  });
}
// orcs: santuário dos espíritos, com totem, crânio de chifres, tendas e tambores
function igTotem() {
  return igTela(44, 48, (r, trap, bola) => {
    const m0 = '#5a3420', m1 = '#8a5530', m2 = '#b07442', couro = '#b56b42', couro2 = '#8a4a30', verm = '#c9472f', osso = '#f4ecd8', ouro = '#ffd84a';
    bola('#9a7a52', 22, 44, 20, 3);
    for (const mx of [8, 36]) { trap(couro, mx, 26, 43, 1, 7); for (let n = 0; n < 18; n++) r(couro2, mx + Math.round(n * .25), 26 + n, 1, 1); trap('#3a2028', mx, 35, 43, 1, 3); r(m0, mx - 1, 23, 1, 4); r(m0, mx + 1, 24, 1, 3); }
    r(m1, 17, 11, 10, 33); r(m2, 17, 11, 2, 33); r(m0, 24, 11, 3, 33);
    for (const [y, c] of [[14, verm], [24, '#4f8a3c'], [34, '#3d6fa8']]) { r(m0, 16, y - 2, 12, 1); r(c, 18, y, 8, 2); r(m0, 18, y + 2, 3, 2); r(m0, 23, y + 2, 3, 2); r(ouro, 19, y + 2, 1, 1); r(ouro, 24, y + 2, 1, 1); r('#2b1620', 19, y + 5, 6, 2); r(osso, 19, y + 5, 1, 1); r(osso, 24, y + 5, 1, 1); }
    for (let n = 0; n < 8; n++) { r(n % 3 ? verm : ouro, 15 - n, 20 + (n >> 2), 1, 5 - (n >> 2)); r(n % 3 ? verm : ouro, 28 + n, 20 + (n >> 2), 1, 5 - (n >> 2)); }
    bola(osso, 22, 6, 5, 4); r(osso, 19, 9, 6, 3); r('#2b1620', 19, 5, 2, 2); r('#2b1620', 23, 5, 2, 2); r('#2b1620', 21, 8, 2, 1);
    for (let n = 0; n < 6; n++) { const y = 5 - Math.round(n * n / 8); r(osso, 16 - n, y, 2, 2); r(osso, 27 + n, y, 2, 2); }
    for (const x of [11, 27]) { r(couro2, x, 41, 6, 5); r(osso, x, 39, 6, 2); r(ouro, x, 43, 6, 1); }
    for (const x of [19, 21, 23]) r('#8b8796', x, 46, 2, 1);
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
  if (r === 0 && noite > .25) for (const [x, y] of [[7, 43], [32, 43], [20, 30]]) brilho('#ffe27a', x, y, 3, .7 + .1 * Math.sin(frame / 20 + x));
  if (r === 1) { brilho('#bff8ff', 21, 43, 5, .45 + .2 * Math.sin(frame / 18)); sobe('#fffbd0', 8, 40, 3, 22, 5, 70); sobe('#fffbd0', 34, 40, 3, 22, 5, 76); for (const [x, y] of [[8, 31], [34, 31]]) { cx.fillStyle = '#54301f'; cx.fillRect(px + x, py + y - 4, 1, 4); cx.fillStyle = '#ffd84a'; cx.fillRect(px + x - 1, py + y, 3, 3); if (noite > .25) brilho('#fff6b8', x, y + 1, 4, .8); } }
  if (r === 2) { sobe('#d9d5e0', 31, 1, 3, 14, 3, 110); chama(18, 36); chama(24, 36); brilho('#ff8a1f', 21, 32, 6, .3 + .15 * Math.sin(frame / 9)); }
  if (r === 3) { chama(22, 47); brilho('#ff8a1f', 22, 44, 5, .25 + .1 * Math.sin(frame / 8)); sobe('#7dffb0', 22, 20, 4, 22, 11, 90); }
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
