// Poções: tipos, preço no mago, receitas com o que cai dos monstros e o que se colhe
const ERVA = MATS.push(['Erva medicinal', 3]) - 1, COGU = MATS.push(['Cogumelo', 5]) - 1;
const POCOES = [
  { n: 'Poção de vida', col: '#ff4f6d', price: POTION, d: 'Recupera metade da vida', rec: [[ERVA, 2]] },
  { n: 'Poção de mana', col: '#4fb0ff', price: 20, d: 'Enche a mana ou a energia', rec: [[ERVA, 1], [COGU, 1]] },
  { n: 'Poção de regeneração', col: '#8fd14f', price: 35, d: 'Recupera vida aos poucos por 20 s', rec: [[ERVA, 2], [2, 1]] },
  { n: 'Poção de força', col: '#ff8a2b', price: 45, d: 'Força +8 por 60 s', rec: [[5, 1], [COGU, 1]] },
  { n: 'Poção de resistência', col: '#c9cedb', price: 45, d: 'Defesa +8 por 60 s', rec: [[1, 2], [ERVA, 1]] },
  { n: 'Poção de invisibilidade', col: '#c07bff', price: 70, d: 'Some por 10 s; atacar desfaz', rec: [[4, 1], [3, 1]] }
];
const countMat = (p, i) => (p.bag || []).reduce((s, it) => s + (it.t === 'm' && it.i === i ? it.n : 0), 0);
const canCraft = (p, k) => !!POCOES[k] && POCOES[k].rec.every(([m, n]) => countMat(p, m) >= n);
// o mago vende: dentro da torre do mago ou perto de um mago amigo
function mageNear(u) {
  const q = roomOf(u); if (q) return q.k === 'torre';
  return units.some(w => (w.job === 'mago' || w.of === 'mago') && !w.pl && w.k < 4 && w !== u && w.hp > 0 && dist(u.x, u.y, w.x, w.y) < 4.5 && !hostile(u, w));
}
function buyMage(p, u, k) {
  const P = POCOES[k]; if (!P) return; if (!mageNear(u) && !ofNpcPerto(u, 'alquimista')) return tell(p, 'Chegue perto de um mago, de um alquimista ou entre numa torre do mago');
  if (p.gold < P.price) return tell(p, `Faltam ${Math.ceil(P.price - p.gold)} de ouro`);
  if (!addItem(p, 'p', k)) return tell(p, 'Mochila cheia. Venda algo antes');
  p.gold -= P.price; tell(p, `Comprado: ${P.n}`);
}
function fabricar(p, u, k) {
  if (!servicoPerto(u, 'alquimista')) return tell(p, 'Procure o Alquimista perto de uma capital');
  bagOf(p); if (!canCraft(p, k)) return tell(p, 'Faltam ingredientes');
  if (!p.bag.some(it => it.t === 'p' && it.i === k) && p.bag.length >= bagMax(p)) return tell(p, 'Mochila cheia. Venda algo antes');
  for (const [m, n] of POCOES[k].rec) for (let q = 0; q < n; q++) takeOne(p, p.bag.findIndex(it => it.t === 'm' && it.i === m));
  addItem(p, 'p', k); tell(p, `Fabricado: ${POCOES[k].n}`); ofFabricou(p, k);
}
// colher e cortar rendem ingredientes (chamado em sim.js arrive)
function coletaPocao(u, act) {
  const p = PL.get(u.pl), m = act === 'colher' && rnd() < .6 ? ERVA : act === 'cortar' && rnd() < .35 ? COGU : -1;
  if (p && m >= 0 && addItem(p, 'm', m)) tell(p, `Você pegou: ${MATS[m][0]}`);
}
function drink(p, u, k) {
  const it = bagOf(p)[k]; if (!it || it.t !== 'p') return; const i = it.i || 0;
  if (i === 0) { if (u.hp >= maxHp(u) * .95) return tell(p, 'Sua vida já está cheia'); u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .5); }
  else if (i === 1) { if (mpOf(u) >= maxMp(u)) return tell(p, 'Sua mana já está cheia'); u.mp = maxMp(u); }
  else if (i === 2) u.pregen = G.t + 400;
  else if (i === 3) u.pfor = G.t + 1200;
  else if (i === 4) u.pdef = G.t + 1200;
  else if (i === ENSOPADO) cozinhaBebe(p, u);
  else if (i === 5) { u.hidden = G.t + 200; for (const w of units) if (w.foe === u.id) w.foe = 0; }
  takeOne(p, k); vfx('heal', u.x, u.y, POCOES[i].col, { t: 50 }); if (i) tell(p, `${POCOES[i].n}: ${POCOES[i].d.toLowerCase()}`);
}
