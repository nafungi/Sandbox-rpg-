// Reino sob a Montanha: o Rei Anão, as estruturas novas e Ignaroth, o colosso de fogo da Forja Abissal.
// Carrega depois de mapas.js. Só as funções de desenho usam a tela.

// ---- Rei Anão: 5 missões em sequência; a última revela a criatura ----
const REI_ANAO = { id: 'thrain', r: 2, n: 'Rei Thorgar', rei: 1, q: [
  ['minerio', 6, 'Extraia 6 minérios nas galerias'],
  ['monstro', 8, 'Limpe os túneis: derrote 8 monstros'],
  ['pedra', 25, 'Junte 25 de pedra para reforçar os salões'],
  ['ferro', 6, 'Extraia 6 minérios de ferro para as armas do reino'],
  ['abismo', 1, 'Derrote Ignaroth, o Colosso das Cinzas, na Forja Abissal (suba pela galeria oeste)']
] };
NPCS.push(REI_ANAO); NPC[REI_ANAO.id] = REI_ANAO;
const AVISO_ABISMO = 'Agora posso contar. Nas profundezas, além da galeria oeste, os deuses caídos acenderam uma forja. Dela se levantou Ignaroth, o Colosso das Cinzas, com uma lâmina em brasa e um chicote de fogo. Derrote essa criatura.';
// para onde a seta aponta: dentro do mapa, o próprio personagem; de fora, a entrada da montanha
function npcAlvo(id) {
  const n = NPC[id], u = typeof meUnit === 'function' && meUnit();
  if (n.rei && u && camadaDe(u.x, u.y) !== 5) { const M = G.mapas; return M && M.porta[2] !== undefined ? M.porta[2] : -1; }
  return npcSpot(id);
}

// ---- recompensa ----
function colossoCaiu(a, b) {
  const M = G.mapas, morto = M.morto || (M.morto = {});
  morto.colosso = G.t + YEAR * 150; // 15 minutos a 1×
  event(`${b.n} tombou. A forja voltará a arder`, '#ff8a2b'); G.shake = 20;
  for (const { p, u } of heroes()) {
    if (!(p.id === a.pl || lutou(b, p.id) || dist(u.x, u.y, b.x, b.y) < 16)) continue;
    p.gold += 2000; gainSolo(u, 2000 + xpNeed(u.lvl) * 1.5); mainAdd(p, 'abismo', 1); tell(p, 'Ignaroth caiu! +2000 de ouro e muito XP');
    if (rnd() < .3) tell(p, gainGear(p, u, 'w', CHICOTE) ? `Você achou: ${WEAPONS[CHICOTE].n}` : 'O chicote caiu, mas a mochila está cheia');
  }
}
// sem levar dano por 5 s, recupera 2% da vida por segundo
function colossoTick(u) {
  u.hun = 0; u.sick = 0;
  if (!(u.apanhou > G.t) && u.hp < maxHp(u)) u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .001);
  if (G.t % 6 === 0) puff(u.x + rnd() * 3 - 1.5, u.y - 1 - rnd() * 3, rnd() < .5 ? '#ff8a2b' : '#ffd23f', 2, .6);
}

// ---- desenhos ----
let colossoArt = null;
function artesColosso() {
  if (colossoArt) return colossoArt;
  const faz = (w, h, pinta) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); pinta((col, x, y, l, a) => { g.fillStyle = col; g.fillRect(x, y, l, a); }); return c; };
  const bloco = (b, col, x, y, l, a) => { b(OUT, x - 1, y - 1, l + 2, a + 2); b(col, x, y, l, a); b('#5a4a58', x, y, l, 1); b('#1c121c', x, y + a - 1, l, 1); };
  const lava = (b, pts) => { for (const [x, y] of pts) { b('#ff6a1f', x, y, 1, 2); b('#ffd23f', x, y, 1, 1); } };
  const PEDRA = '#3a2c38', PLACA = '#4a3844';
  const corpo = faz(34, 40, b => {
    bloco(b, PEDRA, 8, 30, 7, 9); bloco(b, PEDRA, 19, 30, 7, 9); bloco(b, PLACA, 6, 37, 10, 3); bloco(b, PLACA, 18, 37, 10, 3); // pernas como pilares
    bloco(b, PLACA, 9, 26, 16, 5); bloco(b, PEDRA, 7, 13, 20, 14); // cintura e tronco
    bloco(b, PLACA, 2, 11, 9, 8); bloco(b, PLACA, 23, 11, 9, 8); bloco(b, PEDRA, 1, 20, 7, 11); bloco(b, PEDRA, 26, 20, 7, 11); // ombros e braços
    for (const x of [3, 27]) { bloco(b, PEDRA, x, 5, 4, 6); b('#ff6a1f', x, 5, 4, 2); b('#ffd23f', x + 1, 5, 2, 1); } // chaminés nos ombros
    b(OUT, 11, 16, 12, 9); b('#ff6a1f', 12, 17, 10, 7); b('#ffd23f', 14, 18, 6, 5); b('#fff5c0', 16, 19, 2, 3); // fornalha no peito
    for (const x of [14, 17, 20]) b(OUT, x, 16, 1, 9);
    bloco(b, PLACA, 11, 5, 12, 8); b('#7a6a78', 9, 4, 16, 2); b(OUT, 9, 6, 16, 1); // cabeça de bigorna
    b('#ffd23f', 16, 7, 2, 5); b('#ff6a1f', 13, 9, 8, 1); // um só olho, em fenda
    lava(b, [[9, 14], [10, 15], [24, 22], [23, 23], [4, 14], [5, 16], [29, 13], [28, 15], [3, 24], [4, 26], [29, 25], [30, 27], [11, 33], [12, 35], [22, 32], [21, 34], [13, 27], [19, 28]]);
  });
  const espada = faz(14, 40, b => { // cutelo de obsidiana: ponta bifurcada, dentes de um lado e veio de lava
    b(OUT, 2, 4, 9, 25); b(OUT, 2, 0, 4, 5); b(OUT, 8, 2, 3, 3);
    b('#241a30', 3, 5, 7, 23); b('#241a30', 3, 1, 2, 4); b('#241a30', 9, 3, 1, 2); b('#8a6ab0', 3, 3, 1, 24);
    for (const y of [8, 14, 20]) { b(OUT, 10, y, 4, 5); b('#241a30', 10, y + 1, 2, 3); b('#8a6ab0', 12, y + 2, 1, 1); }
    b('#ff6a1f', 6, 6, 2, 21); b('#ffd23f', 6, 10, 1, 4); b('#ffd23f', 7, 17, 1, 5);
    b(OUT, 0, 28, 14, 4); b('#8a3a20', 1, 29, 12, 2); b('#ffd23f', 6, 29, 2, 2); b(OUT, 4, 32, 5, 8); b('#4a2f22', 5, 32, 3, 6); b('#ff6a1f', 5, 38, 3, 1);
  });
  return colossoArt = { corpo, espada };
}
function drawColosso(u) {
  const { corpo, espada } = artesColosso(), x = Math.round(u.x * T), y = Math.round(u.y * T), bob = frame >> 4 & 1, golpe = u.hit && G.t - u.hit < 5, R = (c, px, py, l, a) => { cx.fillStyle = c; cx.fillRect(Math.round(px), Math.round(py), l, a); };
  cx.fillStyle = 'rgba(255,106,31,.16)'; cx.beginPath(); cx.ellipse(x, y, 26 + bob * 2, 9, 0, 0, 7); cx.fill();
  R('rgba(30,20,60,.35)', x - 14, y - 1, 28, 4);
  for (let n = 0; n < 9; n++) { const q = (frame / 30 + n * .37) % 1; cx.globalAlpha = 1 - q; R(n % 2 ? '#ff6a1f' : '#ffd23f', x - 6 + (n % 5) * 3 + Math.sin(frame / 9 + n) * 2, y - 36 - q * 14, 2, 3); } cx.globalAlpha = 1; // coroa de chamas
  cx.drawImage(corpo, x - 17, y - 38 + bob);
  cx.save(); cx.translate(x + 16, y - 11 + bob); cx.rotate(golpe ? 1.2 : .25); cx.drawImage(espada, -6, -35); cx.restore();
  // chicote: desce da outra mão e serpenteia no chão
  let px = x - 14, py = y - 9 + bob;
  for (let n = 0; n < 16; n++) { px -= 1.6 + (golpe ? 1 : 0); py = y - 9 + Math.min(n, 9) + Math.sin(n / 2 - frame / 7) * 3; R(OUT, px - 1, py - 1, 4, 4); R(n % 3 ? '#ff6a1f' : '#ffd23f', px, py, 2, 2); }
  const r = Math.max(0, u.hp / maxHp(u));
  R(OUT, x - 26, y - 54, 52, 5); R('#e8404f', x - 25, y - 53, Math.round(50 * r), 3); nivelTag(x + 28, y - 50, u.nv);
  cx.font = '5px sans-serif'; cx.textAlign = 'center'; cx.fillStyle = OUT; cx.fillText(u.n || 'Ignaroth', x + 1, y - 56); cx.fillStyle = '#ffb02e'; cx.fillText(u.n || 'Ignaroth', x, y - 57);
}
// enfeites do reino: forja, barris e braseiro (ids 43 a 45)
const decoBase = decoSprites; decoArt = null;
decoSprites = function () {
  const a = decoBase();
  a[43] = spr(['..kk........', '..kk........', 'ssssss......', 'soyyos......', 'soyyos.mmmmm', 'ssssss..mmm.', 'ssssss..mm..', 'ssssss.mmmm.'], { k: '#4a3f58', s: '#8a8296', o: '#ff7a1f', y: '#ffd23f', m: '#c3c8d6' });
  a[44] = spr(['.bbbb.......', 'kkkkkk......', 'bbbbbb.bbbb.', 'bbbbbbkkkkkk', 'kkkkkkbbbbbb', 'bbbbbbkkkkkk', '.bbbb..bbbb.'], { b: '#a5703c', k: '#4a2f22' });
  a[45] = spr(['..y...', '.yoy..', 'yoooy.', '.ooo..', 'mmmmmm', '.mmmm.', '..mm..', '.m..m.'], { y: '#ffd23f', o: '#ff6a1f', m: '#6a6478' });
  return a;
};
CORPOS.thrain = [['.y.yy.y.', '.yyyyyy.', '.sesses.', 'wwwwwwww', 'RwwwwwwR', 'RRwwwwRR', 'RyyyyyyR', '.kk..kk.'], { y: '#ffd23f', s: '#e0a070', e: '#241626', w: '#e8e4ee', R: '#8a2a3a', k: '#4a2f22' }];
SAUDA.thrain = 'Bem-vindo sob a montanha.';
FIXOS.thrain = { n: REI_ANAO.n, retrato: () => retratoNpc('thrain'), fala: () => falaNpc('thrain') };
