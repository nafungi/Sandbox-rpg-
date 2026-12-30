// Fé de cada reino, um templo por vila. Humanos: igreja, Padre Bento com passagens dos Evangelhos, cruzes à beira das estradas e o sino.
// Elfos: Árvore-Mãe. Anões: Grande Forja e ancestrais. Orcs: espíritos da guerra (crenças inventadas, com uma bênção pequena).
// v.ig = casa da porta do templo. O sacerdote não é uma unidade, então não luta nem pode ser atacado.
const IG_LUGARES = [];
for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) if (Math.abs(x) >= 3 && Math.abs(y) >= 2) IG_LUGARES.push([x, y]);
IG_LUGARES.sort((a, b) => Math.hypot(a[0], a[1] - 4) - Math.hypot(b[0], b[1] - 4));
const IG_PE = [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [2, 0]]; // o que a igreja e o padre ocupam
const igCasa = v => v.ig > 0 && v.r < 4;
function igLivre(v, x, y) {
  if (x < 3 || y < 5 || x > W - 4 || y > SH - 3) return false;
  return IG_PE.every(([a, b]) => { const j = at(x + a, y + b), o = obj[j]; return ter[j] >= 3 && ter[j] <= 7 && (!own[j] || own[j] === v.id) && (!o || isTree(o) || o === OB.FLOWER || o === OB.BUSH || o === OB.ROCK); });
}
function igrejaTick() {
  if (G.t % 100 !== 1) return;
  for (const v of vils.values()) {
    if (v.r > 3 || v.y >= SH) continue;
    const vx = v.x | 0, vy = v.y | 0, lojas = [shopSpot(v), tavernSpot(v)];
    const serve = (x, y) => igLivre(v, x, y) && lojas.every(s => s < 0 || Math.abs(X(s) - x) > 2 || Math.abs(Y(s) - y) > 1) && (!muroDe(v) || formaMuro(v.r, x - vx, y - vy) < muroR(v) - 1) && !noCastelo(x - vx, y - vy);
    if (v.ig > 0 && serve(X(v.ig), Y(v.ig))) { igLimpa(v); continue; }
    const p = IG_LUGARES.find(([a, b]) => serve(vx + a, vy + b));
    v.ig = p ? at(vx + p[0], vy + p[1]) : 0; if (v.ig) igLimpa(v);
  }
}
function igLimpa(v) { for (const [a, b] of IG_PE) { const j = at(X(v.ig) + a, Y(v.ig) + b); if (obj[j]) { obj[j] = 0; redraw(X(j), Y(j), 1); } } }
// casas e construções não são erguidas em cima da igreja
function igrejaOcupa(j) { for (const v of vils.values()) if (igCasa(v) && Math.abs(X(j) - X(v.ig)) <= 3 && Math.abs(Y(j) - Y(v.ig)) <= 2) return true; return false; }

// ---------- desenho ----------
let igArt = null;
function igSprites() {
  if (igArt) return igArt;
  const c = document.createElement('canvas'); c.width = 26; c.height = 36; const g = c.getContext('2d');
  const r = (cor, x, y, w, h) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };
  const k = '#241626', pedra = '#e9dfc8', sombra = '#c3b496', telha = '#a8433a', telha2 = '#7d2f30', ouro = '#ffd84a';
  // nave com telhado de duas águas
  for (let n = 0; n < 8; n++) { r(k, 7 - n, 18 + n, 12 + 2 * n, 1); r(n % 2 ? telha : telha2, 8 - n, 18 + n, 10 + 2 * n, 1); }
  r(k, 1, 25, 24, 11); r(pedra, 2, 26, 22, 9); r(sombra, 2, 33, 22, 2);
  // torre com sino, telhado e cruz
  r(k, 8, 10, 10, 17); r(pedra, 9, 11, 8, 16); r(sombra, 15, 11, 2, 16);
  r(k, 11, 13, 4, 5); r(ouro, 12, 14, 2, 2); r(ouro, 11, 16, 4, 1); r('#b8862a', 12, 17, 2, 1);
  for (let n = 0; n < 5; n++) { r(k, 11 - n, 6 + n, 4 + 2 * n, 1); if (n) r(telha, 12 - n, 6 + n, 2 + 2 * n, 1); }
  r(k, 11, 0, 4, 7); r(k, 9, 1, 8, 4); r(ouro, 12, 1, 2, 5); r(ouro, 10, 2, 6, 2);
  // vitral redondo, porta em arco e janelas
  r(k, 11, 20, 4, 4); r('#5ec8f2', 12, 20, 2, 4); r('#ff8ad8', 11, 21, 4, 2); r(ouro, 12, 21, 2, 2);
  r(k, 11, 28, 4, 1); r(k, 10, 29, 6, 7); r('#7a4a2a', 11, 29, 4, 7); r(k, 13, 29, 1, 7);
  for (const x of [4, 20]) { r(k, x, 27, 3, 6); r('#5ec8f2', x + 1, 28, 1, 4); }
  const padre = spr(['..hhhh..', '..hssh..', '..sese..', '..kwwk..', '.kkyykk.', '.skyykb.', '..kkkk..', '..kkkk..'], { h: '#8a8a92', s: '#e8b88a', e: '#241626', k: '#2b2638', w: '#ffffff', y: '#ffd84a', b: '#a8433a' });
  const cruz = spr(['..kk..', '.kwwk.', 'kkwwkk', 'kwwwwk', 'kkwwkk', '.kwwk.', '.kwwk.', 'kssssk'], { k: '#241626', w: '#b07a45', s: '#8d8a96' });
  const tela_ = f => { const q = document.createElement('canvas'); q.width = 26; q.height = 36; const g2 = q.getContext('2d'); f((cor, x, y, w, h) => { g2.fillStyle = cor; g2.fillRect(x, y, w, h); }); return q; };
  const arvore = tela_(r => { // Árvore-Mãe
    r(k, 9, 18, 8, 17); r('#8a5a30', 10, 18, 6, 16); r('#6b4429', 14, 18, 2, 16); r(k, 6, 33, 14, 3); r('#8a5a30', 7, 34, 12, 1);
    for (const [x, y, w, h] of [[7, 1, 12, 4], [3, 4, 20, 5], [1, 8, 24, 8], [3, 16, 20, 3], [6, 19, 4, 2], [16, 19, 4, 2]]) { r(k, x, y - 1, w, h + 2); r('#2f9e6a', x + 1, y, w - 2, h); }
    for (const [x, y] of [[9, 3], [5, 7], [14, 6], [4, 12], [11, 10], [19, 11], [8, 15]]) r('#7ed68f', x, y, 3, 2);
    for (const [x, y] of [[6, 10], [17, 4], [21, 15], [12, 16], [3, 17]]) { r('#fffbd0', x, y, 2, 2); }
    r('#bff8ff', 12, 27, 2, 4); r(k, 11, 26, 4, 1); r('#c3b496', 2, 32, 4, 3); r('#c3b496', 21, 31, 3, 4);
  });
  const forja = tela_(r => { // Grande Forja
    r(k, 1, 18, 24, 18); r('#8d8a96', 2, 19, 22, 16); r('#6b6876', 2, 30, 22, 5);
    r(k, 3, 13, 20, 6); r('#a45fbd', 4, 14, 18, 4); r(k, 8, 8, 10, 6); r('#8d8a96', 9, 9, 8, 4); r(k, 11, 3, 4, 6); r('#6b6876', 12, 4, 2, 5);
    r(k, 7, 23, 12, 13); r('#3a1d22', 8, 24, 10, 11);
    r('#c9ced4', 9, 31, 8, 2); r('#c9ced4', 11, 33, 4, 1); r('#8d8a96', 10, 34, 6, 1); // bigorna
    r('#ffd84a', 12, 9, 2, 3); for (const x of [3, 21]) { r(k, x, 22, 3, 8); r('#ffd84a', x + 1, 23, 1, 2); r('#c9ced4', x + 1, 26, 1, 3); }
  });
  const totem = tela_(r => { // totem, tenda e tambores
    r(k, 1, 24, 11, 12); for (let n = 0; n < 10; n++) r(n % 3 ? '#a8663a' : '#7d2f30', 6 - (n >> 1), 25 + n, 1 + (n >> 1) * 2, 1); r(k, 5, 30, 3, 6); r(k, 6, 21, 1, 4);
    r(k, 14, 6, 8, 30); r('#7a4a2a', 15, 7, 6, 28); r(k, 11, 12, 14, 4); r('#c9472f', 12, 13, 12, 2);
    r('#f4ecd8', 15, 2, 6, 5); r(k, 16, 4, 1, 2); r(k, 19, 4, 1, 2); r('#f4ecd8', 13, 1, 2, 3); r('#f4ecd8', 21, 1, 2, 3);
    for (const y of [18, 26]) { r('#ffd84a', 16, y, 1, 2); r('#ffd84a', 19, y, 1, 2); r('#f4ecd8', 16, y + 4, 4, 1); }
    r(k, 9, 29, 6, 7); r('#c9472f', 10, 31, 4, 4); r('#f4ecd8', 10, 30, 4, 1);
  });
  const druida = spr(['...ll...', '..hssh..', '.ssesess', '..hggh..', '.gggyggw', '.sgggggw', '..gggg.w', '..gggg.w'], { l: '#7ed68f', h: '#f2e6a0', s: '#f3d2ae', e: '#241626', g: '#2f9e6a', y: '#fffbd0', w: '#8a5a30' });
  const ferreiro = spr(['..mmmm..', '.mssssm.', '.bsesebm', '.bbbbbbm', 'pbbbbbpw', 'sppbbpsw', '..kk.kk.'], { m: '#c9ced4', s: '#e8a878', e: '#241626', b: '#c9682f', p: '#7a4a8a', k: '#2b2638', w: '#8a5a30' });
  const xama = spr(['r.r..r.r', '.rffffr.', '..vevev.', '..vwvwv.', 'vvbbbbvw', 'vvbyybvw', '.vbbbbvw', '..bbbb.w', '..v..v.w'], { r: '#d93a2c', f: '#f4ecd8', v: '#5d9e45', e: '#241626', w: '#f4ecd8', b: '#6b4429', y: '#ffd84a' });
  return igArt = { templos: [c, arvore, forja, totem], gente: [padre, druida, ferreiro, xama], cruz };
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
    const px = X(v.ig) * T + 4 - 13, py = y * T + 8 - 36;
    cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(px + 1, py + 34, 26, 4); cx.drawImage(A.templos[v.r], px, py);
    if (v.r === 2 || v.r === 3) { const f = S.fire[(frame >> 3) % 2]; cx.drawImage(f, v.r === 2 ? px + 9 : px + 20, py + (v.r === 2 ? 22 : 28)); }
    const qx = (X(v.ig) + 2) * T + 4, qy = y * T + 8;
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
const feVila = u => u && u.y < SH ? [...vils.values()].find(v => igCasa(v) && Math.hypot(X(v.ig) + 2.5 - u.x, Y(v.ig) + .8 - u.y) < 3.5) : null;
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
