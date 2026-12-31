// Reino sob a Montanha: o Rei Anão, as estruturas novas e Balbog, o colosso de fogo da Forja Abissal.
// Carrega depois de mapas.js. Só as funções de desenho usam a tela.

// ---- Rei Anão: 5 missões em sequência; a última revela a criatura ----
const REI_ANAO = { id: 'thrain', r: 2, n: 'Rei Thorgar', rei: 1, q: [
  ['minerio', 6, 'Extraia 6 minérios nas galerias'],
  ['monstro', 8, 'Limpe os túneis: derrote 8 monstros'],
  ['pedra', 25, 'Junte 25 de pedra para reforçar os salões'],
  ['ferro', 6, 'Extraia 6 minérios de ferro para as armas do reino'],
  ['abismo', 1, 'Derrote Balbog, o Colosso das Cinzas, na Forja Abissal (entre pela passagem ao norte do salão)']
] };
NPCS.push(REI_ANAO); NPC[REI_ANAO.id] = REI_ANAO;
const AVISO_ABISMO = 'Agora posso contar. Nas profundezas, atrás de uma parede de rocha ao norte do salão, os deuses caídos acenderam uma forja. Dela se levantou Balbog, o Colosso das Cinzas, com uma lâmina em brasa e um chicote de fogo. Derrote essa criatura.';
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
    p.gold += 2000; gainSolo(u, 2000 + xpNeed(u.lvl) * 1.5); mainAdd(p, 'abismo', 1); tell(p, 'Balbog caiu! +2000 de ouro e muito XP');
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
function drawColosso(u) {
  const x = Math.round(u.x * T), y = Math.round(u.y * T), q = (frame / 7 | 0) % CRIA_Q, bob = Math.round(Math.sin(q / CRIA_Q * 6.283)), golpe = u.hit && G.t - u.hit < 5, R = (c, px, py, l, a) => { cx.fillStyle = c; cx.fillRect(Math.round(px), Math.round(py), l, a); };
  cx.fillStyle = 'rgba(255,106,31,.16)'; cx.beginPath(); cx.ellipse(x, y, 34 + bob * 2, 11, 0, 0, 7); cx.fill();
  R('rgba(30,20,60,.35)', x - 17, y - 1, 34, 4);
  for (let n = 0; n < 14; n++) { const t = (frame / 30 + n * .37) % 1; cx.globalAlpha = 1 - t; R(n % 2 ? '#ff6a1f' : '#ffd23f', x - 14 + (n % 7) * 5 + Math.sin(frame / 9 + n) * 3, y - 40 - t * 22, 2, 3); } cx.globalAlpha = 1; // brasas
  const c = balrogQuadro(q), e = balrogEspada(), pe = 24.5 * 1.15;
  cx.drawImage(c, Math.round(x - c.ox), Math.round(y - c.oy - pe));
  cx.save(); cx.translate(x + 22, y - pe + 8 + bob); cx.rotate(golpe ? 1.3 : .35); cx.drawImage(e, -e.ox, -e.oy); cx.restore();
  // chicote: desce da outra mão e serpenteia no chão
  let px = x - 22, py = y - 20 + bob;
  for (let n = 0; n < 16; n++) { px -= 1.6 + (golpe ? 1 : 0); py = y - 20 + Math.min(n * 1.6, 19) + Math.sin(n / 2 - frame / 7) * 3; R(OUT, px - 1, py - 1, 4, 4); R(n % 3 ? '#ff6a1f' : '#ffd23f', px, py, 2, 2); }
  const r = Math.max(0, u.hp / maxHp(u));
  R(OUT, x - 26, y - 82, 52, 5); R('#e8404f', x - 25, y - 81, Math.round(50 * r), 3); nivelTag(x + 28, y - 78, u.nv);
  cx.font = '5px sans-serif'; cx.textAlign = 'center'; cx.fillStyle = OUT; cx.fillText(u.n || 'Balbog', x + 1, y - 84); cx.fillStyle = '#ffb02e'; cx.fillText(u.n || 'Balbog', x, y - 85);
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
