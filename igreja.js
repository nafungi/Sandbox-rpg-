// Fé de cada reino, um templo por vila. Humanos: igreja, Padre Bento com passagens dos Evangelhos, cruzes à beira das estradas e o sino.
// Elfos: Árvore-Mãe. Anões: Grande Forja e ancestrais. Orcs: espíritos da guerra (crenças inventadas, com uma bênção pequena).
// v.ig = casa da porta do templo. O sacerdote não é uma unidade, então não luta nem pode ser atacado.
const IG_LUGARES = [];
for (let y = -20; y <= 20; y++) for (let x = -20; x <= 20; x++) if (Math.abs(x) >= 3 || y >= 3) IG_LUGARES.push([x, y]);
IG_LUGARES.sort((a, b) => Math.hypot(a[0], a[1] - 5) - Math.hypot(b[0], b[1] - 5));
const IG_PADRE = 2; // casas à direita da porta
const igCidade = v => typeof cidade === 'function' && cidade(v); // cidade tem templo; vila, capela ou santuário
const igBase = m => { const l = []; for (let y = -1; y <= 0; y++) for (let x = -m; x <= (y ? m : IG_PADRE); x++) l.push([x, y]); return l; };
const IG_PE_CIDADE = igBase(2), IG_PE_VILA = igBase(1);
const igPe = v => igCidade(v) ? IG_PE_CIDADE : IG_PE_VILA; // o que o templo e o sacerdote ocupam
// de quem é o templo: o do povo; o Reino Central (humano) tem igreja; cidades livres não têm
const igFe = v => v.r < 4 ? v.r : G.central && G.central.v === v.id ? 0 : -1;
const igCasa = v => v.ig > 0 && igFe(v) >= 0;
// quao: 0 = terreno vazio; 1 = pode tirar casa ou estrada; 2 = qualquer chão seco. Assim nenhuma vila fica sem templo.
function igLivre(v, x, y, quao) {
  if (x < 4 || y < 8 || x > W - 5 || y > SH - 3) return false;
  return igPe(v).every(([a, b]) => {
    const j = at(x + a, y + b), o = obj[j]; if (ter[j] < 3 || ter[j] > 7 || o === OB.CAMP || isBuilding(o) || o === OB.PORTAL || o === OB.STAIRS) return false;
    if (quao > 1) return true;
    if (own[j] && own[j] !== v.id && !quao) return false;
    return !o || isTree(o) || o === OB.FLOWER || o === OB.BUSH || o === OB.ROCK || quao > 0 && (o === OB.HOUSE || o === OB.ROAD || o === OB.FARM || o === OB.DECO);
  });
}
// cada vila e cidade tem o seu religioso, com nome próprio (v.sn = número do nome, fica para sempre)
const IG_NOMES = [
  ['Padre', 'Bento Matias Lourenço Tomé Anselmo Clemente Inácio Francisco Jerônimo Estevão Marcelo Vicente Sebastião Benedito Agostinho Damião Cipriano Raimundo Bartolomeu Cirilo'],
  ['Druida', 'Ilwen Faelar Sylvi Aerin Thandor Lirael Caelum Nimue Elandor Ysolde Arvel Mirith Loren Ithil Selwyn Amarië Galen Vanya Orin Elowen'],
  ['Guardião', 'Borin Durgan Thrain Balin Gromm Orik Dagnar Kildrak Harbek Morgran Thorek Bruni Vondal Rurik Ulfgar Gimbar Nori Falkrim Brokk Dolgan'],
  ['Xamã', 'Urgak Grommash Zulka Mogdur Raknar Ogra Thokk Bruga Narzug Urzul Gashnak Vorga Durbak Lagakh Shagra Muzgash Kurga Azog Ghorza Yazgra']
];
const igNome = v => { const [t, l] = IG_NOMES[igFe(v)], a = l.split(' '), n = v.sn || 0; return `${t} ${a[n % a.length]}${n >= a.length ? ' ' + ['II', 'III', 'IV', 'V'][(n / a.length | 0) - 1] : ''}`; };
function igBatiza() {
  const centro = G.central && G.central.v;
  for (const v of [...vils.values()].sort((a, b) => (b.id === centro) - (a.id === centro) || a.id - b.id)) {
    const fe = igFe(v); if (fe < 0 || v.sn !== undefined) continue;
    const usados = new Set([...vils.values()].filter(w => igFe(w) === fe).map(w => w.sn)); let n = 0; while (usados.has(n)) n++; v.sn = n;
  }
}
function igrejaTick() {
  if (G.t % 10 === 0) igBatiza();
  if (G.t % 100 !== 1 && !(G.t % 10 === 0 && [...vils.values()].some(v => !v.ig && igFe(v) >= 0))) return;
  for (const v of vils.values()) {
    if (igFe(v) < 0 || v.y >= SH) continue;
    // uma vez erguido o templo não muda de lugar; só sai se o chão sumir (água, lava) ou uma construção for posta em cima
    if (v.ig > 0 && igLivre(v, X(v.ig), Y(v.ig), 2)) { igLimpa(v); continue; }
    const vx = v.x | 0, vy = v.y | 0, lojas = [shopSpot(v), tavernSpot(v)];
    const fora = (x, y) => igPe(v).every(([a, b]) => !noCastelo(x + a - vx, y + b - vy) && !(typeof reservado === 'function' && (reservado(at(x + a, y + b)) || ehCentral(v) && Math.abs(x + a - vx) <= 1))) && lojas.every(s => s < 0 || Math.abs(X(s) - x) > 4 || Math.abs(Y(s) - y + 1) > 2)
      && ![...vils.values()].some(w => w !== v && w.ig > 0 && Math.abs(X(w.ig) - x) < 7 && Math.abs(Y(w.ig) - y) < 4);
    const semMuro = (x, y) => !muroDe(v) || igPe(v).every(([a, b]) => Math.round(formaMuro(v.r, x + a - vx, y + b - vy)) !== muroR(v));
    let p;
    for (const quao of [0, 1, 2]) if ((p = IG_LUGARES.find(([a, b]) => igLivre(v, vx + a, vy + b, quao) && fora(vx + a, vy + b) && (quao > 1 || semMuro(vx + a, vy + b))))) break;
    v.ig = p ? at(vx + p[0], vy + p[1]) : 0; if (v.ig) igLimpa(v);
  }
}
function igLimpa(v) { for (const [a, b] of igPe(v)) { const j = at(X(v.ig) + a, Y(v.ig) + b); if (obj[j]) { obj[j] = 0; redraw(X(j), Y(j), 1); } } }
// casas e construções não são erguidas em cima da igreja
function igrejaOcupa(j) { for (const v of vils.values()) if (igCasa(v) && X(j) - X(v.ig) >= (igCidade(v) ? -3 : -2) && X(j) - X(v.ig) <= IG_PADRE + 1 && Y(j) - Y(v.ig) >= -2 && Y(j) - Y(v.ig) <= 1) return true; return false; }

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
// Cidades têm o templo (até ~28x34); vilas, um modelo bem mais simples (~16x20).
// humanos: igreja com torre, sino e vitrais
function igIgreja() {
  return igTela(28, 36, (r, trap, bola) => {
    const pedra = '#eadfc6', luz = '#fbf3de', sombra = '#c5b597', telha = '#b0483a', telha2 = '#8c3433', ouro = '#ffd84a', vid = '#5ec8f2';
    for (let n = 0; n < 7; n++) { const x = 7 - n; r(n % 3 === 2 ? telha2 : telha, x, 18 + n, 28 - 2 * x, 1); }
    r(pedra, 2, 25, 24, 9); r(sombra, 23, 25, 3, 9); r(luz, 2, 25, 24, 1);
    for (const x of [4, 21]) { r(vid, x, 27, 2, 5); r('#ff8ad8', x, 29, 2, 1); }
    r(pedra, 9, 11, 10, 23); r(sombra, 17, 11, 2, 23); r(luz, 8, 10, 12, 1);
    r('#3a2440', 12, 12, 4, 4); r(ouro, 13, 13, 2, 2); r(ouro, 12, 15, 4, 1);
    trap(telha, 14, 5, 9, 1, 6); r(ouro, 13, 0, 2, 5); r(ouro, 11, 1, 6, 2);
    r(vid, 12, 19, 4, 4); r('#ff8ad8', 12, 20, 4, 2); r(ouro, 13, 20, 2, 2);
    r('#7a4a2a', 11, 28, 6, 6); r('#7a4a2a', 12, 27, 4, 1); r('#3a2440', 14, 27, 1, 7);
    r(sombra, 9, 34, 10, 1);
  });
}
function igCapela() {
  return igTela(16, 22, (r, trap) => {
    const pedra = '#eadfc6', sombra = '#c5b597', telha = '#b0483a', ouro = '#ffd84a';
    r(pedra, 3, 12, 10, 9); r(sombra, 11, 12, 2, 9); trap(telha, 8, 6, 11, 1, 7);
    r(ouro, 7, 0, 2, 6); r(ouro, 5, 2, 6, 2); r('#7a4a2a', 6, 16, 4, 5); r('#7a4a2a', 7, 15, 2, 1); r('#5ec8f2', 7, 12, 2, 2);
  });
}
// elfos: a Árvore-Mãe, um carvalho grande como os do mapa
const igCopa = (r, bola, copa, brilhos) => {
  for (const [x, y, rx, ry] of copa) bola('#2f7a3b', x, y + 1, rx, ry);
  for (const [x, y, rx, ry] of copa) bola('#4fa83d', x - 1, y - 1, rx - 1, ry - 1);
  for (const [x, y, rx, ry] of brilhos) bola('#8fd14f', x, y, rx, ry);
};
function igArvore() {
  return igTela(30, 34, (r, trap, bola) => {
    const t = '#7a4a2a', T = '#54301f';
    trap(t, 15, 20, 31, 2, 4); r(T, 16, 20, 2, 12); r(t, 9, 31, 5, 2); r(T, 17, 31, 5, 2);
    igCopa(r, bola, [[15, 11, 10, 9], [8, 15, 7, 6], [22, 15, 7, 6], [11, 8, 6, 6], [20, 8, 6, 6], [15, 17, 9, 5]], [[10, 7, 4, 3], [17, 5, 3, 2], [7, 13, 3, 2], [15, 12, 3, 2], [22, 12, 2, 2]]);
    for (const [x, y] of [[13, 16], [20, 17], [9, 18], [18, 9]]) r('#2f7a3b', x, y, 2, 1);
    for (const [x, c] of [[5, '#ff8ac8'], [23, '#fff2a8']]) { r('#4fa83d', x, 32, 1, 2); r(c, x - 1, 30, 3, 2); }
  });
}
function igBroto() {
  return igTela(18, 20, (r, trap, bola) => {
    trap('#7a4a2a', 9, 11, 17, 1, 2); r('#54301f', 9, 11, 1, 7);
    igCopa(r, bola, [[9, 7, 6, 5], [5, 9, 3, 3], [13, 9, 3, 3]], [[7, 5, 2, 2], [11, 8, 1, 1]]);
    for (const x of [2, 13]) { r('#c3bca6', x, 16, 3, 3); r('#e4ddc6', x, 16, 1, 3); }
  });
}
// anões: a Grande Forja
function igForja() {
  return igTela(28, 30, (r, trap, bola) => {
    const p0 = '#5e5a6b', p1 = '#8b8796', p2 = '#aeaab8', ouro = '#ffd84a';
    r(p1, 19, 2, 4, 11); r(p2, 18, 1, 6, 2);
    trap('#6d4a86', 14, 5, 13, 3, 13); r('#4f3466', 6, 9, 16, 1);
    r(ouro, 1, 14, 26, 1); bola(ouro, 14, 10, 2, 2); r('#7a4a2a', 13, 9, 1, 4); r(p0, 12, 8, 4, 2);
    r(p1, 3, 15, 22, 12); r(p0, 22, 15, 3, 12); for (const y of [19, 23]) r(p0, 3, y, 22, 1);
    for (const x of [2, 22]) { r(p2, x, 15, 4, 12); r(p0, x + 3, 15, 1, 12); }
    r(p0, 8, 17, 12, 11); r('#2b1620', 9, 19, 10, 9); r('#2b1620', 11, 18, 6, 1); r('#6e2420', 10, 25, 8, 3);
    r('#d5dae2', 11, 25, 6, 1); r('#9aa2b0', 13, 26, 2, 2); r(p1, 2, 28, 24, 1);
  });
}
function igBigorna() {
  return igTela(18, 16, (r) => {
    r('#8b8796', 1, 3, 3, 12); r('#8b8796', 14, 3, 3, 12); r('#6d4a86', 1, 2, 16, 2); r('#ffd84a', 1, 4, 16, 1);
    r('#d5dae2', 5, 9, 9, 2); r('#d5dae2', 3, 9, 2, 1); r('#9aa2b0', 7, 11, 4, 2); r('#9aa2b0', 6, 13, 7, 2);
  });
}
// orcs: o santuário dos espíritos
function igTotem() {
  return igTela(28, 34, (r, trap, bola) => {
    const m0 = '#5a3420', m1 = '#8a5530', osso = '#f4ecd8', verm = '#c9472f', ouro = '#ffd84a';
    for (const mx of [5, 23]) { trap('#b56b42', mx, 19, 31, 1, 4); trap('#3a2028', mx, 26, 31, 1, 2); r(m0, mx, 17, 1, 3); }
    r(m1, 11, 9, 6, 23); r(m0, 15, 9, 2, 23);
    for (const [y, c] of [[11, verm], [18, '#4f8a3c'], [25, '#3d6fa8']]) { r(c, 11, y, 6, 1); r(ouro, 12, y + 2, 1, 1); r(ouro, 15, y + 2, 1, 1); r('#2b1620', 12, y + 4, 4, 1); r(m0, 10, y + 5, 8, 1); }
    for (let n = 0; n < 5; n++) { r(n % 2 ? ouro : verm, 10 - n, 15, 1, 4 - (n >> 1)); r(n % 2 ? ouro : verm, 17 + n, 15, 1, 4 - (n >> 1)); }
    bola(osso, 14, 5, 3, 3); r(osso, 12, 8, 4, 1); r('#2b1620', 12, 4, 1, 2); r('#2b1620', 15, 4, 1, 2);
    for (let n = 0; n < 4; n++) { const y = 4 - (n * n >> 2); r(osso, 10 - n, y, 1, 2); r(osso, 17 + n, y, 1, 2); }
    r('#c9472f', 1, 29, 5, 3); r(osso, 1, 28, 5, 1); r('#c9472f', 22, 29, 5, 3); r(osso, 22, 28, 5, 1);
  });
}
function igTotemzinho() {
  return igTela(14, 22, (r, trap, bola) => {
    const osso = '#f4ecd8';
    r('#8a5530', 5, 7, 4, 14); r('#5a3420', 8, 7, 1, 14); r('#c9472f', 5, 10, 4, 1); r('#ffd84a', 5, 12, 1, 1); r('#ffd84a', 8, 12, 1, 1); r('#4f8a3c', 5, 15, 4, 1);
    bola(osso, 7, 4, 3, 2); r('#2b1620', 5, 4, 1, 1); r('#2b1620', 8, 4, 1, 1); r(osso, 2, 2, 2, 2); r(osso, 10, 2, 2, 2); r(osso, 1, 1, 1, 2); r(osso, 12, 1, 1, 2);
    r('#8b8796', 2, 20, 3, 1); r('#8b8796', 9, 20, 3, 1);
  });
}
function igSprites() {
  if (igArt) return igArt;
  const padre = spr(['..hhhh..', '..hssh..', '..sese..', '..kwwk..', '.kkyykk.', '.skyykb.', '..kkkk..', '..kkkk..'], { h: '#8a8a92', s: '#e8b88a', e: '#241626', k: '#2b2638', w: '#ffffff', y: '#ffd84a', b: '#a8433a' });
  const cruz = spr(['..kk..', '.kwwk.', 'kkwwkk', 'kwwwwk', 'kkwwkk', '.kwwk.', '.kwwk.', 'kssssk'], { k: '#241626', w: '#b07a45', s: '#8d8a96' });
  const druida = spr(['...ll...', '..hssh..', '.ssesess', '..hggh..', '.gggyggw', '.sgggggw', '..gggg.w', '..gggg.w'], { l: '#7ed68f', h: '#f2e6a0', s: '#f3d2ae', e: '#241626', g: '#2f9e6a', y: '#fffbd0', w: '#8a5a30' });
  const ferreiro = spr(['..mmmm..', '.mssssm.', '.bsesebm', '.bbbbbbm', 'pbbbbbpw', 'sppbbpsw', '..kk.kk.'], { m: '#c9ced4', s: '#e8a878', e: '#241626', b: '#c9682f', p: '#7a4a8a', k: '#2b2638', w: '#8a5a30' });
  const xama = spr(['r.r..r.r', '.rffffr.', '..vevev.', '..vwvwv.', 'vvbbbbvw', 'vvbyybvw', '.vbbbbvw', '..bbbb.w', '..v..v.w'], { r: '#d93a2c', f: '#f4ecd8', v: '#5d9e45', e: '#241626', w: '#f4ecd8', b: '#6b4429', y: '#ffd84a' });
  return igArt = { templos: [igIgreja(), igArvore(), igForja(), igTotem()], capelas: [igCapela(), igBroto(), igBigorna(), igTotemzinho()], gente: [padre, druida, ferreiro, xama], cruz };
}
// o que se mexe em cada templo: velas e vitrais à noite, fumaça, brasas, chamas e luzes dos espíritos
function igVida(r, px, py, cid) {
  const noite = typeof escuro === 'function' ? escuro() : 0, brilho = (cor, x, y, raio, a) => { cx.globalAlpha = a * .35; cx.fillStyle = cor; cx.fillRect(px + x - raio, py + y - raio, raio * 2, raio * 2); cx.globalAlpha = a; cx.fillRect(px + x - 1, py + y - 1, 2, 2); cx.globalAlpha = 1; };
  const sobe = (cor, x, y, n, alt, lado, t) => { for (let k = 0; k < n; k++) { const q = (frame / t + k / n) % 1; cx.globalAlpha = 1 - q; cx.fillStyle = cor; cx.fillRect(Math.round(px + x + Math.sin(q * 7 + k * 2) * lado), Math.round(py + y - q * alt), t > 80 ? 3 : 1, t > 80 ? 3 : 1); } cx.globalAlpha = 1; };
  const chama = (x, y) => { const f = S.fire[((frame >> 3) + x) % 2]; cx.drawImage(f, px + x - (f.width >> 1), py + y - f.height); };
  if (!cid) { // vilas: só um detalhe vivo
    if (r === 2) chama(9, 9); if (r === 3) chama(7, 22); if (r === 1) sobe('#fffbd0', 9, 16, 3, 14, 6, 70); if (r === 0 && noite > .25) brilho('#ffe27a', 8, 13, 3, .8);
    return;
  }
  if (r === 0 && noite > .25) for (const [x, y] of [[5, 29], [22, 29], [14, 21]]) brilho('#ffe27a', x, y, 2, .7 + .1 * Math.sin(frame / 20 + x));
  if (r === 1) { sobe('#fffbd0', 6, 28, 3, 16, 4, 70); sobe('#fffbd0', 24, 28, 3, 16, 4, 76); if (noite > .25) for (const [x, y] of [[7, 22], [23, 22]]) brilho('#fff6b8', x, y, 3, .8); }
  if (r === 2) { sobe('#d9d5e0', 21, 0, 3, 10, 2, 110); chama(12, 26); chama(16, 26); brilho('#ff8a1f', 14, 23, 4, .3 + .15 * Math.sin(frame / 9)); }
  if (r === 3) { chama(14, 34); sobe('#7dffb0', 14, 14, 4, 16, 8, 90); }
}
let igHumanas = [], igTemplos = [], igQuadro = -1;
function drawFe(y, x0, x1, igFim) {
  if (igQuadro !== frame) { igQuadro = frame; igTemplos = [...vils.values()].filter(v => igFe(v) >= 0 && v.y < SH); igHumanas = igTemplos.filter(v => igFe(v) === 0); }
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
    if (!v.ig || y !== Math.min(Y(v.ig), igFim)) continue;
    const fe = igFe(v), base = Y(v.ig); if (fe < 0) continue; // vila destruída depois de a lista do quadro ser montada
    const cid = igCidade(v), c = (cid ? A.templos : A.capelas)[fe], px = X(v.ig) * T + 4 - (c.width >> 1), py = base * T + 8 - c.height;
    cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(px + 3, py + c.height - 3, c.width - 4, 5); cx.drawImage(c, px, py);
    igVida(fe, px, py, cid);
    const qx = (X(v.ig) + IG_PADRE) * T + 4, qy = base * T + 8;
    cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(qx - 4, qy - 1, 9, 2); const s = A.gente[fe]; cx.drawImage(s, qx - (s.width >> 1), qy - s.height);
    if (typeof nomeFixo === 'function') nomeFixo(igNome(v), qx, qy - s.height - 1);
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
  { som: 'bell' },
  { som: 'chime', falas: ['A Árvore-Mãe lembra de cada semente.', 'Plante antes de colher, e a mata cuidará de você.', 'As raízes unem os que já foram aos que ainda virão.', 'Ouça o vento nas folhas: ele cura quem tem paciência.'], bencao: 'Cura da Árvore-Mãe' },
  { som: 'anvil', falas: ['O fogo da Grande Forja nunca se apaga.', 'Nossos ancestrais martelaram o mundo. Honre o trabalho deles.', 'Aço bom se prova no calor; anão bom também.', 'Deixe sua arma junto à bigorna e peça força aos antigos.'], bencao: 'Arma abençoada (60 s)' },
  { som: 'drum', falas: ['Os tambores chamam os antepassados. Ouça!', 'O espírito da guerra ri dos covardes.', 'Cada totem guarda o nome de um guerreiro.', 'Antes da batalha, lembre por quem você luta.'], bencao: 'Força dos espíritos (25 s)' }
];
let igPalavra = 0, feCasa = 0, feNome = 'Padre Bento';
const padreFala = () => { if (!feCasa) { const [p, e] = PALAVRAS[igPalavra % PALAVRAS.length]; return `${p} ${e}`; } const l = FES[feCasa].falas; return l[igPalavra % l.length]; };
const feVila = u => u && u.y < SH ? [...vils.values()].find(v => igCasa(v) && Math.hypot(X(v.ig) + IG_PADRE + .5 - u.x, Y(v.ig) + .8 - u.y) < 3.5) : null;
const padrePerto = u => { const v = feVila(u); if (v) { feCasa = igFe(v); feNome = igNome(v); } return !!v; };
function padreRetrato() { const q = document.createElement('canvas'); q.width = q.height = 11; const g = q.getContext('2d'); g.fillStyle = '#4d3159'; g.fillRect(0, 0, 11, 11); g.drawImage(igSprites().gente[feCasa], 1, 2); return q.toDataURL(); }
const padreAcoes = () => [[feCasa ? 'Outra fala' : 'Outra passagem', () => { igPalavra++; }], feCasa ? [FES[feCasa].bencao, () => cmd('fe')] : ['Tocar o sino', () => { playSnd(EFFECT, 'bell', 3); const p = PL.get('eu'); if (p) marcaVisto(p, 'pw:bless'); cmd('purifica'); }]];
// bênção pequena dos templos (roda no anfitrião), uma a cada 2 minutos
function bencaoFe(p, u) {
  const v = feVila(u); const fe = v ? igFe(v) : -1; if (v) criaPurifica(p, u); if (fe < 1) return tell(p, 'Chegue perto do sacerdote');
  if (u.feT > G.t) return tell(p, `Os espíritos descansam: espere ${Math.ceil((u.feT - G.t) / 20)} s`);
  u.feT = G.t + 2400;
  if (fe === 1) { u.hp = maxHp(u); u.ef = {}; u.sick = 0; }
  else { u.feAtk = fe === 2 ? 1.15 : 1.25; u.feAte = G.t + (fe === 2 ? 1200 : 500); }
  puff(u.x, u.y - .6, ['', '#7ed68f', '#ffd84a', '#d93a2c'][fe], 16, 1); marcaVisto(p, 'pw:bless'); tell(p, FES[fe].bencao);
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
  if (v && (sinoPerto !== igFe(v) || !igFe(v) && dia && sinoDia === false)) playSnd(EFFECT, FES[igFe(v)].som, 45, Math.hypot(X(v.ig) - x, Y(v.ig) - y));
  sinoPerto = v ? igFe(v) : null; sinoDia = dia;
}
if (typeof document !== 'undefined' && typeof EFFECT !== 'undefined') setInterval(sinoTick, 1000);
